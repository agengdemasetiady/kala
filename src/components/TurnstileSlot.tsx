import { useEffect, useRef } from 'react';
import { ShieldCheck } from 'lucide-react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          action?: string;
          theme?: 'light' | 'dark' | 'auto';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      reset?: (widgetId: string) => void;
      remove?: (widgetId: string) => void;
    };
  }
}

interface TurnstileSlotProps {
  /** Runtime sitekey from GET /api/config (falls back to VITE_TURNSTILE_SITE_KEY). */
  siteKey?: string | null;
  /** Stable Turnstile action name matching backend siteverify check. */
  action?: 'login' | 'signup' | 'contact' | 'reset';
  theme?: 'light' | 'dark';
  /** Increment after each submission attempt to reset the single-use token. */
  resetKey?: number;
  onToken?: (token: string) => void;
}

/**
 * Official Cloudflare Turnstile integration slot.
 * Renders the real explicit widget when a sitekey is supplied by `/api/config` or env.
 * Resets its widget ID whenever `resetKey` changes because Turnstile tokens are single-use.
 */
export function TurnstileSlot({
  siteKey,
  action,
  theme = 'dark',
  resetKey = 0,
  onToken
}: TurnstileSlotProps) {
  const effectiveSiteKey = (
    siteKey ||
    (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ||
    ''
  ).trim();

  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!effectiveSiteKey || !containerRef.current) return;

    const mount = () => {
      if (!window.turnstile || !containerRef.current) return;
      if (widgetIdRef.current && window.turnstile.remove) {
        window.turnstile.remove(widgetIdRef.current);
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: effectiveSiteKey,
        action,
        theme,
        callback: (token) => onTokenRef.current?.(token),
        'expired-callback': () => onTokenRef.current?.(''),
        'error-callback': () => onTokenRef.current?.('')
      });
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src*="challenges.cloudflare.com/turnstile"]'
    );
    if (window.turnstile) {
      mount();
    } else if (!existingScript) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      script.onload = mount;
      document.head.appendChild(script);
    } else {
      existingScript.addEventListener('load', mount, { once: true });
    }

    return () => {
      if (widgetIdRef.current && window.turnstile?.remove) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = undefined;
      }
    };
  }, [effectiveSiteKey, action, theme]);

  useEffect(() => {
    if (resetKey === 0) return;
    onTokenRef.current?.('');
    if (widgetIdRef.current && window.turnstile?.reset) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // ignore if widget unmounted
      }
    }
  }, [resetKey]);

  if (effectiveSiteKey) {
    return <div ref={containerRef} className="min-h-[65px]" />;
  }

  return (
    <div
      className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[12px]"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'var(--border)',
        color: 'var(--ink-muted)'
      }}
    >
      <span className="flex items-center gap-2">
        <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: 'var(--accent)' }} />
        <span>Cloudflare Turnstile aktif otomatis di server produksi</span>
      </span>
      <code
        className="font-mono-code rounded px-1.5 py-0.5 text-[10.5px]"
        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-faint)' }}
      >
        TURNSTILE
      </code>
    </div>
  );
}
