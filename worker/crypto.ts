const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;
const DERIVED_KEY_BITS = 256;

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function derivePbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations
    },
    keyMaterial,
    DERIVED_KEY_BITS
  );

  return new Uint8Array(bits);
}

/**
 * Fast Web Crypto PBKDF2-HMAC-SHA256 password hashing designed for
 * Cloudflare Workers Free Plan CPU limits (runs in native C++ Web Crypto).
 * Stored format: `pbkdf2$<iterations>$<saltHex>$<hashHex>`
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(salt);
  const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

export async function verifyPassword(data: { hash: string; password: string }): Promise<boolean> {
  const parts = data.hash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') {
    return false;
  }

  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations < 10_000 || iterations > 500_000) {
    return false;
  }

  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  if (!salt || !expected) {
    return false;
  }

  const actual = await derivePbkdf2(data.password, salt, iterations);
  return timingSafeEqualBytes(actual, expected);
}

export interface TurnstileVerifyParams {
  secret: string;
  token: string | null | undefined;
  remoteIp?: string | null;
  expectedAction: string;
  allowedHostnames: string[];
}

export interface TurnstileVerifyResult {
  ok: boolean;
  reason?: string;
}

interface SiteverifyResponse {
  success?: boolean;
  action?: string;
  hostname?: string;
  'error-codes'?: string[];
}

/**
 * Canonical server-side Cloudflare Turnstile siteverify check.
 * Fails closed on missing/invalid token, timeout, upstream error,
 * action mismatch, or unapproved frontend hostname.
 */
export async function verifyTurnstileToken({
  secret,
  token,
  remoteIp,
  expectedAction,
  allowedHostnames
}: TurnstileVerifyParams): Promise<TurnstileVerifyResult> {
  if (typeof token !== 'string' || token.trim().length === 0 || token.length > 2048) {
    return { ok: false, reason: 'Verifikasi keamanan wajib diselesaikan terlebih dahulu.' };
  }

  if (allowedHostnames.length === 0) {
    return { ok: false, reason: 'Konfigurasi hostname Turnstile server belum lengkap.' };
  }

  const body = new URLSearchParams({
    secret,
    response: token.trim()
  });
  if (remoteIp && remoteIp.trim().length > 0) {
    body.set('remoteip', remoteIp.trim());
  }

  let result: SiteverifyResponse;
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: AbortSignal.timeout(10_000),
      body
    });
    if (!res.ok) {
      return { ok: false, reason: 'Layanan verifikasi keamanan sedang sibuk. Coba lagi.' };
    }
    result = (await res.json()) as SiteverifyResponse;
  } catch {
    return { ok: false, reason: 'Gagal menghubungi verifikasi keamanan. Coba beberapa saat lagi.' };
  }

  const approvedSet = new Set(allowedHostnames.map((h) => h.trim().toLowerCase()).filter(Boolean));
  const responseHostname = (result.hostname || '').trim().toLowerCase();

  if (!result.success) {
    return { ok: false, reason: 'Token keamanan tidak valid atau sudah kedaluwarsa. Muat ulang verifikasi.' };
  }

  if (result.action && result.action !== expectedAction) {
    return { ok: false, reason: 'Aksi verifikasi keamanan tidak sesuai.' };
  }

  if (!approvedSet.has(responseHostname)) {
    return { ok: false, reason: 'Domain verifikasi keamanan tidak diizinkan.' };
  }

  return { ok: true };
}
