interface TaskCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  label: string;
  accentColor?: string;
}

export function TaskCheckbox({ checked, onToggle, label }: TaskCheckboxProps) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={label}
      aria-pressed={checked}
      className="group relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out)] active:scale-90 before:absolute before:-inset-3 before:content-['']"
      style={{
        backgroundColor: checked ? 'var(--accent)' : 'var(--bg-surface)',
        borderColor: checked ? 'var(--accent)' : 'var(--control)'
      }}
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className="h-3.5 w-3.5 transition-[transform,opacity] duration-150 ease-[var(--ease-out)]"
        style={{
          opacity: checked ? 1 : 0,
          transform: checked ? 'scale(1)' : 'scale(0.75)',
          color: 'var(--bg-canvas)'
        }}
      >
        <path
          d="M3.5 8.4L6.6 11.4L12.6 4.8"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
