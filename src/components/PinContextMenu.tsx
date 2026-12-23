import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  onSelect: () => void;
}

export interface ContextMenuState {
  x: number;
  y: number;
  title?: string;
  items: ContextMenuItem[];
}

export function PinContextMenu({
  menu,
  onClose
}: {
  menu: ContextMenuState | null;
  onClose: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onScroll = () => onClose();

    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [menu, onClose]);

  if (typeof document === 'undefined') return null;

  const menuW = 216;
  const menuH = menu ? menu.items.length * 36 + (menu.title ? 34 : 12) : 140;
  const clampedX = menu
    ? Math.max(10, Math.min(menu.x, window.innerWidth - menuW - 10))
    : 0;
  const clampedY = menu
    ? Math.max(10, Math.min(menu.y, window.innerHeight - menuH - 10))
    : 0;

  return createPortal(
    <AnimatePresence>
      {menu && (
        <motion.div
          ref={ref}
          role="menu"
          aria-label={menu.title || 'Menu tindakan cepat'}
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -3 }}
          animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.13, ease: [0.23, 1, 0.32, 1] }}
          style={{
            position: 'fixed',
            top: clampedY,
            left: clampedX,
            width: menuW,
            zIndex: 110,
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border)',
            boxShadow: 'var(--shadow-sheet)',
            transformOrigin: 'top left'
          }}
          className="overflow-hidden rounded-[13px] border p-1.5"
        >
          {menu.title && (
            <div
              className="mb-1 truncate border-b px-2.5 pt-1 pb-1.5 text-[11px] font-medium"
              style={{ color: 'var(--ink-faint)', borderColor: 'var(--rule)' }}
            >
              {menu.title}
            </div>
          )}

          <div className="space-y-0.5">
            {menu.items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  item.onSelect();
                  onClose();
                }}
                className="hover-row flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors"
                style={{
                  color: item.danger ? 'var(--urgent)' : 'var(--ink)'
                }}
              >
                {item.icon && (
                  <span
                    className="shrink-0"
                    style={{ color: item.danger ? 'var(--urgent)' : 'var(--ink-muted)' }}
                  >
                    {item.icon}
                  </span>
                )}
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
