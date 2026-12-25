import type { WorkspaceState } from '../types';

export interface BackendConfig {
  ok: boolean;
  storageDriver: 'r2' | 'd1';
  maxUploadBytes: number;
  turnstileSiteKey: string | null;
  googleOAuthEnabled: boolean;
  authConfigured: boolean;
  emailDeliveryConfigured?: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  emailVerified?: boolean;
  image?: string | null;
}

export interface AuthSessionResponse {
  user: AuthUser;
  session: {
    id: string;
    expiresAt: string;
  };
}

export interface UploadedFileMeta {
  id: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storageDriver: 'r2' | 'd1';
  url: string;
  createdAt: number;
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string; message?: string };
    return data.error || data.message || fallback;
  } catch {
    return fallback;
  }
}

export async function fetchBackendConfig(): Promise<BackendConfig | null> {
  try {
    const res = await fetch('/api/config', {
      method: 'GET',
      credentials: 'include'
    });
    if (!res.ok) return null;
    const data = (await res.json()) as BackendConfig;
    if (!data || typeof data.ok !== 'boolean') return null;
    return data;
  } catch {
    return null;
  }
}

export async function fetchSession(): Promise<AuthSessionResponse | null> {
  try {
    const res = await fetch('/api/auth/get-session', {
      method: 'GET',
      credentials: 'include'
    });
    if (!res.ok) return null;
    const data = (await res.json()) as AuthSessionResponse | null;
    if (!data?.user?.id) return null;
    return data;
  } catch {
    return null;
  }
}

export async function signUpEmail(payload: {
  name: string;
  email: string;
  password: string;
  turnstileToken?: string;
}): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (payload.turnstileToken) {
      headers['x-turnstile-token'] = payload.turnstileToken;
    }
    const res = await fetch('/api/auth/sign-up/email', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        password: payload.password,
        'cf-turnstile-response': payload.turnstileToken || undefined
      })
    });
    if (!res.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(res, 'Pendaftaran gagal. Cek kembali email dan kata sandi.')
      };
    }
    const data = (await res.json()) as { user?: AuthUser };
    if (!data?.user?.id) {
      return { ok: false, error: 'Respons pendaftaran tidak lengkap.' };
    }
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, error: 'Tidak dapat terhubung ke server Kala. Coba lagi nanti.' };
  }
}

export async function signInEmail(payload: {
  email: string;
  password: string;
  turnstileToken?: string;
}): Promise<{ ok: true; user: AuthUser } | { ok: false; error: string }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (payload.turnstileToken) {
      headers['x-turnstile-token'] = payload.turnstileToken;
    }
    const res = await fetch('/api/auth/sign-in/email', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        email: payload.email,
        password: payload.password,
        'cf-turnstile-response': payload.turnstileToken || undefined
      })
    });
    if (!res.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(res, 'Email atau kata sandi tidak cocok.')
      };
    }
    const data = (await res.json()) as { user?: AuthUser };
    if (!data?.user?.id) {
      return { ok: false, error: 'Respons login tidak lengkap.' };
    }
    return { ok: true, user: data.user };
  } catch {
    return { ok: false, error: 'Tidak dapat terhubung ke server Kala. Coba lagi nanti.' };
  }
}

export async function signOutAccount(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/sign-out', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function requestPasswordResetEmail(payload: {
  email: string;
  turnstileToken?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (payload.turnstileToken) {
      headers['x-turnstile-token'] = payload.turnstileToken;
    }
    const res = await fetch('/api/auth/request-password-reset', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        email: payload.email,
        redirectTo: `${window.location.origin}/`,
        'cf-turnstile-response': payload.turnstileToken || undefined
      })
    });
    if (!res.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(res, 'Gagal mengirim tautan reset kata sandi.')
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Tidak dapat terhubung ke server Kala.' };
  }
}

export async function resetPasswordWithToken(payload: {
  token: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/auth/reset-password', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: payload.token,
        newPassword: payload.newPassword
      })
    });
    if (!res.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(
          res,
          'Token reset kata sandi tidak valid atau sudah kedaluwarsa.'
        )
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Tidak dapat terhubung ke server Kala.' };
  }
}

export async function sendVerificationEmailRequest(
  email: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/auth/send-verification-email', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        callbackURL: `${window.location.origin}/#ruang-kerja`
      })
    });
    if (!res.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(res, 'Gagal mengirim email verifikasi.')
      };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Tidak dapat terhubung ke server Kala.' };
  }
}

export async function pullCloudWorkspace(): Promise<{
  snapshot: WorkspaceState | null;
  version: number;
  updatedAt: number | null;
} | null> {
  try {
    const res = await fetch('/api/workspace', {
      method: 'GET',
      credentials: 'include'
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      snapshot: WorkspaceState | null;
      version: number;
      updatedAt: number | null;
    };
  } catch {
    return null;
  }
}

export async function pushCloudWorkspace(state: WorkspaceState): Promise<{
  ok: boolean;
  version?: number;
  updatedAt?: number;
}> {
  try {
    const res = await fetch('/api/workspace', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state })
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as { ok: boolean; version?: number; updatedAt?: number };
  } catch {
    return { ok: false };
  }
}

export async function uploadTaskFile(
  file: File
): Promise<{ ok: true; file: UploadedFileMeta } | { ok: false; error: string }> {
  try {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/files/upload', {
      method: 'POST',
      credentials: 'include',
      body: form
    });
    if (!res.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(res, 'Gagal mengunggah file lampiran.')
      };
    }
    const data = (await res.json()) as { file: UploadedFileMeta };
    return { ok: true, file: data.file };
  } catch {
    return { ok: false, error: 'Koneksi gagal saat mengunggah file.' };
  }
}

export async function deleteTaskFile(fileId: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      credentials: 'include'
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function sendContactMessage(payload: {
  topic: 'fitur' | 'bug' | 'kampus';
  name: string;
  email: string;
  message: string;
  turnstileToken?: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (payload.turnstileToken) {
      headers['x-turnstile-token'] = payload.turnstileToken;
    }
    const res = await fetch('/api/contact', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: JSON.stringify({
        topic: payload.topic,
        name: payload.name,
        email: payload.email,
        message: payload.message,
        'cf-turnstile-response': payload.turnstileToken || undefined
      })
    });
    if (!res.ok) {
      return {
        ok: false,
        error: await parseErrorMessage(res, 'Gagal mengirim pesan. Coba lagi.')
      };
    }
    const data = (await res.json()) as { id: string };
    return { ok: true, id: data.id };
  } catch {
    return { ok: false, error: 'Tidak dapat terhubung ke server Kala.' };
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
