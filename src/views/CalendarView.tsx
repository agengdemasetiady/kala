import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Trash2
} from 'lucide-react';
import { CustomTimePicker } from '../components/CustomDateTimePicker';
import { CustomSelect } from '../components/CustomSelect';
import { ResponsiveSheet } from '../components/ResponsiveSheet';
import { SegmentedControl } from '../components/SegmentedControl';
import {
  addDaysIso,
  formatFullDateId,
  formatShortDateId,
  getDayIndexMon0,
  getDayNameMon0,
  getMonthTitleId,
  getWeekDates,
  statusMeta
} from '../lib/format';
import type { ClassSession, Course, TaskItem } from '../types';

type CalendarMode = 'day' | 'month' | 'year' | 'timetable';
const CAL_MODE_ORDER: CalendarMode[] = ['day', 'month', 'year', 'timetable'];

const CAL_MODE_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 18,
    y: 6,
    scale: 0.99,
    filter: 'blur(3px)'
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const }
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -16,
    scale: 0.99,
    filter: 'blur(2px)',
    transition: { duration: 0.22, ease: [0.32, 0, 0.67, 0] as const }
  })
};

const SHORT_MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

interface CalendarViewProps {
  todayIso: string;
  courses: Course[];
  schedule: ClassSession[];
  tasks: TaskItem[];
  getCourse: (id?: string) => Course;
  onOpenTask: (taskId: string) => void;
  onOpenNewTaskOnDate: (isoDate: string) => void;
  onAddClassSession: (session: Omit<ClassSession, 'id'>) => void;
  onDeleteClassSession: (id: string) => void;
  onOpenCourseManager?: () => void;
}

function buildMonthGrid(year: number, month0: number) {
  const firstDay = new Date(year, month0, 1);
  const startWeekday = (firstDay.getDay() + 6) % 7; // Mon=0..Sun=6
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const prevMonthDays = new Date(year, month0, 0).getDate();
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

  return Array.from({ length: totalCells }, (_, i) => {
    let dayNum: number;
    let m = month0;
    let y = year;
    let isOther = false;

    if (i < startWeekday) {
      dayNum = prevMonthDays - startWeekday + i + 1;
      m = month0 - 1;
      if (m < 0) {
        m = 11;
        y -= 1;
      }
      isOther = true;
    } else if (i >= startWeekday + daysInMonth) {
      dayNum = i - (startWeekday + daysInMonth) + 1;
      m = month0 + 1;
      if (m > 11) {
        m = 0;
        y += 1;
      }
      isOther = true;
    } else {
      dayNum = i - startWeekday + 1;
    }

    const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    return { dayNum, iso, isOther };
  });
}

export function CalendarView({
  todayIso,
  courses,
  schedule,
  tasks,
  getCourse,
  onOpenTask,
  onOpenNewTaskOnDate,
  onAddClassSession,
  onDeleteClassSession,
  onOpenCourseManager
}: CalendarViewProps) {
  const reduceMotion = useReducedMotion();
  const initDate = new Date(`${todayIso}T00:00:00`);
  const [calMode, setCalMode] = useState<CalendarMode>('month');
  const [calDir, setCalDir] = useState<1 | -1>(1);

  const switchCalMode = (next: CalendarMode) => {
    if (next === calMode) return;
    setCalDir(CAL_MODE_ORDER.indexOf(next) >= CAL_MODE_ORDER.indexOf(calMode) ? 1 : -1);
    setCalMode(next);
  };
  const [year, setYear] = useState(initDate.getFullYear());
  const [month0, setMonth0] = useState(initDate.getMonth());
  const [selectedIso, setSelectedIso] = useState(todayIso);
  const [addClassOpen, setAddClassOpen] = useState(false);

  // Add class form state
  const [day, setDay] = useState(0);
  const [courseId, setCourseId] = useState(courses[0]?.id || 'umum');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:40');
  const [room, setRoom] = useState('Gedung A - R.101');
  const [sessionType, setSessionType] = useState<ClassSession['type']>('Kuliah');
  const [roomError, setRoomError] = useState('');

  const tomorrowIso = useMemo(() => addDaysIso(todayIso, 1), [todayIso]);

  const cells = useMemo(() => buildMonthGrid(year, month0), [year, month0]);

  const monthPrefix = `${year}-${String(month0 + 1).padStart(2, '0')}-`;
  const monthTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.dueDate.startsWith(monthPrefix))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.dueTime.localeCompare(b.dueTime)),
    [tasks, monthPrefix]
  );

  const yearPrefix = `${year}-`;
  const yearTasksCount = useMemo(
    () => tasks.filter((t) => t.dueDate.startsWith(yearPrefix)).length,
    [tasks, yearPrefix]
  );

  const selectedDayIdx = getDayIndexMon0(selectedIso);
  const selectedClasses = useMemo(
    () =>
      schedule
        .filter((s) => s.day === selectedDayIdx)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [schedule, selectedDayIdx]
  );
  const selectedTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.dueDate === selectedIso)
        .sort((a, b) => a.dueTime.localeCompare(b.dueTime)),
    [tasks, selectedIso]
  );

  const tomorrowAgendaCount = useMemo(() => {
    const tmrDayIdx = getDayIndexMon0(tomorrowIso);
    const tmrTasks = tasks.filter((t) => t.dueDate === tomorrowIso && t.status !== 'done').length;
    const tmrClasses = schedule.filter((s) => s.day === tmrDayIdx).length;
    return { tmrTasks, tmrClasses, total: tmrTasks + tmrClasses };
  }, [schedule, tasks, tomorrowIso]);

  const dayStripDates = useMemo(() => getWeekDates(selectedIso), [selectedIso]);

  const selectDateAndSyncMonth = (iso: string) => {
    setSelectedIso(iso);
    const d = new Date(`${iso}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      setYear(d.getFullYear());
      setMonth0(d.getMonth());
    }
  };

  const prevMonth = () => {
    if (month0 === 0) {
      setMonth0(11);
      setYear((y) => y - 1);
    } else {
      setMonth0((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month0 === 11) {
      setMonth0(0);
      setYear((y) => y + 1);
    } else {
      setMonth0((m) => m + 1);
    }
  };

  const goToday = () => {
    selectDateAndSyncMonth(todayIso);
  };

  const submitClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!room.trim()) {
      setRoomError('Isi nama gedung atau ruangan kuliah terlebih dahulu.');
      return;
    }
    onAddClassSession({
      day,
      courseId: courses.some((c) => c.id === courseId) ? courseId : courses[0]?.id || 'umum',
      startTime,
      endTime,
      room: room.trim(),
      type: sessionType
    });
    setRoomError('');
    setAddClassOpen(false);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Unified Header with Google-Calendar-style Mode Switcher: Hari | Bulan | Tahun | KRS */}
      <header className="flex flex-col justify-between gap-3 lg:flex-row lg:items-end">
        <div className="hidden lg:block">
          <h1 className="text-[23px] font-semibold tracking-[-0.02em]">Kalender &amp; Jadwal</h1>
          <p className="mt-0.5 text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
            Lihat agenda per hari, ringkasan bulan, ikhtisar setahun penuh, atau jadwal KRS mingguan.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <div className="min-w-0 flex-1 sm:flex-initial">
            <SegmentedControl
              id="calendar-mode"
              ariaLabel="Mode tampilan kalender"
              fullWidth
              value={calMode}
              onChange={switchCalMode}
              options={[
                { value: 'day', label: 'Hari' },
                { value: 'month', label: 'Bulan' },
                { value: 'year', label: 'Tahun' },
                { value: 'timetable', label: 'KRS' }
              ]}
            />
          </div>

          {calMode === 'timetable' ? (
            <button
              type="button"
              onClick={() => setAddClassOpen(true)}
              className="t-btn t-btn-primary t-btn-sm shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Kelas</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenNewTaskOnDate(selectedIso)}
              className="t-btn t-btn-primary t-btn-sm shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Tugas</span>
            </button>
          )}
        </div>
      </header>

      <div className="relative">
      <AnimatePresence mode="popLayout" initial={false} custom={calDir}>
        <motion.div
          key={calMode}
          custom={calDir}
          variants={reduceMotion ? undefined : CAL_MODE_VARIANTS}
          initial={reduceMotion ? { opacity: 0 } : 'enter'}
          animate={reduceMotion ? { opacity: 1 } : 'center'}
          exit={reduceMotion ? { opacity: 0 } : 'exit'}
          className="w-full"
        >
      {/* ==================== MODE 1: HARI (DAY & TOMORROW TIMELINE) ==================== */}
      {calMode === 'day' && (
        <div className="space-y-4">
          <div className="t-sheet p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold sm:text-[18px]">
                  {formatFullDateId(selectedIso)}
                </h2>
                <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                  {selectedClasses.length} sesi kelas · {selectedTasks.length} tenggat tugas
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => selectDateAndSyncMonth(todayIso)}
                  className={`t-btn t-btn-sm !h-7.5 !px-2.5 !text-[12px] ${
                    selectedIso === todayIso ? 't-btn-primary' : 't-btn-secondary'
                  }`}
                >
                  Hari ini
                </button>
                <button
                  type="button"
                  onClick={() => selectDateAndSyncMonth(tomorrowIso)}
                  className={`t-btn t-btn-sm !h-7.5 !px-2.5 !text-[12px] ${
                    selectedIso === tomorrowIso ? 't-btn-primary' : 't-btn-secondary'
                  }`}
                >
                  <span>Besok</span>
                  {tomorrowAgendaCount.total > 0 && (
                    <span className="num opacity-80">({tomorrowAgendaCount.total})</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => selectDateAndSyncMonth(addDaysIso(selectedIso, -1))}
                  aria-label="Hari sebelumnya"
                  className="t-btn t-btn-secondary t-btn-sm !h-7.5 !w-7.5 !p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => selectDateAndSyncMonth(addDaysIso(selectedIso, 1))}
                  aria-label="Hari berikutnya"
                  className="t-btn t-btn-secondary t-btn-sm !h-7.5 !w-7.5 !p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 7-Day Week Strip */}
            <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-1.5">
              {dayStripDates.map((d) => {
                const isSelected = d.iso === selectedIso;
                const isToday = d.iso === todayIso;
                const dayTasks = tasks.filter((t) => t.dueDate === d.iso);
                const hasClass = schedule.some((s) => s.day === d.dayIdx);

                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => selectDateAndSyncMonth(d.iso)}
                    className="flex flex-col items-center gap-1 rounded-xl border py-2 transition-all active:scale-95"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--primary)'
                        : isToday
                          ? 'var(--accent-soft)'
                          : 'var(--bg-canvas)',
                      borderColor: isSelected
                        ? 'var(--primary)'
                        : isToday
                          ? 'var(--accent)'
                          : 'var(--border)',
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
                      {dayTasks.slice(0, 2).map((t) => (
                        <span
                          key={t.id}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor: isSelected
                              ? 'var(--primary-ink)'
                              : getCourse(t.courseId).color
                          }}
                        />
                      ))}
                      {dayTasks.length === 0 && hasClass && (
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
          </div>

          {/* Uncut Full Timeline for Selected Day */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="t-sheet p-4 sm:p-5 lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[14.5px] font-semibold">
                  Tenggat Tugas ({selectedTasks.length})
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenNewTaskOnDate(selectedIso)}
                  className="t-btn t-btn-ghost t-btn-sm !h-7 !px-2 !text-[12px]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah di hari ini</span>
                </button>
              </div>

              {selectedTasks.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed px-4 py-8 text-center text-[13px]"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
                >
                  Tidak ada tenggat tugas pada {formatShortDateId(selectedIso)}.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedTasks.map((t) => {
                    const c = getCourse(t.courseId);
                    const st = statusMeta(t.status);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onOpenTask(t.id)}
                        className="hover-border flex w-full items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border)'
                        }}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className="mt-1 h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          <div className="min-w-0">
                            <div className="text-[14px] leading-snug font-medium">{t.title}</div>
                            <div
                              className="mt-1 flex flex-wrap items-center gap-2 text-[12px]"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <span>{c.name}</span>
                              <span>·</span>
                              <span className="num inline-flex items-center gap-1 font-medium">
                                <Clock className="h-3 w-3" />
                                Pukul {t.dueTime}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span className={`t-pill shrink-0 ${st.pillClass}`}>{st.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="t-sheet p-4 sm:p-5 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-[14.5px] font-semibold">
                  Jadwal Kuliah {getDayNameMon0(selectedDayIdx)} ({selectedClasses.length})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setDay(selectedDayIdx);
                    setAddClassOpen(true);
                  }}
                  className="t-btn t-btn-ghost t-btn-sm !h-7 !px-2 !text-[12px]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Kelas</span>
                </button>
              </div>

              {selectedClasses.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed px-4 py-8 text-center text-[13px]"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
                >
                  Tidak ada jadwal kuliah rutin di hari {getDayNameMon0(selectedDayIdx)}.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedClasses.map((s) => {
                    const c = getCourse(s.courseId);
                    return (
                      <div
                        key={s.id}
                        className="flex items-start justify-between gap-3 rounded-xl border p-3.5"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border)'
                        }}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className="mt-0.5 h-9 w-1 shrink-0 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          <div className="min-w-0">
                            <div className="text-[13.5px] leading-snug font-semibold">{c.name}</div>
                            <div
                              className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[12px]"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <span>{s.type}</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {s.room}
                              </span>
                            </div>
                          </div>
                        </div>
                        <span
                          className="num shrink-0 rounded-lg border px-2 py-1 text-[11.5px] font-semibold"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            borderColor: 'var(--border)',
                            color: 'var(--accent-ink)'
                          }}
                        >
                          {s.startTime}-{s.endTime}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODE 2: BULAN (MONTH GRID + FULL AGENDA LIST) ==================== */}
      {calMode === 'month' && (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-12">
          <div className="t-sheet p-3.5 sm:p-5 lg:col-span-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-4">
              <div className="flex items-center gap-2">
                <h2 className="text-[16px] font-semibold tracking-[-0.01em] sm:text-[17px]">
                  {getMonthTitleId(year, month0)}
                </h2>
                <span className="t-pill t-pill-accent num">
                  {monthTasks.length} agenda
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goToday}
                  className="t-btn t-btn-secondary t-btn-sm !h-7.5 !px-2.5 !text-[12px]"
                >
                  Hari ini
                </button>
                <button
                  type="button"
                  onClick={prevMonth}
                  aria-label="Bulan sebelumnya"
                  className="t-btn t-btn-secondary t-btn-sm !h-7.5 !w-7.5 !p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  aria-label="Bulan berikutnya"
                  className="t-btn t-btn-secondary t-btn-sm !h-7.5 !w-7.5 !p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mb-1 grid grid-cols-7 gap-1 sm:mb-1.5 sm:gap-1.5">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
                <div
                  key={d}
                  className="py-1 text-center text-[11.5px] font-medium"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {cells.map((cell) => {
                const cellTasks = tasks.filter((t) => t.dueDate === cell.iso);
                const cellDayIdx = getDayIndexMon0(cell.iso);
                const hasClasses = schedule.some((s) => s.day === cellDayIdx);
                const isToday = cell.iso === todayIso;
                const isSelected = cell.iso === selectedIso;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => setSelectedIso(cell.iso)}
                    className="hover-border flex h-[50px] flex-col items-center justify-center gap-1 rounded-[12px] border p-1 text-center transition-all active:scale-95 sm:h-auto sm:min-h-[86px] sm:items-start sm:justify-start sm:rounded-[10px] sm:p-2 sm:text-left"
                    style={{
                      backgroundColor: isSelected
                        ? 'var(--accent-soft)'
                        : isToday
                          ? 'var(--bg-subtle)'
                          : cell.isOther
                            ? 'var(--bg-canvas)'
                            : 'var(--bg-surface)',
                      borderColor: isSelected
                        ? 'var(--accent)'
                        : isToday
                          ? 'var(--control)'
                          : 'var(--border)',
                      opacity: cell.isOther && !isSelected ? 0.45 : 1
                    }}
                  >
                    <span
                      className="num inline-flex h-6 w-6 items-center justify-center rounded-full text-[13.5px] font-semibold sm:hidden"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--accent)'
                          : isToday
                            ? 'var(--primary)'
                            : 'transparent',
                        color: isSelected
                          ? '#FFFFFF'
                          : isToday
                            ? 'var(--primary-ink)'
                            : 'var(--ink)'
                      }}
                    >
                      {cell.dayNum}
                    </span>

                    <div className="flex h-1.5 items-center justify-center gap-1 sm:hidden">
                      {cellTasks.slice(0, 3).map((t) => (
                        <span
                          key={t.id}
                          className="h-1.5 w-1.5 rounded-full"
                          style={{
                            backgroundColor:
                              t.status === 'done' ? 'var(--ink-faint)' : getCourse(t.courseId).color
                          }}
                        />
                      ))}
                      {cellTasks.length === 0 && hasClasses && (
                        <span
                          className="h-1 w-2 rounded-full"
                          style={{ backgroundColor: 'var(--control)' }}
                        />
                      )}
                    </div>

                    <div className="hidden w-full items-center justify-between sm:flex">
                      <span
                        className="num text-[12.5px] font-semibold"
                        style={{ color: isToday || isSelected ? 'var(--accent-ink)' : 'var(--ink)' }}
                      >
                        {cell.dayNum}
                      </span>
                      {hasClasses && (
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: 'var(--control)' }}
                        />
                      )}
                    </div>

                    {cellTasks.slice(0, 2).map((t) => {
                      const c = getCourse(t.courseId);
                      const done = t.status === 'done';
                      return (
                        <span
                          key={t.id}
                          className="hidden w-full truncate rounded px-1.5 py-0.5 text-[10.5px] leading-tight font-medium sm:block"
                          style={{
                            backgroundColor: done ? 'var(--bg-subtle)' : 'var(--accent-soft)',
                            color: done ? 'var(--ink-muted)' : 'var(--accent-ink)',
                            textDecoration: done ? 'line-through' : undefined,
                            borderLeft: `2px solid ${c.color}`
                          }}
                        >
                          {t.title}
                        </span>
                      );
                    })}

                    {cellTasks.length > 2 && (
                      <span
                        className="num hidden text-[10px] sm:block"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        +{cellTasks.length - 2} lagi
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right / Bottom Inspector: Selected Date + Monthly Agenda Overview (No Cut-Off Titles!) */}
          <aside className="space-y-4 lg:col-span-4">
            <div className="t-sheet p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14.5px] font-semibold sm:text-[15px]">
                    {formatFullDateId(selectedIso)}
                  </h2>
                  <button
                    type="button"
                    onClick={() => switchCalMode('day')}
                    className="text-[11.5px] font-medium hover:underline"
                    style={{ color: 'var(--accent-ink)' }}
                  >
                    Lihat linimasa harian penuh →
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenNewTaskOnDate(selectedIso)}
                  className="t-btn t-btn-secondary t-btn-sm shrink-0 !h-7.5 !px-2.5 !text-[12px]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tugas</span>
                </button>
              </div>

              {selectedTasks.length === 0 && selectedClasses.length === 0 ? (
                <div
                  className="rounded-xl border border-dashed px-4 py-6 text-center text-[12.5px]"
                  style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
                >
                  Tidak ada kelas atau tenggat di tanggal ini.
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedTasks.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11.5px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                        Tenggat tugas ({selectedTasks.length})
                      </div>
                      {selectedTasks.map((t) => {
                        const c = getCourse(t.courseId);
                        const st = statusMeta(t.status);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => onOpenTask(t.id)}
                            className="hover-row flex w-full items-start justify-between gap-2 rounded-xl border px-3 py-2.5 text-left"
                            style={{ borderColor: 'var(--border)' }}
                          >
                            <div className="min-w-0">
                              <div className="text-[13px] leading-snug font-medium">{t.title}</div>
                              <div
                                className="mt-0.5 flex items-center gap-1.5 text-[11.5px]"
                                style={{ color: 'var(--ink-muted)' }}
                              >
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: c.color }}
                                />
                                <span>{c.short}</span>
                                <span>·</span>
                                <span className="num">{t.dueTime}</span>
                              </div>
                            </div>
                            <span className={`t-pill shrink-0 ${st.pillClass}`}>{st.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {selectedClasses.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11.5px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                        Jadwal kuliah ({selectedClasses.length})
                      </div>
                      {selectedClasses.map((s) => {
                        const c = getCourse(s.courseId);
                        return (
                          <div
                            key={s.id}
                            className="flex items-start justify-between gap-2 rounded-xl border px-3 py-2.5"
                            style={{ borderColor: 'var(--border)' }}
                          >
                            <div className="min-w-0">
                              <div className="text-[13px] leading-snug font-medium">{c.name}</div>
                              <div className="mt-0.5 text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
                                {s.type} · {s.room}
                              </div>
                            </div>
                            <span
                              className="num shrink-0 text-[11.5px] font-semibold"
                              style={{ color: 'var(--accent-ink)' }}
                            >
                              {s.startTime}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Complete Uncut Agenda List for the Entire Selected Month */}
            <div className="t-sheet p-4 sm:p-5">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-[13.5px] font-semibold">
                  Semua Agenda {SHORT_MONTH_NAMES[month0]}
                </h3>
                <span className="t-pill t-pill-neutral num">{monthTasks.length} tugas</span>
              </div>

              {monthTasks.length === 0 ? (
                <p className="text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                  Belum ada tenggat tugas di bulan {SHORT_MONTH_NAMES[month0]} {year}.
                </p>
              ) : (
                <div className="divide-y" style={{ borderColor: 'var(--rule)' }}>
                  {monthTasks.map((t) => {
                    const c = getCourse(t.courseId);
                    const isTomorrow = t.dueDate === tomorrowIso;
                    const isDueToday = t.dueDate === todayIso;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onOpenTask(t.id)}
                        className="hover-row -mx-2 flex w-[calc(100%+1rem)] items-start justify-between gap-2.5 rounded-lg px-2 py-2.5 text-left transition-colors"
                        style={{ borderColor: 'var(--rule)' }}
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          <span
                            className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          <div className="min-w-0">
                            <div
                              className="text-[13px] leading-snug font-medium"
                              style={{
                                textDecoration: t.status === 'done' ? 'line-through' : undefined,
                                color: t.status === 'done' ? 'var(--ink-muted)' : 'var(--ink)'
                              }}
                            >
                              {t.title}
                            </div>
                            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                              {c.short} · Pukul {t.dueTime}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`t-pill num shrink-0 ${
                            isDueToday
                              ? 't-pill-urgent'
                              : isTomorrow
                                ? 't-pill-warn'
                                : 't-pill-neutral'
                          }`}
                        >
                          {isDueToday
                            ? 'Hari ini'
                            : isTomorrow
                              ? 'Besok'
                              : formatShortDateId(t.dueDate)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* ==================== MODE 3: TAHUN (12-MONTH GOOGLE CALENDAR YEAR OVERVIEW) ==================== */}
      {calMode === 'year' && (
        <div className="space-y-4">
          <div className="t-sheet flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2.5">
              <CalendarIcon className="h-4.5 w-4.5" style={{ color: 'var(--accent)' }} />
              <h2 className="num text-[18px] font-semibold">Tahun {year}</h2>
              <span className="t-pill t-pill-accent num">{yearTasksCount} agenda</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  goToday();
                }}
                className="t-btn t-btn-secondary t-btn-sm !h-7.5 !px-2.5 !text-[12px]"
              >
                Tahun ini
              </button>
              <button
                type="button"
                onClick={() => setYear((y) => y - 1)}
                aria-label="Tahun sebelumnya"
                className="t-btn t-btn-secondary t-btn-sm !h-7.5 !w-7.5 !p-0"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setYear((y) => y + 1)}
                aria-label="Tahun berikutnya"
                className="t-btn t-btn-secondary t-btn-sm !h-7.5 !w-7.5 !p-0"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {SHORT_MONTH_NAMES.map((mName, mIdx) => {
              const miniCells = buildMonthGrid(year, mIdx);
              const mPrefix = `${year}-${String(mIdx + 1).padStart(2, '0')}-`;
              const mTasks = tasks.filter((t) => t.dueDate.startsWith(mPrefix));
              const isCurrentMonth =
                year === initDate.getFullYear() && mIdx === initDate.getMonth();

              return (
                <div
                  key={mName}
                  className="t-sheet flex flex-col justify-between p-3.5 transition-colors"
                  style={{
                    borderColor: isCurrentMonth ? 'var(--accent)' : 'var(--border)'
                  }}
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMonth0(mIdx);
                          switchCalMode('month');
                        }}
                        className="text-[14px] font-semibold hover:underline"
                        style={{ color: isCurrentMonth ? 'var(--accent-ink)' : 'var(--ink)' }}
                      >
                        {mName}
                      </button>
                      {mTasks.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setMonth0(mIdx);
                            switchCalMode('month');
                          }}
                          className="t-pill t-pill-accent num !h-5 !px-1.5 !text-[10.5px]"
                        >
                          {mTasks.length} agenda
                        </button>
                      )}
                    </div>

                    <div className="mb-1 grid grid-cols-7 text-center text-[9.5px] font-medium" style={{ color: 'var(--ink-faint)' }}>
                      {['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((d, idx) => (
                        <span key={`${mName}-h-${idx}`}>{d}</span>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-y-0.5 text-center">
                      {miniCells.map((c) => {
                        const hasDue = !c.isOther && tasks.some((t) => t.dueDate === c.iso);
                        const isTodayCell = !c.isOther && c.iso === todayIso;

                        return (
                          <button
                            key={c.iso}
                            type="button"
                            disabled={c.isOther}
                            onClick={() => {
                              selectDateAndSyncMonth(c.iso);
                              switchCalMode('day');
                            }}
                            className="num mx-auto inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] transition-transform active:scale-90 disabled:pointer-events-none disabled:opacity-25"
                            style={{
                              backgroundColor: isTodayCell
                                ? 'var(--primary)'
                                : hasDue
                                  ? 'var(--accent-soft)'
                                  : 'transparent',
                              color: isTodayCell
                                ? 'var(--primary-ink)'
                                : hasDue
                                  ? 'var(--accent-ink)'
                                  : 'var(--ink)',
                              fontWeight: isTodayCell || hasDue ? 700 : 400
                            }}
                          >
                            {c.dayNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== MODE 4: JADWAL KRS MINGGUAN ==================== */}
      {calMode === 'timetable' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((dayIdx) => {
            const dayClasses = schedule
              .filter((s) => s.day === dayIdx)
              .sort((a, b) => a.startTime.localeCompare(b.startTime));
            const isTodayWeekday = getDayIndexMon0(todayIso) === dayIdx;

            return (
              <div
                key={dayIdx}
                className="t-sheet flex flex-col p-4"
                style={{
                  borderColor: isTodayWeekday ? 'var(--accent)' : 'var(--border)'
                }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[15px] font-semibold">{getDayNameMon0(dayIdx)}</h2>
                    {isTodayWeekday && (
                      <span className="t-pill t-pill-accent !h-5 !text-[11px]">Hari ini</span>
                    )}
                  </div>
                  <span className="num text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                    {dayClasses.length} sesi
                  </span>
                </div>

                {dayClasses.length === 0 ? (
                  <div
                    className="flex flex-1 items-center justify-center rounded-xl border border-dashed py-6 text-[12.5px]"
                    style={{ borderColor: 'var(--rule)', color: 'var(--ink-faint)' }}
                  >
                    Tidak ada jadwal kelas
                  </div>
                ) : (
                  <div className="divide-y rounded-xl border" style={{ borderColor: 'var(--rule)' }}>
                    {dayClasses.map((s) => {
                      const c = getCourse(s.courseId);
                      return (
                        <div
                          key={s.id}
                          className="group flex items-start justify-between gap-2 px-3 py-2.5"
                          style={{ borderColor: 'var(--rule)' }}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{ backgroundColor: c.color }}
                              />
                              <span className="text-[13.5px] leading-snug font-medium">{c.name}</span>
                            </div>
                            <div
                              className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px]"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <span className="num font-medium" style={{ color: 'var(--accent-ink)' }}>
                                {s.startTime}-{s.endTime}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5">
                                <MapPin className="h-3 w-3" />
                                {s.room}
                              </span>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onDeleteClassSession(s.id)}
                            aria-label="Hapus sesi kelas"
                            className="rounded p-1 opacity-70 transition-opacity hover:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
                            style={{ color: 'var(--urgent)' }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
        </motion.div>
      </AnimatePresence>
      </div>

      {/* Add Class Session Sheet */}
      <ResponsiveSheet
        open={addClassOpen}
        onClose={() => setAddClassOpen(false)}
        title="Tambah Jadwal Kuliah"
        subtitle="Masukkan jadwal kelas atau praktikum mingguan sesuai KRS."
        desktopVariant="modal"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddClassOpen(false)}
              className="t-btn t-btn-secondary t-btn-sm"
            >
              Batal
            </button>
            <button type="submit" form="add-class-form" className="t-btn t-btn-primary t-btn-sm">
              Simpan jadwal
            </button>
          </div>
        }
      >
        <form id="add-class-form" noValidate onSubmit={submitClass} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block text-[13px] font-medium">Hari kuliah</span>
              <CustomSelect
                ariaLabel="Pilih hari kuliah"
                value={String(day)}
                onChange={(val) => setDay(Number(val))}
                options={[0, 1, 2, 3, 4, 5, 6].map((idx) => ({
                  value: String(idx),
                  label: getDayNameMon0(idx)
                }))}
              />
            </div>

            <div>
              <span className="mb-1 block text-[13px] font-medium">Jenis sesi</span>
              <CustomSelect
                ariaLabel="Pilih jenis sesi kelas"
                value={sessionType}
                onChange={setSessionType}
                options={[
                  { value: 'Kuliah', label: 'Kuliah Teori' },
                  { value: 'Praktikum', label: 'Praktikum Lab' },
                  { value: 'Diskusi', label: 'Diskusi Kelompok' }
                ]}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium">Mata kuliah</span>
              {onOpenCourseManager && (
                <button
                  type="button"
                  onClick={onOpenCourseManager}
                  className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold hover:underline"
                  style={{ color: 'var(--accent-ink)' }}
                >
                  <Plus className="h-3 w-3" />
                  <span>Matkul baru</span>
                </button>
              )}
            </div>
            <CustomSelect
              ariaLabel="Pilih mata kuliah jadwal"
              value={courseId}
              onChange={setCourseId}
              options={courses.map((c) => ({
                value: c.id,
                label: c.name,
                color: c.color,
                badge: `${c.sks} SKS`
              }))}
              footerAction={
                onOpenCourseManager
                  ? {
                      label: 'Tambah / Kelola Mata Kuliah',
                      onClick: onOpenCourseManager
                    }
                  : undefined
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="mb-1 block text-[13px] font-medium">Jam mulai</span>
              <CustomTimePicker
                ariaLabel="Pilih jam mulai kuliah"
                value={startTime}
                onChange={setStartTime}
                presets={['07:30', '08:00', '09:30', '10:00', '13:00', '15:30']}
              />
            </div>
            <div>
              <span className="mb-1 block text-[13px] font-medium">Jam selesai</span>
              <CustomTimePicker
                ariaLabel="Pilih jam selesai kuliah"
                value={endTime}
                onChange={setEndTime}
                presets={['09:40', '10:30', '11:10', '12:00', '14:40', '17:00']}
              />
            </div>
          </div>

          <div>
            <label htmlFor="cls-room" className="mb-1 block text-[12.5px] font-medium">
              Gedung / Ruangan
            </label>
            <input
              id="cls-room"
              type="text"
              value={room}
              onChange={(e) => {
                setRoom(e.target.value);
                if (roomError) setRoomError('');
              }}
              placeholder="Contoh: Lab Komputer 2 / Gedung C R.301"
              className={`t-input w-full ${roomError ? 't-input-error' : ''}`}
            />
            {roomError && (
              <div
                className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-medium"
                style={{ backgroundColor: 'var(--urgent-soft)', color: 'var(--urgent)' }}
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{roomError}</span>
              </div>
            )}
          </div>
        </form>
      </ResponsiveSheet>
    </div>
  );
}
