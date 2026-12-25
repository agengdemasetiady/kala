import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AlertCircle, CircleDot, ExternalLink, FileText, Flame, Link2, Minus, Plus, Timer, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { CustomDatePicker, CustomTimePicker } from './CustomDateTimePicker';
import { CustomSelect } from './CustomSelect';
import { ResponsiveSheet } from './ResponsiveSheet';
import { TaskCheckbox } from './TaskCheckbox';
import { deleteTaskFile, formatBytes, uploadTaskFile, type BackendConfig } from '../lib/api';
import { addDaysIso, detectAttachmentKind } from '../lib/format';
import type { Course, Subtask, TaskAttachment, TaskItem, TaskPriority, TaskStatus } from '../types';

interface TaskInspectorProps {
  open: boolean;
  task: TaskItem | null;
  presetDate?: string;
  presetCourseId?: string;
  todayIso: string;
  courses: Course[];
  isLoggedIn?: boolean;
  backendConfig?: BackendConfig | null;
  onClose: () => void;
  onCreate: (payload: Omit<TaskItem, 'id'>) => void;
  onUpdate: (id: string, patch: Partial<TaskItem>) => void;
  onDelete: (id: string) => void;
  onStartFocus: (taskId: string) => void;
  onOpenAuth?: () => void;
  onOpenCourseManager?: () => void;
}

export function TaskInspector({
  open,
  task,
  presetDate,
  presetCourseId,
  todayIso,
  courses,
  isLoggedIn = false,
  backendConfig = null,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
  onStartFocus,
  onOpenAuth,
  onOpenCourseManager
}: TaskInspectorProps) {
  const reduceMotion = useReducedMotion();
  const isEditing = Boolean(task);

  const [title, setTitle] = useState('');
  const [courseId, setCourseId] = useState(courses[0]?.id || 'algo');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [dueDate, setDueDate] = useState(addDaysIso(todayIso, 2));
  const [dueTime, setDueTime] = useState('23:59');
  const [notes, setNotes] = useState('');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const subtasksRef = useRef<Subtask[]>([]);
  const attachmentsRef = useRef<TaskAttachment[]>([]);
  subtasksRef.current = subtasks;
  attachmentsRef.current = attachments;

  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [titleError, setTitleError] = useState('');
  const [shakeTick, setShakeTick] = useState(0);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (task) {
      setTitle(task.title);
      setCourseId(task.courseId);
      setStatus(task.status);
      setPriority(task.priority || 'normal');
      setDueDate(task.dueDate);
      setDueTime(task.dueTime || '23:59');
      setNotes(task.notes || '');
      setSubtasks(task.subtasks || []);
      setAttachments(task.attachments || []);
    } else {
      setTitle('');
      setCourseId(
        presetCourseId && presetCourseId !== 'all' ? presetCourseId : courses[0]?.id || 'algo'
      );
      setStatus('todo');
      setPriority('normal');
      setDueDate(presetDate || addDaysIso(todayIso, 2));
      setDueTime('23:59');
      setNotes('');
      setSubtasks([]);
      setAttachments([]);
    }
    setNewSubtaskText('');
    setNewLinkLabel('');
    setNewLinkUrl('');
    setTitleError('');
  }, [open, task?.id, presetDate, presetCourseId, courses, todayIso]);

  const syncSubtasks = (next: Subtask[]) => {
    setSubtasks(next);
    if (task) {
      onUpdate(task.id, { subtasks: next });
    }
  };

  const syncAttachments = (next: TaskAttachment[]) => {
    setAttachments(next);
    if (task) {
      onUpdate(task.id, { attachments: next });
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setTitleError('Isi judul tugas terlebih dahulu sebelum menyimpan');
      setShakeTick((t) => t + 1);
      titleInputRef.current?.focus();
      return;
    }

    let finalAttachments = attachments;
    if (newLinkUrl.trim()) {
      const rawUrl = newLinkUrl.trim().startsWith('http')
        ? newLinkUrl.trim()
        : `https://${newLinkUrl.trim()}`;
      finalAttachments = [
        ...attachments,
        {
          id: `att_${Date.now()}`,
          label: newLinkLabel.trim() || 'Lampiran Tugas',
          url: rawUrl,
          kind: detectAttachmentKind(rawUrl)
        }
      ];
    }

    let finalSubtasks = subtasks;
    if (newSubtaskText.trim()) {
      finalSubtasks = [
        ...subtasks,
        { id: `st_${Date.now()}`, title: newSubtaskText.trim(), done: false }
      ];
    }

    const payload: Omit<TaskItem, 'id'> = {
      title: trimmed,
      courseId,
      status,
      priority,
      dueDate,
      dueTime: dueTime || '23:59',
      notes: notes.trim(),
      subtasks: finalSubtasks,
      attachments: finalAttachments,
      pinned: task?.pinned
    };

    if (task) {
      onUpdate(task.id, payload);
      toast.success('Perubahan tugas disimpan');
    } else {
      onCreate(payload);
    }
    onClose();
  };

  const addSubtask = () => {
    const t = newSubtaskText.trim();
    if (!t) return;
    const item: Subtask = { id: `st_${Date.now()}`, title: t, done: false };
    const next = [...subtasks, item];
    syncSubtasks(next);
    setNewSubtaskText('');
  };

  const removeSubtask = (item: Subtask, idx: number) => {
    const next = subtasks.filter((x) => x.id !== item.id);
    syncSubtasks(next);
    toast('Langkah dihapus', {
      description: item.title,
      action: {
        label: 'Urungkan',
        onClick: () => {
          const curr = subtasksRef.current;
          if (curr.some((x) => x.id === item.id)) return;
          const restored = [...curr];
          restored.splice(Math.min(idx, restored.length), 0, item);
          setSubtasks(restored);
          if (task) onUpdate(task.id, { subtasks: restored });
        }
      }
    });
  };

  const addAttachment = () => {
    const raw = newLinkUrl.trim();
    if (!raw) return;
    const url = raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
    const kind = detectAttachmentKind(url);
    const fallbackLabel =
      kind === 'drive'
        ? 'Folder Google Drive'
        : kind === 'docs'
          ? 'Dokumen Online'
          : kind === 'github'
            ? 'Repositori GitHub'
            : kind === 'lms'
              ? 'Portal LMS Kampus'
              : 'Tautan Tugas';

    const item: TaskAttachment = {
      id: `a_${Date.now()}`,
      label: newLinkLabel.trim() || fallbackLabel,
      url,
      kind
    };
    const next = [...attachments, item];
    syncAttachments(next);
    setNewLinkLabel('');
    setNewLinkUrl('');
    toast.success('Tautan tugas ditambahkan', { description: item.label });
  };

  const removeAttachment = (att: TaskAttachment, idx: number) => {
    const next = attachments.filter((x) => x.id !== att.id);
    syncAttachments(next);

    if (att.fileId) {
      void deleteTaskFile(att.fileId);
      toast('File lampiran dihapus dari cloud', { description: att.label });
      return;
    }

    toast('Tautan dokumen dihapus', {
      description: att.label,
      action: {
        label: 'Urungkan',
        onClick: () => {
          const curr = attachmentsRef.current;
          if (curr.some((x) => x.id === att.id)) return;
          const restored = [...curr];
          restored.splice(Math.min(idx, restored.length), 0, att);
          setAttachments(restored);
          if (task) onUpdate(task.id, { attachments: restored });
        }
      }
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!isLoggedIn) {
      toast('Masuk akun cloud untuk mengunggah file', {
        description: 'File PDF, gambar, dan dokumen disimpan di Cloudflare.',
        action: onOpenAuth
          ? {
              label: 'Masuk',
              onClick: () => {
                onClose();
                onOpenAuth();
              }
            }
          : undefined
      });
      return;
    }

    setUploadingFile(true);
    const result = await uploadTaskFile(file);
    setUploadingFile(false);

    if (!result.ok) {
      toast.error('Upload gagal', { description: result.error });
      return;
    }

    const uploaded = result.file;
    const item: TaskAttachment = {
      id: `a_${uploaded.id}`,
      label: uploaded.filename,
      url: uploaded.url,
      kind: 'file',
      fileId: uploaded.id,
      sizeBytes: uploaded.sizeBytes
    };
    const next = [...attachmentsRef.current, item];
    syncAttachments(next);
    toast.success('File berhasil diunggah', {
      description: `${uploaded.filename} (${formatBytes(uploaded.sizeBytes)})`
    });
  };

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title={isEditing ? 'Detail & Lampiran Tugas' : 'Tambah Tugas Baru'}
      subtitle={
        isEditing
          ? 'Simpan tautan pengumpulan, pecah langkah kerja, atau mulai sesi fokus.'
          : 'Catat tenggat dan tempat menaruh dokumen tugas.'
      }
      desktopVariant="drawer"
      footer={
        <div className="flex items-center justify-between gap-2">
          {task ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onDelete(task.id);
                  onClose();
                }}
                aria-label="Hapus tugas"
                title="Hapus tugas"
                className="inline-flex h-8.5 items-center gap-1.5 rounded-full border px-2.5 text-[12.5px] font-medium transition-all active:scale-95 sm:px-3"
                style={{
                  color: 'var(--urgent)',
                  backgroundColor: 'var(--urgent-soft)',
                  borderColor: 'transparent'
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Hapus tugas</span>
                <span className="sm:hidden">Hapus</span>
              </button>
              {task.status !== 'done' && (
                <button
                  type="button"
                  onClick={() => {
                    onStartFocus(task.id);
                    onClose();
                  }}
                  className="t-btn t-btn-secondary t-btn-sm !h-8.5 !px-2.5"
                >
                  <Timer className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span>25m</span>
                </button>
              )}
            </div>
          ) : (
            <span />
          )}

          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={onClose} className="t-btn t-btn-secondary t-btn-sm !h-8.5">
              Batal
            </button>
            <button type="submit" form="task-inspector-form" className="t-btn t-btn-primary t-btn-sm !h-8.5">
              {isEditing ? 'Simpan' : 'Simpan tugas'}
            </button>
          </div>
        </div>
      }
    >
      <form id="task-inspector-form" noValidate onSubmit={handleSave} className="space-y-4">
        <motion.div
          key={`ti-title-wrap-${shakeTick}`}
          animate={shakeTick > 0 && !reduceMotion ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
          transition={{ duration: 0.25 }}
        >
          <label htmlFor="ti-title" className="mb-1.5 block text-[12.5px] font-medium">
            Judul tugas
          </label>
          <input
            ref={titleInputRef}
            id="ti-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (titleError) setTitleError('');
            }}
            placeholder="Contoh: Laporan Praktikum Algoritma Modul 5"
            className={`t-input w-full ${titleError ? 't-input-error' : ''}`}
          />
          <AnimatePresence initial={false}>
            {titleError && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.14 }}
                className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11.5px] font-medium"
                style={{ backgroundColor: 'var(--urgent-soft)', color: 'var(--urgent)' }}
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{titleError}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Custom Styled Dropdowns for Course & Status */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-medium">Mata kuliah</span>
              {onOpenCourseManager && (
                <button
                  type="button"
                  onClick={onOpenCourseManager}
                  className="inline-flex items-center gap-0.5 text-[11.5px] font-semibold hover:underline"
                  style={{ color: 'var(--accent-ink)' }}
                >
                  <Plus className="h-3 w-3" />
                  <span>Matkul baru</span>
                </button>
              )}
            </div>
            <CustomSelect
              ariaLabel="Pilih mata kuliah tugas"
              value={courseId}
              onChange={setCourseId}
              options={courses.map((c) => ({
                value: c.id,
                label: c.name,
                sub: c.lecturer ? `${c.short} · ${c.lecturer}` : c.short,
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
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium">Status pengerjaan</span>
            <CustomSelect
              ariaLabel="Pilih status tugas"
              value={status}
              onChange={setStatus}
              options={[
                { value: 'todo', label: 'Belum mulai', color: '#8A8C85' },
                { value: 'progress', label: 'Sedang dikerjakan', color: '#4F46E5' },
                { value: 'done', label: 'Sudah diserahkan', color: '#166534' }
              ]}
            />
          </div>
        </div>

        {/* Custom Styled Date Picker, Time Picker & Priority Menu (2-col Date+Time on mobile, full-width Priority below; 3-col on desktop) */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          <div>
            <span className="mb-1.5 block text-[13px] font-medium">Tanggal tenggat</span>
            <CustomDatePicker
              ariaLabel="Pilih tanggal pengumpulan"
              value={dueDate}
              onChange={setDueDate}
            />
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] font-medium">Jam batas</span>
            <CustomTimePicker
              ariaLabel="Pilih jam batas pengumpulan"
              value={dueTime}
              onChange={setDueTime}
            />
          </div>

          <div className="col-span-2 sm:col-span-1">
            <span className="mb-1.5 block text-[13px] font-medium">Prioritas</span>
            <CustomSelect
              ariaLabel="Pilih tingkat prioritas"
              value={priority}
              onChange={setPriority}
              options={[
                {
                  value: 'high',
                  label: 'Prioritas utama',
                  sub: 'Kerjakan lebih dulu',
                  icon: <Flame className="h-3.5 w-3.5" style={{ color: 'var(--urgent)' }} />
                },
                {
                  value: 'normal',
                  label: 'Normal',
                  sub: 'Sesuai jadwal pekan ini',
                  icon: <CircleDot className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                },
                {
                  value: 'low',
                  label: 'Santai',
                  sub: 'Tenggat masih panjang',
                  icon: <Minus className="h-3.5 w-3.5" style={{ color: 'var(--ink-muted)' }} />
                }
              ]}
            />
          </div>
        </div>

        {/* Subtasks Checklist with Red Delete Button + Undo Toast */}
        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[13px] font-medium">Langkah pengerjaan (Sub-tugas)</span>
            {subtasks.length > 0 && (
              <span className="num text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                {subtasks.filter((s) => s.done).length}/{subtasks.length} selesai
              </span>
            )}
          </div>

          <AnimatePresence initial={false}>
            {subtasks.length > 0 && (
              <ul className="mb-2.5 space-y-1.5">
                {subtasks.map((st, idx) => (
                  <motion.li
                    key={st.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -10, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="group flex items-center gap-2.5 rounded-lg border px-2.5 py-1.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border)'
                    }}
                  >
                    <TaskCheckbox
                      checked={st.done}
                      onToggle={() =>
                        syncSubtasks(
                          subtasks.map((x) => (x.id === st.id ? { ...x, done: !x.done } : x))
                        )
                      }
                      label={`Tandai sub-tugas ${st.title}`}
                    />
                    <span
                      className="min-w-0 flex-1 text-[13.5px]"
                      style={{
                        textDecoration: st.done ? 'line-through' : undefined,
                        color: st.done ? 'var(--ink-muted)' : 'var(--ink)'
                      }}
                    >
                      {st.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeSubtask(st, idx)}
                      aria-label={`Hapus langkah ${st.title}`}
                      title="Hapus langkah ini"
                      className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition-all hover:bg-[var(--urgent-soft)] active:scale-95"
                      style={{ color: 'var(--urgent)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </motion.li>
                ))}
              </ul>
            )}
          </AnimatePresence>

          <div className="flex gap-2">
            <input
              type="text"
              aria-label="Langkah sub-tugas baru"
              value={newSubtaskText}
              onChange={(e) => setNewSubtaskText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSubtask();
                }
              }}
              placeholder="Tambah langkah kecil lalu tekan Enter..."
              className="t-input !h-8.5 flex-1 !text-[13px]"
            />
            <button
              type="button"
              onClick={addSubtask}
              className="t-btn t-btn-secondary t-btn-sm !h-8.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah</span>
            </button>
          </div>
        </div>

        {/* Attachments with Interactive Red Delete Button + Exit Animation + Undo Toast */}
        <div
          className="rounded-xl border p-3.5"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="mb-2.5">
            <div className="text-[13px] font-medium">Tempat menaruh dokumen / tautan tugas</div>
            <div className="mt-0.5 text-[11.5px]" style={{ color: 'var(--ink-faint)' }}>
              Tempel link Drive, Docs, LMS, GitHub, atau unggah file di bawah
            </div>
          </div>

          <AnimatePresence initial={false}>
            {attachments.length > 0 && (
              <ul className="mb-2.5 space-y-1.5">
                {attachments.map((att, idx) => (
                  <motion.li
                    key={att.id}
                    layout={!reduceMotion}
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: -10, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="group flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border)'
                    }}
                  >
                    <a
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-w-0 flex-1 items-center gap-2 text-[13px] font-medium hover:underline"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      {att.kind === 'file' ? (
                        <FileText className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">{att.label}</span>
                      {att.sizeBytes ? (
                        <span className="num shrink-0 text-[11px] font-normal" style={{ color: 'var(--ink-faint)' }}>
                          {formatBytes(att.sizeBytes)}
                        </span>
                      ) : null}
                      <ExternalLink className="h-3 w-3 shrink-0 opacity-70" />
                    </a>
                    <button
                      type="button"
                      onClick={() => removeAttachment(att, idx)}
                      aria-label={`Hapus tautan ${att.label}`}
                      title="Hapus tautan ini"
                      className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium transition-all hover:bg-[var(--urgent-soft)] active:scale-95"
                      style={{ color: 'var(--urgent)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  </motion.li>
                ))}
              </ul>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              aria-label="Nama dokumen atau folder lampiran"
              value={newLinkLabel}
              onChange={(e) => setNewLinkLabel(e.target.value)}
              placeholder="Nama file / folder (opsional)"
              className="t-input !h-8.5 !text-[13px] sm:col-span-5"
            />
            <div className="flex gap-2 sm:col-span-7">
              <input
                type="text"
                aria-label="Alamat URL tautan tugas"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addAttachment();
                  }
                }}
                placeholder="https://drive.google.com/..."
                className="t-input !h-8.5 flex-1 !text-[13px]"
              />
              <button
                type="button"
                onClick={addAttachment}
                aria-label="Tambahkan tautan lampiran"
                className="t-btn t-btn-secondary t-btn-sm !h-8.5"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5"
            style={{ borderColor: 'var(--rule)' }}
          >
            <span className="text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
              Atau unggah file langsung (maks{' '}
              {backendConfig?.storageDriver === 'r2' ? '15 MB' : '1,5 MB'})
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.md,.csv,.zip,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingFile}
              onClick={() => fileInputRef.current?.click()}
              className="t-btn t-btn-secondary t-btn-sm !h-8"
            >
              <UploadCloud className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
              <span>{uploadingFile ? 'Mengunggah...' : 'Upload File'}</span>
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="ti-notes" className="mb-1.5 block text-[13px] font-medium">
            Catatan &amp; ketentuan pengumpulan
          </label>
          <textarea
            id="ti-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ketentuan format PDF, batas ukuran file, atau pembagian anggota kelompok..."
            className="t-input !h-auto w-full py-2.5"
          />
        </div>
      </form>
    </ResponsiveSheet>
  );
}
