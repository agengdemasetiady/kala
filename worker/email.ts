import type { AppEnv } from './env';

interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
}

export function isEmailDeliveryConfigured(env: AppEnv): boolean {
  return Boolean(env.RESEND_API_KEY && env.RESEND_API_KEY.trim().length > 10);
}

export async function sendTransactionalEmail(env: AppEnv, opts: SendEmailOptions): Promise<void> {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('Layanan pengiriman email (RESEND_API_KEY) belum diaktifkan di server.');
  }

  const fromAddress = env.RESEND_FROM_EMAIL?.trim() || 'Kala <onboarding@resend.dev>';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      from: fromAddress,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html
    })
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => 'Resend error');
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'resend_delivery_failed',
        status: res.status,
        detail: errText.slice(0, 240)
      })
    );
    throw new Error('Gagal mengirim email melalui Resend. Pastikan domain pengirim sudah terverifikasi.');
  }
}

export function buildPasswordResetHtml(name: string, resetUrl: string): string {
  const safeName = name.replace(/[<>&"]/g, '');
  return `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:480px;margin:0 auto;padding:28px 24px;background:#0b0b0e;color:#f4f4f5;border-radius:16px;border:1px solid #232329">
    <div style="font-size:18px;font-weight:700;letter-spacing:-0.01em;margin-bottom:12px">Kala - Ruang Kerja Mahasiswa</div>
    <p style="font-size:14px;line-height:1.6;color:#d4d4d8;margin:0 0 16px">Halo ${safeName || 'Mahasiswa'},</p>
    <p style="font-size:14px;line-height:1.6;color:#a1a1aa;margin:0 0 22px">
      Kami menerima permintaan untuk mengatur ulang kata sandi akun Kala kamu. Klik tombol di bawah untuk membuat kata sandi baru (berlaku selama 1 jam):
    </p>
    <a href="${resetUrl}" style="display:inline-block;padding:11px 20px;background:#f4f4f5;color:#070708;font-size:13.5px;font-weight:600;text-decoration:none;border-radius:999px">
      Atur Ulang Kata Sandi
    </a>
    <p style="font-size:12px;line-height:1.5;color:#71717a;margin:22px 0 0">
      Jika kamu tidak merasa meminta pengaturan ulang kata sandi, abaikan saja email ini.
    </p>
  </div>`;
}

export function buildVerifyEmailHtml(name: string, verifyUrl: string): string {
  const safeName = name.replace(/[<>&"]/g, '');
  return `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:480px;margin:0 auto;padding:28px 24px;background:#0b0b0e;color:#f4f4f5;border-radius:16px;border:1px solid #232329">
    <div style="font-size:18px;font-weight:700;letter-spacing:-0.01em;margin-bottom:12px">Verifikasi Email Akun Kala</div>
    <p style="font-size:14px;line-height:1.6;color:#d4d4d8;margin:0 0 16px">Halo ${safeName || 'Mahasiswa'},</p>
    <p style="font-size:14px;line-height:1.6;color:#a1a1aa;margin:0 0 22px">
      Klik tombol di bawah ini untuk memverifikasi alamat email akun Kala kamu:
    </p>
    <a href="${verifyUrl}" style="display:inline-block;padding:11px 20px;background:#818cf8;color:#070708;font-size:13.5px;font-weight:600;text-decoration:none;border-radius:999px">
      Verifikasi Email Saya
    </a>
  </div>`;
}
