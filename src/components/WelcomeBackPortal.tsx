import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  Compass,
  FileText,
  LogOut,
  SlidersHorizontal,
  Users
} from 'lucide-react';
import { CharacterAvatar } from './CharacterAvatar';
import { KalaLogo } from './kala/KalaLogo';
import { getGreetingWord } from '../lib/format';
import type { UserProfile, ViewId } from '../types';

interface WelcomeBackPortalProps {
  profile: UserProfile;
  resolvedTheme: 'light' | 'dark';
  pendingTaskCount: number;
  urgentTaskCount: number;
  todayClassCount: number;
  onEnterWorkspace: (targetView?: ViewId) => void;
  onOpenAvatarStudio: () => void;
  onOpenLandingInfo: () => void;
  onSignOut: () => void;
}

/**
 * Centered Interactive Launchpad for Returning Logged-In Users.
 * Shown when an authenticated user reopens the app/browser after closing it,
 * skipping the public marketing landing page unless they explicitly sign out.
 */
export function WelcomeBackPortal({
  profile,
  resolvedTheme,
  pendingTaskCount,
  urgentTaskCount,
  todayClassCount,
  onEnterWorkspace,
  onOpenAvatarStudio,
  onOpenLandingInfo,
  onSignOut
}: WelcomeBackPortalProps) {
  const reduceMotion = useReducedMotion();
  const firstName = profile.name.trim().split(/\s+/)[0] || 'Mahasiswa';
  const greeting = getGreetingWord();
  const isSquareAvatar = profile.dicebear?.shape === 'square';

  const quickModules: Array<{
    view: ViewId;
    label: string;
    meta: string;
    icon: React.ReactNode;
  }> = [
    {
      view: 'tasks',
      label: 'Tugas',
      meta: pendingTaskCount > 0 ? `${pendingTaskCount} aktif` : 'Kosong',
      icon: <CheckSquare className="h-4 w-4" />
    },
    {
      view: 'notes',
      label: 'Catatan',
      meta: 'Editor blok',
      icon: <FileText className="h-4 w-4" />
    },
    {
      view: 'calendar',
      label: 'Kalender',
      meta: todayClassCount > 0 ? `${todayClassCount} kelas hari ini` : 'Jadwal & bulan',
      icon: <Calendar className="h-4 w-4" />
    },
    {
      view: 'patungan',
      label: 'Patungan',
      meta: 'Iuran & cicilan',
      icon: <Users className="h-4 w-4" />
    }
  ];

  return (
    <div
      className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 py-10"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--ink)' }}
    >
      {/* Subtle radial ambient glow behind centered portal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl"
        style={{ backgroundColor: 'var(--accent-soft)' }}
      />

      <motion.div
        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
        className="relative z-10 w-full max-w-[460px]"
      >
        <div
          className="t-sheet flex flex-col items-center p-6 text-center sm:p-8"
          style={{ boxShadow: 'var(--shadow-sheet)' }}
        >
          <KalaLogo variant="intro" theme={resolvedTheme} height={30} />

          {/* Centered User Character Avatar */}
          <motion.button
            type="button"
            onClick={onOpenAvatarStudio}
            whileHover={reduceMotion ? undefined : { scale: 1.05 }}
            whileTap={reduceMotion ? undefined : { scale: 0.96 }}
            title="Ubah karakter avatar"
            className={`group relative mt-6 inline-flex aspect-square shrink-0 items-center justify-center ring-2 ring-[var(--border)] transition-shadow hover:ring-[var(--accent)] ${
              isSquareAvatar ? 'rounded-[22px]' : 'rounded-full'
            }`}
          >
            <CharacterAvatar
              dicebear={profile.dicebear}
              name={profile.name}
              size={76}
            />
            <span
              className="absolute -right-1 -bottom-1 inline-flex h-6 w-6 items-center justify-center rounded-full border shadow-sm"
              style={{
                backgroundColor: 'var(--bg-elevated)',
                borderColor: 'var(--border)',
                color: 'var(--ink-muted)'
              }}
            >
              <SlidersHorizontal className="h-3 w-3" />
            </span>
          </motion.button>

          <h1 className="font-serif-editorial mt-4 text-[28px] leading-[1.15] tracking-[-0.015em] sm:text-[34px]">
            {greeting}, {firstName}.
          </h1>

          <p className="mt-1 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
            {profile.major || 'Ruang Kerja Mahasiswa'}
          </p>

          {/* Contextual Summary Pill */}
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5">
            {urgentTaskCount > 0 ? (
              <span className="t-pill t-pill-urgent num">
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                <span>{urgentTaskCount} tenggat dekat</span>
              </span>
            ) : pendingTaskCount > 0 ? (
              <span className="t-pill t-pill-accent num">
                <span>{pendingTaskCount} tugas aktif</span>
              </span>
            ) : (
              <span className="t-pill t-pill-neutral">
                <span>Ruang kerja siap digunakan</span>
              </span>
            )}

            {todayClassCount > 0 && (
              <span className="t-pill t-pill-neutral num">
                <span>{todayClassCount} kelas hari ini</span>
              </span>
            )}
          </div>

          {/* Primary Animated Enter CTA */}
          <button
            type="button"
            onClick={() => onEnterWorkspace('home')}
            className="t-btn t-btn-primary mt-6 !h-11 w-full !text-[14.5px]"
          >
            <span>Buka Ruang Kerja</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {/* Quick Jump Grid - Strictly Left-Aligned Titles & Subtitles */}
          <div className="mt-4 grid w-full grid-cols-2 gap-2 text-left">
            {quickModules.map((m) => (
              <button
                key={m.view}
                type="button"
                onClick={() => onEnterWorkspace(m.view)}
                className="hover-border flex w-full items-center justify-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border)'
                }}
              >
                <span
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
                >
                  {m.icon}
                </span>
                <div className="min-w-0 flex-1 text-left">
                  <div className="truncate text-left text-[13px] font-semibold">{m.label}</div>
                  <div className="truncate text-left text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    {m.meta}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Subtle Footer Actions */}
          <div
            className="mt-6 flex w-full items-center justify-between border-t pt-4 text-[12px]"
            style={{ borderColor: 'var(--rule)', color: 'var(--ink-muted)' }}
          >
            <button
              type="button"
              onClick={onOpenLandingInfo}
              className="inline-flex items-center gap-1.5 font-medium hover:underline"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Info &amp; Panduan</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 font-medium hover:underline"
              style={{ color: 'var(--urgent)' }}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
