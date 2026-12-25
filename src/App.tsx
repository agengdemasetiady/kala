import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { Bell, Compass, FolderPlus, LogIn, Settings } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { AuthModal, type AuthModalTab } from './components/AuthModal';
import { CharacterAvatar } from './components/CharacterAvatar';
import { CommandPalette } from './components/CommandPalette';
import { CourseManagerSheet } from './components/CourseManagerSheet';
import { FloatingFocusPod, useFocusSession } from './components/FocusTimer';
import { MobileBottomNav, MobileTopBar } from './components/MobileNav';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TaskInspector } from './components/TaskInspector';
import { ThemeCustomizerPopover } from './components/ThemeCustomizerPopover';
import { DiceBearCustomizerModal } from './components/UserProfileCard';
import { WelcomeBackPortal } from './components/WelcomeBackPortal';
import { createEmptyWorkspaceState } from './data/seed';
import { useTheme } from './hooks/useTheme';
import { useWorkspaceStore } from './hooks/useWorkspaceStore';
import {
  fetchBackendConfig,
  fetchSession,
  pullCloudWorkspace,
  pushCloudWorkspace,
  signOutAccount,
  type AuthUser,
  type BackendConfig
} from './lib/api';
import { DEFAULT_DICEBEAR_CONFIG } from './lib/dicebear';
import { formatDueLabel, getDayIndexMon0, parseQuickTaskInput } from './lib/format';
import {
  checkAndDispatchDeadlineNotifications,
  ensureNotificationPermission,
  sendNativeDeviceNotification
} from './lib/notifications';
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

type SurfaceMode = 'landing' | 'portal' | 'workspace';

const TAB_ENTERED_SESSION_KEY = 'kala_tab_entered_v1';
const PUBLIC_PAGES: PublicPageId[] = ['beranda', 'fitur', 'panduan', 'kontak'];
const VIEW_ORDER: ViewId[] = ['home', 'tasks', 'notes', 'calendar', 'patungan'];

const VIEW_SWAP_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 24,
    y: 6,
    scale: 0.988,
    filter: 'blur(4px)'
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      duration: 0.38,
      ease: [0.22, 1, 0.36, 1] as const
    }
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -20,
    y: -2,
    scale: 0.988,
    filter: 'blur(3px)',
    transition: {
      duration: 0.24,
      ease: [0.32, 0, 0.67, 0] as const
    }
  })
};

const PAGE_SEO_TITLES: Record<PublicPageId, string> = {
  beranda: 'Kala - Ruang Kerja Mahasiswa',
  fitur: 'Fitur Tugas, Catatan & Patungan - Kala',
  panduan: 'Panduan & Pintasan Cepat - Kala',
  kontak: 'Kontak & Masukan Mahasiswa - Kala'
};

function hasEnteredWorkspaceThisTabSession(): boolean {
  try {
    return sessionStorage.getItem(TAB_ENTERED_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markTabSessionEntered(entered: boolean) {
  try {
    if (entered) sessionStorage.setItem(TAB_ENTERED_SESSION_KEY, '1');
    else sessionStorage.removeItem(TAB_ENTERED_SESSION_KEY);
  } catch {
    // ignore
  }
}

function parseInitialSurface(isAuthenticated: boolean): {
  mode: SurfaceMode;
  page: PublicPageId;
} {
  if (typeof window === 'undefined') return { mode: 'landing', page: 'beranda' };
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();

  if (isAuthenticated) {
    if (PUBLIC_PAGES.includes(raw as PublicPageId) && raw !== 'beranda') {
      return { mode: 'landing', page: raw as PublicPageId };
    }
    if (
      (raw === 'app' || raw === 'workspace' || raw === 'ruang-kerja') &&
      hasEnteredWorkspaceThisTabSession()
    ) {
      return { mode: 'workspace', page: 'beranda' };
    }
    // Returning logged-in user opening the app fresh sees the centered WelcomeBackPortal instead of marketing landing!
    return { mode: 'portal', page: 'beranda' };
  }

  if (PUBLIC_PAGES.includes(raw as PublicPageId)) {
    return { mode: 'landing', page: raw as PublicPageId };
  }
  return { mode: 'landing', page: 'beranda' };
}

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}

export function App() {
  const store = useWorkspaceStore();
  const isMobileViewport = useIsMobileViewport();
  const reduceMotion = useReducedMotion();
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

  const initialRoute = parseInitialSurface(Boolean(store.state.profile.isLoggedIn));
  const [surfaceMode, setSurfaceMode] = useState<SurfaceMode>(initialRoute.mode);
  const [publicPage, setPublicPage] = useState<PublicPageId>(initialRoute.page);
  const [isDemoSession, setIsDemoSession] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [navDir, setNavDir] = useState<1 | -1>(1);
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(
    store.state.notes[0]?.id || null
  );

  const navigateView = useCallback(
    (next: ViewId) => {
      if (next === activeView) return;
      const fromIdx = VIEW_ORDER.indexOf(activeView);
      const toIdx = VIEW_ORDER.indexOf(next);
      setNavDir(toIdx >= fromIdx ? 1 : -1);
      setActiveView(next);
    },
    [activeView]
  );

  const [backendConfig, setBackendConfig] = useState<BackendConfig | null>(null);
  const skipNextPushRef = useRef(false);
  const cloudReadyRef = useRef(false);

  // Overlays & Password Reset Token from URL
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<AuthModalTab>('login');
  const [resetToken, setResetToken] = useState<string | null>(null);
  const [avatarStudioOpen, setAvatarStudioOpen] = useState(false);
  const [courseManagerOpen, setCourseManagerOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [presetTaskDate, setPresetTaskDate] = useState<string | undefined>(undefined);
  const [openPatunganCreateSignal, setOpenPatunganCreateSignal] = useState(false);

  const openAuthModal = useCallback((tab: AuthModalTab = 'login') => {
    setAuthInitialTab(tab);
    setAuthOpen(true);
  }, []);

  // Detect ?reset_token=... from email link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tok = params.get('reset_token') || params.get('token');
    if (tok && tok.trim().length > 8) {
      setResetToken(tok.trim());
      setAuthInitialTab('reset');
      setAuthOpen(true);
    }
  }, []);

  const clearResetTokenUrl = useCallback(() => {
    setResetToken(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('reset_token');
    url.searchParams.delete('token');
    window.history.replaceState(null, '', url.pathname + url.hash);
  }, []);

  const navigatePublicPage = useCallback((nextPage: PublicPageId) => {
    setSurfaceMode('landing');
    setPublicPage(nextPage);
    window.history.pushState(null, '', `#${nextPage}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openPortalOrLanding = useCallback(() => {
    if (store.state.profile.isLoggedIn) {
      setSurfaceMode('portal');
      window.history.pushState(null, '', '#portal');
      window.scrollTo({ top: 0 });
    } else {
      navigatePublicPage('beranda');
    }
  }, [navigatePublicPage, store.state.profile.isLoggedIn]);

  const enterWorkspaceAuthenticated = useCallback(
    (targetView?: ViewId) => {
      if (!store.state.profile.isLoggedIn) {
        openAuthModal('login');
        return;
      }
      if (targetView) setActiveView(targetView);
      markTabSessionEntered(true);
      setIsDemoSession(false);
      setSurfaceMode('workspace');
      window.history.pushState(null, '', '#ruang-kerja');
      window.scrollTo({ top: 0 });
    },
    [openAuthModal, store.state.profile.isLoggedIn]
  );

  const enterDemoWorkspace = useCallback(
    (targetView?: ViewId) => {
      if (!store.state.profile.isLoggedIn && !isDemoSession) {
        store.resetToEphemeralDemo();
      }
      if (targetView) setActiveView(targetView);
      setIsDemoSession(true);
      setSurfaceMode('workspace');
      window.history.pushState(null, '', '#demo');
      window.scrollTo({ top: 0 });
    },
    [isDemoSession, store]
  );

  // Clean hash on initial load
  useEffect(() => {
    if (!store.state.profile.isLoggedIn) {
      const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (
        raw === 'ruang-kerja' ||
        raw === 'workspace' ||
        raw === 'app' ||
        raw === 'demo' ||
        raw === 'portal' ||
        raw === 'ekosistem'
      ) {
        window.history.replaceState(null, '', '#beranda');
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hydrate runtime config & existing Better Auth session from server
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
        } else {
          // Account has no snapshot yet -> initialize clean empty workspace (NOT seed demo data!)
          const clean = createEmptyWorkspaceState({
            name: session.user.name,
            email: session.user.email,
            isLoggedIn: true
          });
          skipNextPushRef.current = true;
          store.replaceWorkspaceState(clean);
          await pushCloudWorkspace(clean);
        }

        cloudReadyRef.current = true;
        setIsDemoSession(false);

        // If user was on landing because localStorage didn't know they were logged in yet, show centered Portal!
        setSurfaceMode((prev) => {
          if (prev === 'workspace') return 'workspace';
          return hasEnteredWorkspaceThisTabSession() ? 'workspace' : 'portal';
        });
      } else {
        cloudReadyRef.current = false;
        markTabSessionEntered(false);
        if (store.state.profile.isLoggedIn) {
          store.resetToEphemeralDemo();
          setSurfaceMode('landing');
          setPublicPage('beranda');
          window.history.replaceState(null, '', '#beranda');
        }
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Silent debounced background cloud sync when authenticated
  useEffect(() => {
    if (!store.state.profile.isLoggedIn || !cloudReadyRef.current) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void pushCloudWorkspace(store.state);
    }, 650);

    return () => window.clearTimeout(timer);
  }, [store.state]);

  const handleAuthSuccess = useCallback(
    async (user: AuthUser, patch?: Partial<typeof store.state.profile>, isNewAccount = false) => {
      setIsDemoSession(false);
      markTabSessionEntered(true);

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
          setActiveNoteId(cloud.snapshot.notes[0]?.id || null);
          setSurfaceMode('workspace');
          window.history.pushState(null, '', '#ruang-kerja');
          window.scrollTo({ top: 0 });
          return;
        }
      }

      // Brand-new account (or account without snapshot): start 100% clean & empty!
      const cleanWorkspace = createEmptyWorkspaceState({
        name: user.name || patch?.name || 'Mahasiswa',
        email: user.email,
        major: patch?.major || 'Mahasiswa',
        dicebear: patch?.dicebear || store.state.profile.dicebear || DEFAULT_DICEBEAR_CONFIG,
        isLoggedIn: true
      });

      skipNextPushRef.current = true;
      cloudReadyRef.current = true;
      store.replaceWorkspaceState(cleanWorkspace);
      setActiveNoteId(null);
      await pushCloudWorkspace(cleanWorkspace);
      setSurfaceMode('workspace');
      window.history.pushState(null, '', '#ruang-kerja');
      window.scrollTo({ top: 0 });
    },
    [store]
  );

  const handleSignOut = useCallback(async () => {
    await signOutAccount().catch(() => false);
    cloudReadyRef.current = false;
    markTabSessionEntered(false);
    setIsDemoSession(false);
    store.resetToEphemeralDemo();
    setSurfaceMode('landing');
    setPublicPage('beranda');
    window.history.pushState(null, '', '#beranda');
    window.scrollTo({ top: 0 });
  }, [store]);

  // Sync browser Back/Forward navigation
  useEffect(() => {
    const onHashChange = () => {
      const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
      if (raw === 'demo' && isDemoSession) {
        setSurfaceMode('workspace');
        return;
      }
      if (raw === 'portal' && store.state.profile.isLoggedIn) {
        setSurfaceMode('portal');
        return;
      }
      if (
        (raw === 'ruang-kerja' || raw === 'workspace' || raw === 'app') &&
        store.state.profile.isLoggedIn
      ) {
        markTabSessionEntered(true);
        setSurfaceMode('workspace');
        return;
      }
      if (PUBLIC_PAGES.includes(raw as PublicPageId)) {
        setSurfaceMode('landing');
        setPublicPage(raw as PublicPageId);
      } else if (store.state.profile.isLoggedIn) {
        setSurfaceMode('portal');
      } else {
        setSurfaceMode('landing');
        setPublicPage('beranda');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isDemoSession, store.state.profile.isLoggedIn]);

  useEffect(() => {
    if (surfaceMode === 'landing') {
      document.title = PAGE_SEO_TITLES[publicPage] || 'Kala - Ruang Kerja Mahasiswa';
    } else {
      document.title = 'Kala - Ruang Kerja Mahasiswa';
    }
  }, [surfaceMode, publicPage]);

  // Listen to Service Worker notification clicks
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'KALA_OPEN_TASK') {
        if (store.state.profile.isLoggedIn || isDemoSession) {
          markTabSessionEntered(true);
          setSurfaceMode('workspace');
        }
        if (event.data.taskId) {
          setEditingTaskId(event.data.taskId);
          setPresetTaskDate(undefined);
          setInspectorOpen(true);
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, [isDemoSession, store.state.profile.isLoggedIn]);

  // Automatic Background & Foreground Deadline Push Notification Engine
  useEffect(() => {
    if (!store.state.profile.isLoggedIn && !isDemoSession) return;

    const runCheck = () => {
      void checkAndDispatchDeadlineNotifications({
        tasks: store.state.tasks,
        schedule: store.state.schedule,
        notifPrefs: store.state.notifPrefs,
        onInAppAlert: ({ title, body, taskId }) => {
          toast.info(title, {
            id: 'kala-auto-deadline',
            description: body,
            action: taskId
              ? {
                  label: 'Buka',
                  onClick: () => {
                    setEditingTaskId(taskId);
                    setInspectorOpen(true);
                  }
                }
              : undefined
          });
        }
      });
    };

    const initialTimer = window.setTimeout(runCheck, 4000);
    const interval = window.setInterval(runCheck, 5 * 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') runCheck();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [
    isDemoSession,
    store.state.notifPrefs,
    store.state.profile.isLoggedIn,
    store.state.schedule,
    store.state.tasks
  ]);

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
      toast.success('Kala berhasil dipasang ke perangkat', { id: 'kala-pwa-install' });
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

  const triggerTestPush = useCallback(async () => {
    const sorted = [...store.metrics.pendingTasks].sort(
      (a, b) => a.dueDate.localeCompare(b.dueDate) || a.dueTime.localeCompare(b.dueTime)
    );
    const next = sorted[0];
    const title = next ? 'Pengingat Tenggat Tugas' : 'Tidak Ada Tenggat Mendesak';
    const body = next
      ? `${next.title} (${formatDueLabel(store.todayIso, next.dueDate, next.dueTime, next.status).text})`
      : 'Semua tugas sudah beres atau belum ada tenggat terdekat.';

    if (store.state.notifPrefs.sound) {
      playSubtleChime('notif');
    }

    await ensureNotificationPermission();
    await sendNativeDeviceNotification({
      title,
      body,
      tag: 'kala-deadline-reminder',
      taskId: next?.id,
      isManualTest: true
    });

    toast.info(title, {
      id: 'kala-deadline-reminder',
      description: body,
      action: next
        ? {
            label: 'Lihat',
            onClick: () => {
              setEditingTaskId(next.id);
              setInspectorOpen(true);
            }
          }
        : undefined
    });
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
      courseId: store.state.courses[0]?.id || 'umum',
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
  const todayDayIdx = getDayIndexMon0(store.todayIso);
  const todayClassesCount = store.state.schedule.filter((s) => s.day === todayDayIdx).length;

  return (
    <MotionConfig reducedMotion="user">
      {/* Mobile: full-width top drop-down banner | Desktop: classic bottom-right corner toast */}
      <Toaster
        theme={resolvedTheme}
        position={isMobileViewport ? 'top-center' : 'bottom-right'}
        visibleToasts={2}
        richColors
        closeButton
        offset={20}
        mobileOffset={{ top: 10, left: 12, right: 12 }}
      />

      <AnimatePresence mode="wait" initial={false}>
      {surfaceMode === 'portal' && store.state.profile.isLoggedIn ? (
        <motion.div
          key="surface-portal"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.986, filter: 'blur(4px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.012, filter: 'blur(4px)' }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        >
          <WelcomeBackPortal
            profile={store.state.profile}
            resolvedTheme={resolvedTheme}
            pendingTaskCount={store.metrics.pendingTasks.length}
            urgentTaskCount={store.metrics.urgentSoon.length}
            todayClassCount={todayClassesCount}
            onEnterWorkspace={enterWorkspaceAuthenticated}
            onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
            onOpenLandingInfo={() => navigatePublicPage('beranda')}
            onSignOut={handleSignOut}
          />
        </motion.div>
      ) : surfaceMode === 'landing' ? (
        <motion.div
          key="surface-landing"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, filter: 'blur(3px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99, filter: 'blur(3px)' }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <LandingSite
            page={publicPage}
            onNavigatePage={navigatePublicPage}
            onEnterWorkspace={enterWorkspaceAuthenticated}
            onTryDemo={enterDemoWorkspace}
            onOpenAuth={openAuthModal}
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
        </motion.div>
      ) : (
        <motion.div
          key="surface-workspace"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99, filter: 'blur(4px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.99, filter: 'blur(3px)' }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="min-h-[100dvh] lg:flex"
        >
          <Sidebar
            collapsed={sidebarCollapsed}
            onSetCollapsed={setSidebarCollapsed}
            activeView={activeView}
            onNavigate={navigateView}
            pendingTaskCount={store.metrics.pendingTasks.length}
            unpaidPeopleCount={store.metrics.unpaidPeople}
            courses={store.state.courses}
            tasks={store.state.tasks}
            notes={store.state.notes}
            schedule={store.state.schedule}
            onSelectCourse={(cId) => {
              setCourseFilter(cId);
              navigateView('tasks');
            }}
            onAddCourse={store.addCourse}
            onDeleteCourse={store.deleteCourse}
            onOpenCourseManager={() => setCourseManagerOpen(true)}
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
              onNavigate={navigateView}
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
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenAuth={() => openAuthModal('login')}
              onBrandClick={openPortalOrLanding}
            />

            <main className="pb-mobile-nav flex-1 px-4 pt-4 sm:px-7 sm:pt-5 lg:px-10 lg:pt-5 lg:pb-14">
              <div className="mx-auto w-full max-w-[1120px]">
                {/* Clean Desktop Top Bar */}
                <div
                  className="mb-3.5 hidden items-center justify-between border-b pb-3 lg:flex"
                  style={{ borderColor: 'var(--rule)' }}
                >
                  <button
                    type="button"
                    onClick={openPortalOrLanding}
                    className="t-btn t-btn-ghost t-btn-sm !h-8 !px-2.5 !text-[12.5px]"
                    title={
                      store.state.profile.isLoggedIn
                        ? 'Buka Portal Sambutan'
                        : 'Lihat Halaman Utama Web'
                    }
                  >
                    <Compass className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                    <span>{store.state.profile.isLoggedIn ? 'Portal Utama' : 'Halaman Web'}</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCourseManagerOpen(true)}
                      className="t-btn t-btn-ghost t-btn-sm !h-8 !px-2.5 !text-[12px]"
                      title="Tambah atau kelola mata kuliah"
                    >
                      <FolderPlus className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                      <span>Mata kuliah</span>
                    </button>

                    <button
                      type="button"
                      onClick={triggerTestPush}
                      className="t-btn t-btn-ghost t-btn-sm !h-8 !px-2.5 !text-[12px]"
                      title="Kirim notifikasi pengingat tenggat"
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
                      title="Pengaturan notifikasi & ruang kerja"
                      className="hover-row inline-flex h-8 w-8 items-center justify-center rounded-[9px] transition-colors"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Settings className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openAuthModal('login')}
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
                            size={20}
                          />
                          <span className="max-w-[118px] truncate">{store.state.profile.name}</span>
                        </>
                      ) : (
                        <>
                          <LogIn className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                          <span>Masuk / Simpan</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Silky 380ms Direction-Aware Cross-Glide + Soft Optical Blur Choreography */}
                <div className="relative">
                  <AnimatePresence mode="popLayout" initial={false} custom={navDir}>
                    <motion.div
                      key={activeView}
                      custom={navDir}
                      variants={reduceMotion ? undefined : VIEW_SWAP_VARIANTS}
                      initial={reduceMotion ? { opacity: 0 } : 'enter'}
                      animate={reduceMotion ? { opacity: 1 } : 'center'}
                      exit={reduceMotion ? { opacity: 0 } : 'exit'}
                      className="w-full"
                    >
                    {activeView === 'home' && (
                      <HomeView
                        todayIso={store.todayIso}
                        profile={store.state.profile}
                        isDemoMode={isDemoSession}
                        courses={store.state.courses}
                        schedule={store.state.schedule}
                        tasks={store.state.tasks}
                        notes={store.state.notes}
                        patungan={store.state.patungan}
                        notifPrefs={store.state.notifPrefs}
                        metrics={store.metrics}
                        getCourse={store.getCourse}
                        onNavigate={navigateView}
                        onSelectCourse={(cId) => {
                          setCourseFilter(cId);
                          navigateView('tasks');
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
                        onOpenCourseManager={() => setCourseManagerOpen(true)}
                        onOpenAuth={() => openAuthModal('register')}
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
                        onOpenCourseManager={() => setCourseManagerOpen(true)}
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
                        onOpenCourseManager={() => setCourseManagerOpen(true)}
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
                        onOpenCourseManager={() => setCourseManagerOpen(true)}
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
                  </motion.div>
                </AnimatePresence>
                </div>
              </div>
            </main>

            <MobileBottomNav
              activeView={activeView}
              onNavigate={navigateView}
              pendingTaskCount={store.metrics.pendingTasks.length}
              unpaidPeopleCount={store.metrics.unpaidPeople}
              resolvedTheme={resolvedTheme}
            />
          </div>
        </motion.div>
      )}
      </AnimatePresence>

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
          if (store.state.profile.isLoggedIn) enterWorkspaceAuthenticated(v);
          else enterDemoWorkspace(v);
        }}
        onOpenTask={(id) => {
          if (store.state.profile.isLoggedIn) enterWorkspaceAuthenticated();
          else enterDemoWorkspace();
          openExistingTask(id);
        }}
        onQuickCreateTask={handleQuickCreateFromString}
        onOpenNewTaskModal={() => openNewTaskModal()}
        onSelectNote={(id) => {
          if (store.state.profile.isLoggedIn) enterWorkspaceAuthenticated('notes');
          else enterDemoWorkspace('notes');
          setActiveNoteId(id);
        }}
        onCreateNote={() => {
          if (store.state.profile.isLoggedIn) enterWorkspaceAuthenticated('notes');
          else enterDemoWorkspace('notes');
          const id = store.createNote();
          setActiveNoteId(id);
        }}
        onOpenNewPatungan={() => {
          if (store.state.profile.isLoggedIn) enterWorkspaceAuthenticated('patungan');
          else enterDemoWorkspace('patungan');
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
        onOpenAuth={() => openAuthModal('login')}
        onOpenCourseManager={() => setCourseManagerOpen(true)}
      />

      <CourseManagerSheet
        open={courseManagerOpen}
        onClose={() => setCourseManagerOpen(false)}
        courses={store.state.courses}
        onAddCourse={store.addCourse}
        onUpdateCourse={store.updateCourse}
        onDeleteCourse={store.deleteCourse}
        onSelectCourse={(cId) => {
          setCourseFilter(cId);
          navigateView('tasks');
        }}
      />

      <AuthModal
        open={authOpen}
        initialTab={authInitialTab}
        resetToken={resetToken}
        onClearResetToken={clearResetTokenUrl}
        onClose={() => setAuthOpen(false)}
        profile={store.state.profile}
        resolvedTheme={resolvedTheme}
        backendConfig={backendConfig}
        onAuthSuccess={handleAuthSuccess}
        onTryDemo={() => enterDemoWorkspace()}
        onSignOut={() => void handleSignOut()}
        onOpenAvatarStudio={() => setAvatarStudioOpen(true)}
        onNavigateLanding={() => navigatePublicPage('beranda')}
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
        onClearEmpty={() => store.clearToEmptyWorkspace()}
        onNavigateLanding={() => navigatePublicPage('beranda')}
      />
    </MotionConfig>
  );
}
