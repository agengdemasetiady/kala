import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  CheckSquare,
  Flame,
  FolderPlus,
  GripVertical,
  Paperclip,
  Pin,
  PinOff,
  Plus,
  Search,
  Timer,
  X
} from 'lucide-react';
import { CustomSelect } from '../components/CustomSelect';
import { PinContextMenu, type ContextMenuState } from '../components/PinContextMenu';
import { QuickCaptureBar } from '../components/QuickCaptureBar';
import { SegmentedControl } from '../components/SegmentedControl';
import { TaskCheckbox } from '../components/TaskCheckbox';
import { formatDueLabel, statusMeta } from '../lib/format';
import type { Course, TaskItem, TaskPriority, TaskStatus } from '../types';

interface TasksViewProps {
  todayIso: string;
  courses: Course[];
  tasks: TaskItem[];
  courseFilter: string;
  onChangeCourseFilter: (courseId: string) => void;
  getCourse: (id?: string) => Course;
  onAddTaskQuick: (task: Omit<TaskItem, 'id'>) => void;
  onOpenNewTaskModal: () => void;
  onOpenTask: (taskId: string) => void;
  onToggleTaskDone: (taskId: string) => void;
  onToggleTaskPin: (taskId: string) => void;
  onMoveTaskStatus: (taskId: string, next: TaskStatus) => void;
  onStartFocus: (taskId: string) => void;
  onOpenCourseManager?: () => void;
}

export function TasksView({
  todayIso,
  courses,
  tasks,
  courseFilter,
  onChangeCourseFilter,
  getCourse,
  onAddTaskQuick,
  onOpenNewTaskModal,
  onOpenTask,
  onToggleTaskDone,
  onToggleTaskPin,
  onMoveTaskStatus,
  onStartFocus,
  onOpenCourseManager
}: TasksViewProps) {
  const reduceMotion = useReducedMotion();
  const [ctxMenu, setCtxMenu] = useState<ContextMenuState | null>(null);
  const [confirmingTaskId, setConfirmingTaskId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | TaskStatus>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [mode, setMode] = useState<'list' | 'board'>('list');
  const [search, setSearch] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTargetCol, setDropTargetCol] = useState<TaskStatus | null>(null);

  const filtered = useMemo(() => {
    return tasks
      .filter((t) => {
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
        if (courseFilter !== 'all' && t.courseId !== courseFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const inTitle = t.title.toLowerCase().includes(q);
          const inNotes = t.notes.toLowerCase().includes(q);
          if (!inTitle && !inNotes) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return 1;
        if (a.status !== 'done' && b.status === 'done') return -1;
        if (Boolean(b.pinned) !== Boolean(a.pinned)) {
          return Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
        }
        return a.dueDate.localeCompare(b.dueDate) || a.dueTime.localeCompare(b.dueTime);
      });
  }, [tasks, statusFilter, priorityFilter, courseFilter, search]);

  const counts = useMemo(
    () => ({
      all: tasks.length,
      todo: tasks.filter((t) => t.status === 'todo').length,
      progress: tasks.filter((t) => t.status === 'progress').length,
      done: tasks.filter((t) => t.status === 'done').length
    }),
    [tasks]
  );

  const cycleStatus = (task: TaskItem) => {
    const next: TaskStatus =
      task.status === 'todo' ? 'progress' : task.status === 'progress' ? 'done' : 'todo';
    onMoveTaskStatus(task.id, next);
  };

  const columns: Array<{ key: TaskStatus; title: string }> = [
    { key: 'todo', title: 'Belum mulai' },
    { key: 'progress', title: 'Sedang dikerjakan' },
    { key: 'done', title: 'Sudah diserahkan' }
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Desktop Header (MobileTopBar already renders title + '+' on mobile) */}
      <header className="hidden items-center justify-between gap-3 lg:flex">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">Tugas</h1>

        <button type="button" onClick={onOpenNewTaskModal} className="t-btn t-btn-primary t-btn-sm">
          <Plus className="h-4 w-4" />
          <span>Tugas baru</span>
        </button>
      </header>

      {/* Inline Quick Capture */}
      <QuickCaptureBar
        todayIso={todayIso}
        courses={courses}
        defaultCourseId={courseFilter}
        onAddTask={onAddTaskQuick}
        onOpenNewTaskModal={onOpenNewTaskModal}
        onOpenCourseManager={onOpenCourseManager}
      />

      {/* Dedicated Prominent Mata Kuliah Bar (Clearly Highlighted, Never Hidden Between Filters!) */}
      <section
        aria-label="Folder mata kuliah"
        className="t-sheet space-y-2.5 p-3 sm:p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-semibold">Folder Mata Kuliah</span>
            <span
              className="num rounded-full border px-2 py-0.2 text-[11px] font-medium"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border)',
                color: 'var(--ink-muted)'
              }}
            >
              {courses.length} matkul
            </span>
          </div>

          {onOpenCourseManager && (
            <button
              type="button"
              onClick={onOpenCourseManager}
              className="t-btn t-btn-accent t-btn-sm !h-7.5 !px-3 !text-[12px]"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>Tambah Mata Kuliah</span>
            </button>
          )}
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => onChangeCourseFilter('all')}
            className="inline-flex h-7.5 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-all active:scale-95"
            style={{
              backgroundColor: courseFilter === 'all' ? 'var(--primary)' : 'var(--bg-canvas)',
              borderColor: courseFilter === 'all' ? 'var(--primary)' : 'var(--border)',
              color: courseFilter === 'all' ? 'var(--primary-ink)' : 'var(--ink-muted)'
            }}
          >
            <span>Semua</span>
            <span className="num text-[10.5px] opacity-80">{tasks.length}</span>
          </button>

          {courses.map((c) => {
            const selected = courseFilter === c.id;
            const cnt = tasks.filter((t) => t.courseId === c.id && t.status !== 'done').length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onChangeCourseFilter(selected ? 'all' : c.id)}
                className="inline-flex h-7.5 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-all active:scale-95"
                style={{
                  backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                  borderColor: selected ? 'var(--accent)' : 'var(--border)',
                  color: selected ? 'var(--accent-ink)' : 'var(--ink)'
                }}
              >
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                <span>{c.short}</span>
                {cnt > 0 && (
                  <span
                    className="num rounded-full px-1.5 text-[10.5px] font-semibold"
                    style={{
                      backgroundColor: selected ? 'var(--bg-surface)' : 'var(--bg-subtle)',
                      color: selected ? 'var(--accent-ink)' : 'var(--ink-muted)'
                    }}
                  >
                    {cnt}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Filter Toolbar - Zero horizontal page overflow on 360px phones */}
      <div className="space-y-2.5">
        <div className="no-scrollbar -mx-4 flex items-center overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <SegmentedControl
            id="task-status-filter"
            ariaLabel="Filter status tugas"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'Semua', count: counts.all },
              { value: 'todo', label: 'Belum mulai', count: counts.todo },
              { value: 'progress', label: 'Dikerjakan', count: counts.progress },
              { value: 'done', label: 'Diserahkan', count: counts.done }
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <CustomSelect
              ariaLabel="Filter mata kuliah"
              variant="pill"
              value={courseFilter}
              onChange={onChangeCourseFilter}
              options={[
                { value: 'all', label: 'Semua matkul' },
                ...courses.map((c) => ({
                  value: c.id,
                  label: c.short,
                  sub: c.name,
                  color: c.color,
                  badge: `${c.sks} SKS`
                }))
              ]}
              footerAction={
                onOpenCourseManager
                  ? {
                      label: 'Tambah / Kelola Mata Kuliah',
                      onClick: onOpenCourseManager
                    }
                  : undefined
              }
            />

            <CustomSelect
              ariaLabel="Filter prioritas"
              variant="pill"
              align="left"
              mobileAlign="right"
              value={priorityFilter}
              onChange={setPriorityFilter}
              options={[
                { value: 'all', label: 'Prioritas' },
                {
                  value: 'high',
                  label: 'Prioritas utama',
                  icon: <Flame className="h-3.5 w-3.5" style={{ color: 'var(--urgent)' }} />
                },
                { value: 'normal', label: 'Normal' },
                { value: 'low', label: 'Santai' }
              ]}
            />

            {(courseFilter !== 'all' || priorityFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  onChangeCourseFilter('all');
                  setPriorityFilter('all');
                }}
                className="t-btn t-btn-ghost t-btn-sm !h-7 !px-2 !text-[12px]"
              >
                <X className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:flex-initial">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--ink-faint)' }}
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari tugas..."
                aria-label="Cari judul atau catatan tugas"
                className="t-input !h-8.5 w-full !rounded-full !pl-8 !text-[13px] sm:w-[210px]"
              />
            </div>

            <SegmentedControl
              id="task-view-mode"
              ariaLabel="Mode tampilan tugas"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'list', label: 'Daftar' },
                { value: 'board', label: 'Papan' }
              ]}
            />

            <button
              type="button"
              onClick={onOpenNewTaskModal}
              aria-label="Tambah tugas baru"
              className="t-btn t-btn-primary t-btn-sm shrink-0 !h-8.5 !px-3 lg:hidden"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* VIEW MODE 1: HAIRLINE LIST */}
      {mode === 'list' ? (
        filtered.length === 0 ? (
          <div className="t-sheet px-6 py-12 text-center">
            <div className="text-[14px] font-medium">Tidak ada tugas yang cocok dengan filter ini</div>
            <p className="mt-1 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
              Ubah filter status/mata kuliah atau tambahkan tugas baru di atas.
            </p>
          </div>
        ) : (
          <div className="t-sheet divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            <AnimatePresence initial={false} mode="popLayout">
              {filtered.map((task) => {
                const course = getCourse(task.courseId);
                const due = formatDueLabel(todayIso, task.dueDate, task.dueTime, task.status);
                const st = statusMeta(task.status);
                const doneSubs = task.subtasks.filter((s) => s.done).length;
                const isDone = task.status === 'done';

                return (
                  <motion.div
                    key={task.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    animate={reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
                    transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                    onClick={() => onOpenTask(task.id)}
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
                            onSelect: () => onStartFocus(task.id)
                          }
                        ]
                      });
                    }}
                    title="Klik kanan untuk menyematkan ke sidebar"
                    className="hover-row group cursor-pointer px-3.5 py-2.5 transition-colors sm:px-4 sm:py-3"
                    style={{ borderColor: 'var(--rule)' }}
                  >
                    <div className="flex items-start gap-2.5 sm:items-center sm:gap-3">
                      <div className="pt-0.5 sm:pt-0">
                        <TaskCheckbox
                          checked={confirmingTaskId === task.id || isDone}
                          onToggle={() => {
                            if (isDone) {
                              onToggleTaskDone(task.id);
                            } else {
                              setConfirmingTaskId((curr) => (curr === task.id ? null : task.id));
                            }
                          }}
                          label={`Ubah status selesai ${task.title}`}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          {task.pinned && (
                            <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--accent)' }} />
                          )}
                          <span
                            className="line-clamp-2 text-[13px] leading-snug font-medium sm:truncate sm:text-[13.5px]"
                            style={{
                              textDecoration: isDone ? 'line-through' : undefined,
                              color: isDone ? 'var(--ink-muted)' : 'var(--ink)'
                            }}
                          >
                            {task.title}
                          </span>
                        {task.priority === 'high' && !isDone && (
                          <span title="Prioritas utama" className="shrink-0" style={{ color: 'var(--urgent)' }}>
                            <Flame className="h-3.5 w-3.5 fill-current" />
                          </span>
                        )}
                      </div>

                      <div
                        className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] sm:text-[12px]"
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
                          <span className="num inline-flex items-center gap-1">
                            <CheckSquare className="h-3 w-3 opacity-70" />
                            <span>{doneSubs}/{task.subtasks.length}</span>
                          </span>
                        )}

                        {task.attachments.map((att) => (
                          <a
                            key={att.id}
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title={att.label}
                            className="inline-flex items-center gap-1 font-medium hover:underline"
                            style={{ color: 'var(--accent-ink)' }}
                          >
                            <Paperclip className="h-3 w-3" />
                            <span className="max-w-[125px] truncate">{att.label}</span>
                          </a>
                        ))}
                      </div>

                      {/* Mobile compact status + due row inside card content */}
                      <div className="mt-2 flex flex-wrap items-center gap-2 sm:hidden">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            cycleStatus(task);
                          }}
                          className={`t-pill ${st.pillClass} transition-transform active:scale-95`}
                        >
                          {st.label}
                        </button>
                        <span
                          className="num text-[11.5px] font-medium"
                          style={{
                            color:
                              due.tone === 'urgent'
                                ? 'var(--urgent)'
                                : due.tone === 'soon'
                                  ? 'var(--accent-ink)'
                                  : 'var(--ink-muted)'
                          }}
                        >
                          {due.text}
                        </span>
                      </div>
                    </div>

                    <div className="ml-auto hidden shrink-0 items-center gap-2.5 sm:flex">
                      {!isDone && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartFocus(task.id);
                          }}
                          className="t-btn t-btn-ghost t-btn-sm hidden !h-7 !px-2 opacity-0 transition-opacity group-hover:opacity-100 sm:inline-flex"
                        >
                          <Timer className="h-3.5 w-3.5" />
                          <span>Fokus</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          cycleStatus(task);
                        }}
                        title="Klik untuk putar status tugas"
                        className={`t-pill ${st.pillClass} transition-transform active:scale-95`}
                      >
                        {st.label}
                      </button>

                      <span
                        className="num min-w-[88px] text-right text-[12px] font-medium whitespace-nowrap"
                        style={{
                          color:
                            due.tone === 'urgent'
                              ? 'var(--urgent)'
                              : due.tone === 'soon'
                                ? 'var(--accent-ink)'
                                : 'var(--ink-muted)'
                        }}
                      >
                        {due.text}
                      </span>
                    </div>
                  </div>

                  {/* Accidental-tap completion confirmation bar */}
                  <AnimatePresence initial={false}>
                    {confirmingTaskId === task.id && !isDone && (
                      <motion.div
                        initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                        transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
                        onClick={(e) => e.stopPropagation()}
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
                          <span className="font-medium">Tandai tugas ini selesai?</span>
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
        )
      ) : (
        /* VIEW MODE 2: DRAGGABLE KANBAN BOARD */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {columns.map((col) => {
            const colTasks = filtered.filter((t) => t.status === col.key);
            const isDropOver = dropTargetCol === col.key;

            return (
              <div
                key={col.key}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTargetCol(col.key);
                }}
                onDragLeave={() => {
                  if (dropTargetCol === col.key) setDropTargetCol(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
                  if (id) onMoveTaskStatus(id, col.key);
                  setDraggedTaskId(null);
                  setDropTargetCol(null);
                }}
                className="flex min-h-[320px] flex-col rounded-[14px] border p-3 transition-colors"
                style={{
                  backgroundColor: isDropOver ? 'var(--accent-soft)' : 'var(--bg-sidebar)',
                  borderColor: isDropOver ? 'var(--accent)' : 'var(--border)'
                }}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-[13.5px] font-semibold">{col.title}</span>
                  <span
                    className="num rounded-full border px-2 py-0.2 text-[11.5px] font-medium"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border)',
                      color: 'var(--ink-muted)'
                    }}
                  >
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5">
                  {colTasks.length === 0 ? (
                    <div
                      className="rounded-xl border border-dashed px-4 py-8 text-center text-[12.5px]"
                      style={{ borderColor: 'var(--control)', color: 'var(--ink-muted)' }}
                    >
                      Seret kartu tugas ke kolom ini
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const course = getCourse(task.courseId);
                      const due = formatDueLabel(todayIso, task.dueDate, task.dueTime, task.status);
                      const doneSubs = task.subtasks.filter((s) => s.done).length;

                      return (
                        <div
                          key={task.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedTaskId(task.id);
                            e.dataTransfer.setData('text/plain', task.id);
                            e.dataTransfer.effectAllowed = 'move';
                          }}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDropTargetCol(null);
                          }}
                          className="hover-border rounded-xl border p-3.5 transition-colors active:cursor-grabbing"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border)',
                            opacity: draggedTaskId === task.id ? 0.55 : 1
                          }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: course.color }}
                              />
                              <span>{course.short}</span>
                            </span>
                            <GripVertical className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--ink-faint)' }} />
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenTask(task.id)}
                            className="mt-1.5 block w-full text-left text-[13.5px] leading-snug font-medium hover:underline"
                          >
                            {task.title}
                          </button>

                          <div
                            className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px]"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            <span
                              className="num font-medium"
                              style={{
                                color:
                                  due.tone === 'urgent'
                                    ? 'var(--urgent)'
                                    : due.tone === 'soon'
                                      ? 'var(--accent-ink)'
                                      : 'var(--ink-muted)'
                              }}
                            >
                              {due.text}
                            </span>

                            <div className="flex items-center gap-2">
                              {task.subtasks.length > 0 && (
                                <span className="num">
                                  {doneSubs}/{task.subtasks.length}
                                </span>
                              )}
                              {task.attachments.length > 0 && (
                                <span className="inline-flex items-center gap-0.5" style={{ color: 'var(--accent-ink)' }}>
                                  <Paperclip className="h-3 w-3" />
                                  <span className="num">{task.attachments.length}</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {col.key !== 'done' && (
                            <div
                              className="mt-3 flex items-center justify-between border-t pt-2.5"
                              style={{ borderColor: 'var(--rule)' }}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onStartFocus(task.id);
                                }}
                                className="text-[12px] font-medium hover:underline"
                                style={{ color: 'var(--ink-muted)' }}
                              >
                                Fokus 25m
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMoveTaskStatus(task.id, col.key === 'todo' ? 'progress' : 'done');
                                }}
                                className="inline-flex items-center gap-1 text-[12px] font-medium hover:underline"
                                style={{ color: 'var(--accent-ink)' }}
                              >
                                <span>{col.key === 'todo' ? 'Mulai kerjakan' : 'Serahkan'}</span>
                                <ArrowRight className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PinContextMenu menu={ctxMenu} onClose={() => setCtxMenu(null)} />
    </div>
  );
}
