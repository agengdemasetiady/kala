import { useState } from 'react';
import { CornerDownLeft, Plus, SlidersHorizontal } from 'lucide-react';
import { CustomSelect } from './CustomSelect';
import { parseQuickTaskInput } from '../lib/format';
import type { Course, TaskItem } from '../types';

interface QuickCaptureBarProps {
  todayIso: string;
  courses: Course[];
  defaultCourseId?: string;
  onAddTask: (task: Omit<TaskItem, 'id'>) => void;
  onOpenNewTaskModal?: () => void;
  onOpenCourseManager?: () => void;
}

export function QuickCaptureBar({
  todayIso,
  courses,
  defaultCourseId,
  onAddTask,
  onOpenNewTaskModal,
  onOpenCourseManager
}: QuickCaptureBarProps) {
  const [text, setText] = useState('');
  const [courseId, setCourseId] = useState(
    defaultCourseId && defaultCourseId !== 'all' ? defaultCourseId : courses[0]?.id || 'algo'
  );

  const safeCourseId = courses.some((c) => c.id === courseId)
    ? courseId
    : courses[0]?.id || 'algo';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const parsed = parseQuickTaskInput(text, todayIso);
    onAddTask({
      title: parsed.title,
      courseId: safeCourseId,
      dueDate: parsed.dueDate,
      dueTime: parsed.dueTime,
      status: 'todo',
      priority: parsed.priority,
      attachments: [],
      subtasks: [],
      notes: ''
    });
    setText('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="t-sheet flex flex-col gap-2 px-3 py-2 transition-colors focus-within:border-[var(--accent)] sm:flex-row sm:items-center sm:px-3.5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span
          className="inline-flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-md"
          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
        >
          <Plus className="h-3.5 w-3.5" />
        </span>

        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          enterKeyHint="done"
          placeholder="Tambah tugas cepat (mis. Kuis besok 10:00)..."
          aria-label="Tambah tugas cepat"
          className="inline-seamless-input min-w-0 flex-1 bg-transparent py-0.5 text-[13px]"
        />
      </div>

      <div className="flex items-center justify-between gap-1.5 border-t pt-2 sm:border-t-0 sm:pt-0">
        <CustomSelect
          ariaLabel="Pilih mata kuliah tugas cepat"
          variant="pill"
          align="right"
          mobileAlign="left"
          value={safeCourseId}
          onChange={setCourseId}
          options={courses.map((c) => ({
            value: c.id,
            label: c.short,
            sub: c.name,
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

        <div className="flex shrink-0 items-center gap-1.5">
          {onOpenNewTaskModal && (
            <button
              type="button"
              onClick={onOpenNewTaskModal}
              title="Buka form tugas lengkap (lampiran & sub-tugas)"
              className="t-btn t-btn-secondary t-btn-sm !h-7.5 !px-2.5 !text-[11.5px]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Detail</span>
            </button>
          )}

          <button
            type="submit"
            disabled={!text.trim()}
            className="t-btn t-btn-primary t-btn-sm !h-7.5 !px-3 !text-[12px] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Tambah</span>
            <CornerDownLeft className="h-3 w-3" />
          </button>
        </div>
      </div>
    </form>
  );
}
