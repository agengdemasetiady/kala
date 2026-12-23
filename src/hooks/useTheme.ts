import { useEffect, useLayoutEffect, useState } from 'react';
import type { ThemeMode } from '../types';

const THEME_KEY = 'tuntas_theme_v3';

export type LightPresetId = 'daylight' | 'warm-paper' | 'sage' | 'sky' | 'peach' | 'lavender';
export type DarkPresetId = 'kala-midnight' | 'obsidian' | 'warm-carbon' | 'nordic-slate';
export type AccentPresetId = 'indigo' | 'emerald' | 'blue' | 'terracotta' | 'rose' | 'obsidian';

export interface LightSurfacePreset {
  id: LightPresetId;
  label: string;
  desc: string;
  canvas: string;
  sidebar: string;
  surface: string;
  subtle: string;
  elevated: string;
  border: string;
  rule: string;
  control: string;
}

export interface DarkSurfacePreset {
  id: DarkPresetId;
  label: string;
  desc: string;
  canvas: string;
  sidebar: string;
  surface: string;
  subtle: string;
  elevated: string;
  border: string;
  rule: string;
  control: string;
  ink: string;
  inkMuted: string;
  inkFaint: string;
}

export interface AccentColorPreset {
  id: AccentPresetId;
  label: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentInk: string;
  darkAccent: string;
  darkAccentSoft: string;
  darkAccentInk: string;
}

export const LIGHT_SURFACE_PRESETS: LightSurfacePreset[] = [
  {
    id: 'daylight',
    label: 'Putih Bersih',
    desc: 'Terang & modern',
    canvas: '#F8FAFC',
    sidebar: '#F1F5F9',
    surface: '#FFFFFF',
    subtle: '#EEF2F6',
    elevated: '#FFFFFF',
    border: '#E2E8F0',
    rule: '#EDF2F7',
    control: '#CBD5E1'
  },
  {
    id: 'warm-paper',
    label: 'Kertas Hangat',
    desc: 'Lembut ala buku',
    canvas: '#FAF9F6',
    sidebar: '#F3F1EC',
    surface: '#FFFFFF',
    subtle: '#EFECE5',
    elevated: '#FFFFFF',
    border: '#E5E1D8',
    rule: '#EEEBE3',
    control: '#CFCAC0'
  },
  {
    id: 'sage',
    label: 'Sage',
    desc: 'Hijau menenangkan',
    canvas: '#F5F9F6',
    sidebar: '#EBF3EE',
    surface: '#FFFFFF',
    subtle: '#E5EFE8',
    elevated: '#FFFFFF',
    border: '#D7E5DC',
    rule: '#E6F0E9',
    control: '#BCCFC3'
  },
  {
    id: 'sky',
    label: 'Biru Sejuk',
    desc: 'Segar untuk siang',
    canvas: '#F5F9FD',
    sidebar: '#EBF2FA',
    surface: '#FFFFFF',
    subtle: '#E4EEF8',
    elevated: '#FFFFFF',
    border: '#D6E4F2',
    rule: '#E6EFF8',
    control: '#BACDE2'
  },
  {
    id: 'peach',
    label: 'Krem Senja',
    desc: 'Hangat lembut',
    canvas: '#FDF8F5',
    sidebar: '#F7EFEA',
    surface: '#FFFFFF',
    subtle: '#F3E7E0',
    elevated: '#FFFFFF',
    border: '#E8D9D0',
    rule: '#F2E7E0',
    control: '#D5C0B4'
  },
  {
    id: 'lavender',
    label: 'Lavender',
    desc: 'Studio kreatif',
    canvas: '#F8F7FC',
    sidebar: '#F0EEF9',
    surface: '#FFFFFF',
    subtle: '#EAE7F5',
    elevated: '#FFFFFF',
    border: '#DFDBF0',
    rule: '#ECE9F7',
    control: '#C6C0DF'
  }
];

export const DARK_SURFACE_PRESETS: DarkSurfacePreset[] = [
  {
    id: 'kala-midnight',
    label: 'Midnight',
    desc: 'Safir gelap khas Kala',
    canvas: '#0C0F17',
    sidebar: '#10141F',
    surface: '#151A28',
    subtle: '#1D2436',
    elevated: '#192032',
    border: '#252E45',
    rule: '#1E263A',
    control: '#36425E',
    ink: '#F1F5F9',
    inkMuted: '#94A3B8',
    inkFaint: '#64748B'
  },
  {
    id: 'obsidian',
    label: 'Obsidian',
    desc: 'Gelap netral modern',
    canvas: '#0E0F12',
    sidebar: '#131519',
    surface: '#181A20',
    subtle: '#22252D',
    elevated: '#1D2027',
    border: '#292D36',
    rule: '#21242C',
    control: '#3B404C',
    ink: '#F4F4F5',
    inkMuted: '#A1A1AA',
    inkFaint: '#71717A'
  },
  {
    id: 'warm-carbon',
    label: 'Karbon',
    desc: 'Redup nyaman malam',
    canvas: '#121210',
    sidebar: '#171715',
    surface: '#1C1C19',
    subtle: '#262622',
    elevated: '#22221E',
    border: '#2E2E29',
    rule: '#252521',
    control: '#41413A',
    ink: '#F2F1EC',
    inkMuted: '#A4A49C',
    inkFaint: '#7D7D75'
  },
  {
    id: 'nordic-slate',
    label: 'Nordik',
    desc: 'Abu kebiruan sejuk',
    canvas: '#10151C',
    sidebar: '#141B24',
    surface: '#19222D',
    subtle: '#222E3C',
    elevated: '#1E2936',
    border: '#2A3747',
    rule: '#222D3A',
    control: '#3B4D61',
    ink: '#EDF2F7',
    inkMuted: '#9AA8B8',
    inkFaint: '#6E7F91'
  }
];

export const ACCENT_COLOR_PRESETS: AccentColorPreset[] = [
  {
    id: 'indigo',
    label: 'Indigo',
    accent: '#4F46E5',
    accentHover: '#4338CA',
    accentSoft: '#EEF0FF',
    accentInk: '#3730A3',
    darkAccent: '#818CF8',
    darkAccentSoft: 'rgba(129, 140, 248, 0.16)',
    darkAccentInk: '#A5B4FC'
  },
  {
    id: 'emerald',
    label: 'Emerald',
    accent: '#146C5E',
    accentHover: '#0F554A',
    accentSoft: '#E3F2EE',
    accentInk: '#0D4B41',
    darkAccent: '#2DD4B8',
    darkAccentSoft: 'rgba(45, 212, 184, 0.15)',
    darkAccentInk: '#5EEAD4'
  },
  {
    id: 'blue',
    label: 'Samudra',
    accent: '#2563EB',
    accentHover: '#1D4ED8',
    accentSoft: '#E8F0FE',
    accentInk: '#1E40AF',
    darkAccent: '#60A5FA',
    darkAccentSoft: 'rgba(96, 165, 250, 0.16)',
    darkAccentInk: '#93C5FD'
  },
  {
    id: 'terracotta',
    label: 'Koral',
    accent: '#C2410C',
    accentHover: '#9A3412',
    accentSoft: '#FFEDE5',
    accentInk: '#9A3412',
    darkAccent: '#FB923C',
    darkAccentSoft: 'rgba(251, 146, 60, 0.16)',
    darkAccentInk: '#FDBA74'
  },
  {
    id: 'rose',
    label: 'Plum',
    accent: '#BE185D',
    accentHover: '#9D174D',
    accentSoft: '#FCE7F3',
    accentInk: '#9D174D',
    darkAccent: '#F472B6',
    darkAccentSoft: 'rgba(244, 114, 182, 0.16)',
    darkAccentInk: '#F9A8D4'
  },
  {
    id: 'obsidian',
    label: 'Mono',
    accent: '#181917',
    accentHover: '#2E302C',
    accentSoft: '#EAEAE6',
    accentInk: '#181917',
    darkAccent: '#E2E8F0',
    darkAccentSoft: 'rgba(226, 232, 240, 0.14)',
    darkAccentInk: '#F8FAFC'
  }
];

interface StoredThemePrefs {
  mode: ThemeMode;
  lightPreset: LightPresetId;
  darkPreset: DarkPresetId;
  accentPreset: AccentPresetId;
}

function getSystemTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function loadThemePrefs(): StoredThemePrefs {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredThemePrefs>;
      return {
        mode:
          parsed.mode === 'light' || parsed.mode === 'dark' || parsed.mode === 'system'
            ? parsed.mode
            : 'light',
        lightPreset: LIGHT_SURFACE_PRESETS.some((p) => p.id === parsed.lightPreset)
          ? (parsed.lightPreset as LightPresetId)
          : 'daylight',
        darkPreset: DARK_SURFACE_PRESETS.some((p) => p.id === parsed.darkPreset)
          ? (parsed.darkPreset as DarkPresetId)
          : 'kala-midnight',
        accentPreset: ACCENT_COLOR_PRESETS.some((a) => a.id === parsed.accentPreset)
          ? (parsed.accentPreset as AccentPresetId)
          : 'indigo'
      };
    }
  } catch {
    // fallback
  }
  return {
    mode: 'light',
    lightPreset: 'daylight',
    darkPreset: 'kala-midnight',
    accentPreset: 'indigo'
  };
}

export function useTheme() {
  const [prefs, setPrefs] = useState<StoredThemePrefs>(loadThemePrefs);
  const [systemTheme, setSystemTheme] = useState<'light' | 'dark'>(getSystemTheme);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'light' | 'dark' = prefs.mode === 'system' ? systemTheme : prefs.mode;

  useLayoutEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }

    const root = document.documentElement;
    const lightSurface =
      LIGHT_SURFACE_PRESETS.find((p) => p.id === prefs.lightPreset) || LIGHT_SURFACE_PRESETS[0];
    const darkSurface =
      DARK_SURFACE_PRESETS.find((p) => p.id === prefs.darkPreset) || DARK_SURFACE_PRESETS[0];
    const accent =
      ACCENT_COLOR_PRESETS.find((a) => a.id === prefs.accentPreset) || ACCENT_COLOR_PRESETS[0];

    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
      root.style.setProperty('--bg-canvas', darkSurface.canvas);
      root.style.setProperty('--bg-sidebar', darkSurface.sidebar);
      root.style.setProperty('--bg-surface', darkSurface.surface);
      root.style.setProperty('--bg-subtle', darkSurface.subtle);
      root.style.setProperty('--bg-elevated', darkSurface.elevated);
      root.style.setProperty('--border', darkSurface.border);
      root.style.setProperty('--rule', darkSurface.rule);
      root.style.setProperty('--control', darkSurface.control);
      root.style.setProperty('--ink', darkSurface.ink);
      root.style.setProperty('--ink-muted', darkSurface.inkMuted);
      root.style.setProperty('--ink-faint', darkSurface.inkFaint);

      root.style.setProperty('--accent', accent.darkAccent);
      root.style.setProperty('--accent-hover', accent.darkAccentInk);
      root.style.setProperty('--accent-soft', accent.darkAccentSoft);
      root.style.setProperty('--accent-ink', accent.darkAccentInk);
    } else {
      root.classList.remove('dark');
      root.style.setProperty('--bg-canvas', lightSurface.canvas);
      root.style.setProperty('--bg-sidebar', lightSurface.sidebar);
      root.style.setProperty('--bg-surface', lightSurface.surface);
      root.style.setProperty('--bg-subtle', lightSurface.subtle);
      root.style.setProperty('--bg-elevated', lightSurface.elevated);
      root.style.setProperty('--border', lightSurface.border);
      root.style.setProperty('--rule', lightSurface.rule);
      root.style.setProperty('--control', lightSurface.control);
      root.style.removeProperty('--ink');
      root.style.removeProperty('--ink-muted');
      root.style.removeProperty('--ink-faint');

      root.style.setProperty('--accent', accent.accent);
      root.style.setProperty('--accent-hover', accent.accentHover);
      root.style.setProperty('--accent-soft', accent.accentSoft);
      root.style.setProperty('--accent-ink', accent.accentInk);
    }

    const metaColor = resolvedTheme === 'dark' ? darkSurface.canvas : lightSurface.canvas;
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', metaColor);
    });
  }, [prefs, resolvedTheme]);

  const setMode = (mode: ThemeMode) => setPrefs((prev) => ({ ...prev, mode }));
  const setLightPreset = (lightPreset: LightPresetId) =>
    setPrefs((prev) => ({ ...prev, mode: 'light', lightPreset }));
  const setDarkPreset = (darkPreset: DarkPresetId) =>
    setPrefs((prev) => ({ ...prev, mode: 'dark', darkPreset }));
  const setAccentPreset = (accentPreset: AccentPresetId) =>
    setPrefs((prev) => ({ ...prev, accentPreset }));
  const cycleTheme = () =>
    setPrefs((prev) => ({ ...prev, mode: resolvedTheme === 'dark' ? 'light' : 'dark' }));

  return {
    mode: prefs.mode,
    lightPreset: prefs.lightPreset,
    darkPreset: prefs.darkPreset,
    accentPreset: prefs.accentPreset,
    resolvedTheme,
    setMode,
    setLightPreset,
    setDarkPreset,
    setAccentPreset,
    cycleTheme
  };
}
