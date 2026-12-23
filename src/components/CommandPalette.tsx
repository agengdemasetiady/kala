import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckSquare,
  FileText,
  LayoutGrid,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Timer,
  Users
} from 'lucide-react';
import { formatDueLabel, formatRp, parseQuickTaskInput } from '../lib/format';
import type { Course, NotePage, PatunganItem, TaskItem, ViewId } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  todayIso: string;
  courses: Course[];
  tasks: TaskItem[];
  notes: NotePage[];
  patungan: PatunganItem[];
  resolvedTheme: 'light' | 'dark';
  onNavigate: (view: ViewId) => void;
  onOpenTask: (taskId: string) => void;
  onQuickCreateTask: (rawTitle: string) => void;
  onOpenNewTaskModal: () => void;
  onSelectNote: (noteId: string) => void;
  onCreateNote: () => void;
  onOpenNewPatungan: () => void;
  onToggleTheme: () => void;
  onTestPush: () => void;
  onStartFocus: (taskId: string) => void;
  onOpenSettings: () => void;
}

interface CmdEntry {
  id: string;
  group: string;
  label: string;
  sub?: string;
  icon: React.ReactNode;
  onSelect: () => void;
}

/**
 * Raycast-style 0ms instant command palette:
 * No entrance/exit animation per design-engineering rule (keyboard actions used 100+/day never animate).
 */
export function CommandPalette({
  open,
  onClose,
  todayIso,
  courses,
  tasks,
  notes,
  patungan,
  resolvedTheme,
  onNavigate,
  onOpenTask,
  onQuickCreateTask,
  onOpenNewTaskModal,
  onSelectNote,
  onCreateNote,
  onOpenNewPatungan,
  onToggleTheme,
  onTestPush,
  onStartFocus,
  onOpenSettings
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const entries = useMemo<CmdEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CmdEntry[] = [];

    if (query.trim().length > 1) {
      const parsed = parseQuickTaskInput(query, todayIso);
      list.push({
        id: 'quick-add-inline',
        group: 'Tangkap Cepat',
        label: `Tambah tugas: "${parsed.title}"`,
        sub: `Tenggat ${parsed.dueDate} · ${parsed.dueTime}`,
        icon: <Plus className="h-4 w-4" style={{ color: 'var(--accent)' }} />,
        onSelect: () => {
          onQuickCreateTask(query);
          onClose();
        }
      });
    }

    const actions: CmdEntry[] = [
      {
        id: 'nav-home',
        group: 'Navigasi',
        label: 'Buka Ringkasan Beranda',
        sub: 'Ikhtisar hari ini & pekan semester',
        icon: <LayoutGrid className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('home');
          onClose();
        }
      },
      {
        id: 'nav-tasks',
        group: 'Navigasi',
        label: 'Buka Daftar & Papan Tugas',
        sub: `${tasks.filter((t) => t.status !== 'done').length} belum diserahkan`,
        icon: <CheckSquare className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('tasks');
          onClose();
        }
      },
      {
        id: 'nav-notes',
        group: 'Navigasi',
        label: 'Buka Catatan Kuliah (Blok)',
        sub: `${notes.length} halaman tersimpan`,
        icon: <FileText className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('notes');
          onClose();
        }
      },
      {
        id: 'nav-calendar',
        group: 'Navigasi',
        label: 'Buka Kalender & Jadwal Kuliah',
        sub: 'Tenggat bulanan & jadwal kelas mingguan',
        icon: <Calendar className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('calendar');
          onClose();
        }
      },
      {
        id: 'nav-patungan',
        group: 'Navigasi',
        label: 'Buka Patungan Kelompok',
        sub: `${patungan.length} patungan aktif`,
        icon: <Users className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('patungan');
          onClose();
        }
      },
      {
        id: 'act-new-task',
        group: 'Tindakan Cepat',
        label: 'Buat Tugas Baru (Detail Lengkap)',
        icon: <Plus className="h-4 w-4" />,
        onSelect: () => {
          onClose();
          onOpenNewTaskModal();
        }
      },
      {
        id: 'act-new-note',
        group: 'Tindakan Cepat',
        label: 'Buat Halaman Catatan Baru',
        icon: <FileText className="h-4 w-4" />,
        onSelect: () => {
          onCreateNote();
          onNavigate('notes');
          onClose();
        }
      },
      {
        id: 'act-new-patungan',
        group: 'Tindakan Cepat',
        label: 'Buat Patungan Kelompok Baru',
        icon: <Users className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('patungan');
          onClose();
          onOpenNewPatungan();
        }
      },
      {
        id: 'act-theme',
        group: 'Tindakan Cepat',
        label: resolvedTheme === 'dark' ? 'Ganti ke Mode Terang (Kertas Hangat)' : 'Ganti ke Mode Gelap (Meja Belajar Malam)',
        icon: resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />,
        onSelect: () => {
          onToggleTheme();
          onClose();
        }
      },
      {
        id: 'act-push',
        group: 'Tindakan Cepat',
        label: 'Kirim Uji Pengingat Notifikasi',
        icon: <Bell className="h-4 w-4" />,
        onSelect: () => {
          onTestPush();
          onClose();
        }
      },
      {
        id: 'act-settings',
        group: 'Tindakan Cepat',
        label: 'Pengaturan Profil, KRS Mata Kuliah & Cadangan Data',
        icon: <Settings className="h-4 w-4" />,
        onSelect: () => {
          onClose();
          onOpenSettings();
        }
      }
    ];

    const taskEntries: CmdEntry[] = tasks.map((t) => {
      const course = courses.find((c) => c.id === t.courseId);
      const due = formatDueLabel(todayIso, t.dueDate, t.dueTime, t.status);
      return {
        id: `task-${t.id}`,
        group: 'Tugas',
        label: t.title,
        sub: `${course?.short || 'Kuliah'} · ${due.text}`,
        icon: <CheckSquare className="h-4 w-4" />,
        onSelect: () => {
          onClose();
          onOpenTask(t.id);
        }
      };
    });

    const focusEntries: CmdEntry[] = tasks
      .filter((t) => t.status !== 'done')
      .slice(0, 3)
      .map((t) => ({
        id: `focus-${t.id}`,
        group: 'Mulai Fokus 25m',
        label: `Fokus kerjakan: ${t.title}`,
        icon: <Timer className="h-4 w-4" />,
        onSelect: () => {
          onStartFocus(t.id);
          onClose();
        }
      }));

    const noteEntries: CmdEntry[] = notes.map((n) => {
      const course = courses.find((c) => c.id === n.courseId);
      return {
        id: `note-${n.id}`,
        group: 'Catatan',
        label: n.title || 'Halaman tanpa judul',
        sub: `${course?.short || 'Kuliah'} · ${n.updatedAt}`,
        icon: <FileText className="h-4 w-4" />,
        onSelect: () => {
          onSelectNote(n.id);
          onNavigate('notes');
          onClose();
        }
      };
    });

    const patunganEntries: CmdEntry[] = patungan.map((p) => {
      const total = p.members.reduce((s, m) => s + m.share, 0);
      return {
        id: `pat-${p.id}`,
        group: 'Patungan',
        label: p.title,
        sub: `${p.holder} · Total ${formatRp(total)}`,
        icon: <Users className="h-4 w-4" />,
        onSelect: () => {
          onNavigate('patungan');
          onClose();
        }
      };
    });

    const all = [...actions, ...taskEntries, ...noteEntries, ...patunganEntries, ...focusEntries];
    const filtered = q
      ? all.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            (item.sub && item.sub.toLowerCase().includes(q)) ||
            item.group.toLowerCase().includes(q)
        )
      : [...actions.slice(0, 8), ...taskEntries.slice(0, 3), ...noteEntries.slice(0, 2)];

    return [...list, ...filtered];
  }, [
    query,
    todayIso,
    tasks,
    notes,
    patungan,
    courses,
    resolvedTheme,
    onNavigate,
    onOpenTask,
    onQuickCreateTask,
    onOpenNewTaskModal,
    onSelectNote,
    onCreateNote,
    onOpenNewPatungan,
    onToggleTheme,
    onTestPush,
    onStartFocus,
    onOpenSettings,
    onClose
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (entries.length ? (i + 1) % entries.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (entries.length ? (i - 1 + entries.length) % entries.length : 0));
      } else if (e.key === 'Enter' && entries[activeIndex]) {
        e.preventDefault();
        entries[activeIndex].onSelect();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, entries, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[11dvh]"
      role="dialog"
      aria-modal="true"
      aria-label="Pencarian cepat dan perintah"
    >
      <button
        type="button"
        tabIndex={-1}
        aria-label="Tutup jendela pencarian"
        className="fixed inset-0 cursor-default"
        style={{ backgroundColor: 'rgba(15, 16, 14, 0.42)' }}
        onClick={onClose}
      />
      <div
        className="relative z-10 w-full max-w-[560px] overflow-hidden rounded-[16px] border"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border)',
          boxShadow: 'var(--shadow-sheet)'
        }}
      >
        <div
          className="flex items-center gap-3 border-b px-4 py-3"
          style={{ borderColor: 'var(--rule)' }}
        >
          <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--ink-muted)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari tugas, catatan, atau ketik perintah cepat"
            placeholder="Cari tugas, catatan, atau ketik judul tugas baru..."
            className="inline-seamless-input w-full bg-transparent text-[15px]"
            style={{ color: 'var(--ink)' }}
          />
          <kbd
            className="hidden rounded border px-1.5 py-0.5 text-[11px] font-medium sm:inline-block"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--bg-subtle)',
              color: 'var(--ink-muted)'
            }}
          >
            ESC
          </kbd>
        </div>

        <div className="max-h-[58dvh] overflow-y-auto p-2" style={{ overscrollBehavior: 'contain' }}>
          {entries.length === 0 ? (
            <div className="px-4 py-8 text-center text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
              Tidak ditemukan hasil untuk "{query}".
            </div>
          ) : (
            entries.map((item, idx) => {
              const prevGroup = idx > 0 ? entries[idx - 1].group : null;
              const showGroup = item.group !== prevGroup;
              const isSelected = idx === activeIndex;

              return (
                <div key={item.id}>
                  {showGroup && (
                    <div
                      className="px-2.5 pt-2.5 pb-1 text-[11.5px] font-medium"
                      style={{ color: 'var(--ink-faint)' }}
                    >
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.onSelect}
                    className="flex w-full items-center justify-between gap-3 rounded-[10px] px-2.5 py-2 text-left text-[13.5px]"
                    style={{
                      backgroundColor: isSelected ? 'var(--bg-subtle)' : 'transparent',
                      color: 'var(--ink)'
                    }}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span style={{ color: isSelected ? 'var(--accent-ink)' : 'var(--ink-muted)' }}>
                        {item.icon}
                      </span>
                      <span className="truncate font-medium">{item.label}</span>
                    </span>
                    {item.sub && (
                      <span
                        className="num shrink-0 text-[12px]"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        {item.sub}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div
          className="flex items-center justify-between border-t px-4 py-2 text-[11.5px]"
          style={{
            borderColor: 'var(--rule)',
            backgroundColor: 'var(--bg-sidebar)',
            color: 'var(--ink-muted)'
          }}
        >
          <span>Gunakan panah ↑↓ untuk memilih, Enter untuk membuka</span>
          <span className="hidden sm:inline">Tips: ketik "Kuis Kalkulus besok 09:00"</span>
        </div>
      </div>
    </div>
  );
}
