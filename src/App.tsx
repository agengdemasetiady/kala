import { useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Bell, Cloud, CloudOff, Compass, LogIn, Settings, ShieldCheck } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { AuthModal } from './components/AuthModal';
import { CharacterAvatar } from './components/CharacterAvatar';
import { CommandPalette } from './components/CommandPalette';
import { FloatingFocusPod, useFocusSession } from './components/FocusTimer';
import { MobileBottomNav, MobileTopBar } from './components/MobileNav';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TaskInspector } from './components/TaskInspector';
import { ThemeCustomizerPopover } from './components/ThemeCustomizerPopover';
import { DiceBearCustomizerModal } from './components/UserProfileCard';
import { useTheme } from './hooks/useTheme';
import { useWorkspaceStore } from './hooks/useWorkspaceStore';
import {
  fetchBackendConfig,
  fetchSession,
  pullCloudWorkspace,
  pushCloudWorkspace,
  type AuthUser,
  type BackendConfig
} from './lib/api';
import { DEFAULT_DICEBEAR_CONFIG } from './lib/dicebear';
import { formatDueLabel, parseQuickTaskInput } from './lib/format';
import { playSubtleChime } from './lib/sound';
import { CalendarView } from './views/CalendarView';
import { HomeView } from './views/HomeView';
import { LandingSite, type PublicPageId } from './views/LandingSite';
import { NotesView } from './views/NotesView';
import { PatunganView } from './views/PatunganView';
import { TasksView } from './views/TasksView';
import type { ViewId } from './types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const PUBLIC_PAGES: PublicPageId[] = ['beranda', 'fitur', 'ekosistem', 'panduan', 'kontak'];

const PAGE_SEO_TITLES: Record<PublicPageId, string> = {
  beranda: 'Kala - Ruang Kerja Mahasiswa',
  fitur: 'Fitur Tugas, Catatan & Patungan - Kala',
  ekosistem: 'Ekosistem Cloud & Keamanan - Kala',
  panduan: 'Panduan & Pintasan Cepat - Kala',
  kontak: 'Kontak & Masukan Mahasiswa - Kala'
};

function parseRouteFromHash(): { mode: 'landing' | 'workspace'; page: PublicPageId } {
  if (typeof window === 'undefined') return { mode: 'landing', page: 'beranda' };
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (raw === 'app' || raw === 'workspace' || raw === 'ruang-kerja') {
    return { mode: 'workspace', page: 'beranda' };
  }
  if (PUBLIC_PAGES.includes(raw as PublicPageId)) {
    return { mode: 'landing', page: raw as PublicPageId };
  }
  // Default to the interactive multi-page front door so visitors see Beranda/Fitur/Panduan/Kontak + Right Login
  return { mode: 'landing', page: 'beranda' };
}

export function App() {
  const store = useWorkspaceStore();
  const {
    mode: themeMode,
    lightPreset,
    darkPreset,
    accentPreset,
    resolvedTheme,
    setMode: setThemeMode,
    setLightPreset,
    setDarkPreset,
    setAccentPreset,
    cycleTheme
  } = useTheme();
  const { session: focusSession, setSession: setFocusSession, startFocusOnTask } = useFocusSession(
    store.state.notifPrefs.sound
  );

  const initialRoute = parseRouteFromHash();
  const [surfaceMode, setSurfaceMode] = useState<'landing' | 'workspace'>(initialRoute.mode);
  const [publicPage, setPublicPage] = useState<PublicPageId>(initialRoute.page);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(
    store.state.notes[0]?.id || null
  );

  // Cloud backend status & hybrid sync state
  const [backendConfig, setBackendConfig] = useState<BackendConfig | null>(null);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const skipNextPushRef = useRef(false);
  const cloudReadyRef = useRef(false);

  // Overlays
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [avatarStudioOpen, setAvatarStudioOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [presetTaskDate, setPresetTaskDate] = useState<string | undefined>(undefined);
  const [openPatunganCreateSignal, setOpenPatunganCreateSignal] = useState(false);

  // Hydrate runtime config & existing Better Auth session from Cloudflare Worker
  useEffect(() => {
    let active = true;
    (async () => {
      const [cfg, session] = await Promise.all([fetchBackendConfig(), fetchSession()]);
      if (!active) return;
      if (cfg) setBackendConfig(cfg);

      if (session?.user) {
        const cloud = await pullCloudWorkspace();
        if (!active) return;

        if (cloud?.snapshot) {
          skipNextPushRef.current = true;
          store.replaceWorkspaceState({
            ...cloud.snapshot,
            profile: {
              ...cloud.snapshot.profile,
              name: session.user.name || cloud.snapshot.profile.name,
              email: session.user.email,
              isLoggedIn: true
            }
          });
          setSyncStatus('synced');
        } else {
          store.updateProfile({
            name: session.user.name,
            email: session.user.email,
            isLoggedIn: true
          });
          setSyncStatus('syncing');
          const res = await pushCloudWorkspace({
            ...store.state,
            profile: {
              ...store.state.profile,
              name: session.user.name,
              email: session.user.email,
              isLoggedIn: true
            }
          });
          if (active) setSyncStatus(res.ok ? 'synced' : 'error');
        }
        cloudReadyRef.current = true;
      } else {
        cloudReadyRef.current = false;
        setSyncStatus('local');
        if (store.state.profile.isLoggedIn) {
          store.updateProfile({ isLoggedIn: false });
        }
      }
    })();
    return () => {
      active = false;
    };
    // Run once on initial boot
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced auto-sync to Cloudflare D1 whenever workspace state changes while authenticated
  useEffect(() => {
    if (!store.state.profile.isLoggedIn || !cloudReadyRef.current) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    setSyncStatus('syncing');
    const timer = window.setTimeout(async () => {
      const res = await pushCloudWorkspace(store.state);
      setSyncStatus(res.ok ? 'synced' : 'error');
    }, 650);

    return () => window.clearTimeout(timer);
  }, [store.state]);

  const enterWorkspace = useCallback((targetView?: ViewId) => {
    if (targetView) {
      setActiveView(targetView);
    }
    setSurfaceMode('workspace');
    window.history.pushState(null, '', '#ruang-kerja');
    window.scrollTo({ top: 0 });
  }, []);

  const handleAuthSuccess = useCallback(
    async (user: AuthUser, patch?: Partial<typeof store.state.profile>, isNewAccount = false) => {
      if (!isNewAccount) {
        const cloud = await pullCloudWorkspace();
        if (cloud?.snapshot) {
          skipNextPushRef.current = true;
          cloudReadyRef.current = true;
          store.replaceWorkspaceState({
            ...cloud.snapshot,
            profile: {
              ...cloud.snapshot.profile,
              ...patch,
              name: user.name || cloud.snapshot.profile.name,
              email: user.email,
              isLoggedIn: true
            }
          });
          setSyncStatus('synced');
          enterWorkspace();
          return;
        }
      }

      const nextProfile = {
        ...store.state.profile,
        ...patch,
        name: user.name || store.state.profile.name,
        email: user.email,
        isLoggedIn: true
      };
      skipNextPushRef.current = true;
      cloudReadyRef.current = true;
      store.updateProfile(nextProfile);
      setSyncStatus('syncing');
      const res = await pushCloudWorkspace({ ...store.state, profile: nextProfile });
      setSyncStatus(res.ok ? 'synced' : 'error');
      enterWorkspace();
    },
    [enterWorkspace, store]
  );

  const handleSignOut = useCallback(() => {
    cloudReadyRef.current = false;
    setSyncStatus('local');
    store.updateProfile({ isLoggedIn: false });
  }, [store]);

  // Sync browser Back/Forward navigation across multi-page public site & workspace
  useEffect(() => {
    const onHashChange = () => {
      const next = parseRouteFromHash();
      setSurfaceMode(next.mode);
      setPublicPage(next.page);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigatePublicPage = useCallback((nextPage: PublicPageId) => {
    setSurfaceMode('landing');
    setPublicPage(nextPage);
    window.history.pushState(null, '', `#${nextPage}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Keep document.title dynamically synced per page for SEO & clear browser tab titles
  useEffect(() => {
    if (surfaceMode === 'landing') {
      document.title = PAGE_SEO_TITLES[publicPage] || 'Kala - Ruang Kerja Mahasiswa';
    } else {
      document.title = 'Kala - Ruang Kerja Mahasiswa';
    }
  }, [surfaceMode, publicPage]);

  // PWA Install Prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === 'accepted') {
      setInstallPrompt(null);
      toast.success('Kala berhasil dipasang ke perangkat');
    }
  };

  const openNewTaskModal = useCallback((presetDate?: string) => {
    setEditingTaskId(null);
    setPresetTaskDate(presetDate);
    setInspectorOpen(true);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (surfaceMode !== 'workspace') return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarCollapsed((prev) => !prev);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openNewTaskModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openNewTaskModal, surfaceMode]);

  const triggerTestPush = useCallback(() => {
    const sorted = [...store.metrics.pendingTasks].sort((a, b) =>
      a.dueDate.localeCompare(b.dueDate)
    );
    const next = sorted[0];
    const title = 'Pengingat Tenggat Kala';
    const body = next
      ? `${next.title} (${formatDueLabel(store.todayIso, next.dueDate, next.dueTime, next.status).text})`
      : 'Semua tugas sudah diserahkan. Tidak ada tenggat mendesak.';

    if (store.state.notifPrefs.sound) {
      playSubtleChime('notif');
    }

    toast.info(title, {
      description: body,
      action: next
        ? {
            label: 'Lihat tugas',
            onClick: () => {
              setEditingTaskId(next.id);
              setInspectorOpen(true);
            }
          }
        : undefined
    });

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body, icon: '/pwa-192.svg' });
      } catch {
        // ignore
      }
    }
  }, [store.metrics.pendingTasks, store.todayIso, store.state.notifPrefs.sound]);

  const openExistingTask = (taskId: string) => {
    setEditingTaskId(taskId);
    setPresetTaskDate(undefined);
    setInspectorOpen(true);
  };

  const handleQuickCreateFromString = (raw: string) => {
    const parsed = parseQuickTaskInput(raw, store.todayIso);
    store.addTask({
      title: parsed.title,
      courseId: store.state.courses[0]?.id || 'algo',
      dueDate: parsed.dueDate,
      dueTime: parsed.dueTime,
      status: 'todo',
      priority: parsed.priority,
      attachments: [],
      subtasks: [],
      notes: ''
    });
  };

  const editingTask = editingTaskId
    ? store.state.tasks.find((t) => t.id === editingTaskId) || null
    : null;

  const focusTask = store.state.tasks.find((t) => t.id === focusSession.taskId);

  return (
    <MotionConfig reducedMotion="user">
      <Toaster
        theme={resolvedTheme}
        position="bottom-right"
        richColors
        closeButton
        offset={20}
        mobileOffset={74}
      />

      {surfaceMode === 'landing' ? (
        <LandingSite
          page={publicPage}
          onNavigatePage={navigatePublicPage}
          onEnterWorkspace={enterWorkspace}
          onOpenAuth={() => setAuthOpen(true)}
          onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
          profile={store.state.profile}
          backendConfig={backendConfig}
          themeMode={themeMode}
          resolvedTheme={resolvedTheme}
          lightPreset={lightPreset}
          darkPreset={darkPreset}
          accentPreset={accentPreset}
          onChangeThemeMode={setThemeMode}
          onChangeLightPreset={setLightPreset}
          onChangeDarkPreset={setDarkPreset}
          onChangeAccentPreset={setAccentPreset}
        />
      ) : (
        <div className="min-h-[100dvh] lg:flex">
          {/* Gemini-style Smooth Resizable Sidebar with Direct Course Manager & Morphing Icon */}
          <Sidebar
            collapsed={sidebarCollapsed}
            onSetCollapsed={setSidebarCollapsed}
            activeView={activeView}
            onNavigate={setActiveView}
            pendingTaskCount={store.metrics.pendingTasks.length}
            unpaidPeopleCount={store.metrics.unpaidPeople}
            courses={store.state.courses}
            tasks={store.state.tasks}
            notes={store.state.notes}
            schedule={store.state.schedule}
            onSelectCourse={(cId) => {
              setCourseFilter(cId);
              setActiveView('tasks');
            }}
            onAddCourse={store.addCourse}
            onDeleteCourse={store.deleteCourse}
            onOpenTask={openExistingTask}
            onToggleTaskPin={store.toggleTaskPin}
            onOpenNote={(id) => setActiveNoteId(id)}
            onToggleNotePin={store.toggleNotePin}
            onCreateNote={() => {
              const id = store.createNote();
              setActiveNoteId(id);
            }}
            onOpenNewTask={() => openNewTaskModal()}
            profile={store.state.profile}
            resolvedTheme={resolvedTheme}
            onOpenPalette={() => setPaletteOpen(true)}
            onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
            canInstallPwa={Boolean(installPrompt)}
            onInstallPwa={handleInstallPwa}
          />

          <div className="flex min-w-0 flex-1 flex-col">
            <MobileTopBar
              activeView={activeView}
              onNavigate={setActiveView}
              profile={store.state.profile}
              themeMode={themeMode}
              resolvedTheme={resolvedTheme}
              lightPreset={lightPreset}
              darkPreset={darkPreset}
              accentPreset={accentPreset}
              onChangeThemeMode={setThemeMode}
              onChangeLightPreset={setLightPreset}
              onChangeDarkPreset={setDarkPreset}
              onChangeAccentPreset={setAccentPreset}
              onOpenPalette={() => setPaletteOpen(true)}
              onOpenNewTask={() => openNewTaskModal()}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
            />

            <main className="pb-mobile-nav flex-1 px-4 pt-5 sm:px-7 lg:px-10 lg:pt-5 lg:pb-14">
              {/* Single Centered Container (Zero Outer Margin Mismatch / Zero Excess Gap!) */}
              <div className="mx-auto w-full max-w-[1120px]">
                {/* Desktop Aligned Top-Right Action Bar inside the centered 1120px column */}
                <div className="mb-3.5 hidden items-center justify-between border-b pb-3 lg:flex" style={{ borderColor: 'var(--rule)' }}>
                  <button
                    type="button"
                    onClick={() => navigatePublicPage('beranda')}
                    className="t-btn t-btn-ghost t-btn-sm !h-8 !px-2.5 !text-[12.5px]"
                    title="Lihat halaman utama web Kala (Beranda, Fitur, Panduan, Kontak)"
                  >
                    <Compass className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    <span>Halaman Web</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {store.state.profile.isLoggedIn && (
                      <span
                        className="inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-medium"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border)',
                          color:
                            syncStatus === 'error'
                              ? 'var(--urgent)'
                              : syncStatus === 'synced'
                                ? 'var(--ok)'
                                : 'var(--ink-muted)'
                        }}
                        title="Status sinkronisasi ruang kerja ke Cloudflare D1"
                      >
                        {syncStatus === 'error' ? (
                          <CloudOff className="h-3 w-3" />
                        ) : (
                          <Cloud className="h-3 w-3" />
                        )}
                        <span>
                          {syncStatus === 'syncing'
                            ? 'Menyimpan...'
                            : syncStatus === 'synced'
                              ? 'Cloud D1'
                              : syncStatus === 'error'
                                ? 'Gagal sync'
                                : 'Lokal'}
                        </span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={triggerTestPush}
                      className="t-btn t-btn-ghost t-btn-sm !h-8 !px-2.5 !text-[12.5px]"
                      title="Kirim uji notifikasi pengingat"
                    >
                      <Bell className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                      <span>Uji pengingat</span>
                    </button>

                    <ThemeCustomizerPopover
                      mode={themeMode}
                      resolvedTheme={resolvedTheme}
                      lightPreset={lightPreset}
                      darkPreset={darkPreset}
                      accentPreset={accentPreset}
                      onChangeMode={setThemeMode}
                      onChangeLightPreset={setLightPreset}
                      onChangeDarkPreset={setDarkPreset}
                      onChangeAccentPreset={setAccentPreset}
                      align="right"
                    />

                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      aria-label="Pengaturan Kala"
                      title="Pengaturan pengingat & cadangan data"
                      className="hover-row inline-flex h-8 w-8 items-center justify-center rounded-[9px] transition-colors"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Settings className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setAuthOpen(true)}
                      className="hover-border ml-0.5 inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[12.5px] font-medium transition-all active:scale-95"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border)',
                        color: 'var(--ink)'
                      }}
                    >
                      {store.state.profile.isLoggedIn ? (
                        <>
                          <CharacterAvatar
                            dicebear={store.state.profile.dicebear || DEFAULT_DICEBEAR_CONFIG}
                            name={store.state.profile.name}
                            size={19}
                          />
                          <span className="max-w-[110px] truncate">{store.state.profile.name}</span>
                          <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--ok)' }} />
                        </>
                      ) : (
                        <>
                          <LogIn className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                          <span>Masuk</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {activeView === 'home' && (
                  <HomeView
                    todayIso={store.todayIso}
                    profile={store.state.profile}
                    courses={store.state.courses}
                    schedule={store.state.schedule}
                    tasks={store.state.tasks}
                    notes={store.state.notes}
                    patungan={store.state.patungan}
                    notifPrefs={store.state.notifPrefs}
                    metrics={store.metrics}
                    getCourse={store.getCourse}
                    onNavigate={setActiveView}
                    onSelectCourse={(cId) => {
                      setCourseFilter(cId);
                      setActiveView('tasks');
                    }}
                    onAddTaskQuick={store.addTask}
                    onOpenNewTaskModal={() => openNewTaskModal()}
                    onOpenTask={openExistingTask}
                    onToggleTaskDone={store.toggleTaskDone}
                    onToggleTaskPin={store.toggleTaskPin}
                    onStartFocus={startFocusOnTask}
                    onOpenNote={(id) => setActiveNoteId(id)}
                    onToggleNotePin={store.toggleNotePin}
                    onToggleMemberPaid={store.toggleMemberPaid}
                    onUpdateProfile={store.updateProfile}
                    onTestPush={triggerTestPush}
                    onOpenSettings={() => setSettingsOpen(true)}
                    onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
                  />
                )}

                {activeView === 'tasks' && (
                  <TasksView
                    todayIso={store.todayIso}
                    courses={store.state.courses}
                    tasks={store.state.tasks}
                    courseFilter={courseFilter}
                    onChangeCourseFilter={setCourseFilter}
                    getCourse={store.getCourse}
                    onAddTaskQuick={store.addTask}
                    onOpenNewTaskModal={() => openNewTaskModal()}
                    onOpenTask={openExistingTask}
                    onToggleTaskDone={store.toggleTaskDone}
                    onToggleTaskPin={store.toggleTaskPin}
                    onMoveTaskStatus={store.moveTaskStatus}
                    onStartFocus={(id) => startFocusOnTask(id)}
                  />
                )}

                {activeView === 'notes' && (
                  <NotesView
                    courses={store.state.courses}
                    notes={store.state.notes}
                    activeNoteId={activeNoteId}
                    onSelectNote={setActiveNoteId}
                    onCreateNote={store.createNote}
                    onUpdateNoteMeta={store.updateNoteMeta}
                    onUpdateNoteBlocks={store.updateNoteBlocks}
                    onAddNoteBlock={store.addNoteBlock}
                    onToggleNotePin={store.toggleNotePin}
                    onDeleteNote={store.deleteNote}
                    getCourse={store.getCourse}
                  />
                )}

                {activeView === 'calendar' && (
                  <CalendarView
                    todayIso={store.todayIso}
                    courses={store.state.courses}
                    schedule={store.state.schedule}
                    tasks={store.state.tasks}
                    getCourse={store.getCourse}
                    onOpenTask={openExistingTask}
                    onOpenNewTaskOnDate={(iso) => openNewTaskModal(iso)}
                    onAddClassSession={store.addClassSession}
                    onDeleteClassSession={store.deleteClassSession}
                  />
                )}

                {activeView === 'patungan' && (
                  <PatunganView
                    patungan={store.state.patungan}
                    resolvedTheme={resolvedTheme}
                    metrics={store.metrics}
                    externalOpenNew={openPatunganCreateSignal}
                    onConsumeExternalOpen={() => setOpenPatunganCreateSignal(false)}
                    onAddPatungan={store.addPatungan}
                    onUpdatePatungan={store.updatePatungan}
                    onToggleMemberPaid={store.toggleMemberPaid}
                    onUpdateMemberPayment={store.updateMemberPayment}
                    onDeletePatungan={store.deletePatungan}
                  />
                )}
              </div>
            </main>

            <MobileBottomNav
              activeView={activeView}
              onNavigate={setActiveView}
              pendingTaskCount={store.metrics.pendingTasks.length}
              unpaidPeopleCount={store.metrics.unpaidPeople}
            />
          </div>
        </div>
      )}

      {surfaceMode === 'workspace' && (
        <FloatingFocusPod
          session={focusSession}
          onChange={setFocusSession}
          activeTask={focusTask}
        />
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        todayIso={store.todayIso}
        courses={store.state.courses}
        tasks={store.state.tasks}
        notes={store.state.notes}
        patungan={store.state.patungan}
        resolvedTheme={resolvedTheme}
        onNavigate={(v) => {
          enterWorkspace();
          setActiveView(v);
        }}
        onOpenTask={(id) => {
          enterWorkspace();
          openExistingTask(id);
        }}
        onQuickCreateTask={handleQuickCreateFromString}
        onOpenNewTaskModal={() => openNewTaskModal()}
        onSelectNote={(id) => {
          enterWorkspace();
          setActiveNoteId(id);
        }}
        onCreateNote={() => {
          enterWorkspace();
          const id = store.createNote();
          setActiveNoteId(id);
        }}
        onOpenNewPatungan={() => {
          enterWorkspace();
          setOpenPatunganCreateSignal(true);
        }}
        onToggleTheme={cycleTheme}
        onTestPush={triggerTestPush}
        onStartFocus={(id) => startFocusOnTask(id)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <TaskInspector
        open={inspectorOpen}
        task={editingTask}
        presetDate={presetTaskDate}
        presetCourseId={courseFilter}
        todayIso={store.todayIso}
        courses={store.state.courses}
        isLoggedIn={Boolean(store.state.profile.isLoggedIn)}
        backendConfig={backendConfig}
        onClose={() => setInspectorOpen(false)}
        onCreate={store.addTask}
        onUpdate={store.updateTask}
        onDelete={store.deleteTask}
        onStartFocus={(id) => startFocusOnTask(id)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        profile={store.state.profile}
        resolvedTheme={resolvedTheme}
        backendConfig={backendConfig}
        onAuthSuccess={handleAuthSuccess}
        onSignOut={handleSignOut}
        onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
      />

      <DiceBearCustomizerModal
        open={avatarStudioOpen}
        onClose={() => setAvatarStudioOpen(false)}
        initialName={store.state.profile.name}
        initialRole={store.state.profile.major || store.state.profile.semester}
        initialConfig={store.state.profile.dicebear || DEFAULT_DICEBEAR_CONFIG}
        onSave={({ name, role, avatarConfig }) => {
          store.updateProfile({
            name,
            major: role,
            dicebear: avatarConfig
          });
          setAvatarStudioOpen(false);
        }}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        notifPrefs={store.state.notifPrefs}
        onUpdateNotifPrefs={store.updateNotifPrefs}
        onTestPush={triggerTestPush}
        fullState={store.state}
        onImportJson={store.importWorkspaceJson}
        onResetSeed={store.resetToSeed}
      />
    </MotionConfig>
  );
}
