import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle2, Compass, Download, Eraser, RotateCcw, Smartphone, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { ResponsiveSheet } from './ResponsiveSheet';
import { SegmentedControl } from './SegmentedControl';
import {
  ensureNotificationPermission,
  getNotificationSupportStatus
} from '../lib/notifications';
import type { NotifPrefs, WorkspaceState } from '../types';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  notifPrefs: NotifPrefs;
  onUpdateNotifPrefs: (patch: Partial<NotifPrefs>) => void;
  onTestPush: () => void;
  fullState: WorkspaceState;
  onImportJson: (raw: string) => boolean;
  onResetSeed: () => void;
  onClearEmpty: () => void;
  onNavigateLanding?: () => void;
}

export function SettingsModal({
  open,
  onClose,
  notifPrefs,
  onUpdateNotifPrefs,
  onTestPush,
  fullState,
  onImportJson,
  onResetSeed,
  onClearEmpty,
  onNavigateLanding
}: SettingsModalProps) {
  const [tab, setTab] = useState<'notif' | 'data'>('notif');
  const [permStatus, setPermStatus] = useState<string>(() => getNotificationSupportStatus());
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setPermStatus(getNotificationSupportStatus());
    }
  }, [open]);

  const requestDevicePushPermission = async () => {
    if (getNotificationSupportStatus() === 'unsupported') {
      toast.error('Browser belum mendukung Push Notification', {
        id: 'kala-perm-status',
        description: 'Di iPhone, tambahkan Kala ke Layar Utama (Add to Home Screen) terlebih dahulu.'
      });
      return;
    }

    const granted = await ensureNotificationPermission();
    setPermStatus(getNotificationSupportStatus());

    // Confirm cleanly in-app without firing an instant OS push right on grant (prevents Chrome spam warning!)
    if (granted) {
      toast.success('Izin notifikasi aktif!', {
        id: 'kala-perm-status',
        description: 'Pengingat tenggat otomatis siap dikirim sesuai jadwal.'
      });
    } else {
      toast('Izin notifikasi belum diberikan', {
        id: 'kala-perm-status',
        description: 'Aktifkan melalui pengaturan izin situs di browser.'
      });
    }
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(fullState, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kala-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('File cadangan JSON berhasil diunduh', { id: 'kala-backup' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Pengaturan Kala"
      subtitle="Atur pengingat tenggat dan kelola data ruang kerja."
      desktopVariant="modal"
      modalSize="sm"
      centeredHeader
    >
      <div className="mb-3.5">
        <SegmentedControl
          id="settings-tabs"
          ariaLabel="Kategori pengaturan"
          fullWidth
          value={tab}
          onChange={setTab}
          options={[
            { value: 'notif', label: 'Notifikasi' },
            { value: 'data', label: 'Data & Ruang Kerja' }
          ]}
        />
      </div>

      {tab === 'notif' ? (
        <div className="space-y-3.5">
          <div
            className="flex items-center justify-between gap-3 rounded-xl border p-3"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-canvas)' }}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: permStatus === 'granted' ? 'var(--ok-soft)' : 'var(--accent-soft)',
                  color: permStatus === 'granted' ? 'var(--ok)' : 'var(--accent-ink)'
                }}
              >
                {permStatus === 'granted' ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Smartphone className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold">
                  {permStatus === 'granted'
                    ? 'Notifikasi Perangkat Aktif'
                    : 'Notifikasi ke HP / Laptop'}
                </div>
                <div className="truncate text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  {permStatus === 'granted'
                    ? 'Pasang aplikasi ke Home Screen agar bebas filter browser'
                    : permStatus === 'denied'
                      ? 'Diblokir di browser - ubah di pengaturan situs'
                      : 'Izinkan untuk pengingat tenggat H-1 & H-2 jam'}
                </div>
              </div>
            </div>

            {permStatus !== 'granted' && (
              <button
                type="button"
                onClick={requestDevicePushPermission}
                className="t-btn t-btn-primary t-btn-sm shrink-0 !h-7.5 !px-3 !text-[12px]"
              >
                Aktifkan
              </button>
            )}
          </div>

          <div
            className="divide-y rounded-xl border px-3.5"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-canvas)' }}
          >
            {[
              {
                key: 'h24' as const,
                title: 'Pengingat H-1 (Besok deadline)',
                desc: 'Notifikasi sehari sebelum batas kumpul.'
              },
              {
                key: 'h2' as const,
                title: 'Pengingat mendesak 2 jam',
                desc: 'Khusus tugas yang belum diserahkan.'
              },
              {
                key: 'morning' as const,
                title: 'Rekap pagi kuliah',
                desc: 'Ringkasan kelas & tenggat hari ini.'
              },
              {
                key: 'sound' as const,
                title: 'Nada pengingat lembut',
                desc: 'Bunyi bel halus saat tugas selesai.'
              }
            ].map((row) => {
              const checked = notifPrefs[row.key];
              return (
                <div
                  key={row.key}
                  className="flex items-center justify-between gap-3 py-2.5"
                  style={{ borderColor: 'var(--rule)' }}
                >
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium">{row.title}</div>
                    <div className="text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
                      {row.desc}
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() => onUpdateNotifPrefs({ [row.key]: !checked })}
                    className="relative h-5.5 w-10 shrink-0 rounded-full transition-colors duration-150"
                    style={{
                      backgroundColor: checked ? 'var(--accent)' : 'var(--control)'
                    }}
                  >
                    <span
                      className="absolute top-0.5 left-0.5 h-4.5 w-4.5 rounded-full bg-white transition-transform duration-150 ease-[var(--ease-out)]"
                      style={{
                        transform: checked ? 'translateX(18px)' : 'translateX(0)'
                      }}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 pt-0.5">
            <button type="button" onClick={onTestPush} className="t-btn t-btn-accent t-btn-sm w-full">
              <Bell className="h-3.5 w-3.5" />
              <span>Uji Pengingat Tenggat</span>
            </button>

            {onNavigateLanding && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigateLanding();
                }}
                className="t-btn t-btn-secondary t-btn-sm w-full lg:hidden"
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Buka Halaman Info &amp; Panduan Web</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3 text-center">
          <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
            Unduh salinan data ruang kerjamu dalam format JSON atau mulai dari ruang kerja bersih.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button type="button" onClick={handleExport} className="t-btn t-btn-secondary t-btn-sm">
              <Download className="h-3.5 w-3.5" />
              <span>Unduh (.json)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="t-btn t-btn-secondary t-btn-sm"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Pulihkan (.json)</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div
            className="space-y-2.5 rounded-xl border p-3.5 text-left"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-canvas)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[12.5px] font-semibold">Mulai dari Ruang Kerja Kosong</div>
                <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  Bersihkan seluruh tugas, jadwal, catatan, &amp; patungan.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClearEmpty();
                  toast.success('Ruang kerja dikosongkan', { id: 'kala-clear-empty' });
                  onClose();
                }}
                className="inline-flex h-7.5 shrink-0 items-center gap-1 rounded-full border px-3 text-[11.5px] font-medium transition-colors hover:bg-[var(--urgent-soft)] active:scale-95"
                style={{ color: 'var(--urgent)', borderColor: 'var(--border)' }}
              >
                <Eraser className="h-3 w-3" />
                <span>Kosongkan</span>
              </button>
            </div>

            <div className="border-t pt-2.5" style={{ borderColor: 'var(--rule)' }}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[12.5px] font-semibold">Isi Data Contoh Semester 1</div>
                  <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    Muat contoh tugas &amp; jadwal untuk simulasi.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onResetSeed();
                    onClose();
                  }}
                  className="t-btn t-btn-secondary t-btn-sm shrink-0 !h-7.5 !px-3 !text-[11.5px]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Muat Contoh</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ResponsiveSheet>
  );
}
