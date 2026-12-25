import { Hono } from 'hono';
import { and, desc, eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { createAuth } from './auth';
import { verifyTurnstileToken } from './crypto';
import { isEmailDeliveryConfigured } from './email';
import type { AppEnv } from './env';
import * as schema from './schema';

const MAX_WORKSPACE_BYTES = 2 * 1024 * 1024; // 2 MB snapshot limit
const MAX_R2_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB on Cloudflare R2
const MAX_D1_UPLOAD_BYTES = 1_500_000; // 1.5 MB fallback stored in D1 base64

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
]);

const app = new Hono<{ Bindings: AppEnv }>();

function getPublicSiteKey(env: AppEnv): string | null {
  const key = (env.TURNSTILE_SITE_KEY || env.VITE_TURNSTILE_SITE_KEY || '').trim();
  return key.length > 0 ? key : null;
}

function getAllowedTurnstileHostnames(env: AppEnv, requestUrl: string): string[] {
  const configured = (env.TURNSTILE_HOSTNAMES || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  if (configured.length > 0) return configured;
  return [new URL(requestUrl).hostname.toLowerCase()];
}

function getStorageDriver(env: AppEnv): 'r2' | 'd1' {
  return env.FILES_BUCKET ? 'r2' : 'd1';
}

function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[\r\n"]/g, '')
    .replace(/[^a-zA-Z0-9._\-() ]+/g, '_')
    .trim();
  return (cleaned || 'lampiran').slice(0, 120);
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function logEvent(level: 'info' | 'warn' | 'error', event: string, meta?: Record<string, unknown>) {
  const payload = JSON.stringify({ level, event, ts: new Date().toISOString(), ...meta });
  if (level === 'error') console.error(payload);
  else if (level === 'warn') console.warn(payload);
  else console.log(payload);
}

app.use('/api/*', async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
});

app.onError((err, c) => {
  logEvent('error', 'worker_unhandled_error', {
    path: c.req.path,
    method: c.req.method,
    message: err instanceof Error ? err.message : 'Unknown error'
  });
  return c.json({ error: 'Terjadi kesalahan pada server Kala. Silakan coba lagi.' }, 500);
});

async function getSessionOrNull(env: AppEnv, req: Request) {
  if (!env.BETTER_AUTH_SECRET) return null;
  const auth = createAuth(env, req.url);
  return auth.api.getSession({ headers: req.headers });
}

async function extractTurnstileTokenFromRequest(req: Request): Promise<string | null> {
  const headerToken = req.headers.get('x-turnstile-token');
  if (headerToken && headerToken.trim().length > 0) return headerToken.trim();
  try {
    const cloned = req.clone();
    const json = (await cloned.json()) as Record<string, unknown>;
    const bodyToken = json?.['cf-turnstile-response'] ?? json?.turnstileToken;
    if (typeof bodyToken === 'string' && bodyToken.trim().length > 0) {
      return bodyToken.trim();
    }
  } catch {
    // Non-JSON or empty body
  }
  return null;
}

// ------------------------------------------------------------
// Health & Public Runtime Configuration
// ------------------------------------------------------------
app.get('/api/health', async (c) => {
  let dbReady = false;
  try {
    const row = await c.env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
    dbReady = row?.ok === 1;
  } catch (err) {
    logEvent('error', 'health_db_check_failed', {
      message: err instanceof Error ? err.message : 'DB error'
    });
  }

  const storageDriver = getStorageDriver(c.env);
  return c.json(
    {
      ok: dbReady,
      service: 'kala-api',
      database: dbReady ? 'd1-connected' : 'd1-error',
      storageDriver,
      timestamp: new Date().toISOString()
    },
    dbReady ? 200 : 503
  );
});

app.get('/api/config', (c) => {
  const storageDriver = getStorageDriver(c.env);
  return c.json({
    ok: true,
    storageDriver,
    maxUploadBytes: storageDriver === 'r2' ? MAX_R2_UPLOAD_BYTES : MAX_D1_UPLOAD_BYTES,
    turnstileSiteKey: getPublicSiteKey(c.env),
    googleOAuthEnabled: Boolean(c.env.GOOGLE_CLIENT_ID?.trim() && c.env.GOOGLE_CLIENT_SECRET?.trim()),
    authConfigured: Boolean(c.env.BETTER_AUTH_SECRET?.trim()),
    emailDeliveryConfigured: isEmailDeliveryConfigured(c.env)
  });
});

// ------------------------------------------------------------
// Better Auth Routes (/api/auth/*) + Turnstile Enforcement
// ------------------------------------------------------------
app.all('/api/auth/*', async (c) => {
  if (!c.env.BETTER_AUTH_SECRET || c.env.BETTER_AUTH_SECRET.trim().length < 16) {
    return c.json(
      { error: 'Autentikasi cloud belum dikonfigurasi pada server (BETTER_AUTH_SECRET).' },
      503
    );
  }

  const path = c.req.path;
  const method = c.req.method.toUpperCase();

  if (
    method === 'POST' &&
    path === '/api/auth/request-password-reset' &&
    !isEmailDeliveryConfigured(c.env)
  ) {
    return c.json(
      {
        error:
          'Pengiriman email reset kata sandi belum diaktifkan di server (tambahkan secret RESEND_API_KEY di Cloudflare Worker).'
      },
      503
    );
  }

  if (
    method === 'POST' &&
    c.env.TURNSTILE_SECRET?.trim() &&
    (path === '/api/auth/sign-up/email' ||
      path === '/api/auth/sign-in/email' ||
      path === '/api/auth/request-password-reset')
  ) {
    const token = await extractTurnstileTokenFromRequest(c.req.raw);
    const expectedAction = path.includes('sign-up')
      ? 'signup'
      : path.includes('request-password-reset')
        ? 'reset'
        : 'login';
    const verify = await verifyTurnstileToken({
      secret: c.env.TURNSTILE_SECRET.trim(),
      token,
      remoteIp: c.req.header('CF-Connecting-IP'),
      expectedAction,
      allowedHostnames: getAllowedTurnstileHostnames(c.env, c.req.url)
    });

    if (!verify.ok) {
      logEvent('warn', 'turnstile_auth_rejected', { path, action: expectedAction });
      return c.json({ error: verify.reason || 'Verifikasi keamanan gagal.' }, 403);
    }
  }

  const auth = createAuth(c.env, c.req.url);
  return auth.handler(c.req.raw);
});

// ------------------------------------------------------------
// Hybrid Workspace Cloud Sync (D1: workspace_snapshots)
// ------------------------------------------------------------
app.get('/api/workspace', async (c) => {
  const session = await getSessionOrNull(c.env, c.req.raw);
  if (!session?.user) {
    return c.json({ error: 'Silakan masuk terlebih dahulu.' }, 401);
  }

  const db = drizzle(c.env.DB, { schema });
  const rows = await db
    .select({
      stateJson: schema.workspaceSnapshots.stateJson,
      version: schema.workspaceSnapshots.version,
      updatedAt: schema.workspaceSnapshots.updatedAt
    })
    .from(schema.workspaceSnapshots)
    .where(eq(schema.workspaceSnapshots.userId, session.user.id))
    .limit(1);

  if (rows.length === 0) {
    return c.json({ snapshot: null, version: 0, updatedAt: null });
  }

  try {
    const snapshot = JSON.parse(rows[0].stateJson) as unknown;
    return c.json({
      snapshot,
      version: rows[0].version,
      updatedAt: rows[0].updatedAt
    });
  } catch {
    return c.json({ snapshot: null, version: 0, updatedAt: null });
  }
});

app.put('/api/workspace', async (c) => {
  const session = await getSessionOrNull(c.env, c.req.raw);
  if (!session?.user) {
    return c.json({ error: 'Silakan masuk terlebih dahulu.' }, 401);
  }

  const rawBody = await c.req.text();
  const byteSize = new TextEncoder().encode(rawBody).byteLength;
  if (byteSize > MAX_WORKSPACE_BYTES) {
    return c.json({ error: 'Ukuran data ruang kerja melebihi batas 2 MB.' }, 413);
  }

  let parsed: { state?: Record<string, unknown> };
  try {
    parsed = JSON.parse(rawBody) as { state?: Record<string, unknown> };
  } catch {
    return c.json({ error: 'Format JSON tidak valid.' }, 400);
  }

  const stateObj = parsed?.state;
  if (
    !stateObj ||
    typeof stateObj !== 'object' ||
    !Array.isArray(stateObj.tasks) ||
    !Array.isArray(stateObj.notes) ||
    !Array.isArray(stateObj.patungan) ||
    !Array.isArray(stateObj.courses) ||
    !Array.isArray(stateObj.schedule)
  ) {
    return c.json({ error: 'Struktur snapshot ruang kerja tidak lengkap.' }, 400);
  }

  const stateJson = JSON.stringify(stateObj);
  const now = Date.now();
  const db = drizzle(c.env.DB, { schema });

  const existing = await db
    .select({ version: schema.workspaceSnapshots.version })
    .from(schema.workspaceSnapshots)
    .where(eq(schema.workspaceSnapshots.userId, session.user.id))
    .limit(1);

  const nextVersion = existing.length > 0 ? existing[0].version + 1 : 1;

  if (existing.length > 0) {
    await db
      .update(schema.workspaceSnapshots)
      .set({ stateJson, version: nextVersion, updatedAt: now })
      .where(eq(schema.workspaceSnapshots.userId, session.user.id));
  } else {
    await db.insert(schema.workspaceSnapshots).values({
      userId: session.user.id,
      stateJson,
      version: nextVersion,
      updatedAt: now
    });
  }

  return c.json({ ok: true, version: nextVersion, updatedAt: now });
});

// ------------------------------------------------------------
// Task File Attachments (R2 primary + D1 fallback)
// ------------------------------------------------------------
app.get('/api/files', async (c) => {
  const session = await getSessionOrNull(c.env, c.req.raw);
  if (!session?.user) {
    return c.json({ error: 'Silakan masuk terlebih dahulu.' }, 401);
  }

  const db = drizzle(c.env.DB, { schema });
  const items = await db
    .select({
      id: schema.uploadedFiles.id,
      filename: schema.uploadedFiles.filename,
      mimeType: schema.uploadedFiles.mimeType,
      sizeBytes: schema.uploadedFiles.sizeBytes,
      storageDriver: schema.uploadedFiles.storageDriver,
      createdAt: schema.uploadedFiles.createdAt
    })
    .from(schema.uploadedFiles)
    .where(eq(schema.uploadedFiles.userId, session.user.id))
    .orderBy(desc(schema.uploadedFiles.createdAt))
    .limit(100);

  return c.json({
    files: items.map((item) => ({ ...item, url: `/api/files/${item.id}` }))
  });
});

app.post('/api/files/upload', async (c) => {
  const session = await getSessionOrNull(c.env, c.req.raw);
  if (!session?.user) {
    return c.json({ error: 'Masuk ke akun cloud untuk mengunggah file tugas.' }, 401);
  }

  const formData = await c.req.formData().catch(() => null);
  const fileEntry = formData?.get('file');
  if (!fileEntry || typeof fileEntry === 'string') {
    return c.json({ error: 'File lampiran tidak ditemukan.' }, 400);
  }

  const file = fileEntry as File;
  const driver = getStorageDriver(c.env);
  const maxBytes = driver === 'r2' ? MAX_R2_UPLOAD_BYTES : MAX_D1_UPLOAD_BYTES;
  const mimeType = (file.type || 'application/octet-stream').toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return c.json(
      { error: 'Format file belum didukung. Gunakan PDF, gambar, teks, dokumen Office, atau ZIP.' },
      400
    );
  }

  if (file.size <= 0 || file.size > maxBytes) {
    const limitMb = driver === 'r2' ? '15 MB' : '1,5 MB';
    return c.json({ error: `Ukuran file maksimal ${limitMb} untuk mode penyimpanan saat ini.` }, 413);
  }

  const id = `f_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  const filename = sanitizeFilename(file.name);
  const createdAt = Date.now();
  const db = drizzle(c.env.DB, { schema });

  if (driver === 'r2' && c.env.FILES_BUCKET) {
    const r2Key = `${session.user.id}/${id}-${filename}`;
    await c.env.FILES_BUCKET.put(r2Key, file.stream(), {
      httpMetadata: {
        contentType: mimeType,
        contentDisposition: `inline; filename="${filename}"`
      }
    });

    await db.insert(schema.uploadedFiles).values({
      id,
      userId: session.user.id,
      filename,
      mimeType,
      sizeBytes: file.size,
      storageDriver: 'r2',
      r2Key,
      blobBase64: null,
      createdAt
    });
  } else {
    const buf = await file.arrayBuffer();
    const blobBase64 = arrayBufferToBase64(buf);
    await db.insert(schema.uploadedFiles).values({
      id,
      userId: session.user.id,
      filename,
      mimeType,
      sizeBytes: file.size,
      storageDriver: 'd1',
      r2Key: null,
      blobBase64,
      createdAt
    });
  }

  return c.json(
    {
      ok: true,
      file: {
        id,
        filename,
        mimeType,
        sizeBytes: file.size,
        storageDriver: driver,
        url: `/api/files/${id}`,
        createdAt
      }
    },
    201
  );
});

app.get('/api/files/:id', async (c) => {
  const session = await getSessionOrNull(c.env, c.req.raw);
  if (!session?.user) {
    return c.json({ error: 'Silakan masuk untuk membuka lampiran ini.' }, 401);
  }

  const fileId = c.req.param('id');
  const db = drizzle(c.env.DB, { schema });
  const rows = await db
    .select()
    .from(schema.uploadedFiles)
    .where(and(eq(schema.uploadedFiles.id, fileId), eq(schema.uploadedFiles.userId, session.user.id)))
    .limit(1);

  if (rows.length === 0) {
    return c.json({ error: 'File tidak ditemukan.' }, 404);
  }

  const meta = rows[0];
  const safeName = sanitizeFilename(meta.filename);
  const headers = new Headers({
    'Content-Type': meta.mimeType,
    'Content-Disposition': `inline; filename="${safeName}"`,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'private, max-age=3600'
  });

  if (meta.storageDriver === 'r2' && meta.r2Key && c.env.FILES_BUCKET) {
    const obj = await c.env.FILES_BUCKET.get(meta.r2Key);
    if (!obj) {
      return c.json({ error: 'Isi file tidak tersedia di penyimpanan.' }, 404);
    }
    headers.set('ETag', obj.httpEtag);
    return new Response(obj.body, { headers });
  }

  if (meta.blobBase64) {
    const bytes = base64ToUint8Array(meta.blobBase64);
    return new Response(bytes, { headers });
  }

  return c.json({ error: 'Data file tidak ditemukan.' }, 404);
});

app.delete('/api/files/:id', async (c) => {
  const session = await getSessionOrNull(c.env, c.req.raw);
  if (!session?.user) {
    return c.json({ error: 'Silakan masuk terlebih dahulu.' }, 401);
  }

  const fileId = c.req.param('id');
  const db = drizzle(c.env.DB, { schema });
  const rows = await db
    .select()
    .from(schema.uploadedFiles)
    .where(and(eq(schema.uploadedFiles.id, fileId), eq(schema.uploadedFiles.userId, session.user.id)))
    .limit(1);

  if (rows.length === 0) {
    return c.json({ error: 'File tidak ditemukan.' }, 404);
  }

  const meta = rows[0];
  if (meta.storageDriver === 'r2' && meta.r2Key && c.env.FILES_BUCKET) {
    await c.env.FILES_BUCKET.delete(meta.r2Key).catch(() => undefined);
  }

  await db
    .delete(schema.uploadedFiles)
    .where(and(eq(schema.uploadedFiles.id, fileId), eq(schema.uploadedFiles.userId, session.user.id)));

  return c.json({ ok: true, id: fileId });
});

// ------------------------------------------------------------
// Contact / Feedback Form (D1: feedback_messages)
// ------------------------------------------------------------
app.post('/api/contact', async (c) => {
  let body: {
    topic?: string;
    name?: string;
    email?: string;
    message?: string;
    'cf-turnstile-response'?: string;
    turnstileToken?: string;
  };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Format pesan tidak valid.' }, 400);
  }

  if (c.env.TURNSTILE_SECRET?.trim()) {
    const token =
      c.req.header('x-turnstile-token') ||
      body['cf-turnstile-response'] ||
      body.turnstileToken ||
      null;
    const verify = await verifyTurnstileToken({
      secret: c.env.TURNSTILE_SECRET.trim(),
      token,
      remoteIp: c.req.header('CF-Connecting-IP'),
      expectedAction: 'contact',
      allowedHostnames: getAllowedTurnstileHostnames(c.env, c.req.url)
    });
    if (!verify.ok) {
      logEvent('warn', 'turnstile_contact_rejected', { reason: verify.reason });
      return c.json({ error: verify.reason || 'Verifikasi keamanan gagal.' }, 403);
    }
  }

  const topic = body.topic === 'bug' || body.topic === 'kampus' ? body.topic : 'fitur';
  const senderName = (body.name || '').trim().slice(0, 100);
  const senderEmail = (body.email || '').trim().slice(0, 160);
  const message = (body.message || '').trim().slice(0, 2500);

  if (!senderName || !senderEmail || !senderEmail.includes('@') || message.length < 5) {
    return c.json(
      { error: 'Mohon lengkapi nama, email valid, dan isi pesan (minimal 5 karakter).' },
      400
    );
  }

  const session = await getSessionOrNull(c.env, c.req.raw).catch(() => null);
  const id = `msg_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;

  const db = drizzle(c.env.DB, { schema });
  await db.insert(schema.feedbackMessages).values({
    id,
    topic,
    senderName,
    senderEmail,
    message,
    userId: session?.user?.id || null,
    createdAt: Date.now()
  });

  logEvent('info', 'feedback_received', { id, topic });
  return c.json({ ok: true, id }, 201);
});

// ------------------------------------------------------------
// Static Assets / SPA Fallback
// ------------------------------------------------------------
app.all('*', (c) => {
  return c.env.ASSETS.fetch(c.req.raw);
});

export default app;
