import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronDown, Plus } from 'lucide-react';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  sub?: string;
  color?: string;
  icon?: React.ReactNode;
  badge?: string;
}

interface CustomSelectProps<T extends string = string> {
  value: T;
  onChange: (next: T) => void;
  options: Array<SelectOption<T>>;
  ariaLabel: string;
  placeholder?: string;
  variant?: 'field' | 'pill';
  align?: 'left' | 'right';
  mobileAlign?: 'left' | 'right';
  className?: string;
  footerAction?: {
    label: string;
    onClick: () => void;
  };
}

export function CustomSelect<T extends string = string>({
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = 'Pilih...',
  variant = 'field',
  align = 'left',
  mobileAlign,
  className = '',
  footerAction
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    openUpward: boolean;
  }>({ top: 0, left: 12, width: 220, openUpward: false });

  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const selected = options.find((o) => o.value === value);

  const updateCoords = useCallback(() => {
    const btn = btnRef.current;
    if (!btn || typeof window === 'undefined') return;
    const rect = btn.getBoundingClientRect();
    const margin = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw < 640;
    const effectiveAlign = isMobile ? (mobileAlign ?? align) : align;

    const width =
      variant === 'field'
        ? Math.min(rect.width, vw - margin * 2)
        : Math.min(252, vw - margin * 2);

    let left = effectiveAlign === 'right' ? rect.right - width : rect.left;
    left = Math.max(margin, Math.min(left, vw - width - margin));

    const estimatedHeight = Math.min(312, options.length * 44 + (footerAction ? 44 : 16));
    const spaceBelow = vh - rect.bottom - margin;
    const openUpward = spaceBelow < estimatedHeight && rect.top > spaceBelow;

    if (openUpward) {
      setCoords({
        bottom: vh - rect.top + 6,
        left,
        width,
        openUpward: true
      });
    } else {
      setCoords({
        top: rect.bottom + 6,
        left,
        width,
        openUpward: false
      });
    }
  }, [align, mobileAlign, options.length, variant]);

  useLayoutEffect(() => {
    if (!open) return;
    updateCoords();
  }, [open, updateCoords]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current &&
        !btnRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', updateCoords);
    window.addEventListener('scroll', updateCoords, true);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updateCoords);
      window.removeEventListener('scroll', updateCoords, true);
    };
  }, [open, updateCoords]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown')) {
      e.preventDefault();
      setActiveIdx(Math.max(0, options.findIndex((o) => o.value === value)));
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (options.length ? (i + 1) % options.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (options.length ? (i - 1 + options.length) % options.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = options[activeIdx];
      if (target) {
        onChange(target.value);
        setOpen(false);
      }
    }
  };

  return (
    <div className={`relative ${className}`}>
      <button
        ref={btnRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setActiveIdx(Math.max(0, options.findIndex((o) => o.value === value)));
          setOpen((o) => !o);
        }}
        onKeyDown={handleKeyDown}
        className={
          variant === 'pill'
            ? 'hover-border inline-flex h-7.5 max-w-full items-center justify-between gap-1.5 rounded-full border px-2.5 text-[12px] font-medium transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.98]'
            : 'hover-border flex h-[2.28rem] w-full items-center justify-between gap-2 rounded-[10px] border px-3 text-left text-[12.5px] font-medium transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.99]'
        }
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: open ? 'var(--accent)' : 'var(--border)',
          boxShadow: open ? '0 0 0 3px var(--accent-soft)' : undefined,
          color: 'var(--ink)'
        }}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected?.color && (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-[4px]"
              style={{ backgroundColor: selected.color }}
            />
          )}
          {selected?.icon && <span className="shrink-0">{selected.icon}</span>}
          <span className="truncate">{selected ? selected.label : placeholder}</span>
        </span>
        <ChevronDown
          className="h-3.5 w-3.5 shrink-0 transition-transform duration-150"
          style={{
            color: 'var(--ink-muted)',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)'
          }}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={menuRef}
                role="listbox"
                aria-label={ariaLabel}
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0.94, scale: 0.97, y: coords.openUpward ? 3 : -3 }
                }
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.98, y: coords.openUpward ? 2 : -2 }
                }
                transition={{ duration: 0.12, ease: [0.23, 1, 0.32, 1] }}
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
                className="max-h-[min(304px,62vh)] overflow-y-auto rounded-[13px] border p-1.5"
              >
                {options.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isFocused = idx === activeIdx;

                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIdx(idx)}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-[9px] px-2.5 py-1.5 text-left text-[12px] transition-colors"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--accent-soft)'
                          : isFocused
                            ? 'var(--bg-subtle)'
                            : 'transparent',
                        color: isSelected ? 'var(--accent-ink)' : 'var(--ink)'
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {opt.color && (
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-[4px]"
                            style={{ backgroundColor: opt.color }}
                          />
                        )}
                        {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                        <span className="min-w-0">
                          <span className="block truncate font-medium">{opt.label}</span>
                          {opt.sub && (
                            <span
                              className="block truncate text-[10.5px]"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              {opt.sub}
                            </span>
                          )}
                        </span>
                      </span>

                      <span className="flex shrink-0 items-center gap-1.5">
                        {opt.badge && (
                          <span
                            className="num rounded-md px-1.5 py-0.5 text-[10px]"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              color: 'var(--ink-muted)'
                            }}
                          >
                            {opt.badge}
                          </span>
                        )}
                        <span className="inline-flex h-3.5 w-3.5 items-center justify-center">
                          {isSelected && <Check className="h-3.5 w-3.5" />}
                        </span>
                      </span>
                    </button>
                  );
                })}
                {footerAction && (
                  <div
                    className="mt-1 border-t pt-1"
                    style={{ borderColor: 'var(--rule)' }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        footerAction.onClick();
                      }}
                      className="hover-row flex w-full items-center gap-2 rounded-[9px] px-2.5 py-1.5 text-left text-[12px] font-semibold transition-colors"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{footerAction.label}</span>
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
