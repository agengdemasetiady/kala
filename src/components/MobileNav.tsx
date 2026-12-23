import { Plus, Search, Settings } from 'lucide-react';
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
  onOpenNewTask: () => void;
  onOpenSettings: () => void;
  onOpenAvatarStudio: () => void;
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
  onOpenNewTask,
  onOpenSettings,
  onOpenAvatarStudio
}: Omit<MobileNavProps, 'pendingTaskCount' | 'unpaidPeopleCount'>) {
  return (
    <header
      className="pt-safe sticky top-0 z-30 border-b lg:hidden"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border)'
      }}
    >
      <div className="flex h-[54px] items-center justify-between gap-2 px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenAvatarStudio}
            aria-label="Kustomisasi avatar"
            className="shrink-0 transition-transform active:scale-95"
          >
            <CharacterAvatar
              dicebear={profile.dicebear}
              name={profile.name}
              size={32}
              className="ring-1 ring-[var(--border)]"
            />
          </button>

          {activeView === 'home' ? (
            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-label="Kala - Beranda"
              className="inline-flex items-center overflow-visible"
            >
              <KalaLogo
                playIntroOnce
                theme={resolvedTheme}
                height={25}
              />
            </button>
          ) : (
            <div className="flex min-w-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label="Kala - Kembali ke Beranda"
                className="inline-flex shrink-0 items-center overflow-visible"
              >
                <KalaLogo
                  variant="navbar"
                  iconOnly
                  theme={resolvedTheme}
                  height={23}
                />
              </button>
              <span className="truncate text-[17px] font-semibold tracking-[-0.015em]">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="Cari tugas atau perintah"
            className="t-btn t-btn-ghost t-btn-sm !h-8.5 !w-8.5 !p-0"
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
            aria-label="Pengaturan & KRS"
            className="t-btn t-btn-ghost t-btn-sm !h-8.5 !w-8.5 !p-0"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenNewTask}
            aria-label="Tambah tugas baru"
            className="t-btn t-btn-primary t-btn-sm ml-0.5 !h-8 !px-2.5"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tugas</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav({
  activeView,
  onNavigate,
  pendingTaskCount,
  unpaidPeopleCount
}: Pick<MobileNavProps, 'activeView' | 'onNavigate' | 'pendingTaskCount' | 'unpaidPeopleCount'>) {
  const tabs: Array<{
    id: ViewId;
    label: string;
    kind: 'home' | 'tasks' | 'notes' | 'calendar' | 'patungan';
    badge?: number;
  }> = [
    { id: 'home', label: 'Ringkasan', kind: 'home' },
    { id: 'tasks', label: 'Tugas', kind: 'tasks', badge: pendingTaskCount },
    { id: 'notes', label: 'Catatan', kind: 'notes' },
    { id: 'calendar', label: 'Kalender', kind: 'calendar' },
    { id: 'patungan', label: 'Patungan', kind: 'patungan', badge: unpaidPeopleCount }
  ];

  return (
    <nav
      aria-label="Navigasi bawah ponsel"
      className="pb-safe fixed right-0 bottom-0 left-0 z-30 border-t lg:hidden"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border)'
      }}
    >
      <div className="grid h-[58px] grid-cols-5 px-1">
        {tabs.map((tab) => {
          const active = activeView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onNavigate(tab.id)}
              aria-current={active ? 'page' : undefined}
              className="relative flex flex-col items-center justify-center gap-0.5 rounded-lg text-[11px] transition-transform duration-100 active:scale-95"
              style={{
                color: active ? 'var(--accent)' : 'var(--ink-muted)',
                fontWeight: active ? 600 : 400
              }}
            >
              <span className="relative">
                <AnimatedNavIcon kind={tab.kind} active={active} className="h-[18px] w-[18px]" />
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className="num absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold"
                    style={{
                      backgroundColor: 'var(--accent)',
                      color: '#FFFFFF'
                    }}
                  >
                    {tab.badge}
                  </span>
                )}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
