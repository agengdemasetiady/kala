import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';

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
  className = ''
}: CustomSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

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
    <div ref={wrapRef} className={`relative ${className}`}>
      <button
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
            ? 'hover-border inline-flex h-8 items-center justify-between gap-2 rounded-full border px-3 text-[12.5px] font-medium transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.98]'
            : 'hover-border flex h-[2.45rem] w-full items-center justify-between gap-2 rounded-[11px] border px-3 text-left text-[13.5px] font-medium transition-[border-color,box-shadow,transform] duration-150 active:scale-[0.99]'
        }
        style={{
          backgroundColor: variant === 'pill' ? 'var(--bg-surface)' : 'var(--bg-surface)',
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

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label={ariaLabel}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -3 }}
            transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border)',
              boxShadow: 'var(--shadow-sheet)',
              transformOrigin: align === 'right' ? 'top right' : 'top left'
            }}
            className={
              variant === 'field'
                ? 'absolute inset-x-0 z-50 mt-1.5 max-h-[250px] w-full overflow-y-auto rounded-[13px] border p-1.5'
                : `absolute z-50 mt-1.5 max-h-[260px] min-w-[190px] w-max max-w-[min(290px,calc(100vw-2rem))] overflow-y-auto rounded-[13px] border p-1.5 ${
                    (mobileAlign ?? align) === 'right' ? 'right-0' : 'left-0'
                  } ${
                    align === 'right' ? 'sm:right-0 sm:left-auto' : 'sm:left-0 sm:right-auto'
                  }`
            }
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
                  className="flex w-full items-center justify-between gap-3 rounded-[9px] px-2.5 py-2 text-left text-[13px] transition-colors"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--accent-soft)'
                      : isFocused
                        ? 'var(--bg-subtle)'
                        : 'transparent',
                    color: isSelected ? 'var(--accent-ink)' : 'var(--ink)'
                  }}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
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
                          className="block truncate text-[11px]"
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
                        className="num rounded-md px-1.5 py-0.5 text-[11px]"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--ink-muted)'
                        }}
                      >
                        {opt.badge}
                      </span>
                    )}
                    {isSelected && <Check className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
