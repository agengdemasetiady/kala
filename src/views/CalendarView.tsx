import { useState } from 'react';
import { ChevronLeft, ChevronRight, MapPin, Plus, Trash2 } from 'lucide-react';
import { CustomTimePicker } from '../components/CustomDateTimePicker';
import { CustomSelect } from '../components/CustomSelect';
import { ResponsiveSheet } from '../components/ResponsiveSheet';
import { SegmentedControl } from '../components/SegmentedControl';
import {
  formatFullDateId,
  getDayIndexMon0,
  getDayNameMon0,
  getMonthTitleId,
  statusMeta
} from '../lib/format';
import type { ClassSession, Course, TaskItem } from '../types';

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
  onDeleteClassSession
}: CalendarViewProps) {
  const initDate = new Date(`${todayIso}T00:00:00`);
  const [calMode, setCalMode] = useState<'month' | 'timetable'>('month');
  const [year, setYear] = useState(initDate.getFullYear());
  const [month0, setMonth0] = useState(initDate.getMonth());
  const [selectedIso, setSelectedIso] = useState(todayIso);
  const [addClassOpen, setAddClassOpen] = useState(false);

  // Add class form state
  const [day, setDay] = useState(0);
  const [courseId, setCourseId] = useState(courses[0]?.id || 'algo');
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('09:40');
  const [room, setRoom] = useState('Gedung A · R.101');
  const [sessionType, setSessionType] = useState<ClassSession['type']>('Kuliah');

  const firstDay = new Date(year, month0, 1);
  const startWeekday = (firstDay.getDay() + 6) % 7; // Mon=0..Sun=6
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const prevMonthDays = new Date(year, month0, 0).getDate();
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

  const cells = Array.from({ length: totalCells }, (_, i) => {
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

  const selectedDayIdx = getDayIndexMon0(selectedIso);
  const selectedClasses = schedule
    .filter((s) => s.day === selectedDayIdx)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const selectedTasks = tasks.filter((t) => t.dueDate === selectedIso);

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
    const d = new Date(`${todayIso}T00:00:00`);
    setYear(d.getFullYear());
    setMonth0(d.getMonth());
    setSelectedIso(todayIso);
  };

  const submitClass = (e: React.FormEvent) => {
    e.preventDefault();
    onAddClassSession({
      day,
      courseId,
      startTime,
      endTime,
      room: room.trim() || 'Ruang Kuliah',
      type: sessionType
    });
    setAddClassOpen(false);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="hidden lg:block">
          <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Kalender &amp; Jadwal Kuliah</h1>
          <p className="mt-1 text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
            Pantau batas pengumpulan tugas bulanan sekaligus jadwal kelas rutin mingguan.
          </p>
        </div>

        <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <SegmentedControl
            id="calendar-mode"
            ariaLabel="Mode kalender"
            value={calMode}
            onChange={setCalMode}
            options={[
              { value: 'month', label: 'Kalender Bulan' },
              { value: 'timetable', label: 'Jadwal Kuliah' }
            ]}
          />

          {calMode === 'month' ? (
            <button
              type="button"
              onClick={() => onOpenNewTaskOnDate(selectedIso)}
              className="t-btn t-btn-primary t-btn-sm shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Tugas di tanggal ini</span>
              <span className="sm:hidden">Tugas</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setAddClassOpen(true)}
              className="t-btn t-btn-primary t-btn-sm shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Kelas</span>
            </button>
          )}
        </div>
      </header>

      {calMode === 'month' ? (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-12">
          {/* Monthly Grid: iOS-style tactile dot grid on mobile, spacious task-label cells on sm+ */}
          <div className="t-sheet p-3.5 sm:p-5 lg:col-span-8">
            <div className="mb-3 flex items-center justify-between sm:mb-4">
              <h2 className="text-[16px] font-semibold tracking-[-0.01em]">
                {getMonthTitleId(year, month0)}
              </h2>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={goToday} className="t-btn t-btn-secondary t-btn-sm !h-7.5 !px-2.5 !text-[12px]">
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
                    className="hover-border flex h-[48px] flex-col items-center justify-center gap-1 rounded-[12px] border p-1 text-center transition-all active:scale-95 sm:h-auto sm:min-h-[86px] sm:items-start sm:justify-start sm:rounded-[10px] sm:p-2 sm:text-left"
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
                      opacity: cell.isOther && !isSelected ? 0.48 : 1
                    }}
                  >
                    {/* Mobile Date Number + Indicator Dots */}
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
                      {cellTasks.slice(0, 3).map((t) => {
                        const c = getCourse(t.courseId);
                        return (
                          <span
                            key={t.id}
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: t.status === 'done' ? 'var(--ink-faint)' : c.color
                            }}
                          />
                        );
                      })}
                      {cellTasks.length === 0 && hasClasses && (
                        <span
                          className="h-1 w-2 rounded-full"
                          style={{ backgroundColor: 'var(--control)' }}
                        />
                      )}
                    </div>

                    {/* Desktop/Tablet Date Header + Full Task Pills */}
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
                          title="Ada jadwal kuliah"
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
                      <span className="num hidden text-[10px] sm:block" style={{ color: 'var(--ink-muted)' }}>
                        +{cellTasks.length - 2} lagi
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right / Bottom Selected Date Inspector */}
          <aside className="t-sheet p-4 sm:p-5 lg:col-span-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-semibold sm:text-[15px]">
                {formatFullDateId(selectedIso)}
              </h2>
              <button
                type="button"
                onClick={() => onOpenNewTaskOnDate(selectedIso)}
                className="t-btn t-btn-secondary t-btn-sm !h-7 !px-2.5 !text-[12px]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tugas</span>
              </button>
            </div>

            {selectedTasks.length === 0 && selectedClasses.length === 0 ? (
              <div
                className="rounded-xl border border-dashed px-4 py-8 text-center text-[13px]"
                style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
              >
                Tidak ada jadwal kelas atau batas tugas di tanggal ini.
              </div>
            ) : (
              <div className="space-y-4">
                {selectedTasks.length > 0 && (
                  <div>
                    <div
                      className="mb-1.5 text-[12px] font-medium"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      Tenggat tugas ({selectedTasks.length})
                    </div>
                    <div
                      className="divide-y rounded-xl border"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      {selectedTasks.map((t) => {
                        const c = getCourse(t.courseId);
                        const st = statusMeta(t.status);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => onOpenTask(t.id)}
                            className="hover-row flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left"
                            style={{ borderColor: 'var(--rule)' }}
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[13.5px] font-medium">{t.title}</div>
                              <div
                                className="mt-0.5 flex items-center gap-1.5 text-[11.5px]"
                                style={{ color: 'var(--ink-muted)' }}
                              >
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: c.color }}
                                />
                                <span>{c.short}</span>
                                <span>·</span>
                                <span className="num">Pukul {t.dueTime}</span>
                              </div>
                            </div>
                            <span className={`t-pill ${st.pillClass}`}>{st.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedClasses.length > 0 && (
                  <div>
                    <div
                      className="mb-1.5 text-[12px] font-medium"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      Jadwal kuliah rutin ({selectedClasses.length})
                    </div>
                    <div
                      className="divide-y rounded-xl border"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      {selectedClasses.map((s) => {
                        const c = getCourse(s.courseId);
                        return (
                          <div
                            key={s.id}
                            className="flex items-start justify-between gap-2 px-3 py-2.5"
                            style={{ borderColor: 'var(--rule)' }}
                          >
                            <div className="min-w-0">
                              <div className="truncate text-[13.5px] font-medium">{c.name}</div>
                              <div
                                className="mt-0.5 flex items-center gap-1.5 text-[12px]"
                                style={{ color: 'var(--ink-muted)' }}
                              >
                                <span>{s.type}</span>
                                <span>·</span>
                                <span>{s.room}</span>
                              </div>
                            </div>
                            <span
                              className="num shrink-0 text-[12px] font-medium"
                              style={{ color: 'var(--accent-ink)' }}
                            >
                              {s.startTime}–{s.endTime}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      ) : (
        /* WEEKLY TIMETABLE VIEW */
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
                              <span className="truncate text-[13.5px] font-medium">{c.name}</span>
                            </div>
                            <div
                              className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px]"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              <span className="num font-medium" style={{ color: 'var(--accent-ink)' }}>
                                {s.startTime}–{s.endTime}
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
                            className="rounded p-1 opacity-0 transition-opacity group-hover:opacity-100"
                            style={{ color: 'var(--ink-faint)' }}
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
        <form id="add-class-form" onSubmit={submitClass} className="space-y-4">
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
            <span className="mb-1 block text-[13px] font-medium">Mata kuliah</span>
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
            <label htmlFor="cls-room" className="mb-1 block text-[13px] font-medium">Gedung / Ruangan</label>
            <input
              id="cls-room"
              type="text"
              required
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="Contoh: Lab Komputer 2 / Gedung C R.301"
              className="t-input w-full"
            />
          </div>
        </form>
      </ResponsiveSheet>
    </div>
  );
}
