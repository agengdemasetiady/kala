import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Monitor, Moon, Palette, Sun } from 'lucide-react';
import {
  ACCENT_COLOR_PRESETS,
  DARK_SURFACE_PRESETS,
  LIGHT_SURFACE_PRESETS,
  type AccentPresetId,
  type DarkPresetId,
  type LightPresetId
} from '../hooks/useTheme';
import type { ThemeMode } from '../types';

interface ThemeCustomizerPopoverProps {
  mode: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  lightPreset: LightPresetId;
  darkPreset: DarkPresetId;
  accentPreset: AccentPresetId;
  onChangeMode: (mode: ThemeMode) => void;
  onChangeLightPreset: (preset: LightPresetId) => void;
  onChangeDarkPreset: (preset: DarkPresetId) => void;
  onChangeAccentPreset: (accent: AccentPresetId) => void;
  align?: 'left' | 'right';
}

export function ThemeCustomizerPopover({
  mode,
  resolvedTheme,
  lightPreset,
  darkPreset,
  accentPreset,
  onChangeMode,
  onChangeLightPreset,
  onChangeDarkPreset,
  onChangeAccentPreset,
  align = 'left'
}: ThemeCustomizerPopoverProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({
    top: 52,
    left: 12,
    width: 320
  });
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  const updatePosition = useCallback(() => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const margin = 12;
    const panelWidth = Math.min(324, window.innerWidth - margin * 2);
    let left = align === 'right' ? rect.right - panelWidth : rect.left;
    left = Math.max(margin, Math.min(left, window.innerWidth - panelWidth - margin));
    const top = rect.bottom + 8;
    setPos({ top, left, width: panelWidth });
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        btnRef.current &&
        !btnRef.current.contains(target) &&
        panelRef.current &&
        !panelRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, updatePosition]);

  const isDark = resolvedTheme === 'dark';

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Kustomisasi tema tampilan"
        aria-expanded={open}
        title="Tema & Warna Ruang Kerja"
        className="hover-row inline-flex h-8 w-8 items-center justify-center rounded-[9px] transition-colors"
        style={{
          color: open ? 'var(--accent)' : 'var(--ink-muted)',
          backgroundColor: open ? 'var(--accent-soft)' : undefined
        }}
      >
        <Palette className="h-4 w-4" />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                ref={panelRef}
                role="dialog"
                aria-label="Kustomisasi tema"
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -3 }}
                transition={{ duration: 0.15, ease: [0.23, 1, 0.32, 1] }}
                style={{
                  position: 'fixed',
                  top: pos.top,
                  left: pos.left,
                  width: pos.width,
                  zIndex: 95,
                  backgroundColor: 'var(--bg-elevated)',
                  borderColor: 'var(--border)',
                  boxShadow: 'var(--shadow-sheet)',
                  transformOrigin: align === 'right' ? 'top right' : 'top left'
                }}
                className="rounded-[16px] border p-3.5"
              >
                {/* Mode Toggle: Light / Dark / System */}
                <div className="mb-3">
                  <div className="mb-1.5 text-[11.5px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                    Mode Tampilan
                  </div>
                  <div
                    className="grid grid-cols-3 gap-1 rounded-xl border p-1"
                    style={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
                  >
                    {(
                      [
                        { id: 'light' as ThemeMode, label: 'Terang', icon: <Sun className="h-3.5 w-3.5" /> },
                        { id: 'dark' as ThemeMode, label: 'Gelap', icon: <Moon className="h-3.5 w-3.5" /> },
                        { id: 'system' as ThemeMode, label: 'Sistem', icon: <Monitor className="h-3.5 w-3.5" /> }
                      ]
                    ).map((item) => {
                      const active = mode === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onChangeMode(item.id)}
                          className="flex items-center justify-center gap-1.5 rounded-[8px] py-1.5 text-[12px] font-medium transition-colors"
                          style={{
                            backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                            color: active ? 'var(--ink)' : 'var(--ink-muted)',
                            boxShadow: active ? '0 1px 2px rgba(0,0,0,0.12)' : undefined
                          }}
                        >
                          {item.icon}
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Contextual Surface Picker: Dark Presets in Dark Mode, Light Presets in Light Mode */}
                <div className="mb-3">
                  <div className="mb-1.5 text-[11.5px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                    {isDark ? 'Nuansa Gelap' : 'Nuansa Terang'}
                  </div>

                  {isDark ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      {DARK_SURFACE_PRESETS.map((preset) => {
                        const active = darkPreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => onChangeDarkPreset(preset.id)}
                            className="flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left transition-[border-color,transform] duration-150 active:scale-[0.98]"
                            style={{
                              backgroundColor: preset.surface,
                              borderColor: active ? 'var(--accent)' : preset.border,
                              boxShadow: active ? '0 0 0 1px var(--accent)' : undefined
                            }}
                          >
                            <span
                              className="flex h-4 w-4 shrink-0 overflow-hidden rounded-full border"
                              style={{ borderColor: preset.control }}
                            >
                              <span className="h-full w-1/2" style={{ backgroundColor: preset.canvas }} />
                              <span className="h-full w-1/2" style={{ backgroundColor: preset.subtle }} />
                            </span>
                            <span
                              className="min-w-0 flex-1 truncate text-[11.5px] font-medium"
                              style={{ color: preset.ink }}
                            >
                              {preset.label}
                            </span>
                            {active && (
                              <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      {LIGHT_SURFACE_PRESETS.map((preset) => {
                        const active = lightPreset === preset.id;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => onChangeLightPreset(preset.id)}
                            className="flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-left transition-[border-color,transform] duration-150 active:scale-[0.98]"
                            style={{
                              backgroundColor: preset.canvas,
                              borderColor: active ? 'var(--accent)' : preset.border,
                              boxShadow: active ? '0 0 0 1px var(--accent)' : undefined
                            }}
                          >
                            <span
                              className="flex h-4 w-4 shrink-0 overflow-hidden rounded-full border"
                              style={{ borderColor: preset.control }}
                            >
                              <span className="h-full w-1/2" style={{ backgroundColor: preset.sidebar }} />
                              <span className="h-full w-1/2" style={{ backgroundColor: preset.surface }} />
                            </span>
                            <span className="min-w-0 flex-1 truncate text-[11.5px] font-medium text-[#181917]">
                              {preset.label}
                            </span>
                            {active && (
                              <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--accent)' }} />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Accent Color Swatches */}
                <div>
                  <div className="mb-1.5 text-[11.5px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                    Warna Aksen
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ACCENT_COLOR_PRESETS.map((acc) => {
                      const active = accentPreset === acc.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => onChangeAccentPreset(acc.id)}
                          className="flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[12px] font-medium transition-colors"
                          style={{
                            backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                            borderColor: active ? 'var(--accent)' : 'var(--border)',
                            color: active ? 'var(--accent-ink)' : 'var(--ink)'
                          }}
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: isDark ? acc.darkAccent : acc.accent }}
                          />
                          <span className="truncate">{acc.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
