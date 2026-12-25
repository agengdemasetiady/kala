import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  GraduationCap,
  KeyRound,
  LogOut,
  Mail,
  Play,
  UserCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { KalaLogo } from './kala/KalaLogo';
import { ResponsiveSheet } from './ResponsiveSheet';
import { TurnstileSlot } from './TurnstileSlot';
import { DiceBearAvatar } from './UserProfileCard';
import {
  requestPasswordResetEmail,
  resetPasswordWithToken,
  signInEmail,
  signOutAccount,
  signUpEmail,
  type AuthUser,
  type BackendConfig
} from '../lib/api';
import { DEFAULT_DICEBEAR_CONFIG } from '../lib/dicebear';
import type { UserProfile } from '../types';

export type AuthModalTab = 'login' | 'register' | 'forgot' | 'reset';

interface AuthModalProps {
  open: boolean;
  initialTab?: AuthModalTab;
  resetToken?: string | null;
  onClearResetToken?: () => void;
  onClose: () => void;
  profile: UserProfile;
  resolvedTheme: 'light' | 'dark';
  backendConfig: BackendConfig | null;
  onAuthSuccess: (user: AuthUser, patch?: Partial<UserProfile>, isNewAccount?: boolean) => void;
  onTryDemo: () => void;
  onSignOut: () => void;
  onOpenAvatarStudio: () => void;
  onNavigateLanding?: () => void;
}

export function AuthModal({
  open,
  initialTab = 'login',
  resetToken = null,
  onClearResetToken,
  onClose,
  profile,
  resolvedTheme,
  backendConfig,
  onAuthSuccess,
  onTryDemo,
  onSignOut,
  onOpenAvatarStudio,
  onNavigateLanding
}: AuthModalProps) {
  const reduceMotion = useReducedMotion();
  const [tab, setTab] = useState<AuthModalTab>(resetToken ? 'reset' : initialTab);

  // Independent Login vs Register vs Forgot vs Reset states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regMajor, setRegMajor] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');

  const [loadingMode, setLoadingMode] = useState<'none' | 'form' | 'google' | 'done'>('none');
  const [errorMessage, setErrorMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const turnstileRequired = Boolean(backendConfig?.turnstileSiteKey);
  const authReady = backendConfig ? backendConfig.authConfigured : true;
  const emailReady = Boolean(backendConfig?.emailDeliveryConfigured);

  useEffect(() => {
    if (!open) return;
    setTab(resetToken ? 'reset' : initialTab);
    setLoginEmail('');
    setLoginPassword('');
    setRegName('');
    setRegMajor('');
    setRegEmail('');
    setRegPassword('');
    setForgotEmail('');
    setForgotSent(false);
    setNewResetPassword('');
    setConfirmResetPassword('');
    setErrorMessage('');
    setLoadingMode('none');
    setTurnstileToken('');
  }, [open, initialTab, resetToken]);

  const switchTab = (nextTab: AuthModalTab) => {
    if (nextTab === tab) return;
    setTab(nextTab);
    setLoginPassword('');
    setRegPassword('');
    setNewResetPassword('');
    setConfirmResetPassword('');
    setForgotSent(false);
    setErrorMessage('');
    setTurnstileToken('');
    setTurnstileResetKey((k) => k + 1);
  };

  // Preserve user's customized avatar as-is so it never unexpectedly mutates on login/signup!
  const stableAvatarConfig = profile.dicebear || DEFAULT_DICEBEAR_CONFIG;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingMode !== 'none') return;
    setErrorMessage('');

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      setErrorMessage('Mohon isi email dan kata sandi.');
      return;
    }

    if (turnstileRequired && !turnstileToken) {
      setErrorMessage('Selesaikan verifikasi keamanan terlebih dahulu.');
      return;
    }

    setLoadingMode('form');
    const result = await signInEmail({
      email: cleanEmail,
      password: loginPassword,
      turnstileToken: turnstileToken || undefined
    });

    setTurnstileResetKey((k) => k + 1);

    if (!result.ok) {
      setLoadingMode('none');
      setErrorMessage(result.error);
      return;
    }

    setLoadingMode('done');
    window.setTimeout(() => {
      onAuthSuccess(
        result.user,
        {
          name: result.user.name,
          email: result.user.email
        },
        false
      );
      toast.success(`Selamat datang kembali, ${result.user.name}!`, {
        id: 'kala-auth-toast'
      });
      setLoadingMode('none');
      onClose();
    }, 280);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingMode !== 'none') return;
    setErrorMessage('');

    const cleanName = regName.trim();
    const cleanEmail = regEmail.trim().toLowerCase();

    if (!cleanName) {
      setErrorMessage('Mohon isi nama lengkapmu.');
      return;
    }
    if (!cleanEmail || !regPassword) {
      setErrorMessage('Mohon isi email dan kata sandi.');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMessage('Kata sandi minimal 6 karakter.');
      return;
    }
    if (turnstileRequired && !turnstileToken) {
      setErrorMessage('Selesaikan verifikasi keamanan terlebih dahulu.');
      return;
    }

    setLoadingMode('form');
    const result = await signUpEmail({
      name: cleanName,
      email: cleanEmail,
      password: regPassword,
      turnstileToken: turnstileToken || undefined
    });

    setTurnstileResetKey((k) => k + 1);

    if (!result.ok) {
      setLoadingMode('none');
      setErrorMessage(result.error);
      return;
    }

    setLoadingMode('done');
    window.setTimeout(() => {
      onAuthSuccess(
        result.user,
        {
          name: result.user.name,
          email: result.user.email,
          major: regMajor.trim() || 'Mahasiswa',
          dicebear: stableAvatarConfig
        },
        true
      );
      toast.success(`Akun berhasil dibuat, ${result.user.name}!`, {
        id: 'kala-auth-toast',
        description: 'Ruang kerja barumu siap digunakan.'
      });
      setLoadingMode('none');
      onClose();
    }, 280);
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingMode !== 'none') return;
    setErrorMessage('');

    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMessage('Masukkan alamat email akunmu.');
      return;
    }
    if (turnstileRequired && !turnstileToken) {
      setErrorMessage('Selesaikan verifikasi keamanan terlebih dahulu.');
      return;
    }

    setLoadingMode('form');
    const result = await requestPasswordResetEmail({
      email: cleanEmail,
      turnstileToken: turnstileToken || undefined
    });
    setTurnstileResetKey((k) => k + 1);
    setLoadingMode('none');

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    setForgotSent(true);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingMode !== 'none' || !resetToken) return;
    setErrorMessage('');

    if (newResetPassword.length < 6) {
      setErrorMessage('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newResetPassword !== confirmResetPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak sama.');
      return;
    }

    setLoadingMode('form');
    const result = await resetPasswordWithToken({
      token: resetToken,
      newPassword: newResetPassword
    });
    setLoadingMode('none');

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    onClearResetToken?.();
    toast.success('Kata sandi berhasil diperbarui!', {
      id: 'kala-auth-toast',
      description: 'Silakan masuk menggunakan kata sandi barumu.'
    });
    switchTab('login');
  };

  const handleGoogleOAuth = () => {
    if (!backendConfig?.googleOAuthEnabled) return;
    setLoadingMode('google');
    window.location.href = '/api/auth/sign-in/social?provider=google';
  };

  const handleLogout = async () => {
    await signOutAccount();
    onSignOut();
    toast('Berhasil keluar dari akun', {
      id: 'kala-auth-toast'
    });
    onClose();
  };

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title={
        profile.isLoggedIn
          ? 'Profil Akun Kala'
          : tab === 'forgot'
            ? 'Atur Ulang Kata Sandi'
            : tab === 'reset'
              ? 'Buat Kata Sandi Baru'
              : 'Masuk ke Ruang Kerja Kala'
      }
      subtitle={
        profile.isLoggedIn
          ? 'Kelola identitas profil, karakter avatar, atau keluar dari sesi akun.'
          : tab === 'forgot'
            ? 'Kami akan mengirimkan tautan pemulihan kata sandi ke emailmu.'
            : tab === 'reset'
              ? 'Masukkan kata sandi baru untuk akun Kala kamu.'
              : 'Masuk untuk menyimpan tugas, mengunggah lampiran, dan sinkron di semua perangkat.'
      }
      desktopVariant="modal"
    >
      {profile.isLoggedIn ? (
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
          className="space-y-4"
        >
          <div
            className="flex items-center justify-between gap-3.5 rounded-2xl border p-4"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border)'
            }}
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAvatarStudio();
                }}
                title="Ubah avatar karakter"
                className="shrink-0 transition-transform hover:scale-105 active:scale-95"
              >
                <DiceBearAvatar
                  config={stableAvatarConfig}
                  size={56}
                  alt={profile.name}
                  className="ring-2 ring-[var(--border)]"
                />
              </button>

              <div className="min-w-0">
                {/* Clean name display without redundant green security shield badge */}
                <div className="truncate text-[16px] font-semibold">{profile.name}</div>
                <div className="mt-0.5 truncate text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                  {profile.email || 'Akun mahasiswa'}
                </div>
                <div className="mt-0.5 truncate text-[12px]" style={{ color: 'var(--ink-faint)' }}>
                  {profile.major}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAvatarStudio();
                }}
                className="t-btn t-btn-secondary t-btn-sm"
              >
                Kustomisasi Avatar
              </button>

              {onNavigateLanding && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNavigateLanding();
                  }}
                  className="t-btn t-btn-ghost t-btn-sm lg:hidden"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Info Web</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="t-btn t-btn-ghost t-btn-sm"
              style={{ color: 'var(--urgent)' }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </motion.div>
      ) : tab === 'forgot' ? (
        <div className="space-y-4">
          {forgotSent ? (
            <div
              className="space-y-3 rounded-2xl border p-5 text-center"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
            >
              <span
                className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full"
                style={{ backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}
              >
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div className="text-[15.5px] font-semibold">Cek Kotak Masuk Emailmu</div>
              <p className="text-[13px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                Jika email <strong>{forgotEmail}</strong> terdaftar di Kala, tautan untuk membuat kata sandi baru sudah dikirimkan (berlaku 1 jam).
              </p>
              <button
                type="button"
                onClick={() => switchTab('login')}
                className="t-btn t-btn-secondary t-btn-sm mt-2"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Masuk</span>
              </button>
            </div>
          ) : (
            <form noValidate onSubmit={handleForgotSubmit} className="space-y-3.5">
              {!emailReady && (
                <div
                  className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[12px]"
                  style={{
                    backgroundColor: 'var(--warn-soft)',
                    borderColor: 'transparent',
                    color: 'var(--warn)'
                  }}
                >
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    Pengiriman email Resend akan aktif otomatis setelah secret{' '}
                    <code className="font-mono-code">RESEND_API_KEY</code> dan domain ditambahkan di server.
                  </span>
                </div>
              )}

              <div>
                <label htmlFor="forgot-email" className="mb-1 block text-[12.5px] font-medium">
                  Email akun terdaftar
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                    style={{ color: 'var(--ink-faint)' }}
                  />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="nama@kampus.ac.id"
                    className="t-input !h-9.5 w-full !pl-8.5 !text-[13.5px]"
                  />
                </div>
              </div>

              {errorMessage && (
                <div
                  className="flex items-start gap-2 rounded-xl border px-3 py-2 text-[12.5px]"
                  style={{
                    backgroundColor: 'var(--urgent-soft)',
                    borderColor: 'transparent',
                    color: 'var(--urgent)'
                  }}
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <TurnstileSlot
                siteKey={backendConfig?.turnstileSiteKey}
                action="reset"
                theme={resolvedTheme}
                resetKey={turnstileResetKey}
                onToken={setTurnstileToken}
              />

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => switchTab('login')}
                  className="t-btn t-btn-ghost t-btn-sm"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Kembali</span>
                </button>

                <button
                  type="submit"
                  disabled={loadingMode !== 'none'}
                  className="t-btn t-btn-primary t-btn-sm !px-4"
                >
                  <span>{loadingMode === 'form' ? 'Mengirim...' : 'Kirim Tautan Reset'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          )}
        </div>
      ) : tab === 'reset' ? (
        <form noValidate onSubmit={handleResetPasswordSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="new-reset-pass" className="mb-1 block text-[12.5px] font-medium">
              Kata sandi baru
            </label>
            <div className="relative">
              <KeyRound
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--ink-faint)' }}
              />
              <input
                id="new-reset-pass"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={newResetPassword}
                onChange={(e) => setNewResetPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="t-input !h-9.5 w-full !pl-8.5 !text-[13.5px]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="confirm-reset-pass" className="mb-1 block text-[12.5px] font-medium">
              Ulangi kata sandi baru
            </label>
            <div className="relative">
              <KeyRound
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--ink-faint)' }}
              />
              <input
                id="confirm-reset-pass"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmResetPassword}
                onChange={(e) => setConfirmResetPassword(e.target.value)}
                placeholder="Ketik ulang kata sandi baru"
                className="t-input !h-9.5 w-full !pl-8.5 !text-[13.5px]"
              />
            </div>
          </div>

          {errorMessage && (
            <div
              className="flex items-start gap-2 rounded-xl border px-3 py-2 text-[12.5px]"
              style={{
                backgroundColor: 'var(--urgent-soft)',
                borderColor: 'transparent',
                color: 'var(--urgent)'
              }}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClearResetToken?.();
                switchTab('login');
              }}
              className="t-btn t-btn-ghost t-btn-sm"
            >
              Batal
            </button>

            <button
              type="submit"
              disabled={loadingMode !== 'none'}
              className="t-btn t-btn-primary t-btn-sm !px-4"
            >
              <span>{loadingMode === 'form' ? 'Menyimpan...' : 'Simpan Kata Sandi'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div
            className="relative flex items-center justify-between overflow-hidden rounded-2xl border px-4 py-3"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border)'
            }}
          >
            <div>
              <KalaLogo variant="intro" theme={resolvedTheme} height={30} />
              <p className="mt-1 text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                Ruang belajar, jadwal, &amp; patungan mahasiswa
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAvatarStudio();
              }}
              title="Kustomisasi karakter avatar"
              className="shrink-0 transition-transform hover:scale-105 active:scale-95"
            >
              <DiceBearAvatar
                config={stableAvatarConfig}
                size={46}
                alt="Karakter avatar"
                className="ring-2 ring-[var(--border)]"
              />
            </button>
          </div>

          {!authReady && (
            <div
              className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[12px]"
              style={{
                backgroundColor: 'var(--warn-soft)',
                borderColor: 'transparent',
                color: 'var(--warn)'
              }}
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Server autentikasi belum aktif di pratinjau lokal ini. Gunakan{' '}
                <strong>Coba Mode Demo</strong> di bawah untuk mencoba ruang kerja.
              </span>
            </div>
          )}

          {/* Sliding Tab Switcher: Masuk / Daftar Akun */}
          <div
            className="relative grid grid-cols-2 rounded-xl border p-1"
            style={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
          >
            {(['login', 'register'] as const).map((item) => {
              const active = tab === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => switchTab(item)}
                  className="relative z-10 rounded-[8px] py-1.5 text-[13px] font-medium transition-colors"
                  style={{ color: active ? 'var(--ink)' : 'var(--ink-muted)' }}
                >
                  {active && (
                    <motion.span
                      layoutId="kala-auth-pill"
                      transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                      className="absolute inset-0 -z-10 rounded-[8px] border"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border)'
                      }}
                    />
                  )}
                  {item === 'login' ? 'Masuk' : 'Daftar Akun'}
                </button>
              );
            })}
          </div>

          {backendConfig?.googleOAuthEnabled && (
            <>
              <button
                type="button"
                onClick={handleGoogleOAuth}
                disabled={loadingMode !== 'none'}
                className="hover-border flex h-10 w-full items-center justify-center gap-2.5 rounded-xl border text-[13.5px] font-medium transition-all active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border)',
                  color: 'var(--ink)'
                }}
              >
                <GraduationCap className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                <span>Lanjutkan dengan Google</span>
              </button>

              <div className="flex items-center gap-3 text-[11.5px]" style={{ color: 'var(--ink-faint)' }}>
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--rule)' }} />
                <span>atau gunakan email</span>
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--rule)' }} />
              </div>
            </>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {tab === 'login' ? (
              <motion.form
                key="form-login"
                noValidate
                onSubmit={handleLoginSubmit}
                autoComplete="on"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
                className="space-y-3"
              >
                <div>
                  <label htmlFor="login-email" className="mb-1 block text-[12.5px] font-medium">
                    Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                      style={{ color: 'var(--ink-faint)' }}
                    />
                    <input
                      id="login-email"
                      name="login-email"
                      type="email"
                      autoComplete="username"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="nama@kampus.ac.id"
                      className="t-input !h-9.5 w-full !pl-8.5 !text-[13.5px]"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label htmlFor="login-pass" className="text-[12.5px] font-medium">
                      Kata sandi
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(loginEmail);
                        switchTab('forgot');
                      }}
                      className="text-[12px] font-medium hover:underline"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      Lupa kata sandi?
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                      style={{ color: 'var(--ink-faint)' }}
                    />
                    <input
                      id="login-pass"
                      name="login-password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className="t-input !h-9.5 w-full !pl-8.5 !text-[13.5px]"
                    />
                  </div>
                </div>

                {errorMessage && (
                  <div
                    className="flex items-start gap-2 rounded-xl border px-3 py-2 text-[12.5px]"
                    style={{
                      backgroundColor: 'var(--urgent-soft)',
                      borderColor: 'transparent',
                      color: 'var(--urgent)'
                    }}
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <TurnstileSlot
                  siteKey={backendConfig?.turnstileSiteKey}
                  action="login"
                  theme={resolvedTheme}
                  resetKey={turnstileResetKey}
                  onToken={setTurnstileToken}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onTryDemo();
                    }}
                    className="t-btn t-btn-ghost t-btn-sm"
                  >
                    <Play className="h-3 w-3" />
                    <span>Coba Mode Demo</span>
                  </button>

                  <button
                    type="submit"
                    disabled={loadingMode !== 'none'}
                    className="t-btn t-btn-primary t-btn-sm !px-4"
                  >
                    {loadingMode === 'form' ? (
                      <motion.span
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                        className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent"
                      />
                    ) : loadingMode === 'done' ? (
                      <UserCheck className="h-3.5 w-3.5" />
                    ) : (
                      <>
                        <span>Masuk Ruang Kerja</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </motion.form>
            ) : (
              <motion.form
                key="form-register"
                noValidate
                onSubmit={handleRegisterSubmit}
                autoComplete="off"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-name" className="mb-1 block text-[12.5px] font-medium">
                      Nama lengkap
                    </label>
                    <input
                      id="reg-name"
                      name="register-fullname"
                      type="text"
                      autoComplete="off"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Nama lengkapmu"
                      className="t-input !h-9.5 w-full !text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-major" className="mb-1 block text-[12.5px] font-medium">
                      Jurusan / Semester
                    </label>
                    <input
                      id="reg-major"
                      name="register-major"
                      type="text"
                      autoComplete="off"
                      value={regMajor}
                      onChange={(e) => setRegMajor(e.target.value)}
                      placeholder="Mis. Informatika - Sem 1"
                      className="t-input !h-9.5 w-full !text-[13.5px]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-email" className="mb-1 block text-[12.5px] font-medium">
                    Email kampus / pribadi
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                      style={{ color: 'var(--ink-faint)' }}
                    />
                    <input
                      id="reg-email"
                      name="register-email"
                      type="email"
                      autoComplete="off"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="nama@kampus.ac.id"
                      className="t-input !h-9.5 w-full !pl-8.5 !text-[13.5px]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-pass" className="mb-1 block text-[12.5px] font-medium">
                    Buat kata sandi
                  </label>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                      style={{ color: 'var(--ink-faint)' }}
                    />
                    <input
                      id="reg-pass"
                      name="register-new-password"
                      type="password"
                      autoComplete="new-password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      className="t-input !h-9.5 w-full !pl-8.5 !text-[13.5px]"
                    />
                  </div>
                </div>

                {errorMessage && (
                  <div
                    className="flex items-start gap-2 rounded-xl border px-3 py-2 text-[12.5px]"
                    style={{
                      backgroundColor: 'var(--urgent-soft)',
                      borderColor: 'transparent',
                      color: 'var(--urgent)'
                    }}
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <TurnstileSlot
                  siteKey={backendConfig?.turnstileSiteKey}
                  action="signup"
                  theme={resolvedTheme}
                  resetKey={turnstileResetKey}
                  onToken={setTurnstileToken}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onTryDemo();
                    }}
                    className="t-btn t-btn-ghost t-btn-sm"
                  >
                    <Play className="h-3 w-3" />
                    <span>Coba Mode Demo</span>
                  </button>

                  <button
                    type="submit"
                    disabled={loadingMode !== 'none'}
                    className="t-btn t-btn-primary t-btn-sm !px-4"
                  >
                    {loadingMode === 'form' ? (
                      <motion.span
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                        className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent"
                      />
                    ) : loadingMode === 'done' ? (
                      <UserCheck className="h-3.5 w-3.5" />
                    ) : (
                      <>
                        <span>Buat Akun</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      )}
    </ResponsiveSheet>
  );
}
