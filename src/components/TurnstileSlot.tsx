import { useEffect, useRef } from 'react';
import { ShieldCheck } from 'lucide-react';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          callback?: (token: string) => void;
        }
      ) => string;
      remove?: (widgetId: string) => void;
    };
  }
}

interface TurnstileSlotProps {
  theme?: 'light' | 'dark';
  onToken?: (token: string) => void;
}

/**
 * Official Cloudflare Turnstile integration slot.
 * Automatically mounts the real Cloudflare Turnstile widget when `VITE_TURNSTILE_SITE_KEY` is set.
 * In local/static mode without a site key, displays a clean configuration status row.
 */
export function TurnstileSlot({ theme = 'dark', onToken }: TurnstileSlotProps) {
  const siteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;

    let widgetId: string | undefined;
    const mount = () => {
      if (window.turnstile && containerRef.current) {
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme,
          callback: (token) => onToken?.(token)
        });
      }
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
      if (widgetId && window.turnstile?.remove) {
        window.turnstile.remove(widgetId);
      }
    };
  }, [siteKey, theme, onToken]);

  if (siteKey) {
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
        <span>Slot Cloudflare Turnstile siap aktif</span>
      </span>
      <code
        className="font-mono-code rounded px-1.5 py-0.5 text-[10.5px]"
        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--ink-faint)' }}
      >
        VITE_TURNSTILE_SITE_KEY
      </code>
    </div>
  );
}
