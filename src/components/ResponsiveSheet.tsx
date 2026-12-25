import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { X } from 'lucide-react';

interface ResponsiveSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  desktopVariant?: 'drawer' | 'modal';
  modalSize?: 'sm' | 'md';
  centeredHeader?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

function useIsMobileSheet(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}

export function ResponsiveSheet({
  open,
  onClose,
  title,
  subtitle,
  desktopVariant = 'drawer',
  modalSize = 'md',
  centeredHeader = false,
  children,
  footer
}: ResponsiveSheetProps) {
  const isMobile = useIsMobileSheet();
  const reduceMotion = useReducedMotion();
  const y = useMotionValue(0);
  const backdropOpacity = useTransform(y, [0, 320], [1, 0.2]);

  useEffect(() => {
    if (!open) return;
    y.set(0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, y]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            style={isMobile ? { opacity: backdropOpacity, backgroundColor: 'rgba(15, 16, 14, 0.48)' } : { backgroundColor: 'rgba(15, 16, 14, 0.42)' }}
            onClick={onClose}
            className="fixed inset-0 backdrop-blur-[1.5px]"
          />

          {isMobile ? (
            /* Mobile Drag-to-Dismiss Bottom Sheet (1:1 finger tracking + velocity spring release) */
            <motion.div
              style={{
                y,
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border)',
                boxShadow: 'var(--shadow-sheet)'
              }}
              initial={reduceMotion ? { opacity: 0 } : { y: '100%' }}
              animate={reduceMotion ? { opacity: 1 } : { y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { y: '100%' }}
              transition={
                reduceMotion
                  ? { duration: 0.16 }
                  : { duration: 0.36, ease: [0.32, 0.72, 0, 1] }
              }
              drag={reduceMotion ? false : 'y'}
              dragConstraints={{ top: 0 }}
              dragElastic={{ top: 0.06, bottom: 0.25 }}
              dragMomentum={false}
              onDragEnd={(_e, info) => {
                if (info.offset.y > 115 || info.velocity.y > 500) {
                  onClose();
                } else {
                  animate(y, 0, {
                    type: 'spring',
                    duration: 0.42,
                    bounce: 0.15,
                    velocity: info.velocity.y
                  });
                }
              }}
              className="pb-safe relative z-10 mt-auto flex max-h-[90dvh] w-full flex-col rounded-t-[20px] border-t"
            >
              <div className="flex cursor-grab justify-center pt-2.5 pb-1 active:cursor-grabbing" style={{ touchAction: 'none' }}>
                <span className="h-1.5 w-10 rounded-full" style={{ backgroundColor: 'var(--control)' }} />
              </div>
              <div
                className="flex items-start justify-between gap-3 border-b px-4 pt-2 pb-3 sm:px-5"
                style={{ borderColor: 'var(--rule)' }}
              >
                <div className="min-w-0 flex-1">
                  <h2 className="text-[16.5px] font-semibold tracking-[-0.015em]">{title}</h2>
                  {subtitle && (
                    <p className="mt-0.5 text-[12.5px] leading-snug" style={{ color: 'var(--ink-muted)' }}>
                      {subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup panel"
                  className="t-btn t-btn-ghost t-btn-sm shrink-0 !h-8 !w-8 !p-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div
                className="flex-1 overflow-y-auto px-4 py-4 sm:px-5"
                style={{ overscrollBehavior: 'contain' }}
              >
                {children}
              </div>
              {footer && (
                <div
                  className="border-t px-4 py-3 sm:px-5"
                  style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--bg-surface)' }}
                >
                  {footer}
                </div>
              )}
            </motion.div>
          ) : desktopVariant === 'drawer' ? (
            /* Desktop Right Slide-Over Inspector */
            <motion.div
              initial={reduceMotion ? { opacity: 0 } : { x: '100%' }}
              animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border)',
                boxShadow: 'var(--shadow-sheet)'
              }}
              className="relative z-10 ml-auto flex h-[100dvh] w-full max-w-[480px] flex-col border-l"
            >
              <div
                className="flex items-start justify-between gap-3 border-b px-6 py-4"
                style={{ borderColor: 'var(--rule)' }}
              >
                <div className="min-w-0">
                  <h2 className="text-[17px] font-semibold tracking-[-0.015em]">{title}</h2>
                  {subtitle && (
                    <p className="mt-0.5 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
                      {subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup panel"
                  className="t-btn t-btn-ghost t-btn-sm -mr-1.5 h-8 w-8 !p-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-6 py-5" style={{ overscrollBehavior: 'contain' }}>
                {children}
              </div>
              {footer && (
                <div
                  className="border-t px-6 py-3.5"
                  style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--bg-surface)' }}
                >
                  {footer}
                </div>
              )}
            </motion.div>
          ) : (
            /* Desktop Centered Modal (scale 0.96 -> 1, origin center) */
            <div className="pointer-events-none relative z-10 flex w-full items-center justify-center p-5">
              <motion.div
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }}
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
                transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border)',
                  boxShadow: 'var(--shadow-sheet)'
                }}
                className={`pointer-events-auto flex max-h-[88dvh] w-full flex-col rounded-[16px] border ${
                  modalSize === 'sm' ? 'max-w-[436px]' : 'max-w-[520px]'
                }`}
              >
                <div
                  className={`relative flex items-start border-b ${
                    modalSize === 'sm' ? 'px-5 py-3.5' : 'px-6 py-4'
                  } ${centeredHeader ? 'justify-center text-center' : 'justify-between gap-3'}`}
                  style={{ borderColor: 'var(--rule)' }}
                >
                  <div className={centeredHeader ? 'min-w-0 px-7' : 'min-w-0'}>
                    <h2 className="text-[16.5px] font-semibold tracking-[-0.015em]">{title}</h2>
                    {subtitle && (
                      <p className="mt-0.5 text-[12.5px]" style={{ color: 'var(--ink-muted)' }}>
                        {subtitle}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup dialog"
                    className={`t-btn t-btn-ghost t-btn-sm h-8 w-8 !p-0 ${
                      centeredHeader ? 'absolute top-3 right-3.5' : '-mr-1.5'
                    }`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div
                  className={`flex-1 overflow-y-auto ${
                    modalSize === 'sm' ? 'px-5 py-4' : 'px-6 py-5'
                  }`}
                  style={{ overscrollBehavior: 'contain' }}
                >
                  {children}
                </div>
                {footer && (
                  <div
                    className="rounded-b-[16px] border-t px-6 py-3.5"
                    style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--bg-surface)' }}
                  >
                    {footer}
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
