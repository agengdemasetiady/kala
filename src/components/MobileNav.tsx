import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LogIn, Search, Settings } from 'lucide-react';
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
  onOpenSettings: () => void;
  onOpenAuth: () => void;
  onBrandClick: () => void;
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
  onOpenSettings,
  onOpenAuth,
  onBrandClick
}: Omit<MobileNavProps, 'pendingTaskCount' | 'unpaidPeopleCount'>) {
  const reduceMotion = useReducedMotion();
  const isSquareAvatar = profile.dicebear?.shape === 'square';

  return (
    <header
      className="sticky top-0 z-30 border-b backdrop-blur-xl lg:hidden"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
        borderColor: 'var(--border)'
      }}
    >
      <div className="flex h-[50px] items-center justify-between gap-2 px-4">
        {/* Left: Consistent Kala Logo + Optically Centered Uncut Subview Label */}
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (activeView === 'home') onBrandClick();
              else onNavigate('home');
            }}
            aria-label={activeView === 'home' ? 'Kala' : 'Kembali ke Beranda Kala'}
            className="inline-flex shrink-0 items-center transition-transform active:scale-95"
          >
            <KalaLogo variant="navbar" theme={resolvedTheme} height={19} />
          </button>

          <AnimatePresence mode="popLayout" initial={false}>
            {activeView !== 'home' && (
              <motion.div
                key={activeView}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, filter: 'blur(2px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -5, filter: 'blur(2px)' }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex shrink-0 translate-y-[2.5px] items-center gap-1.5"
              >
                <span
                  aria-hidden="true"
                  className="text-[13px] leading-none font-medium select-none"
                  style={{ color: 'var(--control)' }}
                >
                  /
                </span>
                <span
                  className="text-[13.5px] leading-none font-semibold tracking-[-0.015em] whitespace-nowrap"
                  style={{ color: 'var(--ink)' }}
                >
                  {VIEW_TITLES[activeView]}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Compact 4-item Action Cluster (Search, Theme, Settings, Profile/Masuk) */}
        <div className="flex shrink-0 items-center gap-0.5">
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
            aria-label="Pengaturan"
            className="t-btn t-btn-ghost t-btn-sm !h-8 !w-8 !p-0"
          >
            <Settings className="h-4 w-4" />
          </button>

          {profile.isLoggedIn ? (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label="Profil akun"
              className={`ml-1 inline-flex aspect-square shrink-0 items-center justify-center transition-transform active:scale-95 ${
                isSquareAvatar ? 'rounded-[8px]' : 'rounded-full'
              }`}
            >
              <CharacterAvatar
                dicebear={profile.dicebear}
                name={profile.name}
                size={29}
                className="ring-1 ring-[var(--border)]"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              aria-label="Masuk akun"
              className="t-btn t-btn-primary t-btn-sm ml-1 !h-7.5 !px-2.5 !text-[11.5px]"
            >
              <LogIn className="h-3 w-3" />
              <span>Masuk</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

/**
 * iPhone-inspired Translucent Floating Bottom Capsule Dock.
 * Positioned closer to the bottom safe edge so it feels grounded and never steals screen height.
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
      {/* Subtle compact bottom fade mask */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-12"
        style={{
          background:
            'linear-gradient(to top, color-mix(in srgb, var(--bg-canvas) 82%, transparent) 0%, transparent 100%)'
        }}
      />

      <nav
        aria-label="Navigasi utama ponsel"
        className="relative mx-auto max-w-[396px] px-3"
        style={{
          paddingBottom: 'max(0.35rem, calc(env(safe-area-inset-bottom, 0px) + 0.2rem))'
        }}
      >
        <div
          className="ios-glass-dock pointer-events-auto grid grid-cols-5 items-center gap-0.5 rounded-[24px] border p-1 backdrop-blur-2xl"
          style={{
            backgroundColor: isDark ? 'rgba(18, 18, 22, 0.84)' : 'rgba(255, 255, 255, 0.88)',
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
                className="relative flex h-[45px] flex-col items-center justify-center gap-0.5 rounded-[19px] px-1 text-[10px] transition-transform duration-100 active:scale-95"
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
                        : { type: 'spring', duration: 0.42, bounce: 0.15 }
                    }
                    className="absolute inset-0 -z-10 rounded-[19px] border"
                    style={{
                      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.09)' : 'var(--bg-subtle)',
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'var(--border)'
                    }}
                  />
                )}

                <span
                  className="relative flex items-center justify-center"
                  style={{ color: active ? 'var(--accent)' : 'var(--ink-muted)' }}
                >
                  <AnimatedNavIcon kind={tab.kind} active={active} className="h-[17px] w-[17px]" />
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span
                      className="num absolute -top-1.5 -right-2.5 inline-flex h-[14px] min-w-[14px] items-center justify-center rounded-full px-1 text-[9px] font-bold"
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
