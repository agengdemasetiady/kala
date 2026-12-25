import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  Code2,
  Coffee,
  Cpu,
  ExternalLink,
  Flame,
  Folder,
  GripHorizontal,
  Landmark,
  Paperclip,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Sigma,
  Smile,
  Timer,
  X,
  Zap
} from 'lucide-react';
import { AnimatedNavIcon } from '../components/AnimatedNavIcon';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { PinContextMenu, type ContextMenuState } from '../components/PinContextMenu';
import { QuickCaptureBar } from '../components/QuickCaptureBar';
import { TaskCheckbox } from '../components/TaskCheckbox';
import {
  formatDueLabel,
  formatRp,
  formatShortDateId,
  getDayIndexMon0,
  getDayNameMon0,
  getInteractiveGreetings,
  getMemberPaidAmount,
  getWeekDates
} from '../lib/format';
import type {
  ClassSession,
  Course,
  NotePage,
  NotifPrefs,
  PatunganItem,
  TaskItem,
  UserProfile,
  ViewId
} from '../types';

interface HomeViewProps {
  todayIso: string;
  profile: UserProfile;
  isDemoMode?: boolean;
  courses: Course[];
  schedule: ClassSession[];
  tasks: TaskItem[];
  notes: NotePage[];
  patungan: PatunganItem[];
  notifPrefs: NotifPrefs;
  metrics: {
    pendingTasks: TaskItem[];
    doneTasks: TaskItem[];
    urgentSoon: TaskItem[];
    unpaidTotal: number;
    unpaidPeople: number;
  };
  getCourse: (id?: string) => Course;
  onNavigate: (view: ViewId) => void;
  onSelectCourse: (courseId: string) => void;
  onAddTaskQuick: (task: Omit<TaskItem, 'id'>) => void;
  onOpenNewTaskModal: () => void;
  onOpenTask: (taskId: string) => void;
  onToggleTaskDone: (taskId: string) => void;
  onToggleTaskPin: (taskId: string) => void;
  onStartFocus: (taskId: string, popOut?: boolean) => void;
  onOpenNote: (noteId: string) => void;
  onToggleNotePin: (noteId: string) => void;
  onToggleMemberPaid: (patunganId: string, memberId: string) => void;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onTestPush: () => void;
  onOpenSettings: () => void;
  onOpenAvatarStudio: () => void;
  onOpenCourseManager: () => void;
  onOpenAuth?: () => void;
}

function getCourseIcon(courseId: string) {
  if (courseId.includes('algo')) return <Code2 className="h-4 w-4" />;
  if (courseId.includes('kalkulus')) return <Sigma className="h-4 w-4" />;
  if (courseId.includes('pti')) return <Cpu className="h-4 w-4" />;
  if (courseId.includes('inggris')) return <BookOpen className="h-4 w-4" />;
  if (courseId.includes('pancasila')) return <Landmark className="h-4 w-4" />;
  return <Folder className="h-4 w-4" />;
}

const MOOD_CHIPS: Array<{
  id: NonNullable<UserProfile['mood']>;
  label: string;
  reply: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'focus',
    label: 'Siap fokus',
    reply: 'Mantap! Cicil 1 tugas terdekat dulu biar ringan.',
    icon: <Zap className="h-3 w-3" />
  },
  {
    id: 'chill',
    label: 'Santai dulu',
    reply: 'Nikmati ritmemu - jangan lupa istirahat yang cukup.',
    icon: <Coffee className="h-3 w-3" />
  },
  {
    id: 'rush',
    label: 'Kejar tenggat',
    reply: 'Nyalakan timer Fokus 25m di tugas prioritasmu.',
    icon: <Flame className="h-3 w-3" />
  },
  {
    id: 'good',
    label: 'Hari lancar',
    reply: 'Senang mendengarnya! Pertahankan progres semester ini.',
    icon: <Smile className="h-3 w-3" />
  }
];

const WIDGET_ORDER_KEY = 'kala_widget_order_v1';
type MetricWidgetId = 'tasks' | 'progress' | 'classes' | 'patungan';
const DEFAULT_WIDGET_ORDER: MetricWidgetId[] = ['tasks', 'progress', 'classes', 'patungan'];

function loadWidgetOrder(): MetricWidgetId[] {
  try {
    const raw = localStorage.getItem(WIDGET_ORDER_KEY);
    if (!raw) return DEFAULT_WIDGET_ORDER;
    const parsed = JSON.parse(raw) as MetricWidgetId[];
    if (
      Array.isArray(parsed) &&
      parsed.length === 4 &&
      DEFAULT_WIDGET_ORDER.every((id) => parsed.includes(id))
    ) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return DEFAULT_WIDGET_ORDER;
}

export function HomeView({
  todayIso,
  profile,
  isDemoMode = false,
  courses,
  schedule,
  tasks,
  notes,
  patungan,
  metrics,
  getCourse,
  onNavigate,
  onSelectCourse,
  onAddTaskQuick,
  onOpenNewTaskModal,
  onOpenTask,
  onToggleTaskDone,
  onToggleTaskPin,
  onStartFocus,
  onOpenNote,
  onToggleNotePin,
  onToggleMemberPaid,
  onUpdateProfile,
  onOpenAvatarStudio,
  onOpenCourseManager,
  onOpenAuth
}: HomeViewProps) {
  const reduceMotion = useReducedMotion();
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(() => getDayIndexMon0(todayIso));
  const [greetingIdx, setGreetingIdx] = useState(1);
  const [ctxMenu, setCtxMenu] = useState<ContextMenuState | null>(null);
  const [confirmingTaskId, setConfirmingTaskId] = useState<string | null>(null);
  const [widgetOrder, setWidgetOrder] = useState<MetricWidgetId[]>(loadWidgetOrder);
  const [draggingWidget, setDraggingWidget] = useState<MetricWidgetId | null>(null);
  const [dragOverWidget, setDragOverWidget] = useState<MetricWidgetId | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(WIDGET_ORDER_KEY, JSON.stringify(widgetOrder));
    } catch {
      // ignore
    }
  }, [widgetOrder]);

  const swapWidgets = (fromId: MetricWidgetId, toId: MetricWidgetId) => {
    if (fromId === toId) return;
    setWidgetOrder((prev) => {
      const next = [...prev];
      const fromIdx = next.indexOf(fromId);
      const toIdx = next.indexOf(toId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      next.splice(fromIdx, 1);
      next.splice(toIdx, 0, fromId);
      return next;
    });
  };

  const isSquareAvatar = profile.dicebear?.shape === 'square';

  const weekDates = getWeekDates(todayIso);
  const chosenDay = weekDates[selectedDayIdx] || weekDates[0];

  const pendingSorted = [...metrics.pendingTasks].sort(
    (a, b) =>
      Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
      a.dueDate.localeCompare(b.dueDate) ||
      a.dueTime.localeCompare(b.dueTime)
  );
  const inProgressCount = metrics.pendingTasks.filter((t) => t.status === 'progress').length;
  const totalTasks = tasks.length;
  const donePct = totalTasks > 0 ? Math.round((metrics.doneTasks.length / totalTasks) * 100) : 0;

  const classesForSelectedDay = schedule
    .filter((s) => s.day === chosenDay.dayIdx)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const tasksForSelectedDay = tasks.filter(
    (t) => t.dueDate === chosenDay.iso && t.status !== 'done'
  );

  const firstName = profile.name.trim().split(/\s+/)[0] || 'Mahasiswa';
  const greetings = getInteractiveGreetings(
    firstName,
    metrics.pendingTasks.length,
    metrics.urgentSoon.length
  );
  const currentGreeting = greetings[greetingIdx % greetings.length];
  const activeMood = MOOD_CHIPS.find((m) => m.id === profile.mood);

  const sortedNotes = [...notes].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  const todayDayName = getDayNameMon0(getDayIndexMon0(todayIso));

  // SVG Radial Donut math
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (donePct / 100) * circumference;

  return (
    <div className="space-y-4 sm:space-y-5">
      {isDemoMode && !profile.isLoggedIn && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-[12.5px]"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border)',
            color: 'var(--ink-muted)'
          }}
        >
          <span>
            <strong className="font-semibold" style={{ color: 'var(--ink)' }}>
              Mode Demo
            </strong>{' '}
            - perubahan hanya sementara dan tidak disimpan saat halaman dimuat ulang.
          </span>
          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="font-semibold hover:underline"
              style={{ color: 'var(--accent-ink)' }}
            >
              Masuk untuk menyimpan →
            </button>
          )}
        </div>
      )}

      {/* Interactive Hero Header - Strict 1:1 avatar (never oval!) + Circle/Square adaptive */}
      <header className="space-y-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenAvatarStudio}
            title="Klik untuk kustomisasi karakter avatar"
            className={`inline-flex aspect-square shrink-0 items-center justify-center transition-transform duration-150 hover:scale-105 active:scale-95 ${
              isSquareAvatar ? 'rounded-[12px]' : 'rounded-full'
            }`}
          >
            <CharacterAvatar
              dicebear={profile.dicebear}
              name={profile.name}
              size={46}
              className="ring-2 ring-[var(--border)]"
            />
          </button>

          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setGreetingIdx((i) => (i + 1) % greetings.length)}
              title="Klik untuk ganti sapaan"
              className="group inline-flex max-w-full items-center gap-2 text-left"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.h1
                  key={currentGreeting}
                  initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.15, ease: [0.2, 0, 0, 1] }}
                  className="font-serif-editorial text-[19.5px] leading-[1.18] tracking-[-0.015em] sm:text-[30px]"
                >
                  {currentGreeting}
                </motion.h1>
              </AnimatePresence>
              <span
                className="inline-flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full opacity-65 transition-all group-hover:rotate-90 group-hover:opacity-100 active:rotate-180"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-muted)' }}
              >
                <RefreshCw className="h-3 w-3" />
              </span>
            </button>
          </div>
        </div>

        {/* Single-row horizontal pill rail on mobile (zero vertical push!), wraps cleanly on desktop */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
          <span className="t-pill t-pill-neutral">
            {todayDayName}, {formatShortDateId(todayIso)}
          </span>

          {metrics.urgentSoon.length > 0 ? (
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="t-pill t-pill-urgent transition-transform active:scale-95"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              <span className="num">{metrics.urgentSoon.length} tenggat dekat</span>
            </button>
          ) : (
            <span className="t-pill t-pill-accent">
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              <span>Jadwal aman</span>
            </span>
          )}

          {metrics.unpaidTotal > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('patungan')}
              className="t-pill t-pill-warn num transition-transform active:scale-95"
            >
              <span>Patungan {formatRp(metrics.unpaidTotal)}</span>
            </button>
          )}

          <span className="mx-0.5 h-3.5 w-px shrink-0" style={{ backgroundColor: 'var(--border)' }} />

          {MOOD_CHIPS.map((m) => {
            const selected = profile.mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateProfile({ mood: selected ? undefined : m.id })}
                className={`t-pill cursor-pointer transition-transform active:scale-95 ${
                  selected ? 't-pill-accent' : 't-pill-neutral'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Interactive Action Card for Selected Mood Chip */}
        <AnimatePresence initial={false}>
          {activeMood && (
            <motion.div
              key={activeMood.id}
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.99 }}
              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[12px]"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border)',
                color: 'var(--ink)'
              }}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span style={{ color: 'var(--accent-ink)' }}>{activeMood.icon}</span>
                <span className="font-medium">{activeMood.reply}</span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {activeMood.id === 'focus' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (pendingSorted[0]) onStartFocus(pendingSorted[0].id, true);
                      else onOpenNewTaskModal();
                    }}
                    className="t-btn t-btn-primary t-btn-sm !h-6.5 !px-2.5 !text-[11px]"
                  >
                    <Timer className="h-3 w-3" />
                    <span>{pendingSorted[0] ? 'Mulai Fokus 25m' : 'Buat Tugas'}</span>
                  </button>
                )}
                {activeMood.id === 'rush' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('tasks')}
                    className="t-btn t-btn-primary t-btn-sm !h-6.5 !px-2.5 !text-[11px]"
                  >
                    <span>Buka Tugas Mendesak</span>
                  </button>
                )}
                {activeMood.id === 'chill' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('notes')}
                    className="t-btn t-btn-secondary t-btn-sm !h-6.5 !px-2.5 !text-[11px]"
                  >
                    <span>Baca Catatan</span>
                  </button>
                )}
                {activeMood.id === 'good' && (
                  <span className="num rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--accent-ink)' }}>
                    {donePct}% selesai
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => onUpdateProfile({ mood: undefined })}
                  aria-label="Tutup mode"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full opacity-70 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Zero-Delay Inline Quick Capture */}
      <QuickCaptureBar
        todayIso={todayIso}
        courses={courses}
        onAddTask={onAddTaskQuick}
        onOpenNewTaskModal={onOpenNewTaskModal}
        onOpenCourseManager={onOpenCourseManager}
      />

      {/* 4 Interactive Metric Widget Cards (Desktop Drag-and-Swap Reorderable with Spring Layout!) */}
      <section
        aria-label="Ringkasan visual"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {widgetOrder.map((wId) => {
          const isBeingDragged = draggingWidget === wId;
          const isDropHover = dragOverWidget === wId && draggingWidget !== wId;

          const dragProps = {
            draggable: typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
            onDragStart: (e: React.DragEvent<HTMLDivElement>) => {
              if (window.innerWidth < 1024) {
                e.preventDefault();
                return;
              }
              setDraggingWidget(wId);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', wId);
            },
            onDragOver: (e: React.DragEvent<HTMLDivElement>) => {
              e.preventDefault();
              if (draggingWidget && draggingWidget !== wId) {
                setDragOverWidget(wId);
                swapWidgets(draggingWidget, wId);
              }
            },
            onDragEnd: () => {
              setDraggingWidget(null);
              setDragOverWidget(null);
            }
          };

          if (wId === 'tasks') {
            return (
              <motion.div
                key="widget-tasks"
                layout={!reduceMotion}
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="flex"
              >
                <div {...dragProps} className="flex w-full">
                  <button
                    type="button"
                    onClick={() => onNavigate('tasks')}
                    style={{
                      opacity: isBeingDragged ? 0.65 : 1,
                      borderColor: isDropHover ? 'var(--accent)' : undefined
                    }}
                    className="t-sheet hover-border group relative flex w-full flex-col justify-between p-3 text-left transition-colors sm:p-4 lg:cursor-grab lg:active:cursor-grabbing"
                  >
                    <GripHorizontal
                      className="pointer-events-none absolute top-2 right-2 hidden h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-45 lg:block"
                      style={{ color: 'var(--ink-muted)' }}
                    />
                    <div className="flex items-center justify-between">
                      <span className="text-[11.5px] font-medium sm:text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                        Tugas aktif
                      </span>
                      <span
                        className="inline-flex h-5.5 w-5.5 items-center justify-center rounded-lg"
                        style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
                      >
                        <AnimatedNavIcon kind="tasks" className="h-3.5 w-3.5" />
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-end justify-between gap-2">
                      <span
                        className="num text-[22px] leading-none font-semibold tracking-[-0.025em] sm:text-[27px]"
                        style={{ color: metrics.pendingTasks.length > 0 ? 'var(--accent)' : 'var(--ink)' }}
                      >
                        {metrics.pendingTasks.length}
                      </span>
                      <div className="mb-1 flex h-2 w-14 overflow-hidden rounded-full sm:w-16" style={{ backgroundColor: 'var(--border)' }}>
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width:
                              metrics.pendingTasks.length > 0
                                ? `${Math.max(18, Math.round((inProgressCount / metrics.pendingTasks.length) * 100))}%`
                                : '0%',
                            backgroundColor: 'var(--accent)'
                          }}
                        />
                      </div>
                    </div>
                  </button>
                </div>
              </motion.div>
            );
          }

          if (wId === 'progress') {
            return (
              <motion.div
                key="widget-progress"
                layout={!reduceMotion}
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="flex"
              >
                <div {...dragProps} className="flex w-full">
                  <button
                    type="button"
                    onClick={() => onNavigate('tasks')}
                    style={{
                      opacity: isBeingDragged ? 0.65 : 1,
                      borderColor: isDropHover ? 'var(--accent)' : undefined
                    }}
                    className="t-sheet hover-border group relative flex w-full items-center justify-between gap-2 p-3 text-left transition-colors sm:p-4 lg:cursor-grab lg:active:cursor-grabbing"
                  >
                    <GripHorizontal
                      className="pointer-events-none absolute top-2 right-2 hidden h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-45 lg:block"
                      style={{ color: 'var(--ink-muted)' }}
                    />
                    <div>
                      <span className="text-[11.5px] font-medium sm:text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                        Selesai
                      </span>
                      <div className="num mt-2.5 text-[22px] leading-none font-semibold tracking-[-0.025em] sm:text-[27px]">
                        {donePct}%
                      </div>
                    </div>

                    <svg viewBox="0 0 52 52" className="h-10 w-10 shrink-0 -rotate-90 sm:h-12 sm:w-12">
                      <circle
                        cx="26"
                        cy="26"
                        r={radius}
                        fill="none"
                        stroke="var(--border)"
                        strokeWidth="5.5"
                      />
                      <circle
                        cx="26"
                        cy="26"
                        r={radius}
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="5.5"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        className="transition-[stroke-dashoffset] duration-500 ease-out"
                      />
                    </svg>
                  </button>
                </div>
              </motion.div>
            );
          }

          if (wId === 'classes') {
            return (
              <motion.div
                key="widget-classes"
                layout={!reduceMotion}
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="flex"
              >
                <div {...dragProps} className="flex w-full">
                  <button
                    type="button"
                    onClick={() => onNavigate('calendar')}
                    style={{
                      opacity: isBeingDragged ? 0.65 : 1,
                      borderColor: isDropHover ? 'var(--accent)' : undefined
                    }}
                    className="t-sheet hover-border group relative flex w-full flex-col justify-between p-3 text-left transition-colors sm:p-4 lg:cursor-grab lg:active:cursor-grabbing"
                  >
                    <GripHorizontal
                      className="pointer-events-none absolute top-2 right-2 hidden h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-45 lg:block"
                      style={{ color: 'var(--ink-muted)' }}
                    />
                    <span className="text-[11.5px] font-medium sm:text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                      Kelas pekan ini
                    </span>

                    <div className="mt-2.5 flex items-end justify-between gap-2">
                      <span className="num text-[22px] leading-none font-semibold tracking-[-0.025em] sm:text-[27px]">
                        {schedule.length}
                      </span>
                      <span className="mb-0.5 flex h-6 items-end gap-1">
                        {[0, 1, 2, 3, 4, 5].map((dIdx) => {
                          const cnt = schedule.filter((s) => s.day === dIdx).length;
                          const h = cnt === 0 ? 5 : Math.min(22, 8 + cnt * 6);
                          return (
                            <span
                              key={dIdx}
                              className="w-1.5 rounded-full"
                              style={{
                                height: h,
                                backgroundColor:
                                  dIdx === selectedDayIdx ? 'var(--accent)' : 'var(--control)'
                              }}
                            />
                          );
                        })}
                      </span>
                    </div>
                  </button>
                </div>
              </motion.div>
            );
          }

          return (
            <motion.div
              key="widget-patungan"
              layout={!reduceMotion}
              transition={{ type: 'spring', stiffness: 460, damping: 36 }}
              className="flex"
            >
              <div {...dragProps} className="flex w-full">
                <button
                  type="button"
                  onClick={() => onNavigate('patungan')}
                  style={{
                    opacity: isBeingDragged ? 0.65 : 1,
                    borderColor: isDropHover ? 'var(--accent)' : undefined
                  }}
                  className="t-sheet hover-border group relative flex w-full flex-col justify-between p-3 text-left transition-colors sm:p-4 lg:cursor-grab lg:active:cursor-grabbing"
                >
                  <GripHorizontal
                    className="pointer-events-none absolute top-2 right-2 hidden h-3.5 w-3.5 opacity-0 transition-opacity group-hover:opacity-45 lg:block"
                    style={{ color: 'var(--ink-muted)' }}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-medium sm:text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                      Patungan
                    </span>
                    {patungan.length > 0 && (
                      <span className="flex -space-x-1.5">
                        {patungan[0].members.slice(0, 3).map((m) => (
                          <CharacterAvatar
                            key={m.id}
                            name={m.name}
                            size={19}
                            className="ring-1 ring-[var(--bg-surface)]"
                          />
                        ))}
                      </span>
                    )}
                  </div>
                  <span className="num mt-2.5 truncate text-[18.5px] leading-none font-semibold tracking-[-0.025em] sm:text-[23px]">
                    {formatRp(metrics.unpaidTotal)}
                  </span>
                </button>
              </div>
            </motion.div>
          );
        })}
      </section>

      {/* Visual Course Folder Strip: Aligned cleanly to page left margin + Clear '+ Mata kuliah' button */}
      <section aria-labelledby="home-courses-heading">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 id="home-courses-heading" className="text-[13.5px] font-semibold tracking-[-0.01em] sm:text-[14px]">
              Mata kuliah
            </h2>
            <span
              className="num rounded-full border px-2 py-0.2 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border)',
                color: 'var(--ink-muted)'
              }}
            >
              {courses.length}
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenCourseManager}
            className="t-pill t-pill-accent cursor-pointer transition-transform active:scale-95"
          >
            <Plus className="h-3 w-3" />
            <span>Tambah / Kelola</span>
          </button>
        </div>

        <div
          className="no-scrollbar flex gap-2.5 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-3 lg:grid-cols-5"
          style={{ touchAction: 'pan-x pan-y' }}
        >
          {courses.map((c) => {
            const courseTasks = tasks.filter((t) => t.courseId === c.id);
            const courseDone = courseTasks.filter((t) => t.status === 'done').length;
            const ratio = courseTasks.length > 0 ? courseDone / courseTasks.length : 1;

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCourse(c.id)}
                className="t-sheet hover-border group flex w-[132px] shrink-0 flex-col justify-between p-2.5 text-left transition-[border-color,transform] duration-150 active:scale-[0.98] sm:w-auto sm:p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[9px] text-white transition-transform duration-150 group-hover:scale-105 sm:h-8 sm:w-8"
                    style={{ backgroundColor: c.color }}
                  >
                    {getCourseIcon(c.id)}
                  </span>
                  <span
                    className="num text-[11px] font-medium"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    {courseDone}/{courseTasks.length}
                  </span>
                </div>

                <div className="mt-2 truncate text-[12.5px] font-semibold sm:text-[13px]">{c.short}</div>

                <div
                  className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'var(--border)' }}
                >
                  <div
                    className="h-full w-full origin-left rounded-full transition-transform duration-300"
                    style={{ transform: `scaleX(${ratio})`, backgroundColor: c.color }}
                  />
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenCourseManager}
            className="hover-border flex w-[112px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[14px] border border-dashed p-2.5 text-center transition-colors active:scale-[0.98] sm:w-auto"
            style={{
              borderColor: 'var(--control)',
              color: 'var(--ink-muted)',
              backgroundColor: 'transparent'
            }}
          >
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-full"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
            >
              <Plus className="h-3.5 w-3.5" />
            </span>
            <span className="text-[11.5px] font-medium">Matkul baru</span>
          </button>
        </div>
      </section>

      {/* Main 12-Col Workspace Split: 8 Cols Left + 4 Cols Right */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section aria-labelledby="home-urgent-heading">
            <div className="mb-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 id="home-urgent-heading" className="text-[14.5px] font-semibold tracking-[-0.01em]">
                  Tugas terdekat
                </h2>
                <span
                  className="num rounded-full border px-2 py-0.2 text-[11.5px] font-medium"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--ink-muted)'
                  }}
                >
                  {pendingSorted.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium hover:underline"
                style={{ color: 'var(--ink-muted)' }}
              >
                <span>Semua</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {pendingSorted.length === 0 ? (
              <div className="t-sheet flex flex-col items-center justify-center px-6 py-8 text-center">
                <CheckCircle2 className="mb-2 h-6 w-6" style={{ color: 'var(--accent)' }} />
                <div className="text-[13.5px] font-medium">
                  {tasks.length === 0 ? 'Belum ada tugas kuliah' : 'Semua tugas sudah beres'}
                </div>
                {tasks.length === 0 && (
                  <button
                    type="button"
                    onClick={onOpenNewTaskModal}
                    className="t-btn t-btn-secondary t-btn-sm mt-3"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Tugas Pertama</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="t-sheet divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                <AnimatePresence initial={false} mode="popLayout">
                  {pendingSorted.slice(0, 5).map((task) => {
                    const course = getCourse(task.courseId);
                    const due = formatDueLabel(todayIso, task.dueDate, task.dueTime, task.status);
                    const doneSubs = task.subtasks.filter((s) => s.done).length;

                    return (
                      <motion.div
                        key={task.id}
                        layout={!reduceMotion}
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
                        animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
                        transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setCtxMenu({
                            x: e.clientX,
                            y: e.clientY,
                            title: task.title,
                            items: [
                              {
                                id: 'pin',
                                label: task.pinned ? 'Lepas sematan' : 'Sematkan di Sidebar',
                                icon: task.pinned ? (
                                  <PinOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Pin className="h-3.5 w-3.5" />
                                ),
                                onSelect: () => onToggleTaskPin(task.id)
                              },
                              {
                                id: 'focus',
                                label: 'Mulai Fokus 25m',
                                icon: <Timer className="h-3.5 w-3.5" />,
                                onSelect: () => onStartFocus(task.id, true)
                              },
                              {
                                id: 'open',
                                label: 'Detail & lampiran',
                                icon: <ExternalLink className="h-3.5 w-3.5" />,
                                onSelect: () => onOpenTask(task.id)
                              }
                            ]
                          });
                        }}
                        title="Klik kanan untuk menyematkan ke sidebar"
                        className="hover-row group px-3.5 py-2.5 transition-colors sm:px-4 sm:py-3"
                        style={{ borderColor: 'var(--rule)' }}
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3">
                          <TaskCheckbox
                            checked={confirmingTaskId === task.id || task.status === 'done'}
                            onToggle={() =>
                              setConfirmingTaskId((curr) => (curr === task.id ? null : task.id))
                            }
                            label={`Tandai selesai ${task.title}`}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              {task.pinned && (
                                <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--accent)' }} />
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenTask(task.id)}
                                className="truncate text-left text-[13px] font-medium hover:underline sm:text-[13.5px]"
                              >
                                {task.title}
                              </button>
                              {task.priority === 'high' && (
                                <span title="Prioritas utama" className="shrink-0" style={{ color: 'var(--urgent)' }}>
                                  <Flame className="h-3.5 w-3.5 fill-current" />
                                </span>
                              )}
                            </div>

                            <div
                              className="mt-0.5 flex items-center gap-2 text-[11px] sm:text-[11.5px]"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: course.color }}
                                />
                                <span>{course.short}</span>
                              </span>

                              {task.subtasks.length > 0 && (
                                <span className="num inline-flex items-center gap-1" title="Sub-tugas">
                                  <CheckSquare className="h-3 w-3 opacity-70" />
                                  <span>
                                    {doneSubs}/{task.subtasks.length}
                                  </span>
                                </span>
                              )}

                              {task.attachments.length > 0 && (
                                <a
                                  href={task.attachments[0].url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={task.attachments[0].label}
                                  className="num inline-flex items-center gap-1 hover:underline"
                                  style={{ color: 'var(--accent-ink)' }}
                                >
                                  <Paperclip className="h-3 w-3" />
                                  <span>{task.attachments.length}</span>
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="ml-auto flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onStartFocus(task.id, true)}
                              title="Mulai sesi fokus 25 menit"
                              aria-label={`Fokus pada ${task.title}`}
                              className="t-btn t-btn-ghost t-btn-sm hidden !h-7 !w-7 !p-0 opacity-0 transition-opacity group-hover:opacity-100 sm:inline-flex"
                            >
                              <Timer className="h-3.5 w-3.5" />
                            </button>

                            {task.status === 'progress' && (
                              <span
                                title="Sedang dikerjakan"
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: 'var(--accent)' }}
                              />
                            )}

                            <span
                              className={`t-pill num ${
                                due.tone === 'urgent'
                                  ? 't-pill-urgent'
                                  : due.tone === 'soon'
                                    ? 't-pill-accent'
                                    : 't-pill-neutral'
                              }`}
                            >
                              {due.text}
                            </span>
                          </div>
                        </div>

                        {/* Accidental-tap completion confirmation bar */}
                        <AnimatePresence initial={false}>
                          {confirmingTaskId === task.id && (
                            <motion.div
                              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                              className="overflow-hidden"
                            >
                              <div
                                ref={(el) => {
                                  if (el) {
                                    window.setTimeout(() => {
                                      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                                    }, 175);
                                  }
                                }}
                                className="mt-2 flex items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[11.5px]"
                                style={{
                                  scrollMarginBottom: '118px',
                                  backgroundColor: 'var(--accent-soft)',
                                  borderColor: 'var(--border)',
                                  color: 'var(--ink)'
                                }}
                              >
                                <span className="font-medium">Tandai tugas ini sudah selesai?</span>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setConfirmingTaskId(null)}
                                    className="rounded-full border px-2.5 py-0.5 font-medium transition-transform active:scale-95"
                                    style={{
                                      backgroundColor: 'var(--bg-surface)',
                                      borderColor: 'var(--border)',
                                      color: 'var(--ink-muted)'
                                    }}
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmingTaskId(null);
                                      onToggleTaskDone(task.id);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold text-white transition-transform active:scale-95"
                                    style={{ backgroundColor: 'var(--accent)' }}
                                  >
                                    <Check className="h-3 w-3" />
                                    <span>Selesai</span>
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </section>

          {/* Bottom Split: Right-Click Pinnable Notes + Partial-Aware Patungan */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <section aria-labelledby="home-notes-heading">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 id="home-notes-heading" className="text-[14.5px] font-semibold tracking-[-0.01em]">
                  Catatan
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('notes')}
                  className="text-[12.5px] font-medium hover:underline"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Buka
                </button>
              </div>

              <div className="t-sheet divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                {sortedNotes.length === 0 ? (
                  <div className="px-4 py-7 text-center text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                    Belum ada catatan. Buka menu <strong>Catatan</strong> untuk mulai menulis.
                  </div>
                ) : (
                  sortedNotes.slice(0, 3).map((note) => {
                  const c = getCourse(note.courseId);
                  const todos = note.blocks.filter((b) => b.type === 'todo');
                  const doneTodos = todos.filter((b) => b.done).length;

                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        onOpenNote(note.id);
                        onNavigate('notes');
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setCtxMenu({
                          x: e.clientX,
                          y: e.clientY,
                          title: note.title,
                          items: [
                            {
                              id: 'pin',
                              label: note.pinned ? 'Lepas sematan' : 'Sematkan di Sidebar',
                              icon: note.pinned ? (
                                <PinOff className="h-3.5 w-3.5" />
                              ) : (
                                <Pin className="h-3.5 w-3.5" />
                              ),
                              onSelect: () => onToggleNotePin(note.id)
                            },
                            {
                              id: 'open',
                              label: 'Buka catatan',
                              icon: <ExternalLink className="h-3.5 w-3.5" />,
                              onSelect: () => {
                                onOpenNote(note.id);
                                onNavigate('notes');
                              }
                            }
                          ]
                        });
                      }}
                      title="Klik kanan untuk menyematkan ke sidebar"
                      className="hover-row flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors"
                      style={{ borderColor: 'var(--rule)' }}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-5 w-1 shrink-0 rounded-full"
                          style={{ backgroundColor: c.color }}
                          title={c.short}
                        />
                        <span className="truncate text-[13.5px] font-medium">{note.title}</span>
                        {note.pinned && (
                          <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--accent)' }} />
                        )}
                      </div>

                      {todos.length > 0 && (
                        <span className="t-pill t-pill-neutral num shrink-0">
                          {doneTodos}/{todos.length}
                        </span>
                      )}
                    </button>
                  );
                })
                )}
              </div>
            </section>

            {/* Patungan Preview with Partial/Full Awareness */}
            <section aria-labelledby="home-patungan-heading">
              <div className="mb-2.5 flex items-center justify-between">
                <h2
                  id="home-patungan-heading"
                  className="text-[14.5px] font-semibold tracking-[-0.01em]"
                >
                  Patungan
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('patungan')}
                  className="text-[12.5px] font-medium hover:underline"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Cicil / Kelola
                </button>
              </div>

              <div className="t-sheet divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                {patungan.length === 0 ? (
                  <div className="px-4 py-7 text-center text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                    Belum ada iuran patungan kelompok aktif.
                  </div>
                ) : (
                  patungan.slice(0, 1).map((p) => {
                  const total = p.members.reduce((s, m) => s + m.share, 0);
                  const collected = p.members.reduce((s, m) => s + getMemberPaidAmount(m), 0);
                  const pct = total > 0 ? Math.round((collected / total) * 100) : 0;

                  return (
                    <div key={p.id} className="p-4" style={{ borderColor: 'var(--rule)' }}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[13.5px] font-semibold">{p.title}</span>
                        <span className="num shrink-0 text-[12.5px] font-semibold" style={{ color: 'var(--accent-ink)' }}>
                          {formatRp(collected)} / {formatRp(total)}
                        </span>
                      </div>

                      <div
                        className="my-2.5 h-1.5 w-full overflow-hidden rounded-full"
                        style={{ backgroundColor: 'var(--border)' }}
                      >
                        <div
                          className="h-full w-full origin-left rounded-full transition-transform duration-250 ease-out"
                          style={{ transform: `scaleX(${pct / 100})`, backgroundColor: 'var(--accent)' }}
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {p.members.map((m) => {
                          const paidAmt = getMemberPaidAmount(m);
                          const isFull = paidAmt >= m.share && m.share > 0;
                          const isPartial = paidAmt > 0 && paidAmt < m.share;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => onToggleMemberPaid(p.id, m.id)}
                              title={`${m.name} (${formatRp(paidAmt)} / ${formatRp(m.share)})`}
                              className="inline-flex items-center gap-1.5 rounded-full border py-0.5 pr-2 pl-0.5 text-[11.5px] transition-transform active:scale-95"
                              style={{
                                backgroundColor: isFull
                                  ? 'var(--ok-soft)'
                                  : isPartial
                                    ? 'var(--warn-soft)'
                                    : 'var(--bg-subtle)',
                                borderColor: isFull || isPartial ? 'transparent' : 'var(--border)',
                                color: isFull
                                  ? 'var(--ok-ink)'
                                  : isPartial
                                    ? 'var(--warn-ink)'
                                    : 'var(--ink)'
                              }}
                            >
                              <CharacterAvatar name={m.name} size={20} />
                              <span className="font-medium">{m.name}</span>
                              {isFull ? (
                                <Check className="h-3 w-3" />
                              ) : isPartial ? (
                                <span className="num text-[10.5px] font-semibold">
                                  {Math.round((paidAmt / m.share) * 100)}%
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
                )}
              </div>
            </section>
          </div>
        </div>

        {/* RIGHT 4 COLS: 7-Day Week Strip & Day Schedule */}
        <aside className="space-y-2.5 lg:col-span-4" aria-labelledby="home-week-heading">
          <div className="flex items-center justify-between">
            <h2 id="home-week-heading" className="text-[14.5px] font-semibold tracking-[-0.01em]">
              Pekan ini
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-[12.5px] font-medium hover:underline"
              style={{ color: 'var(--ink-muted)' }}
            >
              Kalender
            </button>
          </div>

          <div className="t-sheet p-4">
            <div
              role="tablist"
              aria-label="Pilih hari pekan ini"
              className="grid grid-cols-7 gap-1"
            >
              {weekDates.map((d) => {
                const isToday = d.iso === todayIso;
                const isSelected = selectedDayIdx === d.dayIdx;
                const hasDue = tasks.some((t) => t.dueDate === d.iso && t.status !== 'done');
                const hasClass = schedule.some((s) => s.day === d.dayIdx);

                return (
                  <button
                    key={d.iso}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedDayIdx(d.dayIdx)}
                    className="flex flex-col items-center gap-1 rounded-[10px] border py-2 transition-colors"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--primary)'
                        : isToday
                          ? 'var(--accent-soft)'
                          : 'transparent',
                      borderColor: isSelected
                        ? 'var(--primary)'
                        : isToday
                          ? 'var(--accent)'
                          : 'transparent',
                      color: isSelected ? 'var(--primary-ink)' : 'var(--ink)'
                    }}
                  >
                    <span
                      className="text-[11px]"
                      style={{
                        color: isSelected ? 'var(--primary-ink)' : 'var(--ink-muted)',
                        opacity: isSelected ? 0.85 : 1
                      }}
                    >
                      {d.abbr}
                    </span>
                    <span className="num text-[14px] font-semibold">{d.num}</span>
                    <span className="flex h-1.5 items-center gap-0.5">
                      {hasDue && (
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: isSelected ? 'var(--primary-ink)' : 'var(--accent)'
                          }}
                        />
                      )}
                      {hasClass && !hasDue && (
                        <span
                          className="h-1 w-2 rounded-full"
                          style={{
                            backgroundColor: isSelected ? 'var(--primary-ink)' : 'var(--control)'
                          }}
                        />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between text-[12px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                <span>{getDayNameMon0(chosenDay.dayIdx)}, {formatShortDateId(chosenDay.iso)}</span>
                <span className="num">{classesForSelectedDay.length} kelas</span>
              </div>

              {classesForSelectedDay.length === 0 && tasksForSelectedDay.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed px-3 py-6 text-center text-[12.5px]"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
                >
                  Hari bebas kuliah &amp; tenggat.
                </div>
              ) : (
                <div className="space-y-2">
                  {classesForSelectedDay.map((s) => {
                    const c = getCourse(s.courseId);
                    return (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5"
                        style={{
                          borderColor: 'var(--border)',
                          backgroundColor: 'var(--bg-canvas)'
                        }}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="h-7 w-1 shrink-0 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-[13px] font-semibold">{c.short}</div>
                            <div className="truncate text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
                              {s.room}
                            </div>
                          </div>
                        </div>
                        <span
                          className="num shrink-0 rounded-md px-2 py-0.5 text-[11.5px] font-medium"
                          style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--accent-ink)' }}
                        >
                          {s.startTime}
                        </span>
                      </div>
                    );
                  })}

                  {tasksForSelectedDay.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onOpenTask(t.id)}
                      className="hover-border flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: 'var(--urgent-soft)'
                      }}
                    >
                      <span className="truncate text-[12.5px] font-medium" style={{ color: 'var(--urgent-ink)' }}>
                        {t.title}
                      </span>
                      <span
                        className="num shrink-0 text-[11.5px] font-semibold"
                        style={{ color: 'var(--urgent)' }}
                      >
                        {t.dueTime}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      <PinContextMenu menu={ctxMenu} onClose={() => setCtxMenu(null)} />
    </div>
  );
}
