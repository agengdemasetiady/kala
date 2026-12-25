import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Folder,
  FolderOpen,
  PanelLeft,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2
} from 'lucide-react';
import { AnimatedNavIcon } from './AnimatedNavIcon';
import { CharacterAvatar } from './CharacterAvatar';
import { KalaLogo } from './kala/KalaLogo';
import { PinContextMenu, type ContextMenuState } from './PinContextMenu';
import { UserProfileCard } from './UserProfileCard';
import { DEFAULT_DICEBEAR_CONFIG } from '../lib/dicebear';
import type {
  ClassSession,
  Course,
  NotePage,
  TaskItem,
  UserProfile,
  ViewId
} from '../types';

interface SidebarProps {
  collapsed: boolean;
  onSetCollapsed: (next: boolean) => void;
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  pendingTaskCount: number;
  unpaidPeopleCount: number;
  courses: Course[];
  tasks: TaskItem[];
  notes: NotePage[];
  schedule: ClassSession[];
  onSelectCourse: (courseId: string) => void;
  onAddCourse: (course: Omit<Course, 'id'>) => void;
  onDeleteCourse: (courseId: string) => void;
  onOpenCourseManager?: () => void;
  onOpenTask: (taskId: string) => void;
  onToggleTaskPin: (taskId: string) => void;
  onOpenNote: (noteId: string) => void;
  onToggleNotePin: (noteId: string) => void;
  onCreateNote: () => void;
  onOpenNewTask: () => void;
  profile: UserProfile;
  resolvedTheme: 'light' | 'dark';
  onOpenPalette: () => void;
  onOpenAvatarStudio: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
}

const MIN_EXPANDED_WIDTH = 236;
const MAX_EXPANDED_WIDTH = 340;
const DEFAULT_EXPANDED_WIDTH = 272;
const COLLAPSED_WIDTH = 68;
const COURSE_SWATCHES = ['#4F46E5', '#146C5E', '#2563EB', '#C2410C', '#7C3AED', '#BE185D', '#4B6B3C'];

export function Sidebar({
  collapsed,
  onSetCollapsed,
  activeView,
  onNavigate,
  pendingTaskCount,
  unpaidPeopleCount,
  courses,
  tasks,
  notes,
  schedule,
  onSelectCourse,
  onAddCourse,
  onDeleteCourse,
  onOpenCourseManager,
  onOpenTask,
  onToggleTaskPin,
  onOpenNote,
  onToggleNotePin,
  onCreateNote,
  onOpenNewTask,
  profile,
  resolvedTheme,
  onOpenPalette,
  onOpenAvatarStudio,
  canInstallPwa,
  onInstallPwa
}: SidebarProps) {
  const reduceMotion = useReducedMotion();
  const asideRef = useRef<HTMLElement>(null);

  const [expandedWidth, setExpandedWidth] = useState(DEFAULT_EXPANDED_WIDTH);
  const [isDraggingResize, setIsDraggingResize] = useState(false);

  // Gemini Desktop morphing state:
  // Keep showing the rounded PanelLeft icon until user clicks outside the sidebar;
  // once clicked outside, morph smoothly into the Kala book logo!
  const [keepIconUntilOutsideClick, setKeepIconUntilOutsideClick] = useState(false);
  const [collapsedSlotHovered, setCollapsedSlotHovered] = useState(false);

  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(courses[0]?.id || 'algo');
  const [treeExpanded, setTreeExpanded] = useState(true);
  const [coursePickerOpen, setCoursePickerOpen] = useState(false);
  const [addingCourseOpen, setAddingCourseOpen] = useState(false);

  // Inline Add-Course Form in Sidebar
  const [newCourseName, setNewCourseName] = useState('');
  const [newCourseShort, setNewCourseShort] = useState('');
  const [newCourseSks, setNewCourseSks] = useState('3');
  const [newCourseColor, setNewCourseColor] = useState(COURSE_SWATCHES[0]);

  const [ctxMenu, setCtxMenu] = useState<ContextMenuState | null>(null);

  useEffect(() => {
    if (!courses.some((c) => c.id === selectedCourseId) && courses[0]) {
      setSelectedCourseId(courses[0].id);
    }
  }, [courses, selectedCourseId]);

  useEffect(() => {
    if (!collapsed || !keepIconUntilOutsideClick) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (asideRef.current && !asideRef.current.contains(e.target as Node)) {
        setKeepIconUntilOutsideClick(false);
      }
    };
    window.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => window.removeEventListener('pointerdown', handleOutsidePointerDown, true);
  }, [collapsed, keepIconUntilOutsideClick]);

  const handleCollapseClick = () => {
    setKeepIconUntilOutsideClick(true);
    setCollapsedSlotHovered(false);
    onSetCollapsed(true);
  };

  const handleExpandClick = () => {
    setKeepIconUntilOutsideClick(false);
    setCollapsedSlotHovered(false);
    onSetCollapsed(false);
  };

  const startEdgeResize = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDraggingResize(true);

      const onMove = (ev: PointerEvent) => {
        const x = ev.clientX;
        if (x < 132) {
          if (!collapsed) {
            setKeepIconUntilOutsideClick(true);
            onSetCollapsed(true);
          }
        } else {
          if (collapsed) {
            onSetCollapsed(false);
          }
          const clamped = Math.max(MIN_EXPANDED_WIDTH, Math.min(MAX_EXPANDED_WIDTH, x));
          setExpandedWidth(clamped);
        }
      };

      const onUp = () => {
        setIsDraggingResize(false);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    },
    [collapsed, onSetCollapsed]
  );

  const handleCreateCourseInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim()) return;
    const short =
      newCourseShort.trim() ||
      newCourseName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .join(' ');
    onAddCourse({
      name: newCourseName.trim(),
      short,
      sks: Math.min(6, Math.max(1, Number(newCourseSks) || 3)),
      color: newCourseColor
    });
    setNewCourseName('');
    setNewCourseShort('');
    setAddingCourseOpen(false);
  };

  const navItems: Array<{
    id: ViewId;
    label: string;
    kind: 'home' | 'tasks' | 'notes' | 'calendar' | 'patungan';
    badge?: number;
    onPlus?: () => void;
  }> = [
    { id: 'home', label: 'Ringkasan', kind: 'home' },
    { id: 'tasks', label: 'Tugas', kind: 'tasks', badge: pendingTaskCount },
    { id: 'notes', label: 'Catatan', kind: 'notes', onPlus: onCreateNote },
    { id: 'calendar', label: 'Kalender', kind: 'calendar' },
    { id: 'patungan', label: 'Patungan', kind: 'patungan', badge: unpaidPeopleCount }
  ];

  const primaryCourse = courses.find((c) => c.id === selectedCourseId) || courses[0];

  const pinnedItems: Array<{
    key: string;
    id: string;
    kind: 'note' | 'task';
    title: string;
  }> = [
    ...notes
      .filter((n) => n.pinned)
      .map((n) => ({ key: `note_${n.id}`, id: n.id, kind: 'note' as const, title: n.title })),
    ...tasks
      .filter((t) => t.pinned)
      .map((t) => ({ key: `task_${t.id}`, id: t.id, kind: 'task' as const, title: t.title }))
  ];

  const showCollapsedToggleIcon = keepIconUntilOutsideClick || collapsedSlotHovered;
  const targetWidth = collapsed ? COLLAPSED_WIDTH : expandedWidth;

  return (
    <>
      <motion.aside
        ref={asideRef}
        aria-label={collapsed ? 'Navigasi ringkas' : 'Navigasi utama'}
        initial={false}
        animate={{ width: targetWidth }}
        transition={
          isDraggingResize || reduceMotion
            ? { duration: 0 }
            : { duration: 0.23, ease: [0.2, 0, 0, 1] }
        }
        className="sticky top-0 z-30 hidden h-[100dvh] shrink-0 flex-col overflow-hidden border-r py-3.5 select-none lg:flex"
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderColor: 'var(--border)'
        }}
      >
        {/* TOP HEADER: Identical Gemini-style Circular PanelLeft Button in Both States */}
        <div
          className={`flex h-10 shrink-0 items-center ${
            collapsed ? 'justify-center px-2' : 'justify-between px-3.5'
          }`}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={handleExpandClick}
              onMouseEnter={() => setCollapsedSlotHovered(true)}
              onMouseLeave={() => setCollapsedSlotHovered(false)}
              onFocus={() => setCollapsedSlotHovered(true)}
              onBlur={() => setCollapsedSlotHovered(false)}
              aria-label="Buka penuh navigasi samping (Ctrl+B)"
              title={
                keepIconUntilOutsideClick
                  ? 'Klik di luar sidebar untuk mengubah menjadi logo Kala, atau klik untuk membuka kembali'
                  : 'Buka sidebar (Ctrl+B)'
              }
              className="relative inline-flex h-9.5 w-9.5 items-center justify-center rounded-full transition-colors"
              style={{
                backgroundColor: showCollapsedToggleIcon ? 'var(--bg-subtle)' : 'transparent',
                color: 'var(--ink)'
              }}
            >
              <AnimatePresence mode="wait" initial={false}>
                {showCollapsedToggleIcon ? (
                  <motion.span
                    key="sidebar-toggle-icon"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72, rotate: -10 }}
                    animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72, rotate: 8 }}
                    transition={{ duration: 0.17, ease: [0.2, 0, 0, 1] }}
                    className="inline-flex items-center justify-center"
                  >
                    <PanelLeft className="h-[18px] w-[18px]" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="kala-collapsed-logo"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72, rotate: 8 }}
                    animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72, rotate: -8 }}
                    transition={{ duration: 0.19, ease: [0.2, 0, 0, 1] }}
                    className="inline-flex items-center justify-center overflow-visible"
                  >
                    <KalaLogo
                      variant="navbar"
                      iconOnly
                      theme={resolvedTheme}
                      height={27}
                    />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label="Kala - Ruang Kerja Mahasiswa"
                className="inline-flex shrink-0 items-center overflow-visible rounded-lg py-0.5 text-left focus-visible:outline-none"
              >
                <KalaLogo
                  playIntroOnce
                  theme={resolvedTheme}
                  height={28}
                />
              </button>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenPalette}
                  aria-label="Cari & perintah cepat (Ctrl+K)"
                  title="Cari & perintah (Ctrl+K)"
                  className="hover-row inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <Search className="h-4 w-4" />
                </button>

                {/* Identical Gemini-style Circular PanelLeft Button (no chevron arrow!) */}
                <button
                  type="button"
                  onClick={handleCollapseClick}
                  aria-label="Lipat sidebar ke kiri"
                  title="Lipat sidebar (Ctrl+B)"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors active:scale-95"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    color: 'var(--ink)'
                  }}
                >
                  <PanelLeft className="h-[18px] w-[18px]" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* PRIMARY COMPOSE CTA */}
        <div className={`mt-3 shrink-0 ${collapsed ? 'flex justify-center px-2' : 'px-3.5'}`}>
          <button
            type="button"
            onClick={onOpenNewTask}
            onMouseEnter={() => setHoveredNav('cta')}
            onMouseLeave={() => setHoveredNav(null)}
            aria-label="Tambah tugas baru"
            title="Tugas baru (Ctrl+N)"
            className={`flex items-center transition-all duration-150 active:scale-[0.97] ${
              collapsed
                ? 'h-10 w-10 justify-center rounded-[12px]'
                : 'h-10 w-full justify-between rounded-[12px] px-3.5 text-[13.5px] font-medium'
            }`}
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--primary-ink)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)'
            }}
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <AnimatedNavIcon kind="compose" hovered={hoveredNav === 'cta'} className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Tugas baru</span>}
            </span>
            {!collapsed && (
              <kbd className="rounded px-1.5 py-0.5 text-[11px] opacity-65">Ctrl N</kbd>
            )}
          </button>
        </div>

        {/* MAIN NAVIGATION + DIRECT COURSE MANAGER + PINNED ITEMS */}
        <div
          className={`mt-3.5 min-h-0 flex-1 overflow-x-hidden overflow-y-auto ${
            collapsed ? 'px-2' : 'space-y-5 px-3.5'
          }`}
        >
          <ul className={collapsed ? 'flex flex-col items-center gap-1.5' : 'space-y-0.5'}>
            {navItems.map((item) => {
              const active = activeView === item.id;
              return (
                <li key={item.id} className="relative flex w-full items-center justify-center">
                  <button
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    onMouseEnter={() => setHoveredNav(item.id)}
                    onMouseLeave={() => setHoveredNav(null)}
                    aria-current={active ? 'page' : undefined}
                    aria-label={item.label}
                    title={collapsed ? item.label : undefined}
                    className={`relative flex items-center transition-colors ${
                      collapsed
                        ? 'h-10 w-10 justify-center rounded-[11px]'
                        : 'hover-row h-9 w-full gap-2.5 rounded-[10px] px-2.5 text-[13.5px]'
                    }`}
                    style={{
                      backgroundColor: active
                        ? collapsed
                          ? 'var(--bg-surface)'
                          : 'var(--bg-subtle)'
                        : undefined,
                      border:
                        collapsed && active
                          ? '1px solid var(--border)'
                          : '1px solid transparent',
                      color: active
                        ? collapsed
                          ? 'var(--accent)'
                          : 'var(--ink)'
                        : 'var(--ink-muted)',
                      fontWeight: active ? 600 : 400
                    }}
                  >
                    <span
                      className="shrink-0"
                      style={{ color: active ? 'var(--accent)' : 'var(--ink-muted)' }}
                    >
                      <AnimatedNavIcon
                        kind={item.kind}
                        active={active}
                        hovered={hoveredNav === item.id}
                        className={collapsed ? 'h-[18px] w-[18px]' : 'h-[17px] w-[17px]'}
                      />
                    </span>

                    {!collapsed && <span className="truncate whitespace-nowrap">{item.label}</span>}

                    {typeof item.badge === 'number' && item.badge > 0 && (
                      collapsed ? (
                        <span
                          className="num absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9.5px] font-semibold text-white"
                          style={{ backgroundColor: 'var(--accent)' }}
                        >
                          {item.badge}
                        </span>
                      ) : (
                        <span
                          className="num ml-auto rounded-[7px] px-1.5 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            border: '1px solid var(--border)',
                            color: 'var(--ink)'
                          }}
                        >
                          {item.badge}
                        </span>
                      )
                    )}
                  </button>

                  {!collapsed && item.onPlus && (
                    <button
                      type="button"
                      onClick={() => {
                        item.onPlus?.();
                        onNavigate('notes');
                      }}
                      aria-label="Buat catatan baru"
                      className="hover-row absolute right-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <AnimatePresence initial={false}>
            {!collapsed && (
              <motion.div
                key="expanded-sections"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="space-y-5"
              >
                <div className="h-px" style={{ backgroundColor: 'var(--rule)' }} />

                {/* DIRECT SIDEBAR MATA KULIAH SELECTOR & MANAGER (Moved out of Settings!) */}
                {primaryCourse && (
                  <div>
                    <div className="mb-1.5 flex items-center justify-between px-2">
                      <span
                        className="text-[11px] font-semibold tracking-wide uppercase whitespace-nowrap"
                        style={{ color: 'var(--ink-faint)' }}
                      >
                        Mata Kuliah ({courses.length})
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCoursePickerOpen((o) => !o);
                            setAddingCourseOpen(false);
                          }}
                          className="rounded px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors"
                          style={{
                            backgroundColor: coursePickerOpen ? 'var(--accent-soft)' : 'transparent',
                            color: coursePickerOpen ? 'var(--accent-ink)' : 'var(--ink-muted)'
                          }}
                        >
                          {coursePickerOpen ? 'Tutup' : 'Pilih'}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenCourseManager) {
                              onOpenCourseManager();
                            } else {
                              setAddingCourseOpen((o) => !o);
                              setCoursePickerOpen(false);
                            }
                          }}
                          aria-label="Tambah atau kelola mata kuliah"
                          title="Tambah atau kelola mata kuliah"
                          className="inline-flex h-5.5 items-center gap-0.5 rounded-full px-2 text-[11px] font-semibold transition-transform active:scale-95"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--accent-ink)'
                          }}
                        >
                          <Plus className="h-3 w-3" />
                          <span>Matkul</span>
                        </button>
                      </div>
                    </div>

                    {/* Inline Add Mata Kuliah Creator directly inside Sidebar */}
                    <AnimatePresence initial={false}>
                      {addingCourseOpen && (
                        <motion.form
                          onSubmit={handleCreateCourseInline}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="mb-2 overflow-hidden"
                        >
                          <div
                            className="space-y-2 rounded-xl border p-2.5"
                            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
                          >
                            <input
                              type="text"
                              required
                              value={newCourseName}
                              onChange={(e) => setNewCourseName(e.target.value)}
                              placeholder="Nama mata kuliah..."
                              aria-label="Nama mata kuliah baru"
                              className="t-input !h-8 w-full !text-[12.5px]"
                            />
                            <div className="grid grid-cols-12 gap-1.5">
                              <input
                                type="text"
                                value={newCourseShort}
                                onChange={(e) => setNewCourseShort(e.target.value)}
                                placeholder="Singkatan"
                                aria-label="Singkatan mata kuliah"
                                className="t-input col-span-8 !h-7.5 !px-2 !text-[12px]"
                              />
                              <input
                                type="number"
                                min={1}
                                max={6}
                                value={newCourseSks}
                                onChange={(e) => setNewCourseSks(e.target.value)}
                                placeholder="SKS"
                                aria-label="Jumlah SKS"
                                className="t-input num col-span-4 !h-7.5 !px-2 text-center !text-[12px]"
                              />
                            </div>
                            <div className="flex items-center justify-between pt-0.5">
                              <div className="flex items-center gap-1">
                                {COURSE_SWATCHES.map((hex) => (
                                  <button
                                    key={hex}
                                    type="button"
                                    onClick={() => setNewCourseColor(hex)}
                                    aria-label={`Warna ${hex}`}
                                    className="h-4 w-4 rounded-full transition-transform"
                                    style={{
                                      backgroundColor: hex,
                                      outline: newCourseColor === hex ? '2px solid var(--ink)' : 'none',
                                      outlineOffset: '1.5px'
                                    }}
                                  />
                                ))}
                              </div>
                              <button type="submit" className="t-btn t-btn-primary t-btn-sm !h-7 !px-2.5 !text-[11.5px]">
                                Simpan
                              </button>
                            </div>
                          </div>
                        </motion.form>
                      )}
                    </AnimatePresence>

                    {/* Full Course Selector & Delete List directly in Sidebar */}
                    <AnimatePresence initial={false}>
                      {coursePickerOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.18 }}
                          className="mb-2 overflow-hidden"
                        >
                          <div
                            className="space-y-0.5 rounded-xl border p-1.5"
                            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
                          >
                            {courses.map((c) => {
                              const selected = c.id === primaryCourse.id;
                              return (
                                <div
                                  key={c.id}
                                  className="group flex items-center justify-between gap-1 rounded-lg px-2 py-1.5 text-[12.5px] transition-colors"
                                  style={{
                                    backgroundColor: selected ? 'var(--accent-soft)' : 'transparent',
                                    color: selected ? 'var(--accent-ink)' : 'var(--ink)'
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedCourseId(c.id);
                                      setTreeExpanded(true);
                                      setCoursePickerOpen(false);
                                    }}
                                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                                  >
                                    <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: c.color }} />
                                    <span className="truncate font-medium">{c.short}</span>
                                    <span className="num text-[10.5px]" style={{ color: 'var(--ink-faint)' }}>
                                      {c.sks} SKS
                                    </span>
                                  </button>

                                  {selected ? (
                                    <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                                  ) : (
                                    courses.length > 1 && (
                                      <button
                                        type="button"
                                        onClick={() => onDeleteCourse(c.id)}
                                        title={`Hapus ${c.short}`}
                                        aria-label={`Hapus ${c.short}`}
                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded opacity-0 transition-opacity group-hover:opacity-100 hover:bg-[var(--urgent-soft)]"
                                        style={{ color: 'var(--urgent)' }}
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    )
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Active Course Folder Tree */}
                    <button
                      type="button"
                      onClick={() => setTreeExpanded((prev) => !prev)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setCtxMenu({
                          x: e.clientX,
                          y: e.clientY,
                          title: primaryCourse.name,
                          items: [
                            {
                              id: 'switch',
                              label: 'Ganti mata kuliah lain',
                              icon: <Folder className="h-3.5 w-3.5" />,
                              onSelect: () => setCoursePickerOpen(true)
                            },
                            {
                              id: 'add',
                              label: 'Tambah mata kuliah baru',
                              icon: <Plus className="h-3.5 w-3.5" />,
                              onSelect: () => setAddingCourseOpen(true)
                            },
                            ...(courses.length > 1
                              ? [
                                  {
                                    id: 'del',
                                    label: `Hapus ${primaryCourse.short}`,
                                    icon: <Trash2 className="h-3.5 w-3.5" />,
                                    danger: true,
                                    onSelect: () => onDeleteCourse(primaryCourse.id)
                                  }
                                ]
                              : [])
                          ]
                        });
                      }}
                      className="flex h-9 w-full items-center justify-between gap-2 rounded-[11px] px-2.5 text-left text-[13.5px] font-medium transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        color: 'var(--ink)'
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        {treeExpanded ? (
                          <FolderOpen className="h-4 w-4 shrink-0" style={{ color: primaryCourse.color }} />
                        ) : (
                          <Folder className="h-4 w-4 shrink-0" style={{ color: primaryCourse.color }} />
                        )}
                        <span className="truncate">{primaryCourse.short}</span>
                      </span>
                      <ChevronDown
                        className="h-3.5 w-3.5 shrink-0 transition-transform duration-150"
                        style={{
                          color: 'var(--ink-muted)',
                          transform: treeExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'
                        }}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {treeExpanded && (
                        <motion.ul
                          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.16 }}
                          className="relative mt-1 ml-4 space-y-0.5 pl-3.5"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute top-0 bottom-3.5 left-0 w-px"
                            style={{ backgroundColor: 'var(--control)' }}
                          />

                          {[
                            {
                              key: 'tree-tasks',
                              label: 'Tugas',
                              icon: <CheckSquare className="h-3.5 w-3.5" />,
                              count: tasks.filter((t) => t.courseId === primaryCourse.id && t.status !== 'done').length,
                              onClick: () => onSelectCourse(primaryCourse.id)
                            },
                            {
                              key: 'tree-notes',
                              label: 'Catatan',
                              icon: <FileText className="h-3.5 w-3.5" />,
                              count: notes.filter((n) => n.courseId === primaryCourse.id).length,
                              onClick: () => {
                                const first = notes.find((n) => n.courseId === primaryCourse.id);
                                if (first) onOpenNote(first.id);
                                onNavigate('notes');
                              }
                            },
                            {
                              key: 'tree-sched',
                              label: 'Jadwal',
                              icon: <Calendar className="h-3.5 w-3.5" />,
                              count: schedule.filter((s) => s.courseId === primaryCourse.id).length,
                              onClick: () => onNavigate('calendar')
                            }
                          ].map((branch) => (
                            <li key={branch.key} className="relative">
                              <span
                                aria-hidden="true"
                                className="absolute top-1/2 -left-3.5 h-2.5 w-3 -translate-y-full rounded-bl-[7px] border-b border-l"
                                style={{ borderColor: 'var(--control)' }}
                              />
                              <button
                                type="button"
                                onClick={branch.onClick}
                                className="hover-row flex h-8 w-full items-center justify-between gap-2 rounded-[8px] px-2 text-left text-[13px]"
                              >
                                <span className="flex items-center gap-2" style={{ color: 'var(--ink-muted)' }}>
                                  {branch.icon}
                                  <span style={{ color: 'var(--ink)' }}>{branch.label}</span>
                                </span>
                                <span className="num text-[11.5px]" style={{ color: 'var(--ink-faint)' }}>
                                  {branch.count}
                                </span>
                              </button>
                            </li>
                          ))}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* Right-Click Enabled DISEMATKAN Section */}
                <div>
                  <div className="mb-1 flex items-center justify-between px-2">
                    <span
                      className="text-[11px] font-semibold tracking-wide uppercase"
                      style={{ color: 'var(--ink-faint)' }}
                    >
                      Disematkan
                    </span>
                    <span className="num text-[10.5px]" style={{ color: 'var(--ink-faint)' }}>
                      {pinnedItems.length}
                    </span>
                  </div>

                  {pinnedItems.length === 0 ? (
                    <p
                      className="px-2 py-1 text-[11.5px] leading-snug"
                      style={{ color: 'var(--ink-faint)' }}
                    >
                      Klik kanan tugas atau catatan untuk menyematkan di sini.
                    </p>
                  ) : (
                    <ul className="space-y-0.5">
                      {pinnedItems.slice(0, 4).map((item) => {
                        const openPinned = () => {
                          if (item.kind === 'note') {
                            onOpenNote(item.id);
                            onNavigate('notes');
                          } else {
                            onOpenTask(item.id);
                          }
                        };

                        const unpinItem = () => {
                          if (item.kind === 'note') onToggleNotePin(item.id);
                          else onToggleTaskPin(item.id);
                        };

                        return (
                          <li
                            key={item.key}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setCtxMenu({
                                x: e.clientX,
                                y: e.clientY,
                                title: item.title,
                                items: [
                                  {
                                    id: 'open',
                                    label: item.kind === 'note' ? 'Buka catatan' : 'Buka detail tugas',
                                    icon: <ExternalLink className="h-3.5 w-3.5" />,
                                    onSelect: openPinned
                                  },
                                  {
                                    id: 'unpin',
                                    label: 'Lepas sematan',
                                    icon: <PinOff className="h-3.5 w-3.5" />,
                                    danger: true,
                                    onSelect: unpinItem
                                  }
                                ]
                              });
                            }}
                            className="group relative flex items-center"
                          >
                            <button
                              type="button"
                              onClick={openPinned}
                              title={`${item.title} (Klik kanan untuk opsi)`}
                              className="hover-row flex h-8 w-full items-center gap-2 rounded-[9px] pr-7 pl-2 text-left text-[12.5px]"
                            >
                              <Pin className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                              <span className="truncate">{item.title}</span>
                            </button>

                            <button
                              type="button"
                              onClick={unpinItem}
                              title="Lepas sematan"
                              aria-label={`Lepas sematan ${item.title}`}
                              className="absolute right-1 inline-flex h-6 w-6 items-center justify-center rounded-md opacity-0 transition-opacity group-hover:opacity-100"
                              style={{ color: 'var(--ink-faint)' }}
                            >
                              <PinOff className="h-3 w-3" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* FOOTER */}
        <div
          className={`mt-3 shrink-0 border-t pt-3 ${
            collapsed ? 'flex flex-col items-center gap-2.5 px-2' : 'space-y-2 px-3.5'
          }`}
          style={{ borderColor: 'var(--rule)' }}
        >
          {collapsed ? (
            <>
              <button
                type="button"
                onClick={onOpenPalette}
                aria-label="Cari & perintah cepat (Ctrl+K)"
                title="Cari (Ctrl+K)"
                className="hover-row inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors"
                style={{ color: 'var(--ink-muted)' }}
              >
                <Search className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onOpenAvatarStudio}
                aria-label="Kustomisasi avatar"
                title={`${profile.name} · Kustomisasi avatar`}
                className="transition-transform hover:scale-105 active:scale-95"
              >
                <CharacterAvatar
                  dicebear={profile.dicebear || DEFAULT_DICEBEAR_CONFIG}
                  name={profile.name}
                  size={38}
                />
              </button>
            </>
          ) : (
            <>
              {canInstallPwa && (
                <button
                  type="button"
                  onClick={onInstallPwa}
                  className="t-btn t-btn-secondary t-btn-sm w-full justify-center"
                >
                  <Download className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span>Pasang Aplikasi</span>
                </button>
              )}

              <UserProfileCard
                name={profile.name}
                role={profile.major || profile.semester}
                avatarConfig={profile.dicebear || DEFAULT_DICEBEAR_CONFIG}
                onOpenCustomizer={onOpenAvatarStudio}
                compact
              />
            </>
          )}
        </div>

        {/* Smooth Drag-to-Resize Right Edge Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Tarik untuk mengubah lebar sidebar"
          onPointerDown={startEdgeResize}
          title="Tarik tepi untuk menyesuaikan lebar sidebar"
          className="group absolute top-0 right-0 bottom-0 w-1.5 cursor-col-resize"
        >
          <span
            className="ml-auto block h-full w-[2px] opacity-0 transition-opacity duration-150 group-hover:opacity-100"
            style={{
              backgroundColor: 'var(--accent)',
              opacity: isDraggingResize ? 1 : undefined
            }}
          />
        </div>
      </motion.aside>

      <PinContextMenu menu={ctxMenu} onClose={() => setCtxMenu(null)} />
    </>
  );
}
