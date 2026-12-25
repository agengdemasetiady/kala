import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { addDaysIso, formatShortDateId, getTodayIso } from '../lib/format';

const MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function computeClampedPopoverPosition(
  trigger: HTMLElement | null,
  desiredWidth: number,
  estimatedHeight: number,
  preferRight = false
) {
  if (!trigger || typeof window === 'undefined') {
    return { top: 60, left: 12, width: desiredWidth, openUpward: false };
  }
  const rect = trigger.getBoundingClientRect();
  const margin = 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(desiredWidth, vw - margin * 2);

  let left = preferRight ? rect.right - width : rect.left;
  left = Math.max(margin, Math.min(left, vw - width - margin));

  const spaceBelow = vh - rect.bottom - margin;
  const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;

  if (openUpward) {
    return { bottom: vh - rect.top + 6, left, width, openUpward: true };
  }
  return { top: rect.bottom + 6, left, width, openUpward: false };
}

interface CustomDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (nextIso: string) => void;
  ariaLabel: string;
}

export function CustomDatePicker({ value, onChange, ariaLabel }: CustomDatePickerProps) {
  const todayIso = getTodayIso();
  const parsed = new Date(`${value || todayIso}T00:00:00`);
  const safeDate = Number.isNaN(parsed.getTime()) ? new Date(`${todayIso}T00:00:00`) : parsed;

  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(safeDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(safeDate.getMonth());
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    openUpward: boolean;
  }>({ top: 60, left: 12, width: 280, openUpward: false });

  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const updateCoords = useCallback(() => {
    setCoords(computeClampedPopoverPosition(btnRef.current, 282, 310, false));
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updateCoords();
  }, [open, updateCoords]);

  useEffect(() => {
    if (!open) return;
    const d = new Date(`${value || todayIso}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      setViewYear(d.getFullYear());
      setViewMonth(d.getMonth());
    }
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current &&
        !btnRef.current.contains(target) &&
        panelRef.current &&
        !panelRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', updateCoords);
    window.addEventListener('scroll', updateCoords, true);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updateCoords);
      window.removeEventListener('scroll', updateCoords, true);
    };
  }, [open, value, todayIso, updateCoords]);

  const firstDay = new Date(viewYear, viewMonth, 1);
  const startWeekday = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();
  const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

  const cells = Array.from({ length: totalCells }, (_, i) => {
    let dayNum: number;
    let m = viewMonth;
    let y = viewYear;
    let isOther = false;
    if (i < startWeekday) {
      dayNum = prevMonthDays - startWeekday + i + 1;
      m = viewMonth - 1;
      if (m < 0) {
        m = 11;
        y -= 1;
      }
      isOther = true;
    } else if (i >= startWeekday + daysInMonth) {
      dayNum = i - (startWeekday + daysInMonth) + 1;
      m = viewMonth + 1;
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

  const displayYear = safeDate.getFullYear();

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="hover-border flex h-[2.4rem] w-full items-center justify-between gap-2 rounded-[11px] border px-3 text-left text-[13px] font-medium transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.99]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: open ? 'var(--accent)' : 'var(--border)',
          boxShadow: open ? '0 0 0 3px var(--accent-soft)' : undefined,
          color: 'var(--ink)'
        }}
      >
        <span className="num flex items-center gap-2 truncate">
          <CalendarIcon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <span>
            {formatShortDateId(value || todayIso)} {displayYear}
          </span>
        </span>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={panelRef}
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96, y: coords.openUpward ? 4 : -4 }
                }
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.97, y: coords.openUpward ? 3 : -3 }
                }
                transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  bottom: coords.bottom,
                  left: coords.left,
                  width: coords.width,
                  zIndex: 110,
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border)',
                  boxShadow: 'var(--shadow-sheet)',
                  transformOrigin: coords.openUpward ? 'bottom center' : 'top center'
                }}
                className="rounded-[15px] border p-3"
              >
                <div className="mb-2.5 flex flex-wrap gap-1.5">
                  {[
                    { label: 'Hari ini', iso: todayIso },
                    { label: 'Besok', iso: addDaysIso(todayIso, 1) },
                    { label: 'Lusa', iso: addDaysIso(todayIso, 2) },
                    { label: '+7 hari', iso: addDaysIso(todayIso, 7) }
                  ].map((preset) => {
                    const active = value === preset.iso;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          onChange(preset.iso);
                          setOpen(false);
                        }}
                        className="rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-subtle)',
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                          color: active ? '#FFFFFF' : 'var(--ink)'
                        }}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mb-2 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (viewMonth === 0) {
                          setViewMonth(11);
                          setViewYear((y) => y - 1);
                        } else {
                          setViewMonth((m) => m - 1);
                        }
                      }}
                      aria-label="Bulan sebelumnya"
                      className="hover-row inline-flex h-7 w-7 items-center justify-center rounded-lg"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-[12.5px] font-semibold">{MONTHS_ID[viewMonth]}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (viewMonth === 11) {
                          setViewMonth(0);
                          setViewYear((y) => y + 1);
                        } else {
                          setViewMonth((m) => m + 1);
                        }
                      }}
                      aria-label="Bulan berikutnya"
                      className="hover-row inline-flex h-7 w-7 items-center justify-center rounded-lg"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div
                    className="inline-flex items-center gap-1 rounded-lg border px-1.5 py-0.5"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <button
                      type="button"
                      onClick={() => setViewYear((y) => y - 1)}
                      aria-label="Tahun sebelumnya"
                      className="px-1 text-[11px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      -
                    </button>
                    <span className="num text-[11.5px] font-semibold">{viewYear}</span>
                    <button
                      type="button"
                      onClick={() => setViewYear((y) => y + 1)}
                      aria-label="Tahun berikutnya"
                      className="px-1 text-[11px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div
                  className="mb-1 grid grid-cols-7 gap-0.5 text-center text-[10.5px] font-medium"
                  style={{ color: 'var(--ink-faint)' }}
                >
                  {['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'].map((d) => (
                    <span key={d} className="py-0.5">
                      {d}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {cells.map((c) => {
                    const isSelected = c.iso === value;
                    const isToday = c.iso === todayIso;
                    return (
                      <button
                        key={c.iso}
                        type="button"
                        onClick={() => {
                          onChange(c.iso);
                          setOpen(false);
                        }}
                        className="num flex h-8 w-full items-center justify-center rounded-[8px] text-[12px] font-medium transition-colors"
                        style={{
                          backgroundColor: isSelected
                            ? 'var(--accent)'
                            : isToday
                              ? 'var(--accent-soft)'
                              : 'transparent',
                          color: isSelected
                            ? '#FFFFFF'
                            : isToday
                              ? 'var(--accent-ink)'
                              : c.isOther
                                ? 'var(--ink-faint)'
                                : 'var(--ink)',
                          opacity: c.isOther && !isSelected ? 0.5 : 1
                        }}
                      >
                        {c.dayNum}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}

interface CustomTimePickerProps {
  value: string; // HH:mm
  onChange: (nextTime: string) => void;
  ariaLabel: string;
  presets?: string[];
}

export function CustomTimePicker({
  value,
  onChange,
  ariaLabel,
  presets = ['08:00', '10:00', '12:00', '17:00', '21:00', '23:59']
}: CustomTimePickerProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    openUpward: boolean;
  }>({ top: 60, left: 12, width: 240, openUpward: false });

  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const [hh = '23', mm = '59'] = (value || '23:59').split(':');

  const updateCoords = useCallback(() => {
    setCoords(computeClampedPopoverPosition(btnRef.current, 244, 270, true));
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updateCoords();
  }, [open, updateCoords]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current &&
        !btnRef.current.contains(target) &&
        panelRef.current &&
        !panelRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', updateCoords);
    window.addEventListener('scroll', updateCoords, true);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updateCoords);
      window.removeEventListener('scroll', updateCoords, true);
    };
  }, [open, updateCoords]);

  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
  const minutes = ['00', '10', '15', '20', '30', '40', '45', '50', '59'];

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="hover-border flex h-[2.4rem] w-full items-center justify-between gap-2 rounded-[11px] border px-3 text-left text-[13px] font-medium transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.99]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: open ? 'var(--accent)' : 'var(--border)',
          boxShadow: open ? '0 0 0 3px var(--accent-soft)' : undefined,
          color: 'var(--ink)'
        }}
      >
        <span className="num flex items-center gap-2 truncate">
          <Clock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
          <span>Pukul {value || '23:59'}</span>
        </span>
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={panelRef}
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96, y: coords.openUpward ? 4 : -4 }
                }
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.97, y: coords.openUpward ? 3 : -3 }
                }
                transition={{ duration: 0.14, ease: [0.23, 1, 0.32, 1] }}
                style={{
                  position: 'fixed',
                  top: coords.top,
                  bottom: coords.bottom,
                  left: coords.left,
                  width: coords.width,
                  zIndex: 110,
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border)',
                  boxShadow: 'var(--shadow-sheet)',
                  transformOrigin: coords.openUpward ? 'bottom center' : 'top center'
                }}
                className="rounded-[15px] border p-3"
              >
                <div className="mb-1.5 text-[11px] font-medium" style={{ color: 'var(--ink-faint)' }}>
                  Jam cepat
                </div>
                <div className="mb-2.5 grid grid-cols-3 gap-1.5">
                  {presets.map((p) => {
                    const active = value === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          onChange(p);
                          setOpen(false);
                        }}
                        className="num rounded-lg border py-1 text-[11.5px] font-medium transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--accent)' : 'var(--bg-subtle)',
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                          color: active ? '#FFFFFF' : 'var(--ink)'
                        }}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>

                <div
                  className="grid grid-cols-2 gap-2 border-t pt-2"
                  style={{ borderColor: 'var(--rule)' }}
                >
                  <div>
                    <div
                      className="mb-1 text-center text-[10.5px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      Jam
                    </div>
                    <div className="max-h-[126px] space-y-0.5 overflow-y-auto pr-1">
                      {hours.map((h) => (
                        <button
                          key={h}
                          type="button"
                          onClick={() => onChange(`${h}:${mm}`)}
                          className="num block w-full rounded-md py-1 text-center text-[12px] font-medium"
                          style={{
                            backgroundColor: h === hh ? 'var(--accent-soft)' : 'transparent',
                            color: h === hh ? 'var(--accent-ink)' : 'var(--ink)'
                          }}
                        >
                          {h}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div
                      className="mb-1 text-center text-[10.5px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      Menit
                    </div>
                    <div className="max-h-[126px] space-y-0.5 overflow-y-auto pr-1">
                      {minutes.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            onChange(`${hh}:${m}`);
                            setOpen(false);
                          }}
                          className="num block w-full rounded-md py-1 text-center text-[12px] font-medium"
                          style={{
                            backgroundColor: m === mm ? 'var(--accent-soft)' : 'transparent',
                            color: m === mm ? 'var(--accent-ink)' : 'var(--ink)'
                          }}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
