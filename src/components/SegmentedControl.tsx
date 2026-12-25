import { motion, useReducedMotion } from 'motion/react';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface SegmentedControlProps<T extends string> {
  id: string;
  options: Array<SegmentOption<T>>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  fullWidth?: boolean;
}

export function SegmentedControl<T extends string>({
  id,
  options,
  value,
  onChange,
  ariaLabel,
  fullWidth = false
}: SegmentedControlProps<T>) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`no-scrollbar max-w-full items-center gap-0.5 overflow-x-auto rounded-full border p-1 ${
        fullWidth ? 'flex w-full' : 'inline-flex'
      }`}
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderColor: 'var(--border)'
      }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium whitespace-nowrap transition-colors duration-150 ${
              fullWidth ? 'flex-1' : ''
            }`}
            style={{
              color: active ? 'var(--ink)' : 'var(--ink-muted)'
            }}
          >
            {active && (
              <motion.span
                layoutId={`seg-pill-${id}`}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', duration: 0.28, bounce: 0.08 }
                }
                className="absolute inset-0 rounded-full border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border)'
                }}
              />
            )}
            <span className="relative z-10">{opt.label}</span>
            {typeof opt.count === 'number' && (
              <span
                className="num relative z-10 text-[11px]"
                style={{ color: active ? 'var(--accent-ink)' : 'var(--ink-faint)' }}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
