import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  GraduationCap,
  KeyRound,
  LogOut,
  Mail,
  Play,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { KalaLogo } from './kala/KalaLogo';
import { ResponsiveSheet } from './ResponsiveSheet';
import { TurnstileSlot } from './TurnstileSlot';
import { DiceBearAvatar } from './UserProfileCard';
import {
  signInEmail,
  signOutAccount,
  signUpEmail,
  type AuthUser,
  type BackendConfig
} from '../lib/api';
import { DEFAULT_DICEBEAR_CONFIG } from '../lib/dicebear';
import type { UserProfile } from '../types';

interface AuthModalProps {
  open: boolean;
  initialTab?: 'login' | 'register';
  onClose: () => void;
  profile: UserProfile;
  resolvedTheme: 'light' | 'dark';
  backendConfig: BackendConfig | null;
  onAuthSuccess: (user: AuthUser, patch?: Partial<UserProfile>, isNewAccount?: boolean) => void;
  onTryDemo: () => void;
  onSignOut: () => void;
  onOpenAvatarStudio: () => void;
}

export function AuthModal({
  open,
  initialTab = 'login',
  onClose,
  profile,
  resolvedTheme,
  backendConfig,
  onAuthSuccess,
  onTryDemo,
  onSignOut,
  onOpenAvatarStudio
}: AuthModalProps) {
  const reduceMotion = useReducedMotion();
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);

  // Completely independent Login vs Register form states (never prefilled, passwords never shared)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regName, setRegName] = useState('');
  const [regMajor, setRegMajor] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [loadingMode, setLoadingMode] = useState<'none' | 'form' | 'google' | 'done'>('none');
  const [errorMessage, setErrorMessage] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const turnstileRequired = Boolean(backendConfig?.turnstileSiteKey);
  const authReady = backendConfig ? backendConfig.authConfigured : true;

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    // Always start completely empty when opening the auth modal
    setLoginEmail('');
    setLoginPassword('');
    setRegName('');
    setRegMajor('');
    setRegEmail('');
    setRegPassword('');
    setErrorMessage('');
    setLoadingMode('none');
    setTurnstileToken('');
  }, [open, initialTab]);

  const switchTab = (nextTab: 'login' | 'register') => {
    if (nextTab === tab) return;
    setTab(nextTab);
    // Strictly clear passwords & errors whenever switching between Masuk and Daftar Akun
    setLoginPassword('');
    setRegPassword('');
    setErrorMessage('');
    setTurnstileToken('');
    setTurnstileResetKey((k) => k + 1);
  };

  const previewSeed =
    tab === 'register'
      ? regName.trim() || regEmail.split('@')[0] || 'Mahasiswa'
      : loginEmail.split('@')[0] || 'Kala';

  const previewAvatarConfig = {
    ...(profile.dicebear || DEFAULT_DICEBEAR_CONFIG),
    seed: previewSeed
  };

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
    }, 320);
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
          dicebear: previewAvatarConfig
        },
        true
      );
      toast.success(`Akun berhasil dibuat, ${result.user.name}!`, {
        id: 'kala-auth-toast',
        description: 'Ruang kerjamu kini tersimpan otomatis.'
      });
      setLoadingMode('none');
      onClose();
    }, 320);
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
      title={profile.isLoggedIn ? 'Profil Akun Kala' : 'Masuk ke Ruang Kerja Kala'}
      subtitle={
        profile.isLoggedIn
          ? 'Data tugas, catatan, jadwal, dan lampiranmu tersimpan aman di akun ini.'
          : 'Masuk untuk menyimpan tugas, mengunggah file lampiran, dan sinkron lintas perangkat.'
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
                  config={profile.dicebear || DEFAULT_DICEBEAR_CONFIG}
                  size={56}
                  alt={profile.name}
                  className="ring-2 ring-[var(--accent)]"
                />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[16px] font-semibold">{profile.name}</span>
                  <span className="t-pill t-pill-ok">
                    <ShieldCheck className="h-3 w-3" />
                    <span>Aktif</span>
                  </span>
                </div>
                <div className="mt-0.5 truncate text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                  {profile.email || 'Akun mahasiswa aktif'}
                </div>
                <div className="mt-0.5 truncate text-[12px]" style={{ color: 'var(--ink-faint)' }}>
                  {profile.major}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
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
              <KalaLogo variant="intro" theme={resolvedTheme} height={32} />
              <p className="mt-1 text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                Ruang belajar, jadwal, &amp; patungan mahasiswa
              </p>
            </div>

            <motion.div
              key={previewAvatarConfig.seed}
              initial={reduceMotion ? false : { scale: 0.92, opacity: 0.7 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.18 }}
              className="shrink-0"
            >
              <DiceBearAvatar
                config={previewAvatarConfig}
                size={46}
                alt="Pratinjau karakter"
                className="ring-2 ring-[var(--border)]"
              />
            </motion.div>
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
                  <label htmlFor="login-pass" className="mb-1 block text-[12.5px] font-medium">
                    Kata sandi
                  </label>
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
