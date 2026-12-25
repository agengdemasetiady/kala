import { createAvatar, type Style } from '@dicebear/core';
import { adventurer, avataaars, notionists, personas } from '@dicebear/collection';
import type { AvatarShape, DiceBearAvatarConfig, DiceBearStyleId } from '../types';

export const DICEBEAR_STYLES: Record<
  DiceBearStyleId,
  {
    label: string;
    desc: string;
    collection: Style<Record<string, unknown>>;
  }
> = {
  avataaars: {
    label: 'Avataaars',
    desc: 'Karakter kartun ekspresif lengkap (hijab, hoodie, kacamata)',
    collection: avataaars as unknown as Style<Record<string, unknown>>
  },
  adventurer: {
    label: 'Adventurer',
    desc: 'Ilustrasi karakter petualang modern kaya ekspresi',
    collection: adventurer as unknown as Style<Record<string, unknown>>
  },
  personas: {
    label: 'Personas',
    desc: 'Potret avatar editorial bersih & profesional',
    collection: personas as unknown as Style<Record<string, unknown>>
  },
  notionists: {
    label: 'Notionists',
    desc: 'Ilustrasi sketsa tinta bergaya Notion workspace',
    collection: notionists as unknown as Style<Record<string, unknown>>
  }
};

export const BACKGROUND_PRESETS: Array<{ hex: string; label: string }> = [
  { hex: 'e3f2ee', label: 'Mint Hangat' },
  { hex: 'eaf2e8', label: 'Sage Lembut' },
  { hex: 'e6eef8', label: 'Biru Langit' },
  { hex: 'f4ece1', label: 'Krem Pasir' },
  { hex: 'efe9f6', label: 'Lavender' },
  { hex: 'fde2e4', label: 'Rose Muda' },
  { hex: 'fef3c7', label: 'Kuning Mentari' },
  { hex: 'e5e7eb', label: 'Abu Netral' },
  { hex: '1f2937', label: 'Arang Gelap' }
];

export interface DynamicAttributeField {
  key: string;
  label: string;
  kind: 'enum' | 'color';
  options: string[];
  /** Optional probability key in DiceBear schema (e.g. glassesProbability) */
  probabilityKey?: string;
  allowNone?: boolean;
}

interface SchemaProperty {
  type?: string;
  items?: {
    enum?: string[];
  };
  default?: unknown;
}

/**
 * Curated human-friendly labels & ordering for each DiceBear style's schema properties,
 * dynamically reading the real enum values and default color palettes directly from `@dicebear/collection`.
 */
const FIELD_BLUEPRINTS: Record<
  DiceBearStyleId,
  Array<{
    key: string;
    label: string;
    kind: 'enum' | 'color';
    probabilityKey?: string;
    allowNone?: boolean;
  }>
> = {
  avataaars: [
    { key: 'top', label: 'Rambut & Penutup Kepala', kind: 'enum' },
    { key: 'hairColor', label: 'Warna Rambut', kind: 'color' },
    { key: 'skinColor', label: 'Warna Kulit', kind: 'color' },
    { key: 'eyes', label: 'Ekspresi Mata', kind: 'enum' },
    { key: 'eyebrows', label: 'Bentuk Alis', kind: 'enum' },
    { key: 'mouth', label: 'Ekspresi Mulut', kind: 'enum' },
    {
      key: 'accessories',
      label: 'Kacamata',
      kind: 'enum',
      probabilityKey: 'accessoriesProbability',
      allowNone: true
    },
    {
      key: 'facialHair',
      label: 'Kumis & Jenggot',
      kind: 'enum',
      probabilityKey: 'facialHairProbability',
      allowNone: true
    },
    { key: 'clothing', label: 'Pakaian', kind: 'enum' },
    { key: 'clothesColor', label: 'Warna Pakaian', kind: 'color' }
  ],
  adventurer: [
    { key: 'hair', label: 'Gaya Rambut', kind: 'enum' },
    { key: 'hairColor', label: 'Warna Rambut', kind: 'color' },
    { key: 'skinColor', label: 'Warna Kulit', kind: 'color' },
    { key: 'eyes', label: 'Ekspresi Mata', kind: 'enum' },
    { key: 'eyebrows', label: 'Bentuk Alis', kind: 'enum' },
    { key: 'mouth', label: 'Ekspresi Mulut', kind: 'enum' },
    {
      key: 'glasses',
      label: 'Kacamata',
      kind: 'enum',
      probabilityKey: 'glassesProbability',
      allowNone: true
    },
    {
      key: 'features',
      label: 'Kumis / Rona Pipi',
      kind: 'enum',
      probabilityKey: 'featuresProbability',
      allowNone: true
    },
    {
      key: 'earrings',
      label: 'Anting',
      kind: 'enum',
      probabilityKey: 'earringsProbability',
      allowNone: true
    }
  ],
  personas: [
    { key: 'hair', label: 'Gaya Rambut', kind: 'enum' },
    { key: 'hairColor', label: 'Warna Rambut', kind: 'color' },
    { key: 'skinColor', label: 'Warna Kulit', kind: 'color' },
    { key: 'eyes', label: 'Mata & Kacamata', kind: 'enum' },
    { key: 'mouth', label: 'Ekspresi Mulut', kind: 'enum' },
    { key: 'nose', label: 'Bentuk Hidung', kind: 'enum' },
    {
      key: 'facialHair',
      label: 'Kumis & Jenggot',
      kind: 'enum',
      probabilityKey: 'facialHairProbability',
      allowNone: true
    },
    { key: 'body', label: 'Model Pakaian', kind: 'enum' },
    { key: 'clothingColor', label: 'Warna Pakaian', kind: 'color' }
  ],
  notionists: [
    { key: 'hair', label: 'Gaya Rambut / Topi', kind: 'enum' },
    { key: 'eyes', label: 'Ekspresi Mata', kind: 'enum' },
    { key: 'brows', label: 'Bentuk Alis', kind: 'enum' },
    { key: 'lips', label: 'Ekspresi Mulut', kind: 'enum' },
    {
      key: 'glasses',
      label: 'Kacamata',
      kind: 'enum',
      probabilityKey: 'glassesProbability',
      allowNone: true
    },
    {
      key: 'beard',
      label: 'Kumis & Jenggot',
      kind: 'enum',
      probabilityKey: 'beardProbability',
      allowNone: true
    },
    { key: 'body', label: 'Pakaian', kind: 'enum' },
    {
      key: 'gesture',
      label: 'Gestur Tangan',
      kind: 'enum',
      probabilityKey: 'gestureProbability',
      allowNone: true
    }
  ]
};

/**
 * Dynamically extracts valid enum/color options directly from the chosen DiceBear style's JSON schema.
 */
export function getDynamicSchemaFields(styleId: DiceBearStyleId): DynamicAttributeField[] {
  const styleDef = DICEBEAR_STYLES[styleId];
  const props = (styleDef.collection.schema?.properties || {}) as Record<string, SchemaProperty>;
  const blueprints = FIELD_BLUEPRINTS[styleId] || [];

  const fields: DynamicAttributeField[] = [];
  for (const bp of blueprints) {
    const prop = props[bp.key];
    if (!prop) continue;

    if (bp.kind === 'enum') {
      const enumVals = prop.items?.enum || [];
      if (enumVals.length > 0) {
        fields.push({
          key: bp.key,
          label: bp.label,
          kind: 'enum',
          options: enumVals,
          probabilityKey: bp.probabilityKey,
          allowNone: bp.allowNone
        });
      }
    } else {
      const defaultColors = Array.isArray(prop.default)
        ? (prop.default as string[]).filter((c) => typeof c === 'string')
        : [];
      if (defaultColors.length > 0) {
        fields.push({
          key: bp.key,
          label: bp.label,
          kind: 'color',
          options: defaultColors
        });
      }
    }
  }
  return fields;
}

export const DEFAULT_DICEBEAR_CONFIG: DiceBearAvatarConfig = {
  style: 'adventurer',
  seed: 'Ravi Chen',
  shape: 'circle',
  backgroundColor: 'e3f2ee',
  flip: false,
  overrides: {}
};

/**
 * Converts our clean UI state into exact `@dicebear/core` `createAvatar` options,
 * handling probability flags (0 vs 100) so explicit accessories/glasses/beards always render.
 */
export function buildDiceBearOptions(
  config: DiceBearAvatarConfig
): Record<string, unknown> {
  const fields = getDynamicSchemaFields(config.style);
  const opts: Record<string, unknown> = {
    seed: config.seed || 'Kala',
    flip: config.flip,
    radius: config.shape === 'circle' ? 50 : 16,
    backgroundColor:
      config.backgroundColor && config.backgroundColor !== 'transparent'
        ? [config.backgroundColor.replace(/^#/, '')]
        : ['transparent']
  };

  for (const field of fields) {
    const rawVal = config.overrides[field.key];
    if (!rawVal) continue; // empty = follow seed naturally

    if (rawVal === 'none' && field.probabilityKey) {
      opts[field.probabilityKey] = 0;
      continue;
    }

    // Validate option still belongs to this style's schema (or is a valid 6-char hex color)
    const isHexColor = field.kind === 'color' && /^[0-9a-fA-F]{6}$/.test(rawVal.replace(/^#/, ''));
    const isValidEnum = field.kind === 'enum' && field.options.includes(rawVal);

    if (isHexColor) {
      opts[field.key] = [rawVal.replace(/^#/, '')];
    } else if (isValidEnum) {
      opts[field.key] = [rawVal];
      if (field.probabilityKey) {
        opts[field.probabilityKey] = 100;
      }
    }
  }

  return opts;
}

export function createDiceBearDataUri(config: DiceBearAvatarConfig): string {
  const styleObj = DICEBEAR_STYLES[config.style]?.collection || DICEBEAR_STYLES.adventurer.collection;
  const options = buildDiceBearOptions(config);
  return createAvatar(styleObj, options).toDataUri();
}

export function createDiceBearSvgString(config: DiceBearAvatarConfig): string {
  const styleObj = DICEBEAR_STYLES[config.style]?.collection || DICEBEAR_STYLES.adventurer.collection;
  const options = buildDiceBearOptions(config);
  return createAvatar(styleObj, options).toString();
}

/**
 * Randomizes seed + every physical/accessory attribute from the active style's schema.
 */
export function randomizeDiceBearConfig(
  current: DiceBearAvatarConfig
): DiceBearAvatarConfig {
  const fields = getDynamicSchemaFields(current.style);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const randomSeed = `user-${Math.random().toString(36).slice(2, 8)}`;
  const randomBg = pick(BACKGROUND_PRESETS).hex;

  const nextOverrides: Record<string, string> = {};
  for (const field of fields) {
    if (field.allowNone) {
      // 45% chance to wear optional glasses / beard / earrings on randomize
      nextOverrides[field.key] = Math.random() < 0.45 ? pick(field.options) : 'none';
    } else {
      nextOverrides[field.key] = pick(field.options);
    }
  }

  return {
    ...current,
    seed: randomSeed,
    backgroundColor: randomBg,
    overrides: nextOverrides
  };
}

export function formatOptionLabel(val: string): string {
  if (!val) return 'Sesuai Seed';
  if (val === 'none') return 'Tidak pakai';
  return val
    .replace(/([a-z])([A-Z0-9])/g, '$1 $2')
    .replace(/^variant\s*0?/i, 'Varian ')
    .replace(/^short\s*0?/i, 'Pendek ')
    .replace(/^long\s*0?/i, 'Panjang ')
    .replace(/^./, (s) => s.toUpperCase());
}

export function downloadAvatarSvg(config: DiceBearAvatarConfig, filenameBase = 'avatar') {
  const svg = createDiceBearSvgString(config);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filenameBase}-${config.style}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadAvatarPng(
  config: DiceBearAvatarConfig,
  filenameBase = 'avatar',
  pxSize = 512
): Promise<void> {
  const dataUri = createDiceBearDataUri(config);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = pxSize;
      canvas.height = pxSize;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, pxSize, pxSize);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('PNG export failed'));
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filenameBase}-${config.style}.png`;
        a.click();
        URL.revokeObjectURL(url);
        resolve();
      }, 'image/png');
    };
    img.onerror = () => reject(new Error('Failed to load SVG into image'));
    img.src = dataUri;
  });
}

export function buildSeededClassmateConfig(
  name: string,
  shape: AvatarShape = 'circle'
): DiceBearAvatarConfig {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  // Use a single cohesive, bright cartoon illustration family + warm natural skin tones
  // so every member in Patungan looks visually synchronized and equally bright.
  const bgs = ['e3f2ee', 'eaf2e8', 'e6eef8', 'f4ece1', 'efe9f6', 'fde2e4', 'fef3c7'];
  const warmSkins = ['f2d3b1', 'ecad80', 'f2d3b1', 'd08b5b'];
  return {
    style: 'adventurer',
    seed: name,
    shape,
    backgroundColor: bgs[hash % bgs.length],
    flip: false,
    overrides: {
      skinColor: warmSkins[(hash >>> 3) % warmSkins.length]
    }
  };
}
