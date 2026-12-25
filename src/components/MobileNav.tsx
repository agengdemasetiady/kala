import { motion, useReducedMotion } from 'motion/react';
import { Compass, LogIn, Plus, Search, Settings } from 'lucide-react';
import { AnimatedNavIcon } from './AnimatedNavIcon';
import { CharacterAvatar } from './CharacterAvatar';
import { KalaLogo } from './kala/KalaLogo';
import { ThemeCustomizerPopover } from './ThemeCustomizerPopover';
import type { AccentPresetId, DarkPresetId, LightPresetId } from '../hooks/useTheme';
import type { ThemeMode, UserProfile, ViewId } from '../types';

interface MobileNavProps {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  pendingTaskCount: number;
  unpaidPeopleCount: number;
  profile: UserProfile;
  isDemoMode?: boolean;
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  lightPreset: LightPresetId;
  darkPreset: DarkPresetId;
  accentPreset: AccentPresetId;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeLightPreset: (preset: LightPresetId) => void;
  onChangeDarkPreset: (preset: DarkPresetId) => void;
  onChangeAccentPreset: (accent: AccentPresetId) => void;
  onOpenPalette: () => void;
  onOpenNewTask: () => void;
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onNavigateLanding: () => void;
}

const VIEW_TITLES: Record<ViewId, string> = {
  home: 'Kala',
  tasks: 'Tugas',
  notes: 'Catatan',
  calendar: 'Kalender',
  patungan: 'Patungan'
};

export function MobileTopBar({
  activeView,
  onNavigate,
  profile,
  isDemoMode = false,
  themeMode,
  resolvedTheme,
  lightPreset,
  darkPreset,
  accentPreset,
  onChangeThemeMode,
  onChangeLightPreset,
  onChangeDarkPreset,
  onChangeAccentPreset,
  onOpenPalette,
  onOpenNewTask,
  onOpenSettings,
  onOpenAuth,
  onNavigateLanding
}: Omit<MobileNavProps, 'pendingTaskCount' | 'unpaidPeopleCount'>) {
  const isDark = resolvedTheme === 'dark';

  return (
    <header
      className="pt-safe sticky top-0 z-30 border-b backdrop-blur-xl lg:hidden"
      style={{
        backgroundColor: isDark ? 'rgba(7, 7, 8, 0.84)' : 'rgba(250, 249, 246, 0.86)',
        borderColor: 'var(--border)'
      }}
    >
      <div className="flex h-[52px] items-center justify-between gap-2 px-3.5">
        {/* Left: Brand + Active View Title */}
        <div className="flex min-w-0 items-center gap-2">
          {activeView === 'home' ? (
            <button
              type="button"
              onClick={onNavigateLanding}
              aria-label="Kala - Halaman Utama"
              className="inline-flex items-center overflow-visible transition-transform active:scale-95"
            >
              <KalaLogo playIntroOnce theme={resolvedTheme} height={24} />
            </button>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label="Kala - Kembali ke Ringkasan"
                className="inline-flex shrink-0 items-center overflow-visible transition-transform active:scale-95"
              >
                <KalaLogo variant="navbar" iconOnly theme={resolvedTheme} height={22} />
              </button>
              <span className="truncate text-[16.5px] font-semibold tracking-[-0.015em]">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          )}

          {isDemoMode && !profile.isLoggedIn && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="t-pill t-pill-warn !h-5 !px-1.5 !text-[10.5px]"
              title="Mode Demo tidak menyimpan perubahan permanen. Masuk untuk menyimpan."
            >
              Demo
            </button>
          )}
        </div>

        {/* Right: Clean Compact Action Cluster */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onNavigateLanding}
            aria-label="Halaman Web Utama"
            title="Lihat halaman web Kala"
            className="t-btn t-btn-ghost t-btn-sm !h-8 !w-8 !p-0"
          >
            <Compass className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Cari tugas atau perintah"
            className="t-btn t-btn-ghost t-btn-sm !h-8 !w-8 !p-0"
          >
            <Search className="h-4 w-4" />
          </button>

          <ThemeCustomizerPopover
            mode={themeMode}
            resolvedTheme={resolvedTheme}
            lightPreset={lightPreset}
            darkPreset={darkPreset}
            accentPreset={accentPreset}
            onChangeMode={onChangeThemeMode}
            onChangeLightPreset={onChangeLightPreset}
            onChangeDarkPreset={onChangeDarkPreset}
            onChangeAccentPreset={onChangeAccentPreset}
            align="right"
          />

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Pengaturan & Notifikasi"
            className="t-btn t-btn-ghost t-btn-sm !h-8 !w-8 !p-0"
          >
            <Settings className="h-4 w-4" />
          </button>

          {profile.isLoggedIn ? (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label="Profil akun"
              className="ml-0.5 shrink-0 rounded-full transition-transform active:scale-95"
            >
              <CharacterAvatar
                dicebear={profile.dicebear}
                name={profile.name}
                size={28}
                className="ring-1 ring-[var(--accent)]"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label="Masuk akun"
              className="t-btn t-btn-secondary t-btn-sm ml-0.5 !h-7.5 !px-2.5 !text-[12px]"
            >
              <LogIn className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              <span>Masuk</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNewTask}
            aria-label="Tambah tugas baru"
            className="t-btn t-btn-primary t-btn-sm ml-0.5 !h-7.5 !w-7.5 !p-0 sm:!w-auto sm:!px-2.5"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Tugas</span>
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * iPhone-inspired Translucent Floating Bottom Capsule Dock.
 * Floats cleanly above the home indicator with backdrop vibrancy, spring active pill,
 * and subtle scroll gradient mask underneath so content glides behind it.
 */
export function MobileBottomNav({
  activeView,
  onNavigate,
  pendingTaskCount,
  unpaidPeopleCount,
  resolvedTheme = 'dark'
}: Pick<MobileNavProps, 'activeView' | 'onNavigate' | 'pendingTaskCount' | 'unpaidPeopleCount'> & {
  resolvedTheme?: 'light' | 'dark';
}) {
  const reduceMotion = useReducedMotion();
  const isDark = resolvedTheme === 'dark';

  const tabs: Array<{
    id: ViewId;
    label: string;
    kind: 'home' | 'tasks' | 'notes' | 'calendar' | 'patungan';
    badge?: number;
  }> = [
    { id: 'home', label: 'Beranda', kind: 'home' },
    { id: 'tasks', label: 'Tugas', kind: 'tasks', badge: pendingTaskCount },
    { id: 'notes', label: 'Catatan', kind: 'notes' },
    { id: 'calendar', label: 'Kalender', kind: 'calendar' },
    { id: 'patungan', label: 'Patungan', kind: 'patungan', badge: unpaidPeopleCount }
  ];

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 lg:hidden">
      {/* Soft scroll fade mask underneath floating capsule */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20"
        style={{
          background: isDark
            ? 'linear-gradient(to top, rgba(7, 7, 8, 0.92) 10%, rgba(7, 7, 8, 0) 100%)'
            : 'linear-gradient(to top, rgba(250, 249, 246, 0.92) 10%, rgba(250, 249, 246, 0) 100%)'
        }}
      />

      <nav
        aria-label="Navigasi utama ponsel"
        className="relative mx-auto max-w-[404px] px-3.5"
        style={{
          paddingBottom: 'max(0.65rem, calc(env(safe-area-inset-bottom, 0px) + 0.35rem))'
        }}
      >
        <div
          className="ios-glass-dock pointer-events-auto grid grid-cols-5 items-center gap-0.5 rounded-[26px] border p-1.5 backdrop-blur-2xl"
          style={{
            backgroundColor: isDark ? 'rgba(18, 18, 22, 0.82)' : 'rgba(255, 255, 255, 0.86)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.11)' : 'rgba(24, 25, 23, 0.1)',
            boxShadow: 'var(--shadow-dock)'
          }}
        >
          {tabs.map((tab) => {
            const active = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={active ? 'page' : undefined}
                className="relative flex h-[48px] flex-col items-center justify-center gap-0.5 rounded-[20px] px-1 text-[10.5px] transition-transform duration-100 active:scale-95"
                style={{
                  color: active ? 'var(--ink)' : 'var(--ink-muted)',
                  fontWeight: active ? 600 : 500
                }}
              >
                {active && (
                  <motion.span
                    layoutId="kala-ios-dock-pill"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', duration: 0.34, bounce: 0.14 }
                    }
                    className="absolute inset-0 -z-10 rounded-[20px] border"
                    style={{
                      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.09)' : 'var(--bg-subtle)',
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.09)' : 'var(--border)'
                    }}
                  />
                )}

                <span
                  className="relative flex items-center justify-center"
                  style={{ color: active ? 'var(--accent)' : 'var(--ink-muted)' }}
                >
                  <AnimatedNavIcon kind={tab.kind} active={active} className="h-[18px] w-[18px]" />
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span
                      className="num absolute -top-1.5 -right-3 inline-flex h-[15px] min-w-[15px] items-center justify-center rounded-full px-1 text-[9.5px] font-bold"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: isDark ? '#070708' : '#FFFFFF'
                      }}
                    >
                      {tab.badge > 9 ? '9+' : tab.badge}
                    </span>
                  )}
                </span>
                <span className="max-w-full truncate leading-none tracking-[-0.01em]">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
