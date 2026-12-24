import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  CheckSquare,
  ChevronDown,
  Cloud,
  Coins,
  Database,
  FileText,
  Folder,
  HardDrive,
  Keyboard,
  Lock,
  LogIn,
  Mail,
  MessageSquare,
  MousePointerClick,
  Paperclip,
  Pin,
  Search,
  Send,
  ShieldCheck,
  Shuffle,
  Smartphone,
  Timer,
  Users,
  WifiOff,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { KalaLogo } from '../components/kala/KalaLogo';
import { TaskCheckbox } from '../components/TaskCheckbox';
import { ThemeCustomizerPopover } from '../components/ThemeCustomizerPopover';
import { TurnstileSlot } from '../components/TurnstileSlot';
import { DiceBearAvatar } from '../components/UserProfileCard';
import type { AccentPresetId, DarkPresetId, LightPresetId } from '../hooks/useTheme';
import {
  DEFAULT_DICEBEAR_CONFIG,
  DICEBEAR_STYLES,
  randomizeDiceBearConfig
} from '../lib/dicebear';
import { sendContactMessage, type BackendConfig } from '../lib/api';
import { formatRp } from '../lib/format';
import type { DiceBearAvatarConfig, DiceBearStyleId, ThemeMode, UserProfile, ViewId } from '../types';

export type PublicPageId = 'beranda' | 'fitur' | 'ekosistem' | 'panduan' | 'kontak';

interface LandingSiteProps {
  page: PublicPageId;
  onNavigatePage: (page: PublicPageId) => void;
  onEnterWorkspace: (targetView?: ViewId) => void;
  onOpenAuth: () => void;
  onOpenAvatarStudio: () => void;
  profile: UserProfile;
  backendConfig?: BackendConfig | null;
  themeMode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  lightPreset: LightPresetId;
  darkPreset: DarkPresetId;
  accentPreset: AccentPresetId;
  onChangeThemeMode: (mode: ThemeMode) => void;
  onChangeLightPreset: (preset: LightPresetId) => void;
  onChangeDarkPreset: (preset: DarkPresetId) => void;
  onChangeAccentPreset: (accent: AccentPresetId) => void;
}

const NAV_PAGES: Array<{ id: PublicPageId; label: string }> = [
  { id: 'beranda', label: 'Beranda' },
  { id: 'fitur', label: 'Fitur' },
  { id: 'ekosistem', label: 'Ekosistem' },
  { id: 'panduan', label: 'Panduan' },
  { id: 'kontak', label: 'Kontak' }
];

export function LandingSite({
  page,
  onNavigatePage,
  onEnterWorkspace,
  onOpenAuth,
  onOpenAvatarStudio,
  profile,
  backendConfig = null,
  themeMode,
  resolvedTheme,
  lightPreset,
  darkPreset,
  accentPreset,
  onChangeThemeMode,
  onChangeLightPreset,
  onChangeDarkPreset,
  onChangeAccentPreset
}: LandingSiteProps) {
  const reduceMotion = useReducedMotion();

  // Interactive Hero Playground state ("Beranda")
  const [heroTab, setHeroTab] = useState<'tasks' | 'patungan' | 'avatar'>('tasks');
  const [demoTasks, setDemoTasks] = useState([
    {
      id: 'dt1',
      title: 'Laporan Praktikum Algoritma Modul 4',
      course: 'Algoritma',
      color: '#6366F1',
      due: 'Hari ini, 23:59',
      done: false
    },
    {
      id: 'dt2',
      title: 'Latihan Turunan Fungsi Implisit',
      course: 'Kalkulus I',
      color: '#10B981',
      due: 'Besok, 10:00',
      done: true
    },
    {
      id: 'dt3',
      title: 'Slide Kelompok Arsitektur Komputer',
      course: 'Pengantar TI',
      color: '#3B82F6',
      due: 'Jumat, 13:00',
      done: false
    }
  ]);

  const [demoMembers, setDemoMembers] = useState([
    { name: 'Adi', share: 15000, paid: 15000 },
    { name: 'Bima', share: 15000, paid: 7500 },
    { name: 'Citra', share: 15000, paid: 15000 },
    { name: 'Dimas', share: 15000, paid: 0 }
  ]);

  const [demoAvatar, setDemoAvatar] = useState<DiceBearAvatarConfig>(
    profile.dicebear || DEFAULT_DICEBEAR_CONFIG
  );

  // Interactive Feature Explorer state ("Fitur")
  const [activeFeature, setActiveFeature] = useState<'tugas' | 'catatan' | 'jadwal' | 'patungan'>('tugas');
  const [demoNoteCheck, setDemoNoteCheck] = useState([true, false, false]);
  const [demoNoteLine, setDemoNoteLine] = useState(
    'Pelajari kompleksitas Binary Search O(log n) sebelum kuis Kamis.'
  );

  // Interactive FAQ state ("Panduan")
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Interactive Contact form ("Kontak")
  const [contactTopic, setContactTopic] = useState<'fitur' | 'bug' | 'kampus'>('fitur');
  const [contactName, setContactName] = useState(
    profile.name !== 'Mahasiswa Baru' ? profile.name : ''
  );
  const [contactEmail, setContactEmail] = useState(profile.email || '');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState(false);
  const [contactSending, setContactSending] = useState(false);
  const [contactError, setContactError] = useState('');
  const [contactTurnstileToken, setContactTurnstileToken] = useState('');
  const [contactTurnstileResetKey, setContactTurnstileResetKey] = useState(0);

  const demoDoneCount = demoTasks.filter((t) => t.done).length;
  const demoDonePct = Math.round((demoDoneCount / demoTasks.length) * 100);
  const demoCollected = demoMembers.reduce((s, m) => s + m.paid, 0);
  const demoTotal = demoMembers.reduce((s, m) => s + m.share, 0);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactMsg.trim() || contactSending) return;
    setContactError('');

    if (backendConfig?.turnstileSiteKey && !contactTurnstileToken) {
      setContactError('Selesaikan verifikasi Cloudflare Turnstile sebelum mengirim.');
      return;
    }

    setContactSending(true);
    const result = await sendContactMessage({
      topic: contactTopic,
      name: contactName.trim() || 'Mahasiswa',
      email: contactEmail.trim(),
      message: contactMsg.trim(),
      turnstileToken: contactTurnstileToken || undefined
    });
    setContactSending(false);
    setContactTurnstileResetKey((k) => k + 1);

    if (!result.ok) {
      setContactError(result.error);
      toast.error('Gagal mengirim masukan', { description: result.error });
      return;
    }

    setContactSent(true);
    toast.success('Pesan tersimpan di server Kala', {
      description: 'Terima kasih atas masukanmu!'
    });
    setContactMsg('');
  };

  const isDark = resolvedTheme === 'dark';

  return (
    <div
      className="flex min-h-[100dvh] flex-col"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--ink)' }}
    >
      {/* FLOATING BORDERLESS HEADER: Pure black top with subtle scroll fade, floating center capsule pill */}
      <header
        className="sticky top-0 z-40 pt-3.5 pb-3"
        style={{
          background: isDark
            ? 'linear-gradient(to bottom, rgba(7, 7, 8, 0.92) 15%, rgba(7, 7, 8, 0) 100%)'
            : 'linear-gradient(to bottom, rgba(248, 250, 252, 0.92) 15%, rgba(248, 250, 252, 0) 100%)'
        }}
      >
        <div className="mx-auto flex w-full max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-7">
          {/* Left: Floating Kala Logo Capsule */}
          <button
            type="button"
            onClick={() => onNavigatePage('beranda')}
            aria-label="Kala - Beranda"
            className="inline-flex h-11 shrink-0 items-center overflow-visible rounded-full border px-3.5 backdrop-blur-xl transition-transform active:scale-95"
            style={{
              backgroundColor: isDark ? 'rgba(14, 14, 17, 0.82)' : 'rgba(255, 255, 255, 0.86)',
              borderColor: 'var(--border)',
              boxShadow: isDark
                ? '0 10px 30px rgba(0, 0, 0, 0.55)'
                : '0 8px 24px rgba(15, 23, 42, 0.06)'
            }}
          >
            <KalaLogo playIntroOnce theme={resolvedTheme} height={26} />
          </button>

          {/* Center: Floating Navigation Capsule Pill (5 Expanded Menus) */}
          <nav
            aria-label="Menu halaman Kala"
            className="hidden items-center gap-1 rounded-full border p-1.5 backdrop-blur-xl md:flex"
            style={{
              backgroundColor: isDark ? 'rgba(14, 14, 17, 0.84)' : 'rgba(255, 255, 255, 0.88)',
              borderColor: 'var(--border)',
              boxShadow: isDark
                ? '0 14px 36px rgba(0, 0, 0, 0.62)'
                : '0 10px 28px rgba(15, 23, 42, 0.07)'
            }}
          >
            {NAV_PAGES.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigatePage(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className="relative z-10 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors"
                  style={{ color: active ? 'var(--ink)' : 'var(--ink-muted)' }}
                >
                  {active && (
                    <motion.span
                      layoutId="kala-public-nav-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                      className="absolute inset-0 -z-10 rounded-full border"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border)'
                      }}
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: Floating Action Cluster (Theme + Masuk + Ruang Kerja) */}
          <div
            className="flex shrink-0 items-center gap-1.5 rounded-full border p-1.5 backdrop-blur-xl"
            style={{
              backgroundColor: isDark ? 'rgba(14, 14, 17, 0.84)' : 'rgba(255, 255, 255, 0.88)',
              borderColor: 'var(--border)',
              boxShadow: isDark
                ? '0 10px 30px rgba(0, 0, 0, 0.55)'
                : '0 8px 24px rgba(15, 23, 42, 0.06)'
            }}
          >
            <ThemeCustomizerPopover
              mode={themeMode}
              resolvedTheme={resolvedTheme}
              lightPreset={lightPreset}
              darkPreset={darkPreset}
              accentPreset={accentPreset}
              onChangeMode={onChangeThemeMode}
              onChangeLightPreset={onChangeLightPreset}
              onChangeDarkPreset={onChangeDarkPreset}
              onChangeAccentPreset={onChangeAccentPreset}
              align="right"
            />

            <button
              type="button"
              onClick={onOpenAuth}
              className="t-btn t-btn-ghost t-btn-sm !h-8 !rounded-full !px-3"
              style={{ color: 'var(--ink)' }}
            >
              {profile.isLoggedIn ? (
                <>
                  <CharacterAvatar
                    dicebear={profile.dicebear || DEFAULT_DICEBEAR_CONFIG}
                    name={profile.name}
                    size={19}
                  />
                  <span className="hidden max-w-[92px] truncate sm:inline">{profile.name}</span>
                  <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--ok)' }} />
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                  <span>Masuk</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onEnterWorkspace()}
              className="t-btn t-btn-primary t-btn-sm !h-8 !rounded-full !px-3.5"
            >
              <span>Ruang Kerja</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Mobile Floating Capsule Strip */}
        <div className="mx-auto mt-2.5 px-4 md:hidden">
          <div
            className="flex items-center justify-between gap-0.5 overflow-x-auto rounded-full border p-1 backdrop-blur-xl"
            style={{
              backgroundColor: isDark ? 'rgba(14, 14, 17, 0.88)' : 'rgba(255, 255, 255, 0.9)',
              borderColor: 'var(--border)'
            }}
          >
            {NAV_PAGES.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigatePage(item.id)}
                  className="flex-1 rounded-full px-2.5 py-1 text-center text-[11.5px] font-medium whitespace-nowrap transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--bg-subtle)' : 'transparent',
                    color: active ? 'var(--ink)' : 'var(--ink-muted)'
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* MAIN PAGE STAGE */}
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 pt-8 pb-16 sm:px-7 lg:pt-12 lg:pb-24">
        <AnimatePresence mode="wait" initial={false}>
          {/* ==================== PAGE 1: BERANDA (COMPLETE 4-SECTION FLAGSHIP) ==================== */}
          {page === 'beranda' && (
            <motion.div
              key="page-beranda"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              className="space-y-20 lg:space-y-24"
            >
              {/* SECTION 1: HERO + INTERACTIVE MINI-PLAYGROUND (No pill badge above headline!) */}
              <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="space-y-5 lg:col-span-6">
                  <h1 className="font-serif-editorial text-[40px] leading-[1.05] tracking-[-0.02em] sm:text-[54px]">
                    Tenggat kuliah, catatan blok, dan patungan dalam satu meja rapi.
                  </h1>

                  <p
                    className="max-w-[520px] text-[15.5px] leading-relaxed"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    Dirancang untuk ritme kuliah harian: catat tugas beserta link pengumpulan, susun rangkuman materi ala Notion, kelola folder mata kuliah KRS, hingga hitung cicilan patungan kelompok tanpa ribet.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onEnterWorkspace()}
                      className="t-btn t-btn-primary !h-11 !px-5 !text-[14.5px]"
                    >
                      <span>Buka Ruang Kerja</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigatePage('fitur')}
                      className="t-btn t-btn-secondary !h-11 !px-5 !text-[14.5px]"
                    >
                      <span>Lihat Semua Fitur</span>
                    </button>
                  </div>

                  <div
                    className="grid grid-cols-3 gap-4 border-t pt-5"
                    style={{ borderColor: 'var(--rule)' }}
                  >
                    <div>
                      <div className="num text-[19px] font-semibold">5 Modul</div>
                      <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                        Tugas, Catatan, KRS, Patungan, Fokus
                      </div>
                    </div>
                    <div>
                      <div className="num text-[19px] font-semibold">Cicil 50%</div>
                      <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                        Hitung patungan &amp; rekap WA
                      </div>
                    </div>
                    <div>
                      <div className="num text-[19px] font-semibold">PWA</div>
                      <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                        Pasang di Android, iOS &amp; PC
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right 6 Cols: Live Interactive Mini-Playground */}
                <div className="lg:col-span-6">
                  <div
                    className="t-sheet overflow-hidden p-4 sm:p-5"
                    style={{ boxShadow: 'var(--shadow-sheet)' }}
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <span
                        className="text-[11.5px] font-semibold tracking-wide uppercase"
                        style={{ color: 'var(--ink-faint)' }}
                      >
                        Simulasi Langsung
                      </span>

                      <div
                        className="inline-flex rounded-xl border p-1"
                        style={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
                      >
                        {(
                          [
                            { id: 'tasks' as const, label: 'Tugas' },
                            { id: 'patungan' as const, label: 'Cicil Patungan' },
                            { id: 'avatar' as const, label: 'Karakter' }
                          ]
                        ).map((t) => {
                          const active = heroTab === t.id;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setHeroTab(t.id)}
                              className="rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors"
                              style={{
                                backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                                color: active ? 'var(--ink)' : 'var(--ink-muted)'
                              }}
                            >
                              {t.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                      {heroTab === 'tasks' && (
                        <motion.div
                          key="demo-tasks"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16 }}
                          className="space-y-3"
                        >
                          <div
                            className="flex items-center justify-between rounded-xl border px-3.5 py-2.5"
                            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                          >
                            <div>
                              <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                                Klik tugas di bawah untuk menandai selesai
                              </div>
                              <div className="num text-[20px] font-semibold">{demoDonePct}% selesai</div>
                            </div>
                            <div
                              className="h-2 w-28 overflow-hidden rounded-full"
                              style={{ backgroundColor: 'var(--border)' }}
                            >
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{ width: `${demoDonePct}%`, backgroundColor: 'var(--accent)' }}
                              />
                            </div>
                          </div>

                          <div
                            className="divide-y overflow-hidden rounded-xl border"
                            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-surface)' }}
                          >
                            {demoTasks.map((t) => (
                              <div
                                key={t.id}
                                onClick={() =>
                                  setDemoTasks((prev) =>
                                    prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))
                                  )
                                }
                                className="hover-row flex cursor-pointer items-center justify-between gap-3 px-3.5 py-3 transition-colors"
                                style={{ borderColor: 'var(--rule)' }}
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <TaskCheckbox
                                    checked={t.done}
                                    onToggle={() =>
                                      setDemoTasks((prev) =>
                                        prev.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x))
                                      )
                                    }
                                    label={t.title}
                                  />
                                  <div className="min-w-0">
                                    <div
                                      className="truncate text-[13.5px] font-medium"
                                      style={{
                                        textDecoration: t.done ? 'line-through' : undefined,
                                        color: t.done ? 'var(--ink-muted)' : 'var(--ink)'
                                      }}
                                    >
                                      {t.title}
                                    </div>
                                    <div
                                      className="flex items-center gap-1.5 text-[11.5px]"
                                      style={{ color: 'var(--ink-muted)' }}
                                    >
                                      <span
                                        className="h-2 w-2 rounded-full"
                                        style={{ backgroundColor: t.color }}
                                      />
                                      <span>{t.course}</span>
                                    </div>
                                  </div>
                                </div>
                                <span className="t-pill t-pill-neutral num shrink-0">{t.due}</span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}

                      {heroTab === 'patungan' && (
                        <motion.div
                          key="demo-patungan"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16 }}
                          className="space-y-3"
                        >
                          <div
                            className="rounded-xl border p-3.5"
                            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                          >
                            <div className="flex items-baseline justify-between">
                              <span className="text-[13.5px] font-semibold">Print &amp; Jilid Makalah</span>
                              <span
                                className="num text-[13px] font-semibold"
                                style={{ color: 'var(--accent-ink)' }}
                              >
                                {formatRp(demoCollected)} / {formatRp(demoTotal)}
                              </span>
                            </div>
                            <div
                              className="mt-2 h-2 w-full overflow-hidden rounded-full"
                              style={{ backgroundColor: 'var(--border)' }}
                            >
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${Math.round((demoCollected / demoTotal) * 100)}%`,
                                  backgroundColor: 'var(--accent)'
                                }}
                              />
                            </div>
                          </div>

                          <div
                            className="divide-y overflow-hidden rounded-xl border"
                            style={{ borderColor: 'var(--border)' }}
                          >
                            {demoMembers.map((m) => {
                              const isFull = m.paid >= m.share;
                              const isHalf = m.paid > 0 && m.paid < m.share;
                              return (
                                <div
                                  key={m.name}
                                  className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                                  style={{ borderColor: 'var(--rule)' }}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <CharacterAvatar name={m.name} size={28} />
                                    <div>
                                      <div className="text-[13px] font-medium">{m.name}</div>
                                      <div
                                        className="num text-[11px]"
                                        style={{ color: isHalf ? 'var(--warn)' : 'var(--ink-muted)' }}
                                      >
                                        {isFull
                                          ? `Lunas ${formatRp(m.share)}`
                                          : isHalf
                                            ? `Cicil ${formatRp(m.paid)} · sisa ${formatRp(m.share - m.paid)}`
                                            : `Belum bayar (${formatRp(m.share)})`}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDemoMembers((prev) =>
                                          prev.map((x) =>
                                            x.name === m.name ? { ...x, paid: 7500 } : x
                                          )
                                        )
                                      }
                                      className="t-pill t-pill-accent cursor-pointer transition-transform active:scale-95"
                                    >
                                      1/2
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDemoMembers((prev) =>
                                          prev.map((x) =>
                                            x.name === m.name
                                              ? { ...x, paid: isFull ? 0 : x.share }
                                              : x
                                          )
                                        )
                                      }
                                      className={`t-pill cursor-pointer transition-transform active:scale-95 ${
                                        isFull ? 't-pill-ok' : 't-pill-neutral'
                                      }`}
                                    >
                                      {isFull ? 'Lunas ✓' : 'Lunasi'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}

                      {heroTab === 'avatar' && (
                        <motion.div
                          key="demo-avatar"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16 }}
                          className="flex flex-col items-center rounded-xl border p-5 text-center"
                          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                        >
                          <DiceBearAvatar
                            config={demoAvatar}
                            size={88}
                            alt="Pratinjau avatar mahasiswa"
                            className="ring-2 ring-[var(--border)]"
                          />

                          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                            {(Object.keys(DICEBEAR_STYLES) as DiceBearStyleId[]).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() =>
                                  setDemoAvatar((prev) => ({ ...prev, style: st, overrides: {} }))
                                }
                                className={`t-pill cursor-pointer ${
                                  demoAvatar.style === st ? 't-pill-accent' : 't-pill-neutral'
                                }`}
                              >
                                {DICEBEAR_STYLES[st].label}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => setDemoAvatar((prev) => randomizeDiceBearConfig(prev))}
                            className="t-btn t-btn-secondary t-btn-sm mt-3.5"
                          >
                            <Shuffle className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                            <span>Acak Ekspresi &amp; Rambut</span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </section>

              {/* SECTION 2: 6-CARD BENTO GRID SHOWCASE */}
              <section className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="max-w-[620px]">
                    <span
                      className="text-[12px] font-semibold tracking-wide uppercase"
                      style={{ color: 'var(--accent)' }}
                    >
                      Dirancang Menyeluruh
                    </span>
                    <h2 className="font-serif-editorial mt-1 text-[32px] leading-tight sm:text-[40px]">
                      Bukan sekadar daftar centang. Semua alat kuliah menyatu.
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigatePage('fitur')}
                    className="inline-flex items-center gap-1.5 text-[13.5px] font-medium hover:underline"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <span>Eksplorasi modul lengkap</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                  {/* Bento 1 (7 cols): Tasks + Attachments + Undo */}
                  <div className="t-sheet flex flex-col justify-between p-6 md:col-span-7">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
                        >
                          <CheckSquare className="h-4.5 w-4.5" />
                        </span>
                        <span className="t-pill t-pill-neutral">Daftar + Papan Kanban</span>
                      </div>
                      <h3 className="mt-4 text-[18px] font-semibold">
                        Tenggat Tugas, Sub-Langkah, &amp; Tempat Menaruh Tautan File
                      </h3>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                        Simpan link Google Drive, repositori GitHub, atau dokumen LMS langsung di dalam kartu tugas. Dilengkapi proteksi tombol <strong>Urungkan</strong> saat menghapus tautan maupun tugas.
                      </p>
                    </div>

                    <div
                      className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-[12.5px]"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <Paperclip className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                        <span>Laporan_Modul4_Final.pdf</span>
                      </span>
                      <span className="t-pill t-pill-urgent num">Besok, 23:59</span>
                    </div>
                  </div>

                  {/* Bento 2 (5 cols): Patungan Cicilan */}
                  <div className="t-sheet flex flex-col justify-between p-6 md:col-span-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{ backgroundColor: 'var(--warn-soft)', color: 'var(--warn)' }}
                        >
                          <Coins className="h-4.5 w-4.5" />
                        </span>
                        <span className="t-pill t-pill-warn">Cicil Bertahap</span>
                      </div>
                      <h3 className="mt-4 text-[18px] font-semibold">
                        Patungan Kelompok &amp; Bayar Setengah Dulu
                      </h3>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                        Tidak semua teman langsung bayar lunas. Catat pembayaran 50% hari ini, sisa kekurangannya besok, lalu salin rekap otomatis ke grup WhatsApp.
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-[12px]"
                      style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                    >
                      <span>Bima · Cicil Rp7.500</span>
                      <span className="num font-semibold" style={{ color: 'var(--warn)' }}>
                        Sisa Rp7.500
                      </span>
                    </div>
                  </div>

                  {/* Bento 3 (4 cols): Block Notes */}
                  <div className="t-sheet flex flex-col justify-between p-5 md:col-span-4">
                    <div>
                      <span
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
                      >
                        <FileText className="h-4.5 w-4.5" />
                      </span>
                      <h3 className="mt-3.5 text-[16.5px] font-semibold">Catatan Blok Ketik "/"</h3>
                      <p className="mt-1 text-[13px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                        Susun heading, checklist belajar ujian, potongan kode, rumus, hingga ekspor bersih ke file Markdown (<code>.md</code>).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEnterWorkspace('notes')}
                      className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold hover:underline"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      <span>Buka Catatan</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Bento 4 (4 cols): Sidebar KRS & Calendar */}
                  <div className="t-sheet flex flex-col justify-between p-5 md:col-span-4">
                    <div>
                      <span
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
                      >
                        <Folder className="h-4.5 w-4.5" />
                      </span>
                      <h3 className="mt-3.5 text-[16.5px] font-semibold">Folder KRS di Sidebar</h3>
                      <p className="mt-1 text-[13px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                        Tambah, pilih, dan kelompokkan mata kuliah beserta jumlah SKS langsung dari sidebar yang bisa dilipat halus ala Gemini.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onEnterWorkspace('calendar')}
                      className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold hover:underline"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      <span>Lihat Kalender</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Bento 5 (4 cols): Command Palette + Right Click Pin + Focus Pod */}
                  <div className="t-sheet flex flex-col justify-between p-5 md:col-span-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
                        >
                          <Search className="h-4.5 w-4.5" />
                        </span>
                        <span
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink)' }}
                        >
                          <Pin className="h-4 w-4" />
                        </span>
                      </div>
                      <h3 className="mt-3.5 text-[16.5px] font-semibold">Ctrl+K &amp; Klik Kanan Sematkan</h3>
                      <p className="mt-1 text-[13px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                        Lompat antar halaman dalam 0ms, sematkan tugas krusial ke sidebar lewat klik kanan, dan geser bebas pod fokus 25 menit.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigatePage('panduan')}
                      className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold hover:underline"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      <span>Lihat Pintasan</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </section>

              {/* SECTION 3: BEFORE VS AFTER STUDENT REALITY */}
              <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-4">
                  <span
                    className="text-[12px] font-semibold tracking-wide uppercase"
                    style={{ color: 'var(--accent)' }}
                  >
                    Kenapa Kala Dibuat
                  </span>
                  <h2 className="font-serif-editorial text-[30px] leading-tight sm:text-[36px]">
                    Berhenti kehilangan link tugas di tumpukan chat grup.
                  </h2>
                  <p className="text-[14px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                    Kebanyakan mahasiswa memakai 4 aplikasi terpisah untuk jadwal, catatan, pengingat deadline, dan hitung-hitungan iuran kelompok. Kala menyatukannya tanpa terasa penuh teks.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
                  <div
                    className="rounded-2xl border p-5"
                    style={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
                  >
                    <div className="text-[12.5px] font-semibold" style={{ color: 'var(--urgent)' }}>
                      Cara Lama yang Melelahkan
                    </div>
                    <ul className="mt-3.5 space-y-2.5 text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
                      {[
                        'Link pengumpulan Drive tenggelam di grup WhatsApp kelas.',
                        'Baru sadar ada kuis atau tugas praktikum H-2 jam sebelum tenggat.',
                        'Canggung menagih teman yang baru bayar setengah uang fotokopi/makalah.',
                        'Catatan materi UTS tercecer di banyak file berbeda.'
                      ].map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <X className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--urgent)' }} />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div
                    className="rounded-2xl border p-5"
                    style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
                  >
                    <div className="text-[12.5px] font-semibold" style={{ color: 'var(--ok)' }}>
                      Satu Meja Terstruktur di Kala
                    </div>
                    <ul className="mt-3.5 space-y-2.5 text-[13.5px]">
                      {[
                        'Setiap tugas menyimpan tautan dokumen, sub-langkah, dan pengingat H-1.',
                        'Klik kanan tugas paling mendesak untuk disematkan tetap di sidebar.',
                        'Catat cicilan patungan secara akurat lengkap dengan tombol salin rekap WA.',
                        'Catatan blok tersusun rapi per folder mata kuliah.'
                      ].map((line) => (
                        <li key={line} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--ok)' }} />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* SECTION 4: CLOSING CTA BANNER */}
              <section
                className="t-sheet flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8"
              >
                <div className="max-w-[560px]">
                  <h2 className="font-serif-editorial text-[28px] leading-tight sm:text-[34px]">
                    Siap merapikan semester ini dari hari pertama?
                  </h2>
                  <p className="mt-1.5 text-[14px]" style={{ color: 'var(--ink-muted)' }}>
                    Langsung pakai tanpa instalasi rumit, kustomisasi avatar karaktermu sendiri, dan simpan seluruh jadwal kuliahmu.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="t-btn t-btn-secondary !h-10 !px-4"
                  >
                    <span>Buat Akun Mahasiswa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace()}
                    className="t-btn t-btn-primary !h-10 !px-5"
                  >
                    <span>Masuk Ruang Kerja</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </section>
            </motion.div>
          )}

          {/* ==================== PAGE 2: FITUR ==================== */}
          {page === 'fitur' && (
            <motion.div
              key="page-fitur"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              className="space-y-12"
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span
                    className="text-[12px] font-semibold tracking-wide uppercase"
                    style={{ color: 'var(--accent)' }}
                  >
                    Modul Ruang Kerja
                  </span>
                  <h1 className="font-serif-editorial mt-1 text-[34px] leading-tight sm:text-[44px]">
                    Empat alat inti yang benar-benar dipakai tiap pekan kuliah.
                  </h1>
                </div>

                <button type="button" onClick={() => onEnterWorkspace()} className="t-btn t-btn-primary">
                  <span>Coba di Ruang Kerja</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-2.5 lg:col-span-5">
                  {(
                    [
                      {
                        id: 'tugas' as const,
                        title: 'Tugas, Lampiran & Pod Fokus 25m',
                        desc: 'Tampilan Daftar & Papan Kanban, tempat menyimpan link Google Drive/LMS, serta timer fokus yang bisa digeser bebas.',
                        icon: <CheckSquare className="h-4 w-4" />
                      },
                      {
                        id: 'catatan' as const,
                        title: 'Catatan Kuliah Berbasis Blok',
                        desc: 'Ketik "/" untuk membuat judul, checklist belajar UTS/UAS, blok kode program, atau sorotan penting.',
                        icon: <FileText className="h-4 w-4" />
                      },
                      {
                        id: 'jadwal' as const,
                        title: 'Sidebar Mata Kuliah & Kalender KRS',
                        desc: 'Pilih atau tambah mata kuliah langsung dari sidebar. Jadwal kelas rutin dan tenggat tugas tampil berdampingan.',
                        icon: <Calendar className="h-4 w-4" />
                      },
                      {
                        id: 'patungan' as const,
                        title: 'Patungan Kelompok & Cicilan Bertahap',
                        desc: 'Teman baru bayar setengah dulu? Catat nominal cicilan secara presisi dan salin rekapnya ke grup WhatsApp.',
                        icon: <Users className="h-4 w-4" />
                      }
                    ]
                  ).map((mod) => {
                    const active = activeFeature === mod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        onClick={() => setActiveFeature(mod.id)}
                        className="w-full rounded-2xl border p-4 text-left transition-all"
                        style={{
                          backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                          borderColor: active ? 'var(--accent)' : 'var(--border)'
                        }}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-flex h-8 w-8 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                              color: active ? 'var(--accent-ink)' : 'var(--ink-muted)'
                            }}
                          >
                            {mod.icon}
                          </span>
                          <span className="text-[14.5px] font-semibold">{mod.title}</span>
                        </div>
                        <p className="mt-2 text-[13px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                          {mod.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="t-sheet flex flex-col justify-between p-6 lg:col-span-7">
                  {activeFeature === 'tugas' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="t-pill t-pill-accent">Daftar &amp; Kanban + Undo</span>
                        <span className="t-pill t-pill-neutral">
                          <Timer className="h-3 w-3" />
                          <span>Pod Fokus 25:00</span>
                        </span>
                      </div>
                      <div
                        className="space-y-2.5 rounded-xl border p-4"
                        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                      >
                        <div className="text-[15px] font-semibold">Laporan Praktikum Modul 4: Array 2D</div>
                        <div className="flex flex-wrap gap-2 text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                          <span className="t-pill t-pill-urgent">Hari ini, 23:59</span>
                          <span className="t-pill t-pill-neutral">Algoritma · 4 SKS</span>
                          <span className="t-pill t-pill-accent">Folder Drive Laporan ↗</span>
                        </div>
                        <p className="pt-1 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
                          Setiap penghapusan tautan dokumen maupun sub-tugas dilengkapi tombol merah yang jelas serta notifikasi <strong>Urungkan</strong> 1-klik agar tidak takut salah hapus.
                        </p>
                      </div>
                    </div>
                  )}

                  {activeFeature === 'catatan' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="t-pill t-pill-accent">Editor Blok Interaktif</span>
                        <span className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                          Coba centang &amp; ketik di bawah
                        </span>
                      </div>
                      <div
                        className="space-y-2.5 rounded-xl border p-4"
                        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                      >
                        <div className="text-[16px] font-semibold">Rangkuman Persiapan Kuis Algoritma</div>
                        <input
                          type="text"
                          value={demoNoteLine}
                          onChange={(e) => setDemoNoteLine(e.target.value)}
                          aria-label="Contoh baris catatan"
                          className="t-input w-full !text-[13.5px]"
                        />
                        {[
                          'Pahami kompleksitas O(n log n)',
                          'Latihan trace rekursi',
                          'Cek format pengumpulan PDF'
                        ].map((item, idx) => (
                          <div key={item} className="flex items-center gap-2.5 pt-1">
                            <TaskCheckbox
                              checked={demoNoteCheck[idx]}
                              onToggle={() =>
                                setDemoNoteCheck((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                              }
                              label={item}
                            />
                            <span
                              className="text-[13.5px]"
                              style={{
                                textDecoration: demoNoteCheck[idx] ? 'line-through' : undefined,
                                color: demoNoteCheck[idx] ? 'var(--ink-muted)' : 'var(--ink)'
                              }}
                            >
                              {item}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeFeature === 'jadwal' && (
                    <div className="space-y-3">
                      <span className="t-pill t-pill-accent">Folder Mata Kuliah di Sidebar</span>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {[
                          {
                            name: 'Algoritma & Pemrograman',
                            room: 'Gedung C · R.205',
                            time: '08:00–09:40',
                            color: '#6366F1'
                          },
                          {
                            name: 'Kalkulus I',
                            room: 'Gedung A · R.104',
                            time: '10:00–11:40',
                            color: '#10B981'
                          },
                          {
                            name: 'Pengantar TI',
                            room: 'Lab Komputer 2',
                            time: '13:30–15:10',
                            color: '#3B82F6'
                          },
                          {
                            name: 'Bahasa Inggris Akademik',
                            room: 'Gedung B · R.108',
                            time: '15:30–17:00',
                            color: '#F97316'
                          }
                        ].map((s) => (
                          <div
                            key={s.name}
                            className="flex items-center gap-3 rounded-xl border p-3"
                            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                          >
                            <span
                              className="h-8 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: s.color }}
                            />
                            <div className="min-w-0">
                              <div className="truncate text-[13px] font-semibold">{s.name}</div>
                              <div className="num text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
                                {s.time} · {s.room}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeFeature === 'patungan' && (
                    <div className="space-y-3">
                      <span className="t-pill t-pill-warn">
                        <Coins className="h-3 w-3" />
                        <span>Mendukung Pembayaran Bertahap / Cicilan</span>
                      </span>
                      <div
                        className="rounded-xl border p-4 font-mono-code text-[12.5px] leading-relaxed"
                        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                      >
                        <div>*Rekap Patungan: Cetak &amp; Jilid Laporan*</div>
                        <div>Terkumpul: Rp52.500 / Rp60.000 (kurang Rp7.500)</div>
                        <div className="mt-2">[x] Adi - Rp15.000 (Lunas)</div>
                        <div style={{ color: 'var(--warn)' }}>
                          [~] Bima - Cicil Rp7.500 / Rp15.000 (kurang Rp7.500)
                        </div>
                        <div>[x] Citra - Rp15.000 (Lunas)</div>
                        <div>[x] Dimas - Rp15.000 (Lunas)</div>
                      </div>
                    </div>
                  )}

                  <div
                    className="mt-6 flex items-center justify-between border-t pt-4 text-[12.5px]"
                    style={{ borderColor: 'var(--rule)', color: 'var(--ink-muted)' }}
                  >
                    <span> Seluruh komponen pilihan tanggal, jam, dan dropdown sudah dikustomisasi penuh.</span>
                    <button
                      type="button"
                      onClick={() => onEnterWorkspace()}
                      className="font-semibold hover:underline"
                      style={{ color: 'var(--accent-ink)' }}
                    >
                      Buka aplikasi penuh →
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== PAGE 3: EKOSISTEM & CLOUD ==================== */}
          {page === 'ekosistem' && (
            <motion.div
              key="page-ekosistem"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              className="space-y-10"
            >
              <div className="max-w-[680px]">
                <span
                  className="text-[12px] font-semibold tracking-wide uppercase"
                  style={{ color: 'var(--accent)' }}
                >
                  Arsitektur &amp; Keamanan Data
                </span>
                <h1 className="font-serif-editorial mt-1 text-[34px] leading-tight sm:text-[44px]">
                  Cepat di perangkat lokal, siap tersambung ke jaringan Cloudflare.
                </h1>
                <p className="mt-2 text-[14.5px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  Kala dirancang dengan pendekatan <strong>Hybrid Local-First + Cloud Edge</strong>: setiap klik terasa instan 0ms tanpa menunggu jaringan, sekaligus siap disinkronkan ke cloud agar data tugas dan lampiranmu tetap aman meski ganti laptop atau HP.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    icon: <Cloud className="h-4.5 w-4.5" />,
                    badge: 'Hosting & Edge',
                    title: 'Cloudflare Workers & Pages',
                    desc: 'Tayang langsung dari server edge terdekat (Jakarta & Singapura) dengan SSL otomatis dan bandwidth tak terbatas.'
                  },
                  {
                    icon: <Database className="h-4.5 w-4.5" />,
                    badge: 'Database Hybrid',
                    title: 'Cache Lokal + Cloudflare D1',
                    desc: 'Respons instan di browser dengan sinkronisasi database SQLite serverless D1 (anti auto-pause saat libur semester).'
                  },
                  {
                    icon: <HardDrive className="h-4.5 w-4.5" />,
                    badge: 'Penyimpanan File',
                    title: 'Cloudflare R2 Storage',
                    desc: 'Simpan PDF tugas, slide presentasi, dan gambar catatan hingga 10 GB gratis tanpa biaya bandwidth unduhan.'
                  },
                  {
                    icon: <Lock className="h-4.5 w-4.5" />,
                    badge: 'Autentikasi Modern',
                    title: 'Better Auth & SSO Kampus',
                    desc: 'Mendukung sesi login aman berbasis email kampus, Google OAuth, serta perlindungan anti-bot Cloudflare Turnstile.'
                  },
                  {
                    icon: <Smartphone className="h-4.5 w-4.5" />,
                    badge: 'Aplikasi Native-Feel',
                    title: 'Progressive Web App (PWA)',
                    desc: 'Pasang langsung ke layar utama Android, iOS, Windows, atau macOS dengan dukungan Web Push Notification.'
                  },
                  {
                    icon: <ShieldCheck className="h-4.5 w-4.5" />,
                    badge: 'Portabilitas Penuh',
                    title: 'Ekspor JSON & Markdown',
                    desc: 'Datamu 100% milikmu: unduh cadangan penuh .json kapan saja atau ekspor catatan kuliah menjadi file .md.'
                  }
                ].map((card) => (
                  <div key={card.title} className="t-sheet flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
                        >
                          {card.icon}
                        </span>
                        <span className="t-pill t-pill-neutral">{card.badge}</span>
                      </div>
                      <h2 className="mt-4 text-[16px] font-semibold">{card.title}</h2>
                      <p className="mt-1.5 text-[13px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                        {card.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ==================== PAGE 4: PANDUAN ==================== */}
          {page === 'panduan' && (
            <motion.div
              key="page-panduan"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              className="grid grid-cols-1 gap-8 lg:grid-cols-12"
            >
              <div className="space-y-4 lg:col-span-6">
                <div>
                  <span
                    className="text-[12px] font-semibold tracking-wide uppercase"
                    style={{ color: 'var(--accent)' }}
                  >
                    Pintasan &amp; Gestur
                  </span>
                  <h1 className="font-serif-editorial mt-1 text-[34px] leading-tight">
                    Dirancang cepat di keyboard maupun layar sentuh.
                  </h1>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    {
                      key: 'Ctrl + K',
                      title: 'Command Palette 0ms',
                      desc: 'Cari tugas, lompat halaman, atau buat tugas kilat dari mana saja.',
                      icon: <Keyboard className="h-4 w-4" />
                    },
                    {
                      key: 'Ctrl + B',
                      title: 'Lipat & Tarik Sidebar',
                      desc: 'Lipat sidebar ke kiri atau tarik garis tepinya seperti di Gemini Desktop.',
                      icon: <Folder className="h-4 w-4" />
                    },
                    {
                      key: 'Klik Kanan',
                      title: 'Sematkan ke Sidebar',
                      desc: 'Klik kanan pada tugas atau catatan penting agar selalu muncul di bagian Disematkan.',
                      icon: <MousePointerClick className="h-4 w-4" />
                    },
                    {
                      key: 'Offline',
                      title: 'Tanpa Sinyal Kampus',
                      desc: 'Tetap jalan mulus meski Wi-Fi gedung kuliah sedang terputus.',
                      icon: <WifiOff className="h-4 w-4" />
                    }
                  ].map((sc) => (
                    <div key={sc.key} className="t-sheet p-4">
                      <div className="flex items-center justify-between">
                        <span
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
                          style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
                        >
                          {sc.icon}
                        </span>
                        <kbd
                          className="rounded-md border px-2 py-0.5 text-[11.5px] font-semibold"
                          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
                        >
                          {sc.key}
                        </kbd>
                      </div>
                      <div className="mt-3 text-[14px] font-semibold">{sc.title}</div>
                      <p className="mt-1 text-[12.5px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                        {sc.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3 lg:col-span-6 lg:pt-8">
                <div className="text-[14px] font-semibold">Pertanyaan yang Sering Ditanyakan</div>
                <div className="t-sheet divide-y overflow-hidden" style={{ borderColor: 'var(--border)' }}>
                  {[
                    {
                      q: 'Di mana saya menambah atau mengganti Mata Kuliah?',
                      a: 'Langsung di menu MATA KULIAH pada sidebar kiri - klik tombol "+" untuk menambah mata kuliah baru atau klik "Pilih" untuk berpindah dan menghapus matkul tanpa perlu masuk ke Pengaturan.'
                    },
                    {
                      q: 'Bagaimana kalau teman baru bayar setengah uang patungan?',
                      a: 'Buka tab Patungan, klik tombol "Cicil / Edit" pada nama temanmu, lalu pilih "Bayar 1/2" atau masukkan nominal yang sudah ditransfer. Sisa kekurangannya dihitung otomatis.'
                    },
                    {
                      q: 'Apakah saya wajib membuat akun untuk memakai Kala?',
                      a: 'Tidak wajib. Kala langsung menyimpan datamu secara instan di perangkat (Mode Lokal), dan kamu bisa masuk melalui tombol Masuk di kanan atas kapan saja untuk menyimpan profil akademikmu.'
                    },
                    {
                      q: 'Bagaimana cara memindahkan data dari laptop ke HP?',
                      a: 'Buka ikon Pengaturan di kanan atas -> tab Cadangan Data -> klik Unduh (.json), lalu pulihkan file tersebut di browser HP-mu (atau aktifkan sinkronisasi Cloud D1).'
                    }
                  ].map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div key={item.q} style={{ borderColor: 'var(--rule)' }}>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          className="hover-row flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-[13.5px] font-medium transition-colors"
                        >
                          <span>{item.q}</span>
                          <ChevronDown
                            className="h-4 w-4 shrink-0 transition-transform duration-150"
                            style={{
                              color: 'var(--ink-muted)',
                              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)'
                            }}
                          />
                        </button>
                        <AnimatePresence initial={false}>
                          {isOpen && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.16 }}
                              className="overflow-hidden"
                            >
                              <p
                                className="px-4 pt-0.5 pb-3.5 text-[13px] leading-relaxed"
                                style={{ color: 'var(--ink-muted)' }}
                              >
                                {item.a}
                              </p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}

          {/* ==================== PAGE 5: KONTAK ==================== */}
          {page === 'kontak' && (
            <motion.div
              key="page-kontak"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.2, 0, 0, 1] }}
              className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
            >
              <div className="space-y-4 lg:col-span-5">
                <span
                  className="text-[12px] font-semibold tracking-wide uppercase"
                  style={{ color: 'var(--accent)' }}
                >
                  Kontak &amp; Masukan
                </span>
                <h1 className="font-serif-editorial text-[34px] leading-tight sm:text-[40px]">
                  Punya ide fitur untuk kegiatan kuliahmu?
                </h1>
                <p className="text-[14.5px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  Kala terus disempurnakan dari pengalaman nyata mahasiswa di kelas, laboratorium, dan kerja kelompok. Kirimkan usulan fitur, laporan kendala, atau ajakan kolaborasi kampus.
                </p>

                <div className="space-y-2.5 pt-2">
                  <div className="t-sheet flex items-center gap-3 p-3.5">
                    <span
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
                    >
                      <Mail className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                        Email Tim Pengembang
                      </div>
                      <div className="text-[13.5px] font-semibold">halo@kala-kampus.id</div>
                    </div>
                  </div>

                  <div className="t-sheet flex items-center gap-3 p-3.5">
                    <span
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-ink)' }}
                    >
                      <MessageSquare className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-[12px]" style={{ color: 'var(--ink-muted)' }}>
                        Komunitas Pengguna Mahasiswa
                      </div>
                      <div className="text-[13.5px] font-semibold">
                        Diskusi &amp; Request Fitur Semester Baru
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="t-sheet p-5 sm:p-6 lg:col-span-7">
                {contactSent ? (
                  <div className="py-8 text-center">
                    <span
                      className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full"
                      style={{ backgroundColor: 'var(--ok-soft)', color: 'var(--ok)' }}
                    >
                      <Check className="h-6 w-6" />
                    </span>
                    <h2 className="mt-3 text-[18px] font-semibold">Masukanmu sudah kami terima!</h2>
                    <p
                      className="mx-auto mt-1 max-w-[360px] text-[13.5px]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      Terima kasih sudah ikut membentuk Kala jadi ruang belajar yang makin nyaman.
                    </p>
                    <div className="mt-5 flex justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setContactSent(false)}
                        className="t-btn t-btn-secondary t-btn-sm"
                      >
                        Kirim pesan lain
                      </button>
                      <button
                        type="button"
                        onClick={() => onEnterWorkspace()}
                        className="t-btn t-btn-primary t-btn-sm"
                      >
                        Buka Ruang Kerja
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} className="space-y-4">
                    <div>
                      <span className="mb-1.5 block text-[12.5px] font-medium">Kategori pesan</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          [
                            { id: 'fitur' as const, label: 'Usul Fitur Baru' },
                            { id: 'bug' as const, label: 'Lapor Kendala / Bug' },
                            { id: 'kampus' as const, label: 'Kolaborasi Kelas / BEM' }
                          ]
                        ).map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setContactTopic(t.id)}
                            className={`t-pill cursor-pointer !h-7 !px-3 ${
                              contactTopic === t.id ? 't-pill-accent' : 't-pill-neutral'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="ct-name" className="mb-1 block text-[12.5px] font-medium">
                          Nama panggilan
                        </label>
                        <input
                          id="ct-name"
                          type="text"
                          required
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="Nama kamu"
                          className="t-input w-full"
                        />
                      </div>

                      <div>
                        <label htmlFor="ct-email" className="mb-1 block text-[12.5px] font-medium">
                          Email kampus / kontak
                        </label>
                        <input
                          id="ct-email"
                          type="email"
                          required
                          value={contactEmail}
                          onChange={(e) => setContactEmail(e.target.value)}
                          placeholder="nama@mahasiswa.ac.id"
                          className="t-input w-full"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="ct-msg" className="mb-1 block text-[12.5px] font-medium">
                        Pesan atau cerita kebutuhanmu
                      </label>
                      <textarea
                        id="ct-msg"
                        rows={4}
                        required
                        value={contactMsg}
                        onChange={(e) => setContactMsg(e.target.value)}
                        placeholder="Ceritakan fitur atau perbaikan yang paling membantu kuliahmu..."
                        className="t-input !h-auto w-full py-2.5"
                      />
                    </div>

                    {contactError && (
                      <div
                        className="rounded-xl px-3 py-2 text-[12.5px]"
                        style={{
                          backgroundColor: 'var(--urgent-soft)',
                          color: 'var(--urgent)'
                        }}
                      >
                        {contactError}
                      </div>
                    )}

                    <TurnstileSlot
                      siteKey={backendConfig?.turnstileSiteKey}
                      action="contact"
                      theme={resolvedTheme}
                      resetKey={contactTurnstileResetKey}
                      onToken={setContactTurnstileToken}
                    />

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={contactSending}
                        className="t-btn t-btn-primary"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{contactSending ? 'Mengirim...' : 'Kirim Masukan'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FULL 4-COLUMN EDITORIAL PRODUCT FOOTER */}
      <footer
        className="border-t pt-12 pb-8 text-[13px]"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'var(--bg-sidebar)',
          color: 'var(--ink-muted)'
        }}
      >
        <div className="mx-auto w-full max-w-[1160px] px-4 sm:px-7">
          <div className="grid grid-cols-2 gap-8 pb-10 md:grid-cols-12">
            {/* Col 1: Brand & Status */}
            <div className="col-span-2 space-y-3 md:col-span-4">
              <KalaLogo variant="static" theme={resolvedTheme} height={26} />
              <p className="max-w-[290px] text-[12.5px] leading-relaxed">
                Ruang kerja mahasiswa untuk mengelola tenggat tugas, catatan kuliah berbasis blok, jadwal KRS, dan cicilan patungan kelompok.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11.5px]"
                style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
              >
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--ok)' }} />
                <span style={{ color: 'var(--ink)' }}>PWA Aktif · Siap Cloudflare Edge</span>
              </div>
            </div>

            {/* Col 2: Navigasi Halaman */}
            <div className="space-y-2.5 md:col-span-2 md:col-start-6">
              <div className="text-[12px] font-semibold" style={{ color: 'var(--ink)' }}>
                Halaman
              </div>
              <ul className="space-y-2 text-[12.5px]">
                {NAV_PAGES.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => onNavigatePage(p.id)}
                      className="hover:underline"
                      style={{ color: page === p.id ? 'var(--ink)' : 'var(--ink-muted)' }}
                    >
                      {p.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 3: Lompat Langsung ke Modul Ruang Kerja */}
            <div className="space-y-2.5 md:col-span-3">
              <div className="text-[12px] font-semibold" style={{ color: 'var(--ink)' }}>
                Modul Ruang Kerja
              </div>
              <ul className="space-y-2 text-[12.5px]">
                {[
                  { label: 'Ringkasan Beranda', view: 'home' as ViewId },
                  { label: 'Tugas & Papan Kanban', view: 'tasks' as ViewId },
                  { label: 'Catatan Kuliah Blok', view: 'notes' as ViewId },
                  { label: 'Kalender & Jadwal KRS', view: 'calendar' as ViewId },
                  { label: 'Patungan & Cicilan WA', view: 'patungan' as ViewId }
                ].map((m) => (
                  <li key={m.view}>
                    <button
                      type="button"
                      onClick={() => onEnterWorkspace(m.view)}
                      className="hover:underline"
                    >
                      {m.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Col 4: Akun & Ekosistem */}
            <div className="col-span-2 space-y-2.5 sm:col-span-1 md:col-span-2">
              <div className="text-[12px] font-semibold" style={{ color: 'var(--ink)' }}>
                Akses Cepat
              </div>
              <ul className="space-y-2 text-[12.5px]">
                <li>
                  <button type="button" onClick={onOpenAuth} className="hover:underline">
                    {profile.isLoggedIn ? 'Profil Akun' : 'Masuk / Daftar'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenAvatarStudio} className="hover:underline">
                    Studio Karakter
                  </button>
                </li>
                <li>
                  <a
                    href="https://github.com/agengdemasetiady/kala"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                  >
                    <span>GitHub Repo</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                </li>
                <li>
                  <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:underline">
                    Sitemap SEO
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-5 text-[12px]"
            style={{ borderColor: 'var(--rule)' }}
          >
            <span>© {new Date().getFullYear()} Kala - Ruang Kerja Mahasiswa.</span>
            <span>Dibangun cepat dengan React, TypeScript, Tailwind CSS &amp; DiceBear.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
