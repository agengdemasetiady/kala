import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, Check, Folder, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ResponsiveSheet } from './ResponsiveSheet';
import type { Course } from '../types';

export const COURSE_COLOR_SWATCHES = [
  '#4F46E5',
  '#146C5E',
  '#2563EB',
  '#C2410C',
  '#7C3AED',
  '#BE185D',
  '#0D9488',
  '#4B6B3C'
];

interface CourseManagerSheetProps {
  open: boolean;
  onClose: () => void;
  courses: Course[];
  onAddCourse: (course: Omit<Course, 'id'>) => void;
  onUpdateCourse: (courseId: string, patch: Partial<Omit<Course, 'id'>>) => void;
  onDeleteCourse: (courseId: string) => void;
  onSelectCourse?: (courseId: string) => void;
}

export function CourseManagerSheet({
  open,
  onClose,
  courses,
  onAddCourse,
  onUpdateCourse,
  onDeleteCourse,
  onSelectCourse
}: CourseManagerSheetProps) {
  const reduceMotion = useReducedMotion();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [sks, setSks] = useState<number>(3);
  const [lecturer, setLecturer] = useState('');
  const [color, setColor] = useState(COURSE_COLOR_SWATCHES[0]);
  const [nameError, setNameError] = useState('');
  const [shakeTick, setShakeTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    setEditingId(null);
    setConfirmDeleteId(null);
    setName('');
    setShortName('');
    setSks(3);
    setLecturer('');
    setColor(COURSE_COLOR_SWATCHES[courses.length % COURSE_COLOR_SWATCHES.length]);
    setNameError('');
  }, [open, courses.length]);

  const startEdit = (c: Course) => {
    setEditingId(c.id);
    setConfirmDeleteId(null);
    setName(c.name);
    setShortName(c.short);
    setSks(c.sks || 3);
    setLecturer(c.lecturer || '');
    setColor(c.color || COURSE_COLOR_SWATCHES[0]);
    setNameError('');
    requestAnimationFrame(() => nameInputRef.current?.focus());
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setShortName('');
    setSks(3);
    setLecturer('');
    setColor(COURSE_COLOR_SWATCHES[courses.length % COURSE_COLOR_SWATCHES.length]);
    setNameError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) {
      setNameError('Tulis nama mata kuliah terlebih dahulu');
      setShakeTick((t) => t + 1);
      nameInputRef.current?.focus();
      return;
    }

    const derivedShort =
      shortName.trim() ||
      cleanName
        .split(/\s+/)
        .slice(0, 2)
        .join(' ')
        .slice(0, 18);

    const payload: Omit<Course, 'id'> = {
      name: cleanName,
      short: derivedShort,
      sks: Math.min(6, Math.max(1, sks || 3)),
      color,
      lecturer: lecturer.trim() || undefined
    };

    if (editingId) {
      onUpdateCourse(editingId, payload);
      resetForm();
    } else {
      onAddCourse(payload);
      resetForm();
    }
  };

  const totalSks = courses.reduce((sum, c) => sum + (c.sks || 0), 0);

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Mata Kuliah Semester Ini"
      subtitle="Tambah, ubah warna folder, atau pilih mata kuliah untuk tugas & catatan."
      desktopVariant="modal"
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className="num text-[12px] font-medium" style={{ color: 'var(--ink-muted)' }}>
            {courses.length} matkul · {totalSks} SKS
          </span>
          <button type="button" onClick={onClose} className="t-btn t-btn-primary t-btn-sm">
            Selesai
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Form: Add or Edit Mata Kuliah */}
        <motion.form
          key={`course-form-${shakeTick}`}
          noValidate
          onSubmit={handleSubmit}
          animate={
            shakeTick > 0 && !reduceMotion ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }
          }
          transition={{ duration: 0.26 }}
          className="space-y-3 rounded-2xl border p-3.5"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: editingId ? 'var(--accent)' : 'var(--border)'
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold">
              {editingId ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah Baru'}
            </span>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-muted)' }}
              >
                <X className="h-3 w-3" />
                <span>Batal edit</span>
              </button>
            )}
          </div>

          <div>
            <label htmlFor="cm-name" className="mb-1 block text-[12px] font-medium">
              Nama mata kuliah
            </label>
            <input
              ref={nameInputRef}
              id="cm-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError) setNameError('');
              }}
              placeholder="Contoh: Struktur Data & Algoritma"
              className={`t-input w-full ${nameError ? 't-input-error' : ''}`}
            />
            <AnimatePresence initial={false}>
              {nameError && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  transition={{ duration: 0.14 }}
                  className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-medium"
                  style={{ backgroundColor: 'var(--urgent-soft)', color: 'var(--urgent)' }}
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{nameError}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="cm-short" className="mb-1 block text-[12px] font-medium">
                Nama singkat (di kartu &amp; label)
              </label>
              <input
                id="cm-short"
                type="text"
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="Mis. Struktur Data"
                className="t-input w-full"
              />
            </div>

            <div>
              <label htmlFor="cm-lecturer" className="mb-1 block text-[12px] font-medium">
                Dosen / Kelas (opsional)
              </label>
              <input
                id="cm-lecturer"
                type="text"
                value={lecturer}
                onChange={(e) => setLecturer(e.target.value)}
                placeholder="Mis. Kelas A / Pak Budi"
                className="t-input w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
            <div>
              <span className="mb-1 block text-[11.5px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                Beban SKS
              </span>
              <div className="inline-flex items-center gap-1">
                {[1, 2, 3, 4, 6].map((n) => {
                  const active = sks === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSks(n)}
                      className="num inline-flex h-7 w-7 items-center justify-center rounded-lg border text-[12px] font-semibold transition-all active:scale-95"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                        borderColor: active ? 'var(--accent)' : 'var(--border)',
                        color: active ? '#FFFFFF' : 'var(--ink)'
                      }}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-[11.5px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                Warna folder
              </span>
              <div className="flex items-center gap-1.5">
                {COURSE_COLOR_SWATCHES.map((hex) => {
                  const active = color.toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setColor(hex)}
                      aria-label={`Pilih warna ${hex}`}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full transition-transform active:scale-90"
                      style={{
                        backgroundColor: hex,
                        outline: active ? '2px solid var(--ink)' : 'none',
                        outlineOffset: '2px'
                      }}
                    >
                      {active && <Check className="h-3 w-3 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button type="submit" className="t-btn t-btn-primary t-btn-sm">
              {editingId ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Simpan perubahan</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah mata kuliah</span>
                </>
              )}
            </button>
          </div>
        </motion.form>

        {/* Existing Courses List */}
        <div>
          <div className="mb-2 flex items-center justify-between px-0.5">
            <span className="text-[12px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
              Daftar Mata Kuliah Aktif
            </span>
          </div>

          <div className="divide-y overflow-hidden rounded-2xl border" style={{ borderColor: 'var(--border)' }}>
            <AnimatePresence initial={false}>
              {courses.map((c) => {
                const isConfirmingDelete = confirmDeleteId === c.id;
                return (
                  <motion.div
                    key={c.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={{ duration: 0.16 }}
                    className="px-3.5 py-2.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--rule)'
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (onSelectCourse) {
                            onSelectCourse(c.id);
                            onClose();
                          }
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-white"
                          style={{ backgroundColor: c.color }}
                        >
                          <Folder className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold">{c.name}</span>
                          <span className="num block truncate text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                            {c.short} · {c.sks} SKS{c.lecturer ? ` · ${c.lecturer}` : ''}
                          </span>
                        </span>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          aria-label={`Edit ${c.name}`}
                          className="t-btn t-btn-ghost t-btn-sm !h-7.5 !px-2 !text-[11.5px]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>

                        {courses.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteId((curr) => (curr === c.id ? null : c.id))
                            }
                            aria-label={`Hapus ${c.name}`}
                            className="inline-flex h-7.5 w-7.5 items-center justify-center rounded-full transition-colors hover:bg-[var(--urgent-soft)]"
                            style={{ color: 'var(--urgent)' }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {isConfirmingDelete && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.15 }}
                          className="overflow-hidden"
                        >
                          <div
                            className="mt-2 flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[11.5px]"
                            style={{
                              backgroundColor: 'var(--urgent-soft)',
                              color: 'var(--urgent)'
                            }}
                          >
                            <span className="font-medium">Hapus folder {c.short}?</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-full px-2.5 py-0.5 font-medium"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  color: 'var(--ink)'
                                }}
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteCourse(c.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="rounded-full px-2.5 py-0.5 font-semibold text-white"
                                style={{ backgroundColor: 'var(--urgent)' }}
                              >
                                Ya, Hapus
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </ResponsiveSheet>
  );
}
