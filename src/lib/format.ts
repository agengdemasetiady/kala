import type { PatunganItem, PatunganMember, TaskAttachment, TaskPriority, TaskStatus } from '../types';

const INDONESIAN_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

const INDONESIAN_MONTHS_LONG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const INDONESIAN_DAYS_LONG = [
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'
];

const INDONESIAN_DAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(baseIso: string, deltaDays: number): string {
  const d = new Date(`${baseIso}T00:00:00`);
  d.setDate(d.getDate() + deltaDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function daysDiff(fromIso: string, toIso: string): number {
  const a = new Date(`${fromIso}T00:00:00`);
  const b = new Date(`${toIso}T00:00:00`);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

export function getMondayOfWeek(refIso: string): string {
  const d = new Date(`${refIso}T00:00:00`);
  const dayIndexMon0 = (d.getDay() + 6) % 7; // Mon=0 .. Sun=6
  d.setDate(d.getDate() - dayIndexMon0);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getWeekDates(refIso: string): Array<{
  abbr: string;
  num: number;
  iso: string;
  dayIdx: number;
}> {
  const mon = getMondayOfWeek(refIso);
  return INDONESIAN_DAYS_SHORT.map((abbr, idx) => {
    const iso = addDaysIso(mon, idx);
    const num = Number(iso.split('-')[2]);
    return { abbr, num, iso, dayIdx: idx };
  });
}

export function formatFullDateId(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return `${INDONESIAN_DAYS_LONG[d.getDay()]}, ${d.getDate()} ${INDONESIAN_MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortDateId(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${INDONESIAN_MONTHS_SHORT[d.getMonth()]}`;
}

export function getMonthTitleId(year: number, month0: number): string {
  return `${INDONESIAN_MONTHS_LONG[month0]} ${year}`;
}

export function getDayIndexMon0(iso: string): number {
  const d = new Date(`${iso}T00:00:00`);
  return (d.getDay() + 6) % 7;
}

export function getDayNameMon0(dayIdx: number): string {
  const names = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  return names[dayIdx] || 'Senin';
}

export function formatRp(amount: number): string {
  return 'Rp' + Math.round(amount).toLocaleString('id-ID');
}

export function formatDueLabel(
  todayIso: string,
  dueDate: string,
  dueTime: string,
  status: TaskStatus
): { text: string; tone: 'done' | 'urgent' | 'soon' | 'normal' } {
  if (status === 'done') {
    return { text: 'Diserahkan', tone: 'done' };
  }
  const diff = daysDiff(todayIso, dueDate);
  if (diff < 0) {
    return { text: `Terlambat ${Math.abs(diff)} hari`, tone: 'urgent' };
  }
  if (diff === 0) {
    return { text: `Hari ini, ${dueTime}`, tone: 'urgent' };
  }
  if (diff === 1) {
    return { text: `Besok, ${dueTime}`, tone: 'soon' };
  }
  if (diff <= 3) {
    return { text: `${diff} hari lagi · ${dueTime}`, tone: 'soon' };
  }
  return { text: `${formatShortDateId(dueDate)}, ${dueTime}`, tone: 'normal' };
}

export function statusMeta(status: TaskStatus): { label: string; pillClass: string } {
  if (status === 'done') return { label: 'Diserahkan', pillClass: 't-pill-ok' };
  if (status === 'progress') return { label: 'Dikerjakan', pillClass: 't-pill-accent' };
  return { label: 'Belum mulai', pillClass: 't-pill-neutral' };
}

export function priorityMeta(priority: TaskPriority): { label: string; pillClass: string } {
  if (priority === 'high') return { label: 'Prioritas', pillClass: 't-pill-urgent' };
  if (priority === 'low') return { label: 'Santai', pillClass: 't-pill-neutral' };
  return { label: 'Normal', pillClass: 't-pill-neutral' };
}

export function detectAttachmentKind(url: string): TaskAttachment['kind'] {
  const lower = url.toLowerCase();
  if (lower.includes('docs.google.com') || lower.includes('notion.so')) return 'docs';
  if (lower.includes('drive.google.com') || lower.includes('dropbox.com')) return 'drive';
  if (lower.includes('github.com') || lower.includes('gitlab.com')) return 'github';
  if (lower.includes('lms') || lower.includes('elearning') || lower.includes('classroom.google')) return 'lms';
  return 'link';
}

const AVATAR_PALETTE = [
  { bg: '#E3F2EE', ink: '#0D4B41', darkBg: 'rgba(45, 212, 184, 0.16)', darkInk: '#5EEAD4' },
  { bg: '#EEF1E0', ink: '#3F4A15', darkBg: 'rgba(163, 230, 53, 0.15)', darkInk: '#BEF264' },
  { bg: '#E7ECF8', ink: '#243B6B', darkBg: 'rgba(96, 165, 250, 0.16)', darkInk: '#93C5FD' },
  { bg: '#F5EAE3', ink: '#6E361E', darkBg: 'rgba(251, 146, 60, 0.16)', darkInk: '#FDBA74' },
  { bg: '#EFE8F4', ink: '#512B61', darkBg: 'rgba(192, 132, 252, 0.16)', darkInk: '#D8B4FE' },
  { bg: '#E5F2EA', ink: '#1B5230', darkBg: 'rgba(74, 222, 128, 0.16)', darkInk: '#86EFAC' }
];

export function getAvatarTone(name: string, isDark = false): { bg: string; ink: string } {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  const item = AVATAR_PALETTE[sum % AVATAR_PALETTE.length];
  return isDark ? { bg: item.darkBg, ink: item.darkInk } : { bg: item.bg, ink: item.ink };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.trim().slice(0, 2).toUpperCase() || 'M';
}

export function getGreetingWord(): string {
  const hour = new Date().getHours();
  if (hour < 4) return 'Masih terjaga malam ini';
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

export function getInteractiveGreetings(
  firstName: string,
  pendingCount: number,
  urgentCount: number
): string[] {
  const baseTime = getGreetingWord();
  const list = [
    `${baseTime}, ${firstName}.`,
    `Apa kabar hari ini, ${firstName}?`,
    `Hari ini gimana kuliahnya, ${firstName}?`,
    urgentCount > 0
      ? `Fokus satu per satu hari ini, ${firstName}?`
      : pendingCount > 0
        ? `Lagi ngerjain apa hari ini, ${firstName}?`
        : `Semua tugas beres - mau santai dulu, ${firstName}?`,
    `Siap jalani hari ini, ${firstName}?`,
    `Semoga harimu lancar terus, ${firstName}!`
  ];
  return list;
}

export function getMemberPaidAmount(m: PatunganMember): number {
  if (typeof m.paidAmount === 'number' && !Number.isNaN(m.paidAmount)) {
    return Math.max(0, Math.min(m.share, Math.round(m.paidAmount)));
  }
  return m.paid ? m.share : 0;
}

export function formatTimeStampNow(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `Disimpan pukul ${hh}:${mm}`;
}

export function buildWhatsAppRecap(p: PatunganItem): string {
  const total = p.members.reduce((sum, m) => sum + m.share, 0);
  const collected = p.members.reduce((sum, m) => sum + getMemberPaidAmount(m), 0);
  const remaining = Math.max(0, total - collected);

  const lunasList = p.members.filter((m) => Math.max(0, m.share - getMemberPaidAmount(m)) === 0);
  const cicilList = p.members.filter((m) => {
    const paid = getMemberPaidAmount(m);
    return paid > 0 && paid < m.share;
  });
  const belumList = p.members.filter((m) => getMemberPaidAmount(m) === 0 && m.share > 0);

  const lines: string[] = [
    `*Patungan: ${p.title}*`,
    `Bendahara: ${p.holder}${p.paymentMethod ? ` (${p.paymentMethod})` : ''}`,
    `Terkumpul: ${formatRp(collected)} dari ${formatRp(total)}${
      remaining > 0 ? ` (kurang ${formatRp(remaining)})` : ' - Lunas semua'
    }`
  ];

  if (lunasList.length > 0) {
    lines.push('', '*Sudah lunas:*');
    lunasList.forEach((m) => {
      lines.push(`• ${m.name} - ${formatRp(m.share)}`);
    });
  }

  if (cicilList.length > 0) {
    lines.push('', '*Cicilan:*');
    cicilList.forEach((m) => {
      const paid = getMemberPaidAmount(m);
      const rem = Math.max(0, m.share - paid);
      lines.push(`• ${m.name} - ${formatRp(paid)} (kurang ${formatRp(rem)})`);
    });
  }

  if (belumList.length > 0) {
    lines.push('', '*Belum bayar:*');
    belumList.forEach((m) => {
      lines.push(`• ${m.name} - ${formatRp(m.share)}`);
    });
  }

  return lines.join('\n');
}

/**
 * Smart natural quick-add parser for Indonesian input:
 * e.g. "Laporan Modul 5 besok 18:00" or "Kuis Kalkulus hari ini"
 */
export function parseQuickTaskInput(
  raw: string,
  todayIso: string
): { title: string; dueDate: string; dueTime: string; priority: TaskPriority } {
  let text = raw.trim();
  let dueDate = addDaysIso(todayIso, 2);
  let dueTime = '23:59';
  let priority: TaskPriority = 'normal';

  // Detect priority token (!penting / !mendesak / !santai)
  if (/\s*!(penting|mendesak|urgent)\b/i.test(text)) {
    priority = 'high';
    text = text.replace(/\s*!(penting|mendesak|urgent)\b/gi, '');
  } else if (/\s*!(santai|rendah)\b/i.test(text)) {
    priority = 'low';
    text = text.replace(/\s*!(santai|rendah)\b/gi, '');
  }

  // Detect explicit HH:mm or HH.mm at end/middle
  const timeMatch = text.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
  if (timeMatch) {
    dueTime = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
    text = text.replace(timeMatch[0], '').replace(/\bpukul\b/gi, '');
  }

  // Detect "hari ini", "besok", "lusa"
  if (/\bhari ini\b/i.test(text)) {
    dueDate = todayIso;
    text = text.replace(/\bhari ini\b/gi, '');
  } else if (/\bbesok\b/i.test(text)) {
    dueDate = addDaysIso(todayIso, 1);
    text = text.replace(/\bbesok\b/gi, '');
  } else if (/\blusa\b/i.test(text)) {
    dueDate = addDaysIso(todayIso, 2);
    text = text.replace(/\blusa\b/gi, '');
  }

  const cleanTitle = text.replace(/\s{2,}/g, ' ').replace(/[-–·,\s]+$/, '').trim();
  return {
    title: cleanTitle || raw.trim(),
    dueDate,
    dueTime,
    priority
  };
}
