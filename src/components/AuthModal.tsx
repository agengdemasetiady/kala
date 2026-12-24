import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  GraduationCap,
  KeyRound,
  LogOut,
  Mail,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { KalaLogo } from './kala/KalaLogo';
import { ResponsiveSheet } from './ResponsiveSheet';
import { TurnstileSlot } from './TurnstileSlot';
import { DiceBearAvatar } from './UserProfileCard';
import { DEFAULT_DICEBEAR_CONFIG } from '../lib/dicebear';
import type { UserProfile } from '../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  resolvedTheme: 'light' | 'dark';
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onOpenAvatarStudio: () => void;
}

export function AuthModal({
  open,
  onClose,
  profile,
  resolvedTheme,
  onUpdateProfile,
  onOpenAvatarStudio
}: AuthModalProps) {
  const reduceMotion = useReducedMotion();
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [major, setMajor] = useState('');
  const [nim, setNim] = useState('');
  const [loadingMode, setLoadingMode] = useState<'none' | 'form' | 'google' | 'done'>('none');

  useEffect(() => {
    if (!open) return;
    setEmail(profile.email || 'ravi.chen@mahasiswa.ac.id');
    setFullName(profile.name || 'Ravi Chen');
    setMajor(profile.major || 'Informatika · Semester 1');
    setNim(profile.nim || '260104102');
    setPassword('');
    setLoadingMode('none');
  }, [open, profile]);

  const previewAvatarConfig = {
    ...(profile.dicebear || DEFAULT_DICEBEAR_CONFIG),
    seed: (tab === 'register' ? fullName : email.split('@')[0]) || profile.name || 'Kala'
  };

  const finishSignIn = (nextPatch: Partial<UserProfile>, label: string) => {
    setLoadingMode('done');
    window.setTimeout(() => {
      onUpdateProfile({
        ...nextPatch,
        isLoggedIn: true
      });
      toast.success(`Selamat datang di Kala, ${nextPatch.name || profile.name}!`, {
        description: label
      });
      setLoadingMode('none');
      onClose();
    }, 520);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingMode !== 'none') return;
    setLoadingMode('form');

    const derivedName =
      tab === 'register' && fullName.trim()
        ? fullName.trim()
        : profile.name && profile.name !== 'Mahasiswa Baru'
          ? profile.name
          : email
              .split('@')[0]
              .replace(/[._-]+/g, ' ')
              .replace(/\b\w/g, (s) => s.toUpperCase()) || 'Mahasiswa';

    window.setTimeout(() => {
      finishSignIn(
        {
          name: derivedName,
          email: email.trim() || 'mahasiswa@kampus.ac.id',
          major: major.trim() || profile.major,
          nim: nim.trim() || profile.nim,
          dicebear:
            tab === 'register'
              ? previewAvatarConfig
              : profile.dicebear || DEFAULT_DICEBEAR_CONFIG
        },
        tab === 'register' ? 'Akun mahasiswa berhasil dibuat & tersambung.' : 'Sesi ruang kerja tersambung.'
      );
    }, 480);
  };

  const handleGoogleCampus = () => {
    if (loadingMode !== 'none') return;
    setLoadingMode('google');
    window.setTimeout(() => {
      finishSignIn(
        {
          name: profile.name || 'Ravi Chen',
          email: profile.email || 'ravi.chen@kampus.ac.id',
          nim: profile.nim || '260104102'
        },
        'Masuk cepat via SSO Google Kampus.'
      );
    }, 540);
  };

  const handleLogout = () => {
    onUpdateProfile({ isLoggedIn: false });
    toast('Keluar dari sesi akun', {
      description: 'Data tugas & catatan tetap tersimpan aman di perangkat ini.'
    });
    onClose();
  };

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title={profile.isLoggedIn ? 'Akun Mahasiswa Kala' : 'Masuk ke Ruang Kerja Kala'}
      subtitle={
        profile.isLoggedIn
          ? 'Profil akademik aktif dan tersimpan otomatis di perangkatmu.'
          : 'Simpan identitas akademikmu dan sinkronkan ruang kerja lintas sesi.'
      }
      desktopVariant="modal"
    >
      {profile.isLoggedIn ? (
        <motion.div
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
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
                  {profile.email || 'mahasiswa@kampus.ac.id'}
                </div>
                <div className="mt-0.5 truncate text-[12px]" style={{ color: 'var(--ink-faint)' }}>
                  {profile.major} {profile.nim ? `· NIM ${profile.nim}` : ''}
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
          {/* Animated Kala v5 Book-Unfold Hero Banner */}
          <div
            className="relative flex items-center justify-between overflow-hidden rounded-2xl border px-4 py-3.5"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border)'
            }}
          >
            <div>
              <KalaLogo variant="intro" theme={resolvedTheme} height={34} />
              <p className="mt-1.5 text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                Ruang belajar, tugas, &amp; patungan mahasiswa
              </p>
            </div>

            <motion.div
              key={previewAvatarConfig.seed}
              initial={reduceMotion ? false : { scale: 0.9, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
              className="shrink-0"
            >
              <DiceBearAvatar
                config={previewAvatarConfig}
                size={48}
                alt="Pratinjau karakter"
                className="ring-2 ring-[var(--border)]"
              />
            </motion.div>
          </div>

          {/* Animated Sliding Pill Switcher: Masuk / Daftar */}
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
                  onClick={() => setTab(item)}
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
                  {item === 'login' ? 'Masuk' : 'Daftar Mahasiswa'}
                </button>
              );
            })}
          </div>

          {/* 1-Click SSO Google Kampus Button */}
          <button
            type="button"
            onClick={handleGoogleCampus}
            disabled={loadingMode !== 'none'}
            className="hover-border flex h-10 w-full items-center justify-center gap-2.5 rounded-xl border text-[13.5px] font-medium transition-all active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border)',
              color: 'var(--ink)'
            }}
          >
            {loadingMode === 'google' ? (
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}
                className="h-4 w-4 rounded-full border-2 border-current border-t-transparent"
              />
            ) : loadingMode === 'done' ? (
              <Check className="h-4 w-4" style={{ color: 'var(--ok)' }} />
            ) : (
              <GraduationCap className="h-4 w-4" style={{ color: 'var(--accent)' }} />
            )}
            <span>
              {loadingMode === 'done'
                ? 'Berhasil tersambung!'
                : 'Lanjutkan dengan Akun Google Kampus'}
            </span>
          </button>

          <div className="flex items-center gap-3 text-[11.5px]" style={{ color: 'var(--ink-faint)' }}>
            <span className="h-px flex-1" style={{ backgroundColor: 'var(--rule)' }} />
            <span>atau gunakan email</span>
            <span className="h-px flex-1" style={{ backgroundColor: 'var(--rule)' }} />
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.form
              key={tab}
              onSubmit={handleFormSubmit}
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: tab === 'login' ? -10 : 10 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: tab === 'login' ? 10 : -10 }
              }
              transition={{ duration: 0.17, ease: [0.2, 0, 0, 1] }}
              className="space-y-3"
            >
              {tab === 'register' && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="auth-name" className="mb-1 block text-[12.5px] font-medium">
                      Nama lengkap
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ravi Chen"
                      className="t-input !h-9 w-full !text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-nim" className="mb-1 block text-[12.5px] font-medium">
                      NIM / Jurusan
                    </label>
                    <input
                      id="auth-nim"
                      type="text"
                      value={major}
                      onChange={(e) => setMajor(e.target.value)}
                      placeholder="Informatika · Sem 1"
                      className="t-input !h-9 w-full !text-[13.5px]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-[12.5px] font-medium">
                  Email kampus / pribadi
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                    style={{ color: 'var(--ink-faint)' }}
                  />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@mahasiswa.ac.id"
                    className="t-input !h-9 w-full !pl-8.5 !text-[13.5px]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-pass" className="mb-1 block text-[12.5px] font-medium">
                  Kata sandi
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                    style={{ color: 'var(--ink-faint)' }}
                  />
                  <input
                    id="auth-pass"
                    type="password"
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="t-input !h-9 w-full !pl-8.5 !text-[13.5px]"
                  />
                </div>
              </div>

              <TurnstileSlot theme={resolvedTheme} />

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="t-btn t-btn-ghost t-btn-sm"
                >
                  Mode Tamu (Lokal)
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
                      <span>{tab === 'login' ? 'Masuk Ruang Kerja' : 'Buat Akun'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </motion.form>
          </AnimatePresence>
        </div>
      )}
    </ResponsiveSheet>
  );
}
