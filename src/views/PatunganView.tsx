import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  Check,
  Coins,
  Copy,
  CreditCard,
  MessageSquareShare,
  Pencil,
  Plus,
  Trash2
} from 'lucide-react';
import { toast } from 'sonner';
import { CharacterAvatar } from '../components/CharacterAvatar';
import { ResponsiveSheet } from '../components/ResponsiveSheet';
import { SegmentedControl } from '../components/SegmentedControl';
import { buildWhatsAppRecap, formatRp, getMemberPaidAmount } from '../lib/format';
import type { PatunganItem, PatunganMember } from '../types';

interface PatunganViewProps {
  patungan: PatunganItem[];
  resolvedTheme: 'light' | 'dark';
  metrics: {
    unpaidTotal: number;
    unpaidPeople: number;
    grandPatunganTotal: number;
    collectedTotal: number;
  };
  externalOpenNew?: boolean;
  onConsumeExternalOpen?: () => void;
  onAddPatungan: (payload: Omit<PatunganItem, 'id' | 'createdAt'>) => void;
  onUpdatePatungan: (patunganId: string, patch: Partial<Omit<PatunganItem, 'id'>>) => void;
  onToggleMemberPaid: (patunganId: string, memberId: string) => void;
  onUpdateMemberPayment: (
    patunganId: string,
    memberId: string,
    paidAmount: number,
    share?: number
  ) => void;
  onDeletePatungan: (id: string) => void;
}

export function PatunganView({
  patungan,
  metrics,
  externalOpenNew,
  onConsumeExternalOpen,
  onAddPatungan,
  onUpdatePatungan,
  onToggleMemberPaid,
  onUpdateMemberPayment,
  onDeletePatungan
}: PatunganViewProps) {
  const reduceMotion = useReducedMotion();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatunganId, setEditingPatunganId] = useState<string | null>(null);

  // Inline member installment / edit drawer key (`${patunganId}:${memberId}`)
  const [activeMemberKey, setActiveMemberKey] = useState<string | null>(null);
  const [draftPaidInput, setDraftPaidInput] = useState<string>('0');
  const [draftShareInput, setDraftShareInput] = useState<string>('0');

  // Create / Edit Modal Form State
  const [title, setTitle] = useState('');
  const [holder, setHolder] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [splitMode, setSplitMode] = useState<'equal' | 'custom'>('equal');
  const [totalAmount, setTotalAmount] = useState('60000');
  const [membersRaw, setMembersRaw] = useState('Adi, Bima, Citra, Dimas');
  const [customShares, setCustomShares] = useState<Record<string, number>>({});
  const [formError, setFormError] = useState('');
  const [shakeTick, setShakeTick] = useState(0);

  useEffect(() => {
    if (externalOpenNew) {
      openCreateModal();
      onConsumeExternalOpen?.();
    }
  }, [externalOpenNew, onConsumeExternalOpen]);

  const openCreateModal = () => {
    setEditingPatunganId(null);
    setTitle('');
    setHolder('');
    setPaymentMethod('');
    setSplitMode('equal');
    setTotalAmount('60000');
    setMembersRaw('Adi, Bima, Citra, Dimas');
    setCustomShares({});
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (item: PatunganItem) => {
    setEditingPatunganId(item.id);
    setFormError('');
    setTitle(item.title);
    setHolder(item.holder);
    setPaymentMethod(item.paymentMethod || '');
    setSplitMode(item.splitMode);
    const sum = item.members.reduce((s, m) => s + m.share, 0);
    setTotalAmount(String(sum));
    setMembersRaw(item.members.map((m) => m.name).join(', '));
    const shareMap: Record<string, number> = {};
    item.members.forEach((m) => {
      shareMap[m.name] = m.share;
    });
    setCustomShares(shareMap);
    setModalOpen(true);
  };

  const openMemberEditor = (patunganId: string, m: PatunganMember) => {
    const key = `${patunganId}:${m.id}`;
    if (activeMemberKey === key) {
      setActiveMemberKey(null);
      return;
    }
    setActiveMemberKey(key);
    setDraftPaidInput(String(getMemberPaidAmount(m)));
    setDraftShareInput(String(m.share));
  };

  const parsedNames = membersRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const numericTotal = Number(totalAmount) || 0;
  const equalPerPerson =
    parsedNames.length > 0 && numericTotal > 0 ? Math.round(numericTotal / parsedNames.length) : 0;

  const handleSavePatungan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Isi keperluan patungan terlebih dahulu.');
      setShakeTick((t) => t + 1);
      return;
    }
    if (!holder.trim()) {
      setFormError('Isi nama bendahara atau penerima transfer.');
      setShakeTick((t) => t + 1);
      return;
    }
    if (parsedNames.length === 0) {
      setFormError('Masukkan minimal 1 nama anggota patungan.');
      setShakeTick((t) => t + 1);
      return;
    }

    const existingItem = editingPatunganId
      ? patungan.find((p) => p.id === editingPatunganId)
      : undefined;

    const members: PatunganMember[] = parsedNames.map((name, idx) => {
      const prevMember = existingItem?.members.find(
        (m) => m.name.toLowerCase() === name.toLowerCase()
      );
      const nextShare =
        splitMode === 'equal'
          ? equalPerPerson
          : Math.max(0, Number(customShares[name] ?? prevMember?.share ?? equalPerPerson));

      const prevPaid = prevMember
        ? Math.min(nextShare, getMemberPaidAmount(prevMember))
        : idx === 0
          ? nextShare
          : 0;

      return {
        id: prevMember?.id || `pm_${Date.now()}_${idx}`,
        name,
        share: nextShare,
        paidAmount: prevPaid,
        paid: prevPaid >= nextShare && nextShare > 0
      };
    });

    const sumCheck = members.reduce((s, m) => s + m.share, 0);
    if (sumCheck <= 0) {
      toast.error('Masukkan nominal biaya yang valid');
      return;
    }

    if (editingPatunganId) {
      onUpdatePatungan(editingPatunganId, {
        title: title.trim(),
        holder: holder.trim() || parsedNames[0],
        paymentMethod: paymentMethod.trim() || 'Transfer / QRIS',
        splitMode,
        members
      });
    } else {
      onAddPatungan({
        title: title.trim(),
        holder: holder.trim() || parsedNames[0],
        paymentMethod: paymentMethod.trim() || 'Transfer / QRIS',
        splitMode,
        members
      });
    }

    setModalOpen(false);
  };

  const copyRecap = (item: PatunganItem) => {
    const text = buildWhatsAppRecap(item);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        toast.success('Rekap WhatsApp disalin', {
          description: 'Termasuk rincian anggota yang mencicil & sisa tagihan.'
        });
      });
    } else {
      toast.success('Rekap siap disalin');
    }
  };

  const copyAccount = (paymentInfo: string) => {
    navigator.clipboard?.writeText(paymentInfo).then(() => {
      toast.success('Info rekening / e-wallet disalin', { description: paymentInfo });
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="hidden text-[22px] font-semibold tracking-[-0.02em] lg:block">Patungan</h1>
          <span className="t-pill t-pill-accent num">
            Terkumpul {formatRp(metrics.collectedTotal)}
          </span>
          {metrics.unpaidTotal > 0 && (
            <span className="t-pill t-pill-warn num">
              Kurang {formatRp(metrics.unpaidTotal)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="t-btn t-btn-primary t-btn-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Patungan baru</span>
        </button>
      </header>

      {patungan.length === 0 ? (
        <div className="t-sheet px-6 py-12 text-center">
          <div className="text-[14.5px] font-medium">Belum ada catatan patungan kelompok</div>
          <p className="mt-1 text-[13px]" style={{ color: 'var(--ink-muted)' }}>
            Buat patungan untuk fotokopi modul, jilid laporan, atau konsumsi kerja kelompok.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {patungan.map((p) => {
            const total = p.members.reduce((sum, m) => sum + m.share, 0);
            const collected = p.members.reduce((sum, m) => sum + getMemberPaidAmount(m), 0);
            const remaining = Math.max(0, total - collected);
            const pct = total > 0 ? Math.round((collected / total) * 100) : 0;

            return (
              <article key={p.id} className="t-sheet flex flex-col overflow-hidden">
                {/* Card Top Summary */}
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-[16px] font-semibold tracking-[-0.01em]">
                        {p.title}
                      </h2>
                      <div
                        className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px]"
                        style={{ color: 'var(--ink-muted)' }}
                      >
                        <span>Bendahara: <strong className="font-medium" style={{ color: 'var(--ink)' }}>{p.holder}</strong></span>
                        <span>·</span>
                        <span>{p.createdAt}</span>
                      </div>
                    </div>

                    <span className={`t-pill num shrink-0 ${remaining === 0 ? 't-pill-ok' : 't-pill-warn'}`}>
                      {remaining === 0 ? 'Lunas semua' : `Sisa ${formatRp(remaining)}`}
                    </span>
                  </div>

                  {p.paymentMethod && (
                    <button
                      type="button"
                      onClick={() => copyAccount(p.paymentMethod)}
                      className="hover-border mt-3 inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-[12px] transition-colors"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border)',
                        color: 'var(--ink-muted)'
                      }}
                      title="Klik untuk salin nomor tujuan transfer"
                    >
                      <CreditCard className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                      <span>{p.paymentMethod}</span>
                      <Copy className="h-3 w-3 opacity-70" />
                    </button>
                  )}

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
                      <span className="num font-medium">
                        {formatRp(collected)} / {formatRp(total)}
                      </span>
                      <span className="num" style={{ color: 'var(--ink-muted)' }}>
                        {pct}%
                      </span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--border)' }}
                    >
                      <div
                        className="h-full w-full origin-left rounded-full transition-transform duration-250 ease-out"
                        style={{ transform: `scaleX(${pct / 100})`, backgroundColor: 'var(--accent)' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Member Rows with Partial/Installment Payment Editor */}
                <div
                  className="divide-y border-t border-b"
                  style={{ borderColor: 'var(--rule)' }}
                >
                  {p.members.map((m) => {
                    const paidAmt = getMemberPaidAmount(m);
                    const rem = Math.max(0, m.share - paidAmt);
                    const isFull = rem === 0 && m.share > 0;
                    const isPartial = paidAmt > 0 && rem > 0;
                    const memberKey = `${p.id}:${m.id}`;
                    const editorOpen = activeMemberKey === memberKey;
                    const halfAmount = Math.round(m.share / 2);

                    return (
                      <div key={m.id} style={{ borderColor: 'var(--rule)' }}>
                        <div className="hover-row flex items-center justify-between gap-2 px-4 py-2.5 transition-colors sm:px-5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <CharacterAvatar
                              name={m.name}
                              size={30}
                              className="shrink-0 ring-1 ring-[var(--border)]"
                            />
                            <div className="min-w-0">
                              <div className="truncate text-[13.5px] font-medium">{m.name}</div>
                              {isPartial ? (
                                <div className="num truncate text-[11px] sm:text-[11.5px]" style={{ color: 'var(--warn)' }}>
                                  Bayar {formatRp(paidAmt)} · sisa {formatRp(rem)}
                                </div>
                              ) : (
                                <div className="num truncate text-[11px] sm:text-[11.5px]" style={{ color: 'var(--ink-muted)' }}>
                                  {formatRp(m.share)}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openMemberEditor(p.id, m)}
                              title="Cicil setengah atau ubah nominal pembayaran"
                              className="hover-border inline-flex h-6.5 items-center gap-1 rounded-md border px-2 text-[11px] font-medium transition-colors sm:text-[11.5px]"
                              style={{
                                backgroundColor: editorOpen ? 'var(--accent-soft)' : 'var(--bg-surface)',
                                borderColor: editorOpen ? 'var(--accent)' : 'var(--border)',
                                color: editorOpen ? 'var(--accent-ink)' : 'var(--ink-muted)'
                              }}
                            >
                              <Coins className="h-3 w-3" />
                              <span>Cicil</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onToggleMemberPaid(p.id, m.id)}
                              className={`t-pill cursor-pointer transition-transform active:scale-95 ${
                                isFull
                                  ? 't-pill-ok'
                                  : isPartial
                                    ? 't-pill-warn'
                                    : 't-pill-neutral'
                              }`}
                            >
                              {isFull && <Check className="h-3 w-3" />}
                              <span>
                                {isFull
                                  ? 'Lunas'
                                  : isPartial
                                    ? `${Math.round((paidAmt / m.share) * 100)}%`
                                    : 'Lunasi'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* Expandable Partial / Installment Payment Drawer */}
                        <AnimatePresence initial={false}>
                          {editorOpen && (
                            <motion.div
                              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
                              className="overflow-hidden"
                            >
                              <div
                                className="space-y-2.5 border-t px-5 py-3"
                                style={{
                                  backgroundColor: 'var(--bg-canvas)',
                                  borderColor: 'var(--rule)'
                                }}
                              >
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="mr-1 text-[11.5px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                                    Pilih cepat:
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDraftPaidInput(String(halfAmount));
                                      onUpdateMemberPayment(p.id, m.id, halfAmount, m.share);
                                    }}
                                    className="t-pill t-pill-accent num cursor-pointer transition-transform active:scale-95"
                                  >
                                    Bayar 1/2 ({formatRp(halfAmount)})
                                  </button>
                                  {paidAmt > 0 && paidAmt < m.share && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextVal = Math.min(m.share, paidAmt + 5000);
                                        setDraftPaidInput(String(nextVal));
                                        onUpdateMemberPayment(p.id, m.id, nextVal, m.share);
                                      }}
                                      className="t-pill t-pill-neutral num cursor-pointer transition-transform active:scale-95"
                                    >
                                      +Rp5.000
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDraftPaidInput(String(m.share));
                                      onUpdateMemberPayment(p.id, m.id, m.share, m.share);
                                      setActiveMemberKey(null);
                                    }}
                                    className="t-pill t-pill-ok num cursor-pointer transition-transform active:scale-95"
                                  >
                                    Lunasi ({formatRp(m.share)})
                                  </button>
                                  {paidAmt > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setDraftPaidInput('0');
                                        onUpdateMemberPayment(p.id, m.id, 0, m.share);
                                      }}
                                      className="t-pill t-pill-neutral cursor-pointer"
                                    >
                                      Reset 0
                                    </button>
                                  )}
                                </div>

                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-end">
                                  <div className="sm:col-span-5">
                                    <label
                                      htmlFor={`paid-${memberKey}`}
                                      className="mb-1 block text-[11.5px] font-medium"
                                      style={{ color: 'var(--ink-muted)' }}
                                    >
                                      Sudah dibayar (Rp)
                                    </label>
                                    <input
                                      id={`paid-${memberKey}`}
                                      type="number"
                                      inputMode="numeric"
                                      min={0}
                                      step={500}
                                      value={draftPaidInput}
                                      onChange={(e) => setDraftPaidInput(e.target.value)}
                                      className="t-input num !h-8.5 w-full !text-[13px]"
                                    />
                                  </div>

                                  <div className="sm:col-span-4">
                                    <label
                                      htmlFor={`share-${memberKey}`}
                                      className="mb-1 block text-[11.5px] font-medium"
                                      style={{ color: 'var(--ink-muted)' }}
                                    >
                                      Target iuran (Rp)
                                    </label>
                                    <input
                                      id={`share-${memberKey}`}
                                      type="number"
                                      inputMode="numeric"
                                      min={500}
                                      step={500}
                                      value={draftShareInput}
                                      onChange={(e) => setDraftShareInput(e.target.value)}
                                      className="t-input num !h-8.5 w-full !text-[13px]"
                                    />
                                  </div>

                                  <div className="flex gap-1.5 sm:col-span-3">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onUpdateMemberPayment(
                                          p.id,
                                          m.id,
                                          Number(draftPaidInput) || 0,
                                          Number(draftShareInput) || m.share
                                        );
                                        setActiveMemberKey(null);
                                      }}
                                      className="t-btn t-btn-primary t-btn-sm !h-8.5 w-full"
                                    >
                                      Simpan
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>

                {/* Card Footer Actions */}
                <div
                  className="mt-auto flex flex-wrap items-center justify-between gap-2 px-5 py-3"
                  style={{ backgroundColor: 'var(--bg-canvas)' }}
                >
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyRecap(p)}
                      className="t-btn t-btn-secondary t-btn-sm"
                    >
                      <MessageSquareShare className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                      <span>Salin rekap WA</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="t-btn t-btn-secondary t-btn-sm"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeletePatungan(p.id)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-medium transition-colors hover:bg-[var(--urgent-soft)] active:scale-95"
                    style={{ color: 'var(--urgent)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Patungan Modal */}
      <ResponsiveSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingPatunganId ? 'Edit Patungan Kelompok' : 'Buat Patungan Kelompok Baru'}
        subtitle="Hitung rata per orang atau atur nominal berbeda tiap anggota."
        desktopVariant="modal"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="t-btn t-btn-secondary t-btn-sm"
            >
              Batal
            </button>
            <button type="submit" form="patungan-create-form" className="t-btn t-btn-primary t-btn-sm">
              {editingPatunganId ? 'Simpan perubahan' : 'Simpan patungan'}
            </button>
          </div>
        }
      >
        <motion.form
          key={`pat-form-${shakeTick}`}
          id="patungan-create-form"
          noValidate
          onSubmit={handleSavePatungan}
          animate={shakeTick > 0 && !reduceMotion ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
          transition={{ duration: 0.25 }}
          className="space-y-3.5"
        >
          <AnimatePresence initial={false}>
            {formError && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -3 }}
                transition={{ duration: 0.14 }}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-[12px] font-medium"
                style={{ backgroundColor: 'var(--urgent-soft)', color: 'var(--urgent)' }}
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                <span>{formError}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label htmlFor="pat-title" className="mb-1 block text-[12.5px] font-medium">
              Keperluan patungan
            </label>
            <input
              id="pat-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Contoh: Cetak & Jilid Laporan Praktikum Fisika"
              className={`t-input w-full ${formError && !title.trim() ? 't-input-error' : ''}`}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pat-holder" className="mb-1 block text-[12.5px] font-medium">
                Bendahara / Penerima
              </label>
              <input
                id="pat-holder"
                type="text"
                value={holder}
                onChange={(e) => {
                  setHolder(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Nama penerima transfer"
                className={`t-input w-full ${formError && !holder.trim() ? 't-input-error' : ''}`}
              />
            </div>

            <div>
              <label htmlFor="pat-pay" className="mb-1 block text-[12.5px] font-medium">
                Rekening / E-Wallet
              </label>
              <input
                id="pat-pay"
                type="text"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                placeholder="BCA 714088... / GoPay 0812..."
                className="t-input w-full"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[12.5px] font-medium">Cara pembagian biaya</span>
            <SegmentedControl
              id="patungan-split-mode"
              ariaLabel="Cara bagi biaya"
              fullWidth
              value={splitMode}
              onChange={setSplitMode}
              options={[
                { value: 'equal', label: 'Bagi Rata' },
                { value: 'custom', label: 'Nominal Berbeda' }
              ]}
            />
          </div>

          {splitMode === 'equal' && (
            <div>
              <label htmlFor="pat-total" className="mb-1 block text-[12.5px] font-medium">
                Total seluruh biaya (Rp)
              </label>
              <input
                id="pat-total"
                type="number"
                inputMode="numeric"
                min={500}
                step={500}
                value={totalAmount}
                onChange={(e) => {
                  setTotalAmount(e.target.value);
                  if (formError) setFormError('');
                }}
                className="t-input num w-full"
              />
            </div>
          )}

          <div>
            <label htmlFor="pat-members" className="mb-1 block text-[12.5px] font-medium">
              Daftar nama anggota (pisahkan dengan koma)
            </label>
            <input
              id="pat-members"
              type="text"
              value={membersRaw}
              onChange={(e) => {
                setMembersRaw(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Adi, Bima, Citra, Dimas"
              className={`t-input w-full ${formError && parsedNames.length === 0 ? 't-input-error' : ''}`}
            />
          </div>

          {splitMode === 'equal' ? (
            <div
              className="rounded-xl border px-3.5 py-2.5 text-[12.5px]"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border)',
                color: 'var(--ink-muted)'
              }}
            >
              {parsedNames.length > 0 && numericTotal > 0 ? (
                <span>
                  <strong className="num font-semibold" style={{ color: 'var(--ink)' }}>
                    {parsedNames.length} orang
                  </strong>{' '}
                  · Target per orang{' '}
                  <strong className="num font-semibold" style={{ color: 'var(--accent-ink)' }}>
                    {formatRp(equalPerPerson)}
                  </strong>{' '}
                  (bisa dicicil per anggota setelah disimpan).
                </span>
              ) : (
                <span>Masukkan total biaya dan nama anggota untuk menghitung otomatis.</span>
              )}
            </div>
          ) : (
            <div
              className="space-y-2 rounded-xl border p-3.5"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
            >
              <div className="text-[12px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                Atur nominal target per anggota (Rp)
              </div>
              {parsedNames.map((name) => (
                <div key={name} className="flex items-center justify-between gap-3">
                  <span className="text-[13.5px] font-medium">{name}</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    aria-label={`Nominal iuran untuk ${name}`}
                    min={0}
                    step={500}
                    value={customShares[name] ?? equalPerPerson}
                    onChange={(e) =>
                      setCustomShares((prev) => ({
                        ...prev,
                        [name]: Number(e.target.value) || 0
                      }))
                    }
                    className="t-input num !h-8 w-36 text-right !text-[13px]"
                  />
                </div>
              ))}
            </div>
          )}
        </motion.form>
      </ResponsiveSheet>
    </div>
  );
}
