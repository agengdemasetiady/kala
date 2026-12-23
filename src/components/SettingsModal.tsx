import { useRef, useState } from 'react';
import { Bell, Download, RotateCcw, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { ResponsiveSheet } from './ResponsiveSheet';
import { SegmentedControl } from './SegmentedControl';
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
}

export function SettingsModal({
  open,
  onClose,
  notifPrefs,
  onUpdateNotifPrefs,
  onTestPush,
  fullState,
  onImportJson,
  onResetSeed
}: SettingsModalProps) {
  const [tab, setTab] = useState<'notif' | 'data'>('notif');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const requestBrowserPermission = async () => {
    if (!('Notification' in window)) {
      toast.error('Browser ini belum mendukung Web Notification API');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      toast.success('Izin notifikasi browser aktif');
    } else {
      toast('Izin notifikasi belum diberikan', {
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
    toast.success('File cadangan JSON berhasil diunduh');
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
      subtitle="Atur pengingat tenggat otomatis dan pencadangan data lokal."
      desktopVariant="modal"
      modalSize="sm"
      centeredHeader
    >
      <div className="mb-3.5 flex justify-center">
        <SegmentedControl
          id="settings-tabs"
          ariaLabel="Kategori pengaturan"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'notif', label: 'Pengingat' },
            { value: 'data', label: 'Cadangan Data' }
          ]}
        />
      </div>

      {tab === 'notif' ? (
        <div className="space-y-3.5">
          <div
            className="divide-y rounded-xl border px-3.5"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-canvas)' }}
          >
            {[
              {
                key: 'h24' as const,
                title: 'Pengingat H-1 (24 jam)',
                desc: 'Sehari sebelum batas pengumpulan.'
              },
              {
                key: 'h2' as const,
                title: 'Pengingat mendesak 2 jam',
                desc: 'Khusus tugas yang belum diserahkan.'
              },
              {
                key: 'morning' as const,
                title: 'Rekap pagi pukul 07:00',
                desc: 'Ringkasan jadwal kuliah hari ini.'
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

          <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={requestBrowserPermission}
              className="t-btn t-btn-secondary t-btn-sm"
            >
              Izin Browser
            </button>
            <button type="button" onClick={onTestPush} className="t-btn t-btn-accent t-btn-sm">
              <Bell className="h-3.5 w-3.5" />
              <span>Kirim Uji Notifikasi</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5 text-center">
          <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
            Seluruh tugas, mata kuliah, catatan, dan patungan tersimpan instan di browser perangkatmu.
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
            className="rounded-xl border p-3.5"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg-canvas)' }}
          >
            <div className="text-[13px] font-medium">Reset ke data contoh Semester 1</div>
            <p className="mt-0.5 text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
              Kembalikan tugas, catatan, dan patungan demo awal.
            </p>
            <button
              type="button"
              onClick={onResetSeed}
              className="mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors hover:bg-[var(--urgent-soft)] active:scale-95"
              style={{ color: 'var(--urgent)', borderColor: 'var(--border)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Data Contoh</span>
            </button>
          </div>
        </div>
      )}
    </ResponsiveSheet>
  );
}
