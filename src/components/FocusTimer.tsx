import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { GripHorizontal, Pause, Play, RotateCcw, X } from 'lucide-react';
import { toast } from 'sonner';
import { sendNativeDeviceNotification } from '../lib/notifications';
import { playSubtleChime } from '../lib/sound';
import type { TaskItem } from '../types';

export interface FocusSessionState {
  taskId: string | null;
  mode: 'focus' | 'break';
  durationMins: number;
  secondsLeft: number;
  running: boolean;
  open: boolean;
}

/**
 * Contextual Floating Draggable Focus Pod
 * Appears ONLY when the user starts a focus session from a task or Command Palette (never forced into the navbar).
 */
export function FloatingFocusPod({
  session,
  onChange,
  activeTask
}: {
  session: FocusSessionState;
  onChange: (updater: (prev: FocusSessionState) => FocusSessionState) => void;
  activeTask?: TaskItem;
}) {
  const reduceMotion = useReducedMotion();
  if (!session.open) return null;

  const mins = String(Math.floor(session.secondsLeft / 60)).padStart(2, '0');
  const secs = String(session.secondsLeft % 60).padStart(2, '0');
  const totalSecs = (session.mode === 'focus' ? session.durationMins : 5) * 60;
  const pct = Math.min(100, Math.max(0, ((totalSecs - session.secondsLeft) / totalSecs) * 100));

  return (
    <motion.div
      drag={!reduceMotion}
      dragMomentum={false}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 12 }}
      animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
      style={{
        backgroundColor: 'var(--bg-elevated)',
        borderColor: session.running ? 'var(--accent)' : 'var(--border)',
        boxShadow: 'var(--shadow-sheet)',
        touchAction: 'none'
      }}
      className="fixed right-4 bottom-24 z-40 w-[264px] cursor-grab rounded-2xl border p-3.5 active:cursor-grabbing lg:right-5 lg:bottom-6"
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 text-[11.5px] font-medium"
          style={{ color: 'var(--ink-muted)' }}
        >
          <GripHorizontal className="h-3.5 w-3.5" />
          <span>{session.mode === 'focus' ? 'Sesi Fokus (Geser)' : 'Jeda Istirahat'}</span>
        </span>
        <button
          type="button"
          onClick={() => onChange((prev) => ({ ...prev, running: false, open: false }))}
          aria-label="Tutup sesi fokus"
          title="Tutup"
          className="hover-row rounded-md p-1"
          style={{ color: 'var(--ink-muted)' }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2 flex items-baseline justify-between">
        <span className="font-mono-code num text-[28px] leading-none font-semibold tracking-tight">
          {mins}:{secs}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange((prev) => ({ ...prev, running: !prev.running }))}
            aria-label={session.running ? 'Jeda fokus' : 'Mulai fokus'}
            className="t-btn t-btn-accent t-btn-sm !h-8 !px-3"
          >
            {session.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{session.running ? 'Jeda' : 'Mulai'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                running: false,
                secondsLeft: (prev.mode === 'focus' ? prev.durationMins : 5) * 60
              }))
            }
            aria-label="Reset waktu fokus"
            className="t-btn t-btn-secondary t-btn-sm !h-8 !w-8 !p-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {activeTask && (
        <div className="mt-1.5 truncate text-[12px]" style={{ color: 'var(--ink-muted)' }}>
          {activeTask.title}
        </div>
      )}

      <div className="mt-2.5">
        <input
          type="range"
          min={5}
          max={60}
          step={5}
          aria-label="Geser durasi menit fokus"
          value={session.durationMins}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => {
            const nextM = Number(e.target.value);
            onChange((prev) => ({
              ...prev,
              mode: 'focus',
              durationMins: nextM,
              secondsLeft: nextM * 60,
              running: false
            }));
          }}
          className="h-1.5 w-full cursor-pointer accent-[var(--accent)]"
        />
        <div className="mt-0.5 flex justify-between text-[10.5px]" style={{ color: 'var(--ink-faint)' }}>
          <span>Durasi: {session.durationMins} mnt</span>
          <span className="num">{Math.round(pct)}%</span>
        </div>
      </div>
    </motion.div>
  );
}

export function useFocusSession(soundEnabled: boolean) {
  const [session, setSession] = useState<FocusSessionState>({
    taskId: 't1',
    mode: 'focus',
    durationMins: 25,
    secondsLeft: 25 * 60,
    running: false,
    open: false
  });

  useEffect(() => {
    if (!session.running) return;
    const id = window.setInterval(() => {
      setSession((prev) => {
        if (!prev.running) return prev;
        if (prev.secondsLeft <= 1) {
          if (soundEnabled) playSubtleChime('timer');
          const nextMode = prev.mode === 'focus' ? 'break' : 'focus';
          const nextMins = nextMode === 'focus' ? prev.durationMins : 5;
          const msgTitle =
            prev.mode === 'focus'
              ? `Sesi fokus ${prev.durationMins} menit selesai!`
              : 'Waktu istirahat selesai';
          const msgDesc =
            prev.mode === 'focus'
              ? 'Ambil jeda 5 menit sebelum lanjut tugas berikutnya.'
              : 'Siap kembali fokus mengerjakan tugas.';
          toast.success(msgTitle, { id: 'kala-focus-done', description: msgDesc });
          void sendNativeDeviceNotification({
            title: msgTitle,
            body: msgDesc,
            tag: 'kala-focus-done'
          });
          return {
            ...prev,
            running: false,
            mode: nextMode,
            secondsLeft: nextMins * 60
          };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [session.running, soundEnabled]);

  const startFocusOnTask = (taskId: string) => {
    setSession((prev) => ({
      ...prev,
      taskId,
      mode: 'focus',
      secondsLeft: prev.durationMins * 60,
      running: true,
      open: true
    }));
    toast.success('Sesi fokus dimulai', {
      description: 'Kartu fokus dapat digeser ke sudut layar mana saja.'
    });
  };

  return { session, setSession, startFocusOnTask };
}
