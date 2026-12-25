import { useEffect, useMemo, useState } from 'react';
import { createAvatar } from '@dicebear/core';
import {
  Check,
  Circle,
  Download,
  FlipHorizontal2,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Square
} from 'lucide-react';
import { toast } from 'sonner';
import { ResponsiveSheet } from './ResponsiveSheet';
import {
  BACKGROUND_PRESETS,
  buildDiceBearOptions,
  DEFAULT_DICEBEAR_CONFIG,
  DICEBEAR_STYLES,
  downloadAvatarPng,
  downloadAvatarSvg,
  formatOptionLabel,
  getDynamicSchemaFields,
  randomizeDiceBearConfig,
  type DynamicAttributeField
} from '../lib/dicebear';
import type { AvatarShape, DiceBearAvatarConfig, DiceBearStyleId } from '../types';

/**
 * Memoized Real-Time Client-Side DiceBear Avatar Renderer
 * Uses `createAvatar(style, options).toDataUri()` wrapped strictly in `useMemo`.
 */
export function DiceBearAvatar({
  config,
  size = 44,
  alt = 'Avatar pengguna',
  className = ''
}: {
  config: DiceBearAvatarConfig;
  size?: number;
  alt?: string;
  className?: string;
}) {
  const dataUri = useMemo(() => {
    const styleObj =
      DICEBEAR_STYLES[config.style]?.collection || DICEBEAR_STYLES.adventurer.collection;
    const options = buildDiceBearOptions(config);
    return createAvatar(styleObj, options).toDataUri();
  }, [config]);

  const radiusClass = config.shape === 'square' ? 'rounded-[24%]' : 'rounded-full';

  return (
    <img
      src={dataUri}
      alt={alt}
      width={size}
      height={size}
      style={{ width: size, height: size, minWidth: size, minHeight: size }}
      className={`block aspect-square shrink-0 object-cover select-none ${radiusClass} ${className}`}
    />
  );
}

export interface UserProfileCardProps {
  name: string;
  role: string;
  avatarConfig?: DiceBearAvatarConfig;
  onSaveProfile?: (next: {
    name: string;
    role: string;
    avatarConfig: DiceBearAvatarConfig;
  }) => void;
  onOpenCustomizer?: () => void;
  compact?: boolean;
}

/**
 * Clean, Minimalist Profile Card (`rounded-xl`) + Real-Time Visual DiceBear Customizer Modal
 */
export function UserProfileCard({
  name,
  role,
  avatarConfig = DEFAULT_DICEBEAR_CONFIG,
  onSaveProfile,
  onOpenCustomizer,
  compact = false
}: UserProfileCardProps) {
  const [internalOpen, setInternalOpen] = useState(false);

  const handleOpen = () => {
    if (onOpenCustomizer) {
      onOpenCustomizer();
    } else {
      setInternalOpen(true);
    }
  };

  return (
    <>
      <div
        className={`flex items-center justify-between gap-3 rounded-xl border transition-colors ${
          compact ? 'px-2.5 py-2' : 'px-3.5 py-2.5'
        }`}
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border)'
        }}
      >
        <button
          type="button"
          onClick={handleOpen}
          className="group flex min-w-0 flex-1 items-center gap-3 text-left"
          title="Klik untuk kustomisasi avatar DiceBear"
        >
          <DiceBearAvatar
            config={avatarConfig}
            size={compact ? 38 : 42}
            alt={name}
            className="ring-1 ring-[var(--border)] transition-transform duration-150 group-hover:scale-105"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] leading-snug font-semibold tracking-[-0.01em]">
              {name}
            </div>
            <div
              className="truncate text-[12px] leading-snug"
              style={{ color: 'var(--ink-muted)' }}
            >
              {role}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleOpen}
          aria-label="Kustomisasi profil dan avatar"
          title="Kustomisasi Avatar"
          className="hover-border inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border transition-[border-color,background-color,transform] duration-150 active:scale-95"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border)',
            color: 'var(--ink)'
          }}
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>

      {!onOpenCustomizer && (
        <DiceBearCustomizerModal
          open={internalOpen}
          onClose={() => setInternalOpen(false)}
          initialName={name}
          initialRole={role}
          initialConfig={avatarConfig}
          onSave={(payload) => {
            onSaveProfile?.(payload);
            setInternalOpen(false);
          }}
        />
      )}
    </>
  );
}

/**
 * Visual Attribute Option Tile:
 * Renders the user's ACTUAL live character with a single candidate attribute (`mouth`, `eyes`, `hair`, `glasses`, etc.)
 * applied, so users see real visual character previews instead of plain text lists!
 */
function VisualAttributeOptionTile({
  baseConfig,
  fieldKey,
  optionValue,
  selected,
  label,
  onSelect
}: {
  baseConfig: DiceBearAvatarConfig;
  fieldKey: string;
  optionValue: string;
  selected: boolean;
  label: string;
  onSelect: () => void;
}) {
  const candidateConfig = useMemo<DiceBearAvatarConfig>(() => {
    const nextOverrides = { ...baseConfig.overrides };
    if (!optionValue) {
      delete nextOverrides[fieldKey];
    } else {
      nextOverrides[fieldKey] = optionValue;
    }
    return {
      ...baseConfig,
      overrides: nextOverrides
    };
  }, [baseConfig, fieldKey, optionValue]);

  return (
    <button
      type="button"
      onClick={onSelect}
      className="hover-border relative flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center transition-[border-color,background-color,transform] duration-150 active:scale-[0.97]"
      style={{
        backgroundColor: selected ? 'var(--accent-soft)' : 'var(--bg-surface)',
        borderColor: selected ? 'var(--accent)' : 'var(--border)',
        boxShadow: selected ? '0 0 0 1px var(--accent)' : undefined
      }}
    >
      {selected && (
        <span
          className="absolute top-1.5 right-1.5 inline-flex h-4.5 w-4.5 items-center justify-center rounded-full text-white"
          style={{ backgroundColor: 'var(--accent)' }}
        >
          <Check className="h-2.5 w-2.5" />
        </span>
      )}

      <DiceBearAvatar config={candidateConfig} size={58} alt={label} />

      <span
        className="w-full truncate text-[11px] font-medium"
        style={{ color: selected ? 'var(--accent-ink)' : 'var(--ink-muted)' }}
      >
        {label}
      </span>
    </button>
  );
}

interface DiceBearCustomizerModalProps {
  open: boolean;
  onClose: () => void;
  initialName: string;
  initialRole: string;
  initialConfig: DiceBearAvatarConfig;
  onSave: (payload: {
    name: string;
    role: string;
    avatarConfig: DiceBearAvatarConfig;
  }) => void;
}

export function DiceBearCustomizerModal({
  open,
  onClose,
  initialName,
  initialRole,
  initialConfig,
  onSave
}: DiceBearCustomizerModalProps) {
  const [draftName, setDraftName] = useState(initialName);
  const [draftRole, setDraftRole] = useState(initialRole);
  const [draft, setDraft] = useState<DiceBearAvatarConfig>(initialConfig);
  const [activeCategoryKey, setActiveCategoryKey] = useState<string>('style');

  useEffect(() => {
    if (!open) return;
    setDraftName(initialName);
    setDraftRole(initialRole);
    setDraft(initialConfig || DEFAULT_DICEBEAR_CONFIG);
  }, [open, initialName, initialRole, initialConfig]);

  const schemaFields = useMemo(() => getDynamicSchemaFields(draft.style), [draft.style]);

  // Separate enum visual part fields (Mulut, Mata, Rambut, Kacamata, Kumis, Pakaian) from color palettes
  const enumFields = useMemo(
    () => schemaFields.filter((f) => f.kind === 'enum'),
    [schemaFields]
  );
  const colorFields = useMemo(
    () => schemaFields.filter((f) => f.kind === 'color'),
    [schemaFields]
  );

  // Ensure active tab always points to a valid tab when switching styles
  useEffect(() => {
    if (activeCategoryKey === 'style' || activeCategoryKey === 'colors') return;
    if (!enumFields.some((f) => f.key === activeCategoryKey)) {
      // Default to mouth/lips or first visual part if previous key doesn't exist in new style
      const mouthField = enumFields.find((f) => f.key === 'mouth' || f.key === 'lips');
      setActiveCategoryKey(mouthField?.key || enumFields[0]?.key || 'style');
    }
  }, [enumFields, activeCategoryKey]);

  const activeEnumField: DynamicAttributeField | undefined = enumFields.find(
    (f) => f.key === activeCategoryKey
  );

  // Find paired color field for active visual category (e.g. hairColor inside hair/top tab, clothesColor inside clothing/body tab!)
  const pairedColorField = useMemo(() => {
    if (!activeEnumField) return undefined;
    if (activeEnumField.key === 'top' || activeEnumField.key === 'hair') {
      return colorFields.find((c) => c.key === 'hairColor');
    }
    if (activeEnumField.key === 'clothing' || activeEnumField.key === 'body') {
      return colorFields.find((c) => c.key === 'clothesColor' || c.key === 'clothingColor');
    }
    return undefined;
  }, [activeEnumField, colorFields]);

  const skinColorField = useMemo(
    () => colorFields.find((c) => c.key === 'skinColor'),
    [colorFields]
  );

  const stylePreviewConfigs = useMemo(() => {
    const ids: DiceBearStyleId[] = ['avataaars', 'adventurer', 'personas', 'notionists'];
    return ids.map((id) => ({
      id,
      meta: DICEBEAR_STYLES[id],
      previewConfig: {
        style: id,
        seed: draft.seed || 'Ravi Chen',
        shape: draft.shape,
        backgroundColor: draft.backgroundColor,
        flip: draft.flip,
        overrides: {}
      } satisfies DiceBearAvatarConfig
    }));
  }, [draft.seed, draft.shape, draft.backgroundColor, draft.flip]);

  const handleStyleChange = (nextStyle: DiceBearStyleId) => {
    setDraft((prev) => ({
      ...prev,
      style: nextStyle,
      overrides: {}
    }));
  };

  const setOverride = (key: string, val: string) => {
    setDraft((prev) => {
      const nextOverrides = { ...prev.overrides };
      if (!val) {
        delete nextOverrides[key];
      } else {
        nextOverrides[key] = val;
      }
      return { ...prev, overrides: nextOverrides };
    });
  };

  const handleRandomizeAll = () => {
    setDraft((prev) => randomizeDiceBearConfig(prev));
  };

  const handleResetOverrides = () => {
    setDraft((prev) => ({ ...prev, overrides: {} }));
  };

  const handleDownloadSvg = () => {
    const slug = (draftName || draft.seed || 'avatar').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadAvatarSvg(draft, slug);
    toast.success('File SVG berhasil diunduh');
  };

  const handleDownloadPng = async () => {
    try {
      const slug = (draftName || draft.seed || 'avatar').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await downloadAvatarPng(draft, slug, 512);
      toast.success('File PNG (512×512) berhasil diunduh');
    } catch {
      toast.error('Gagal mengekspor gambar PNG');
    }
  };

  const handleSave = () => {
    onSave({
      name: draftName.trim() || 'Ravi Chen',
      role: draftRole.trim() || 'Workspace admin',
      avatarConfig: draft
    });
    toast.success('Avatar & profil berhasil diperbarui');
  };

  // Category Tabs: Gaya & Latar + Every Physical Part (Rambut, Mata, Alis, Mulut, Kacamata, Kumis, Pakaian)
  const categoryTabs = [
    { key: 'style', label: 'Gaya & Latar' },
    ...enumFields.map((f) => ({ key: f.key, label: f.label }))
  ];

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Studio Karakter Interaktif"
      subtitle="Klik langsung gambar ekspresi mulut, mata, rambut, atau kacamata untuk melihat hasilnya."
      desktopVariant="modal"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="t-btn t-btn-secondary t-btn-sm"
              title="Unduh vektor SVG"
            >
              <Download className="h-3.5 w-3.5" />
              <span>SVG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="t-btn t-btn-secondary t-btn-sm"
              title="Unduh gambar PNG resolusi tinggi"
            >
              <Download className="h-3.5 w-3.5" />
              <span>PNG</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className="t-btn t-btn-secondary t-btn-sm">
              Batal
            </button>
            <button type="button" onClick={handleSave} className="t-btn t-btn-primary t-btn-sm">
              Simpan Perubahan
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* TOP HERO: LIVE LARGE PREVIEW + NAME / ROLE / RANDOMIZE */}
        <div
          className="flex flex-col items-center gap-4 rounded-2xl border p-4 sm:flex-row"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
        >
          <div className="flex flex-col items-center gap-2">
            <DiceBearAvatar
              config={draft}
              size={108}
              alt={draftName || 'Preview avatar'}
              className="ring-2 ring-[var(--border)] shadow-sm"
            />
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, flip: !p.flip }))}
                aria-label="Balik arah hadap karakter"
                className="t-btn t-btn-secondary t-btn-sm !h-7 !px-2 !text-[11.5px]"
              >
                <FlipHorizontal2 className="h-3 w-3" />
                <span>Balik</span>
              </button>
              <button
                type="button"
                onClick={handleRandomizeAll}
                className="t-btn t-btn-accent t-btn-sm !h-7 !px-2.5 !text-[11.5px]"
              >
                <Shuffle className="h-3 w-3" />
                <span>Acak</span>
              </button>
              <button
                type="button"
                onClick={handleResetOverrides}
                aria-label="Reset atribut ke bawaan seed"
                title="Reset atribut ke Seed"
                className="t-btn t-btn-ghost t-btn-sm !h-7 !px-2 !text-[11.5px]"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="w-full flex-1 space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="db-profile-name"
                  className="mb-1 block text-[11.5px] font-medium"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Nama Pengguna
                </label>
                <input
                  id="db-profile-name"
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Ravi Chen"
                  className="t-input !h-8.5 w-full !text-[13px] font-medium"
                />
              </div>

              <div>
                <label
                  htmlFor="db-profile-role"
                  className="mb-1 block text-[11.5px] font-medium"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  Role / Semester
                </label>
                <input
                  id="db-profile-role"
                  type="text"
                  value={draftRole}
                  onChange={(e) => setDraftRole(e.target.value)}
                  placeholder="Workspace admin"
                  className="t-input !h-8.5 w-full !text-[13px]"
                />
              </div>
            </div>

            {/* Skin Tone Quick Bar (always handy right under Name/Role when style supports skinColor!) */}
            {skinColorField && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-[11.5px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Warna Kulit:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {skinColorField.options.map((hex) => {
                    const selected =
                      (draft.overrides.skinColor || '').toLowerCase() === hex.toLowerCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Warna kulit #${hex}`}
                        onClick={() => setOverride('skinColor', hex)}
                        className="h-5.5 w-5.5 rounded-full border transition-transform active:scale-90"
                        style={{
                          backgroundColor: `#${hex}`,
                          borderColor: 'rgba(0,0,0,0.2)',
                          outline: selected ? '2px solid var(--accent)' : 'none',
                          outlineOffset: '2px'
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* CATEGORY PILL TABS (Gaya & Latar, Rambut, Ekspresi Mata, Alis, Ekspresi Mulut, Kacamata, Kumis, Pakaian) */}
        <div
          role="tablist"
          aria-label="Kategori bagian karakter"
          className="flex gap-1.5 overflow-x-auto pb-1"
        >
          {categoryTabs.map((tab) => {
            const active = activeCategoryKey === tab.key;
            const hasOverride = tab.key !== 'style' && Boolean(draft.overrides[tab.key]);
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategoryKey(tab.key)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--primary)' : 'var(--bg-surface)',
                  borderColor: active ? 'var(--primary)' : 'var(--border)',
                  color: active ? 'var(--primary-ink)' : 'var(--ink)'
                }}
              >
                <span>{tab.label}</span>
                {hasOverride && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: active ? 'var(--primary-ink)' : 'var(--accent)' }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* TAB 1: GAYA KARAKTER, SEED, WARNA & BENTUK BACKGROUND */}
        {activeCategoryKey === 'style' && (
          <div className="space-y-4">
            <div>
              <div className="mb-2 text-[12.5px] font-semibold">Pilih Gaya Karakter</div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {stylePreviewConfigs.map(({ id, meta, previewConfig }) => {
                  const active = draft.style === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleStyleChange(id)}
                      className="hover-border relative flex flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition-[border-color,background-color,transform] duration-150 active:scale-[0.98]"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                        borderColor: active ? 'var(--accent)' : 'var(--border)'
                      }}
                    >
                      {active && (
                        <span
                          className="absolute top-2 right-2 inline-flex h-4.5 w-4.5 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: 'var(--accent)' }}
                        >
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                      <DiceBearAvatar config={previewConfig} size={56} alt={meta.label} />
                      <span className="text-[12.5px] font-semibold">{meta.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background Color + Shape (Lingkaran / Kotak) */}
            <div
              className="flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
            >
              <div>
                <div className="mb-1.5 text-[12px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Warna Background
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {BACKGROUND_PRESETS.map((bg) => {
                    const selected = draft.backgroundColor.toLowerCase() === bg.hex.toLowerCase();
                    return (
                      <button
                        key={bg.hex}
                        type="button"
                        aria-label={`Background ${bg.label}`}
                        title={bg.label}
                        onClick={() => setDraft((prev) => ({ ...prev, backgroundColor: bg.hex }))}
                        className="h-6 w-6 rounded-full border transition-transform active:scale-90"
                        style={{
                          backgroundColor: `#${bg.hex}`,
                          borderColor: 'rgba(0,0,0,0.16)',
                          outline: selected ? '2px solid var(--accent)' : 'none',
                          outlineOffset: '2px'
                        }}
                      />
                    );
                  })}

                  <label
                    className="relative inline-flex h-6 w-6 cursor-pointer items-center justify-center overflow-hidden rounded-full border text-[10px] font-bold"
                    style={{ borderColor: 'var(--control)', backgroundColor: 'var(--bg-surface)' }}
                    title="Pilih warna bebas"
                  >
                    <span>+</span>
                    <input
                      type="color"
                      aria-label="Pilih warna background kustom"
                      value={`#${draft.backgroundColor.replace(/^#/, '').padEnd(6, 'e')}`}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          backgroundColor: e.target.value.replace(/^#/, '')
                        }))
                      }
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </label>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[12px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                  Bentuk Frame
                </div>
                <div
                  className="inline-flex rounded-xl border p-0.5"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border)' }}
                >
                  {(
                    [
                      { id: 'circle' as AvatarShape, label: 'Lingkaran', icon: <Circle className="h-3.5 w-3.5" /> },
                      { id: 'square' as AvatarShape, label: 'Kotak', icon: <Square className="h-3.5 w-3.5" /> }
                    ]
                  ).map((sh) => {
                    const active = draft.shape === sh.id;
                    return (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, shape: sh.id }))}
                        className="inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-1 text-[12px] font-medium transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--accent-soft)' : 'transparent',
                          color: active ? 'var(--accent-ink)' : 'var(--ink-muted)'
                        }}
                      >
                        {sh.icon}
                        <span>{sh.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Seed Input */}
            <div>
              <label
                htmlFor="db-seed-input"
                className="mb-1 block text-[12px] font-medium"
                style={{ color: 'var(--ink-muted)' }}
              >
                Seed Karakter (ketik teks apa pun untuk menghasilkan wajah dasar baru)
              </label>
              <input
                id="db-seed-input"
                type="text"
                value={draft.seed}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    seed: e.target.value,
                    overrides: {}
                  }))
                }
                placeholder="Contoh: Ravi Chen, Kampus2026..."
                className="t-input !h-9 w-full !text-[13px]"
              />
            </div>
          </div>
        )}

        {/* VISUAL CHARACTER PREVIEW TILES FOR ACTIVE PART (Mulut, Mata, Rambut, Alis, Kacamata, Kumis, Pakaian) */}
        {activeEnumField && (
          <div className="space-y-3">
            {/* Paired Color Picker (e.g. Warna Rambut inside Rambut tab, Warna Pakaian inside Pakaian tab) */}
            {pairedColorField && (
              <div
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border)' }}
              >
                <span className="text-[12px] font-medium">{pairedColorField.label}:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {pairedColorField.options.slice(0, 12).map((hex) => {
                    const selected =
                      (draft.overrides[pairedColorField.key] || '').toLowerCase() ===
                      hex.toLowerCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`${pairedColorField.label} #${hex}`}
                        onClick={() => setOverride(pairedColorField.key, hex)}
                        className="h-5.5 w-5.5 rounded-full border transition-transform active:scale-90"
                        style={{
                          backgroundColor: `#${hex}`,
                          borderColor: 'rgba(0,0,0,0.2)',
                          outline: selected ? '2px solid var(--accent)' : 'none',
                          outlineOffset: '2px'
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Visual Grid of Character Thumbnails with Each Candidate Option Applied */}
            <div className="grid max-h-[290px] grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
              {activeEnumField.allowNone && (
                <VisualAttributeOptionTile
                  baseConfig={draft}
                  fieldKey={activeEnumField.key}
                  optionValue="none"
                  selected={draft.overrides[activeEnumField.key] === 'none'}
                  label="Tidak pakai"
                  onSelect={() => setOverride(activeEnumField.key, 'none')}
                />
              )}

              {activeEnumField.options.map((opt) => (
                <VisualAttributeOptionTile
                  key={opt}
                  baseConfig={draft}
                  fieldKey={activeEnumField.key}
                  optionValue={opt}
                  selected={draft.overrides[activeEnumField.key] === opt}
                  label={formatOptionLabel(opt)}
                  onSelect={() => setOverride(activeEnumField.key, opt)}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </ResponsiveSheet>
  );
}
