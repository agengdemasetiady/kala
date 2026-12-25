import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Code2,
  Copy,
  Download,
  Heading1,
  Heading2,
  Lightbulb,
  Minus,
  Pin,
  PinOff,
  Plus,
  Search,
  Sigma,
  Text,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import { CustomSelect } from '../components/CustomSelect';
import { PinContextMenu, type ContextMenuState } from '../components/PinContextMenu';
import { TaskCheckbox } from '../components/TaskCheckbox';
import type { Course, NoteBlock, NoteBlockType, NotePage } from '../types';

interface NotesViewProps {
  courses: Course[];
  notes: NotePage[];
  activeNoteId: string | null;
  onSelectNote: (noteId: string) => void;
  onCreateNote: (courseId?: string) => string;
  onUpdateNoteMeta: (noteId: string, patch: Partial<Omit<NotePage, 'blocks'>>) => void;
  onUpdateNoteBlocks: (noteId: string, updater: (blocks: NoteBlock[]) => NoteBlock[]) => void;
  onAddNoteBlock: (noteId: string, type: NoteBlockType, afterBlockId?: string) => string;
  onToggleNotePin?: (noteId: string) => void;
  onDeleteNote: (noteId: string) => boolean;
  getCourse: (id?: string) => Course;
  onOpenCourseManager?: () => void;
}

const BLOCK_OPTIONS: Array<{
  type: NoteBlockType;
  label: string;
  hint: string;
  cmd: string;
  icon: React.ReactNode;
}> = [
  { type: 'text', label: 'Paragraf', hint: 'Teks catatan biasa', cmd: '/teks', icon: <Text className="h-3.5 w-3.5" /> },
  { type: 'h1', label: 'Judul Bagian', hint: 'Heading besar', cmd: '/h1', icon: <Heading1 className="h-3.5 w-3.5" /> },
  { type: 'h2', label: 'Subjudul', hint: 'Sub-bab materi', cmd: '/h2', icon: <Heading2 className="h-3.5 w-3.5" /> },
  { type: 'todo', label: 'Checklist', hint: 'Daftar periksa interaktif', cmd: '/todo', icon: <CheckSquare className="h-3.5 w-3.5" /> },
  { type: 'callout', label: 'Sorotan Penting', hint: 'Kotak pengingat ujian / kuis', cmd: '/sorotan', icon: <Lightbulb className="h-3.5 w-3.5" /> },
  { type: 'code', label: 'Kode Program', hint: 'Potongan kode monospace', cmd: '/kode', icon: <Code2 className="h-3.5 w-3.5" /> },
  { type: 'formula', label: 'Rumus / Definisi', hint: 'Blok rumus matematika', cmd: '/rumus', icon: <Sigma className="h-3.5 w-3.5" /> },
  { type: 'divider', label: 'Garis Pembatas', hint: 'Pemisah antar topik', cmd: '/garis', icon: <Minus className="h-3.5 w-3.5" /> }
];

function AutoTextarea({
  value,
  onChange,
  onKeyDown,
  placeholder,
  className,
  style,
  inputRef
}: {
  value: string;
  onChange: (val: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  inputRef?: (el: HTMLTextAreaElement | null) => void;
}) {
  const localRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = localRef.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${Math.max(24, el.scrollHeight)}px`;
  }, [value]);

  return (
    <textarea
      ref={(el) => {
        localRef.current = el;
        inputRef?.(el);
      }}
      rows={1}
      aria-label={placeholder || 'Isi blok catatan'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      className={`inline-seamless-input w-full resize-none overflow-hidden bg-transparent ${className || ''}`}
      style={style}
    />
  );
}

function noteToMarkdown(note: NotePage, courseName: string): string {
  const lines: string[] = [`# ${note.title || 'Catatan Kuliah'}`, `_${courseName} · ${note.updatedAt}_`, ''];
  note.blocks.forEach((b) => {
    if (b.type === 'h1') lines.push(`## ${b.text}`);
    else if (b.type === 'h2') lines.push(`### ${b.text}`);
    else if (b.type === 'todo') lines.push(`- [${b.done ? 'x' : ' '}] ${b.text}`);
    else if (b.type === 'callout') lines.push(`> **Penting:** ${b.text}`);
    else if (b.type === 'code') lines.push('```', b.text, '```');
    else if (b.type === 'formula') lines.push(`\`${b.text}\``);
    else if (b.type === 'divider') lines.push('---');
    else lines.push(b.text);
    lines.push('');
  });
  return lines.join('\n');
}

export function NotesView({
  courses,
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  onUpdateNoteMeta,
  onUpdateNoteBlocks,
  onAddNoteBlock,
  onToggleNotePin,
  onDeleteNote,
  getCourse,
  onOpenCourseManager
}: NotesViewProps) {
  const reduceMotion = useReducedMotion();
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [slashBlockId, setSlashBlockId] = useState<string | null>(null);
  const [ctxMenu, setCtxMenu] = useState<ContextMenuState | null>(null);
  const blockRefs = useRef<Record<string, HTMLTextAreaElement | null>>({});

  const filteredNotes = useMemo(() => {
    return [...notes]
      .filter((n) => {
        if (courseFilter !== 'all' && n.courseId !== courseFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const inTitle = n.title.toLowerCase().includes(q);
          const inBlocks = n.blocks.some((b) => b.text.toLowerCase().includes(q));
          if (!inTitle && !inBlocks) return false;
        }
        return true;
      })
      .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));
  }, [notes, courseFilter, search]);

  const activeNote =
    notes.find((n) => n.id === activeNoteId) || filteredNotes[0] || notes[0] || null;

  const focusBlockSoon = (blockId: string) => {
    requestAnimationFrame(() => {
      const el = blockRefs.current[blockId];
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    });
  };

  const handleBlockTextChange = (noteId: string, block: NoteBlock, nextVal: string) => {
    if (nextVal.startsWith('/')) {
      setSlashBlockId(block.id);
    } else if (slashBlockId === block.id) {
      setSlashBlockId(null);
    }

    onUpdateNoteBlocks(noteId, (blocks) =>
      blocks.map((b) => (b.id === block.id ? { ...b, text: nextVal } : b))
    );
  };

  const applySlashType = (noteId: string, blockId: string, newType: NoteBlockType) => {
    setSlashBlockId(null);
    onUpdateNoteBlocks(noteId, (blocks) =>
      blocks.map((b) =>
        b.id === blockId
          ? {
              ...b,
              type: newType,
              text: b.text.startsWith('/') ? '' : b.text,
              done: newType === 'todo' ? false : undefined
            }
          : b
      )
    );
    if (newType !== 'divider') {
      focusBlockSoon(blockId);
    }
  };

  const moveBlock = (noteId: string, index: number, dir: -1 | 1) => {
    onUpdateNoteBlocks(noteId, (blocks) => {
      const target = index + dir;
      if (target < 0 || target >= blocks.length) return blocks;
      const copy = [...blocks];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const removeBlock = (noteId: string, index: number, prevBlockId?: string) => {
    onUpdateNoteBlocks(noteId, (blocks) => {
      if (blocks.length <= 1) {
        return [{ id: blocks[0]?.id || `b_${Date.now()}`, type: 'text', text: '' }];
      }
      return blocks.filter((_, idx) => idx !== index);
    });
    if (prevBlockId) focusBlockSoon(prevBlockId);
  };

  const copyMarkdown = () => {
    if (!activeNote) return;
    const md = noteToMarkdown(activeNote, getCourse(activeNote.courseId).name);
    navigator.clipboard?.writeText(md).then(() => {
      toast.success('Catatan disalin dalam format Markdown');
    });
  };

  const downloadMarkdown = () => {
    if (!activeNote) return;
    const md = noteToMarkdown(activeNote, getCourse(activeNote.courseId).name);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (activeNote.title || 'catatan').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `${slug}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('File Markdown berhasil diunduh');
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Desktop Header (Mobile gets compact horizontal page switcher right above editor) */}
      <header className="hidden flex-col justify-between gap-3 sm:items-end lg:flex lg:flex-row">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Catatan &amp; Rencana Kuliah</h1>
          <p className="mt-1 text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
            Editor berbasis blok ala Notion. Ketik <code className="font-mono-code rounded px-1 py-0.5 text-[12px]" style={{ backgroundColor: 'var(--bg-subtle)' }}>/</code> pada baris baru untuk mengganti jenis blok.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const id = onCreateNote(courseFilter !== 'all' ? courseFilter : undefined);
            onSelectNote(id);
          }}
          className="t-btn t-btn-primary self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Halaman baru</span>
        </button>
      </header>

      {/* Mobile Clean Padded Note Switcher Card (Never clipped against '+ Baru' button!) */}
      <div className="t-sheet space-y-2 p-2.5 lg:hidden">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-[11.5px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
            Halaman Catatan ({filteredNotes.length})
          </span>
          <button
            type="button"
            onClick={() => {
              const id = onCreateNote(courseFilter !== 'all' ? courseFilter : undefined);
              onSelectNote(id);
            }}
            className="t-btn t-btn-primary t-btn-sm !h-7 !px-2.5 !text-[11.5px]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Halaman baru</span>
          </button>
        </div>

        {filteredNotes.length > 0 && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {filteredNotes.map((n) => {
              const c = getCourse(n.courseId);
              const isSelected = activeNote?.id === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onSelectNote(n.id)}
                  className="relative inline-flex h-7.5 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium transition-transform active:scale-95"
                  style={{
                    backgroundColor: isSelected ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                    borderColor: isSelected ? 'var(--accent)' : 'var(--border)',
                    color: isSelected ? 'var(--accent-ink)' : 'var(--ink-muted)'
                  }}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="max-w-[165px] truncate">{n.title || 'Tanpa judul'}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left Pages Sidebar (Desktop) */}
        <aside className="hidden space-y-3 lg:col-span-4 lg:block">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--ink-faint)' }}
              />
              <input
                type="search"
                aria-label="Cari halaman catatan"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari halaman catatan..."
                className="t-input !h-9 w-full !pl-8 !text-[13px]"
              />
            </div>

            <CustomSelect
              ariaLabel="Filter mata kuliah catatan"
              variant="pill"
              align="right"
              value={courseFilter}
              onChange={setCourseFilter}
              options={[
                { value: 'all', label: 'Semua' },
                ...courses.map((c) => ({
                  value: c.id,
                  label: c.short,
                  sub: c.name,
                  color: c.color
                }))
              ]}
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

          <div className="t-sheet divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
            {filteredNotes.length === 0 ? (
              <div className="px-4 py-8 text-center text-[13px]" style={{ color: 'var(--ink-muted)' }}>
                Belum ada halaman yang cocok.
              </div>
            ) : (
              filteredNotes.map((n) => {
                const c = getCourse(n.courseId);
                const isSelected = activeNote?.id === n.id;
                const todos = n.blocks.filter((b) => b.type === 'todo');
                const doneTodos = todos.filter((b) => b.done).length;

                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onSelectNote(n.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setCtxMenu({
                        x: e.clientX,
                        y: e.clientY,
                        title: n.title || 'Catatan',
                        items: [
                          {
                            id: 'pin',
                            label: n.pinned ? 'Lepas sematan' : 'Sematkan di Sidebar',
                            icon: n.pinned ? (
                              <PinOff className="h-3.5 w-3.5" />
                            ) : (
                              <Pin className="h-3.5 w-3.5" />
                            ),
                            onSelect: () => {
                              if (onToggleNotePin) onToggleNotePin(n.id);
                              else onUpdateNoteMeta(n.id, { pinned: !n.pinned });
                            }
                          },
                          {
                            id: 'delete',
                            label: 'Hapus halaman',
                            icon: <Trash2 className="h-3.5 w-3.5" />,
                            danger: true,
                            onSelect: () => onDeleteNote(n.id)
                          }
                        ]
                      });
                    }}
                    title="Klik kanan untuk menyematkan ke sidebar"
                    className="hover-row flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors"
                    style={{
                      backgroundColor: isSelected ? 'var(--bg-subtle)' : undefined,
                      borderColor: 'var(--rule)'
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5 text-[13.5px] font-medium">
                        {n.pinned && (
                          <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--accent)' }} />
                        )}
                        <span className="truncate">{n.title || 'Halaman tanpa judul'}</span>
                      </span>
                      {todos.length > 0 && (
                        <span className="num text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
                          {doneTodos}/{todos.length}
                        </span>
                      )}
                    </div>
                    <div
                      className="flex items-center gap-2 text-[11.5px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                        <span>{c.short}</span>
                      </span>
                      <span>·</span>
                      <span className="truncate">{n.updatedAt}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Notion Document Sheet with Silky Page-Switch Choreography */}
        {activeNote ? (
          <div className="relative lg:col-span-8">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.section
                key={activeNote.id}
                initial={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 12, scale: 0.99, filter: 'blur(3px)' }
                }
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={
                  reduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: -8, scale: 0.99, filter: 'blur(2px)' }
                }
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="t-sheet w-full p-4 sm:p-7"
              >
                {/* Document Top Meta Bar */}
                <div
                  className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b pb-3.5"
                  style={{ borderColor: 'var(--rule)' }}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <CustomSelect
                      ariaLabel="Mata kuliah halaman ini"
                      variant="pill"
                      value={activeNote.courseId}
                      onChange={(val) => onUpdateNoteMeta(activeNote.id, { courseId: val })}
                      options={courses.map((c) => ({
                        value: c.id,
                        label: c.name,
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

                    <button
                      type="button"
                      onClick={() => onUpdateNoteMeta(activeNote.id, { pinned: !activeNote.pinned })}
                      className={`t-btn t-btn-sm !h-7.5 !px-2.5 !text-[11.5px] ${
                        activeNote.pinned ? 't-btn-accent' : 't-btn-secondary'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                      <span>{activeNote.pinned ? 'Disematkan' : 'Sematkan'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <span className="mr-1 hidden text-[11.5px] sm:inline" style={{ color: 'var(--ink-faint)' }}>
                      {activeNote.updatedAt}
                    </span>
                    <button
                      type="button"
                      onClick={copyMarkdown}
                      title="Salin sebagai Markdown"
                      className="t-btn t-btn-ghost t-btn-sm !h-7.5 !px-2"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={downloadMarkdown}
                      title="Unduh file .md"
                      className="t-btn t-btn-ghost t-btn-sm !h-7.5 !px-2"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteNote(activeNote.id)}
                      title="Hapus halaman"
                      className="t-btn t-btn-ghost t-btn-sm !h-7.5 !px-2"
                      style={{ color: 'var(--urgent)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Editorial Document Title */}
                <input
                  type="text"
                  value={activeNote.title}
                  onChange={(e) => onUpdateNoteMeta(activeNote.id, { title: e.target.value })}
                  placeholder="Judul halaman catatan..."
                  aria-label="Judul halaman catatan"
                  className="font-serif-editorial inline-seamless-input mb-3.5 w-full bg-transparent text-[21px] leading-[1.2] tracking-[-0.015em] sm:mb-4 sm:text-[31px]"
                />

            {/* Blocks Stream */}
            <div className="space-y-2">
              {activeNote.blocks.map((block, idx) => {
                const prevBlock = idx > 0 ? activeNote.blocks[idx - 1] : undefined;
                const isSlashOpen =
                  slashBlockId === block.id && block.text.trim().startsWith('/');
                const slashQuery = isSlashOpen ? block.text.trim().slice(1).toLowerCase() : '';
                const matchingSlash = BLOCK_OPTIONS.filter(
                  (o) =>
                    o.label.toLowerCase().includes(slashQuery) ||
                    o.cmd.toLowerCase().includes(slashQuery)
                );

                const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                  if (
                    e.key === 'Enter' &&
                    !e.shiftKey &&
                    block.type !== 'code' &&
                    !isSlashOpen
                  ) {
                    e.preventDefault();
                    const nextType: NoteBlockType = block.type === 'todo' ? 'todo' : 'text';
                    const createdId = onAddNoteBlock(activeNote.id, nextType, block.id);
                    focusBlockSoon(createdId);
                  } else if (
                    e.key === 'Backspace' &&
                    block.text === '' &&
                    activeNote.blocks.length > 1
                  ) {
                    e.preventDefault();
                    removeBlock(activeNote.id, idx, prevBlock?.id);
                  } else if (e.key === 'Escape' && isSlashOpen) {
                    setSlashBlockId(null);
                  } else if (e.key === 'Enter' && isSlashOpen && matchingSlash[0]) {
                    e.preventDefault();
                    applySlashType(activeNote.id, block.id, matchingSlash[0].type);
                  }
                };

                return (
                  <div
                    key={block.id}
                    className="group relative flex items-start gap-2 rounded-lg px-2 py-1 transition-colors focus-within:bg-[var(--bg-canvas)]"
                  >
                    {/* Block Content */}
                    <div className="min-w-0 flex-1">
                      {block.type === 'divider' ? (
                        <div className="py-3">
                          <hr style={{ borderColor: 'var(--border)' }} />
                        </div>
                      ) : block.type === 'todo' ? (
                        <div className="flex items-start gap-2.5 pt-0.5">
                          <div className="mt-0.5">
                            <TaskCheckbox
                              checked={Boolean(block.done)}
                              onToggle={() =>
                                onUpdateNoteBlocks(activeNote.id, (blocks) =>
                                  blocks.map((b) =>
                                    b.id === block.id ? { ...b, done: !b.done } : b
                                  )
                                )
                              }
                              label="Tandai langkah catatan"
                            />
                          </div>
                          <AutoTextarea
                            value={block.text}
                            onChange={(val) => handleBlockTextChange(activeNote.id, block, val)}
                            onKeyDown={handleKeyDown}
                            placeholder="Tulis poin tugas atau materi..."
                            inputRef={(el) => {
                              blockRefs.current[block.id] = el;
                            }}
                            className="text-[13.5px] leading-relaxed"
                            style={{
                              textDecoration: block.done ? 'line-through' : undefined,
                              color: block.done ? 'var(--ink-muted)' : 'var(--ink)'
                            }}
                          />
                        </div>
                      ) : block.type === 'callout' ? (
                        /* Full tinted rounded surface + icon (NO one-sided left border bar!) */
                        <div
                          className="flex items-start gap-2.5 rounded-xl border p-3"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            borderColor: 'var(--border)'
                          }}
                        >
                          <Lightbulb
                            className="mt-0.5 h-4 w-4 shrink-0"
                            style={{ color: 'var(--accent-ink)' }}
                          />
                          <AutoTextarea
                            value={block.text}
                            onChange={(val) => handleBlockTextChange(activeNote.id, block, val)}
                            onKeyDown={handleKeyDown}
                            placeholder="Sorotan penting, kisi-kisi ujian, atau pengingat dosen..."
                            inputRef={(el) => {
                              blockRefs.current[block.id] = el;
                            }}
                            className="text-[13.5px] leading-relaxed font-medium"
                            style={{ color: 'var(--ink)' }}
                          />
                        </div>
                      ) : block.type === 'code' ? (
                        <div
                          className="overflow-x-auto rounded-xl border p-3"
                          style={{
                            backgroundColor: 'var(--bg-sidebar)',
                            borderColor: 'var(--border)'
                          }}
                        >
                          <AutoTextarea
                            value={block.text}
                            onChange={(val) => handleBlockTextChange(activeNote.id, block, val)}
                            onKeyDown={handleKeyDown}
                            placeholder="// Tulis kode program di sini (Shift+Enter / Enter untuk baris baru)"
                            inputRef={(el) => {
                              blockRefs.current[block.id] = el;
                            }}
                            className="font-mono-code min-w-[260px] text-[12px] leading-relaxed sm:text-[12.5px]"
                          />
                        </div>
                      ) : block.type === 'formula' ? (
                        <div
                          className="flex items-center gap-2.5 rounded-xl border px-3 py-2"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            borderColor: 'var(--border)'
                          }}
                        >
                          <Sigma className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
                          <AutoTextarea
                            value={block.text}
                            onChange={(val) => handleBlockTextChange(activeNote.id, block, val)}
                            onKeyDown={handleKeyDown}
                            placeholder="Contoh: dy/dx = f'(g(x)) · g'(x)"
                            inputRef={(el) => {
                              blockRefs.current[block.id] = el;
                            }}
                            className="font-mono-code text-[12.5px] font-medium sm:text-[13px]"
                          />
                        </div>
                      ) : block.type === 'h1' ? (
                        <AutoTextarea
                          value={block.text}
                          onChange={(val) => handleBlockTextChange(activeNote.id, block, val)}
                          onKeyDown={handleKeyDown}
                          placeholder="Judul bagian..."
                          inputRef={(el) => {
                            blockRefs.current[block.id] = el;
                          }}
                          className="pt-1.5 text-[17.5px] font-semibold tracking-[-0.015em] sm:text-[20px]"
                        />
                      ) : block.type === 'h2' ? (
                        <AutoTextarea
                          value={block.text}
                          onChange={(val) => handleBlockTextChange(activeNote.id, block, val)}
                          onKeyDown={handleKeyDown}
                          placeholder="Subjudul materi..."
                          inputRef={(el) => {
                            blockRefs.current[block.id] = el;
                          }}
                          className="pt-1 text-[15px] font-semibold tracking-[-0.01em] sm:text-[16.5px]"
                        />
                      ) : (
                        <AutoTextarea
                          value={block.text}
                          onChange={(val) => handleBlockTextChange(activeNote.id, block, val)}
                          onKeyDown={handleKeyDown}
                          placeholder="Ketik catatan atau '/' untuk memilih blok..."
                          inputRef={(el) => {
                            blockRefs.current[block.id] = el;
                          }}
                          className="text-[13.5px] leading-[1.62] sm:text-[14px]"
                        />
                      )}

                      {/* Origin-Aware Slash Command Popover */}
                      {isSlashOpen && matchingSlash.length > 0 && (
                        <div
                          className="mt-1.5 w-full max-w-[300px] origin-top-left rounded-xl border p-1.5"
                          style={{
                            backgroundColor: 'var(--bg-elevated)',
                            borderColor: 'var(--border)',
                            boxShadow: 'var(--shadow-float)'
                          }}
                        >
                          <div
                            className="px-2 py-1 text-[11px] font-medium"
                            style={{ color: 'var(--ink-faint)' }}
                          >
                            Ubah jenis blok
                          </div>
                          {matchingSlash.map((opt) => (
                            <button
                              key={opt.type}
                              type="button"
                              onClick={() => applySlashType(activeNote.id, block.id, opt.type)}
                              className="hover-row flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-[13px]"
                            >
                              <span className="flex items-center gap-2">
                                <span style={{ color: 'var(--accent)' }}>{opt.icon}</span>
                                <span className="font-medium">{opt.label}</span>
                              </span>
                              <span className="font-mono-code text-[11px]" style={{ color: 'var(--ink-faint)' }}>
                                {opt.cmd}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Subtle Block Actions (Move Up/Down, Delete) */}
                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => moveBlock(activeNote.id, idx, -1)}
                        disabled={idx === 0}
                        aria-label="Geser blok ke atas"
                        className="rounded p-1 disabled:opacity-25"
                        style={{ color: 'var(--ink-faint)' }}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveBlock(activeNote.id, idx, 1)}
                        disabled={idx === activeNote.blocks.length - 1}
                        aria-label="Geser blok ke bawah"
                        className="rounded p-1 disabled:opacity-25"
                        style={{ color: 'var(--ink-faint)' }}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBlock(activeNote.id, idx, prevBlock?.id)}
                        aria-label="Hapus blok"
                        className="rounded p-1"
                        style={{ color: 'var(--ink-faint)' }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Add Block Bar */}
            <div
              className="mt-5 flex flex-wrap items-center gap-1.5 border-t pt-3.5"
              style={{ borderColor: 'var(--rule)' }}
            >
              {BLOCK_OPTIONS.slice(0, 7).map((opt) => (
                <button
                  key={opt.type}
                  type="button"
                  onClick={() => {
                    const id = onAddNoteBlock(activeNote.id, opt.type);
                    if (opt.type !== 'divider') focusBlockSoon(id);
                  }}
                  className="t-btn t-btn-secondary t-btn-sm !h-7 !px-2.5 !text-[11.5px]"
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
              </motion.section>
            </AnimatePresence>
          </div>
        ) : (
          <section className="t-sheet flex flex-col items-center justify-center px-6 py-14 text-center lg:col-span-8">
            <div className="text-[15px] font-semibold">Belum ada halaman catatan kuliah</div>
            <p className="mt-1 max-w-[340px] text-[13px]" style={{ color: 'var(--ink-muted)' }}>
              Buat halaman baru untuk menyusun rangkuman materi, checklist belajar, atau potongan kode program.
            </p>
            <button
              type="button"
              onClick={() => {
                const id = onCreateNote(courseFilter !== 'all' ? courseFilter : undefined);
                onSelectNote(id);
              }}
              className="t-btn t-btn-primary t-btn-sm mt-4"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buat Catatan Pertama</span>
            </button>
          </section>
        )}
      </div>

      <PinContextMenu menu={ctxMenu} onClose={() => setCtxMenu(null)} />
    </div>
  );
}
