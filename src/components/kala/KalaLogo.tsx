// KalaLogo.tsx (v5 — Bound Spine Anti-Pecah, Anti-Gepeng, 100% Transparan)
import { useEffect, useId, useState } from 'react';

export interface KalaLogoProps {
  variant?: 'navbar' | 'intro' | 'loader' | 'static';
  /** Plays the v5 bound-spine intro animation once on mount, then settles into interactive navbar hover */
  playIntroOnce?: boolean;
  /** Renders only the bound-spine 3D book mark (without wordmark) while preserving navbar hover physics */
  iconOnly?: boolean;
  theme?: 'auto' | 'dark' | 'light';
  height?: number;
  className?: string;
}

function KalaSvg({
  variant,
  iconOnly = false,
  isDark,
  height,
  className = ''
}: {
  variant: 'navbar' | 'intro' | 'loader' | 'static';
  iconOnly?: boolean;
  isDark: boolean;
  height: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const c = isDark
    ? {
        back: ['#4F46E5', '#3730A3', '#2B257C'],
        backSh: ['#2E2978', '#1E1B4B'],
        front: ['#818CF8', '#5B5FEF', '#3E3AC2'],
        plane: ['#C7D2FE', '#6366F1'],
        upper: ['#3B82F6', '#5865F2', '#818CF8'],
        rib: ['#1D4ED8', '#2563EB', '#60A5FA'],
        low: ['#3B5BDB', '#5B6BF8', '#818CF8'],
        cyan: ['#E0F2FE', '#38BDF8', '#60A5FA'],
        gold: ['#F59E0B', '#FCD34D', '#FEF08A'],
        text: '#F4F4F5'
      }
    : {
        back: ['#1E1B4B', '#16133B', '#0F0C29'],
        backSh: ['#131033', '#09071C'],
        front: ['#6366F1', '#3B38B8', '#1E1B4B'],
        plane: ['#818CF8', '#4F46E5'],
        upper: ['#2563EB', '#4338CA', '#6366F1'],
        rib: ['#1D4ED8', '#2563EB', '#38BDF8'],
        low: ['#1E3A8A', '#2563EB', '#6366F1'],
        cyan: ['#BAE6FD', '#38BDF8', '#6366F1'],
        gold: ['#D97706', '#FBBF24', '#FDE68A'],
        text: '#0F172A'
      };

  const s = `kala_${uid}`;
  const isMarkOnly = variant === 'loader' || iconOnly;

  const scopedCss =
    variant === 'static'
      ? `.${s} .k-sheen-curve, .${s} .k-sheen-spine { opacity: 0; }`
      : variant === 'navbar'
        ? `
      .${s} .k-sheen-curve, .${s} .k-sheen-spine { opacity: 0; }
      .${s} .k-back, .${s} .k-front, .${s} .k-upper, .${s} .k-lower, .${s} .k-bm {
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .${s} .k-back, .${s} .k-front { transform-origin: 224px 420px; }
      .${s} .k-upper, .${s} .k-lower { transform-origin: 214px 290px; }
      @media (hover: hover) and (pointer: fine) {
        .${s}:hover .k-front { transform: rotate(-3.2deg); }
        .${s}:hover .k-back  { transform: rotate(-1.5deg); }
        .${s}:hover .k-upper { transform: rotate(2.6deg); }
        .${s}:hover .k-lower { transform: rotate(-1.6deg); }
        .${s}:hover .k-bm    { transform: translateY(9px); }
        .${s}:hover .k-sheen-curve { stroke-dasharray: 95 360; animation: ${s}_hs 0.65s ease-out both; }
      }
      @keyframes ${s}_hs { 0%{opacity:0;stroke-dashoffset:340} 20%,80%{opacity:.95} 100%{opacity:0;stroke-dashoffset:-110} }
      @media (prefers-reduced-motion: reduce) { .${s} * { transition: none !important; animation: none !important; } }
    `
        : variant === 'intro'
          ? `
      .${s} .k-root  { transform-origin: 224px 250px; animation: ${s}_rt 0.65s cubic-bezier(0.16,1,0.3,1) 0s both; }
      .${s} .k-back  { transform-origin: 224px 420px; animation: ${s}_bk 0.66s cubic-bezier(0.16,1,0.3,1) 0.04s both; }
      .${s} .k-front { transform-origin: 224px 420px; animation: ${s}_fr 0.72s cubic-bezier(0.16,1,0.3,1) 0.10s both; }
      .${s} .k-upper { transform-origin: 214px 290px; animation: ${s}_up 0.70s cubic-bezier(0.16,1,0.3,1) 0.16s both; }
      .${s} .k-lower { transform-origin: 214px 290px; animation: ${s}_lw 0.70s cubic-bezier(0.16,1,0.3,1) 0.22s both; }
      .${s} .k-bm    { animation: ${s}_bm 0.58s cubic-bezier(0.34,1.45,0.64,1) 0.44s both; }
      .${s} .k-sheen-spine { stroke-dasharray: 85 320; animation: ${s}_sh 0.75s ease-in-out 0.34s both; }
      .${s} .k-sheen-curve { stroke-dasharray: 95 360; animation: ${s}_sh 0.85s ease-in-out 0.40s both; }
      .${s} .k-ch { animation: ${s}_tx 0.50s cubic-bezier(0.16,1,0.3,1) both; }
      .${s} .k-c1{animation-delay:.38s} .${s} .k-c2{animation-delay:.44s} .${s} .k-c3{animation-delay:.50s} .${s} .k-c4{animation-delay:.56s}
      @keyframes ${s}_rt { 0%{opacity:0;transform:scale(0.88) translateY(10px)} 100%{opacity:1;transform:none} }
      @keyframes ${s}_bk { 0%{opacity:0;transform:rotate(7deg)} 35%{opacity:1} 100%{opacity:1;transform:none} }
      @keyframes ${s}_fr { 0%{opacity:0;transform:rotate(10deg)} 35%{opacity:1} 100%{opacity:1;transform:none} }
      @keyframes ${s}_up { 0%{opacity:0;transform:rotate(-9deg)} 35%{opacity:1} 100%{opacity:1;transform:none} }
      @keyframes ${s}_lw { 0%{opacity:0;transform:rotate(8deg)} 35%{opacity:1} 100%{opacity:1;transform:none} }
      @keyframes ${s}_bm { 0%{opacity:0;transform:translateY(-64px)} 100%{opacity:1;transform:none} }
      @keyframes ${s}_sh { 0%{opacity:0;stroke-dashoffset:340} 20%,80%{opacity:.95} 100%{opacity:0;stroke-dashoffset:-120} }
      @keyframes ${s}_tx { 0%{opacity:0;transform:translateY(9px)} 100%{opacity:1;transform:none} }
      @media (prefers-reduced-motion: reduce) { .${s} * { animation:none!important;opacity:1!important;transform:none!important; } .${s} .k-sheen-curve,.${s} .k-sheen-spine{opacity:0!important} }
    `
          : `
      .${s} .k-root  { transform-origin: 224px 250px; animation: ${s}_fl 2.1s cubic-bezier(0.45,0,0.55,1) infinite; }
      .${s} .k-back  { transform-origin: 224px 420px; animation: ${s}_lb 2.1s cubic-bezier(0.45,0,0.55,1) infinite; }
      .${s} .k-front { transform-origin: 224px 420px; animation: ${s}_lf 2.1s cubic-bezier(0.45,0,0.55,1) infinite; }
      .${s} .k-upper { transform-origin: 214px 290px; animation: ${s}_lu 2.1s cubic-bezier(0.45,0,0.55,1) infinite; }
      .${s} .k-lower { transform-origin: 214px 290px; animation: ${s}_ld 2.1s cubic-bezier(0.45,0,0.55,1) infinite; }
      .${s} .k-bm    { animation: ${s}_lbm 2.1s cubic-bezier(0.45,0,0.55,1) infinite; }
      .${s} .k-sheen-curve { stroke-dasharray: 95 360; animation: ${s}_lsh 2.1s ease-in-out infinite; }
      .${s} .k-sheen-spine { stroke-dasharray: 80 320; animation: ${s}_lsp 2.1s ease-in-out infinite; }
      @keyframes ${s}_fl  { 0%,100%{transform:translateY(0) scale(1)} 50%{transform:translateY(-6px) scale(1.02)} }
      @keyframes ${s}_lb  { 0%,100%{transform:none} 50%{transform:rotate(-2deg)} }
      @keyframes ${s}_lf  { 0%,100%{transform:none} 50%{transform:rotate(-4deg)} }
      @keyframes ${s}_lu  { 0%,100%{transform:none} 50%{transform:rotate(3deg)} }
      @keyframes ${s}_ld  { 0%,100%{transform:none} 50%{transform:rotate(-2deg)} }
      @keyframes ${s}_lbm { 0%,100%{transform:none} 50%{transform:translateY(10px)} }
      @keyframes ${s}_lsh { 0%{opacity:0;stroke-dashoffset:340} 18%,58%{opacity:1} 74%,100%{opacity:0;stroke-dashoffset:-120} }
      @keyframes ${s}_lsp { 0%,12%{opacity:0;stroke-dashoffset:300} 30%{opacity:.9} 65%,100%{opacity:0;stroke-dashoffset:-100} }
      @media (prefers-reduced-motion: reduce) { .${s} * { animation:none!important;opacity:1!important;transform:none!important; } .${s} .k-sheen-curve,.${s} .k-sheen-spine{opacity:0!important} }
    `;

  const markContent = (
    <g className="k-root">
      <g className="k-back">
        <path d="M 82 114 C 82 102 91 98 103 102 L 200 132 C 218 140 232 158 232 180 L 232 426 C 196 406 144 398 94 395 C 86 394 82 389 82 380 Z" fill={`url(#${uid}_back)`} />
        <path d="M 100 358 C 148 364 192 384 226 426 C 192 406 144 398 94 395 C 94 382 96 368 100 358 Z" fill={`url(#${uid}_back_sh)`} />
      </g>
      <g className="k-lower">
        <path d="M 192 224 L 296 220 L 424 402 C 433 414 426 426 412 426 L 340 426 C 314 426 294 414 278 394 L 222 326 L 192 326 Z" fill={`url(#${uid}_low)`} />
        <path d="M 304 282 L 386 400" stroke={`url(#${uid}_cyan)`} strokeWidth="4.5" strokeLinecap="round" />
      </g>
      <g clipPath={`url(#${uid}_clip)`}>
        <g className="k-bm">
          <path d="M 268 242 L 304 242 L 304 348 L 286 333 L 268 348 Z" fill={`url(#${uid}_gold)`} />
          <path d="M 268 242 L 304 242 L 304 268 L 268 276 Z" fill="#0F172A" fillOpacity="0.22" />
        </g>
      </g>
      <g className="k-upper">
        <path d="M 192 196 L 226 196 L 276 124 C 294 100 316 90 346 90 L 416 90 C 429 90 435 104 426 115 L 318 248 C 288 278 248 292 224 326 L 192 326 Z" fill={`url(#${uid}_upper)`} />
        <path d="M 378 90 L 272 224" stroke="#C7D2FE" strokeOpacity="0.32" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M 192 254 L 226 254 C 258 220 296 210 334 176 L 404 98 L 426 115 L 318 248 C 288 278 248 292 224 326 L 192 326 Z" fill={`url(#${uid}_rib)`} />
        <path d="M 226 318 C 252 282 292 268 322 238 L 416 122" stroke={`url(#${uid}_cyan)`} strokeWidth="5.5" strokeLinecap="round" />
        <path className="k-sheen-curve" d="M 226 318 C 252 282 292 268 322 238 L 416 122" stroke={`url(#${uid}_sheen)`} strokeWidth="6.5" strokeLinecap="round" />
      </g>
      <g className="k-front">
        <path d="M 118 56 C 118 44 128 41 139 48 L 198 86 C 216 98 226 118 226 142 L 226 426 C 202 396 168 372 130 356 C 122 352 118 346 118 336 Z" fill={`url(#${uid}_front)`} />
        <path d="M 118 56 C 118 44 128 41 139 48 L 198 86 C 216 98 226 118 226 142 L 226 276 C 194 242 158 218 118 202 Z" fill={`url(#${uid}_plane)`} />
        <path d="M 121 68 L 121 332" stroke={`url(#${uid}_cyan)`} strokeWidth="5" strokeLinecap="round" />
        <path className="k-sheen-spine" d="M 121 68 L 121 332" stroke={`url(#${uid}_sheen)`} strokeWidth="6" strokeLinecap="round" />
      </g>
    </g>
  );

  const svgWidth = Math.round(height * (isMarkOnly ? 1 : 512 / 168));

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={isMarkOnly ? '0 0 420 420' : '0 0 512 168'}
      width={svgWidth}
      height={height}
      style={{
        width: svgWidth,
        height,
        overflow: 'visible',
        display: 'block',
        flexShrink: 0
      }}
      fill="none"
      role="img"
      aria-label={variant === 'loader' ? 'Memuat Kala' : 'Kala'}
      className={`${s} shrink-0 select-none ${className}`}
    >
      <style>{scopedCss}</style>
      <defs>
        <linearGradient id={`${uid}_back`} x1="82" y1="104" x2="226" y2="424" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.back[0]} /><stop offset="58%" stopColor={c.back[1]} /><stop offset="100%" stopColor={c.back[2]} />
        </linearGradient>
        <linearGradient id={`${uid}_back_sh`} x1="100" y1="330" x2="226" y2="426" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.backSh[0]} stopOpacity="0.9" /><stop offset="100%" stopColor={c.backSh[1]} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`${uid}_front`} x1="118" y1="48" x2="232" y2="426" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.front[0]} /><stop offset="48%" stopColor={c.front[1]} /><stop offset="100%" stopColor={c.front[2]} />
        </linearGradient>
        <linearGradient id={`${uid}_plane`} x1="118" y1="48" x2="224" y2="265" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.plane[0]} stopOpacity="0.46" /><stop offset="100%" stopColor={c.plane[1]} stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id={`${uid}_upper`} x1="226" y1="220" x2="430" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.upper[0]} /><stop offset="55%" stopColor={c.upper[1]} /><stop offset="100%" stopColor={c.upper[2]} />
        </linearGradient>
        <linearGradient id={`${uid}_rib`} x1="226" y1="296" x2="428" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.rib[0]} /><stop offset="52%" stopColor={c.rib[1]} /><stop offset="100%" stopColor={c.rib[2]} />
        </linearGradient>
        <linearGradient id={`${uid}_low`} x1="226" y1="265" x2="428" y2="424" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.low[0]} /><stop offset="48%" stopColor={c.low[1]} /><stop offset="100%" stopColor={c.low[2]} />
        </linearGradient>
        <linearGradient id={`${uid}_cyan`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={c.cyan[0]} /><stop offset="52%" stopColor={c.cyan[1]} /><stop offset="100%" stopColor={c.cyan[2]} stopOpacity="0.25" />
        </linearGradient>
        <linearGradient id={`${uid}_sheen`} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" /><stop offset="42%" stopColor="#BAE6FD" stopOpacity="1" /><stop offset="58%" stopColor="#FFFFFF" stopOpacity="1" /><stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}_gold`} x1="286" y1="252" x2="286" y2="348" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.gold[0]} /><stop offset="32%" stopColor={c.gold[1]} /><stop offset="100%" stopColor={c.gold[2]} />
        </linearGradient>
        <clipPath id={`${uid}_clip`}>
          <path d="M 254 268 C 280 256 306 240 326 222 L 326 382 L 254 382 Z" />
        </clipPath>
      </defs>

      {isMarkOnly ? (
        <g transform="translate(35, 18) scale(1) translate(-82, -44)">{markContent}</g>
      ) : (
        <>
          <g transform="translate(8, 12) scale(0.38) translate(-82, -44)">{markContent}</g>
          <g transform="translate(166, 33) scale(0.86)" fill={c.text}>
            <path className="k-ch k-c1" d="M 0 12 L 24 12 L 24 67 L 73 12 L 103 12 L 50 71 L 106 138 L 76 138 L 34 86 L 24 97 L 24 138 L 0 138 Z" />
            <path className="k-ch k-c2" fillRule="evenodd" d="M 154 44 C 169 44 181 50 188 59 L 188 46 L 211 46 L 211 138 L 188 138 L 188 125 C 181 134 169 140 153 140 C 126 140 107 120 107 92 C 107 64 126 44 154 44 Z M 159 64 C 142 64 131 76 131 92 C 131 108 142 120 159 120 C 176 120 188 108 188 92 C 188 76 176 64 159 64 Z" />
            <rect className="k-ch k-c3" x="232" y="6" width="24" height="132" rx="2" />
            <path className="k-ch k-c4" fillRule="evenodd" d="M 318 44 C 333 44 345 50 352 59 L 352 46 L 375 46 L 375 138 L 352 138 L 352 125 C 345 134 333 140 317 140 C 290 140 271 120 271 92 C 271 64 290 44 318 44 Z M 323 64 C 306 64 295 76 295 92 C 295 108 306 120 323 120 C 340 120 352 108 352 92 C 352 76 340 64 323 64 Z" />
          </g>
        </>
      )}
    </svg>
  );
}

export function KalaLogo({
  variant = 'navbar',
  playIntroOnce = false,
  iconOnly = false,
  theme = 'auto',
  height,
  className = ''
}: KalaLogoProps) {
  const [activeVariant, setActiveVariant] = useState<'navbar' | 'intro' | 'loader' | 'static'>(
    playIntroOnce ? 'intro' : variant
  );

  useEffect(() => {
    if (!playIntroOnce) {
      setActiveVariant(variant);
      return;
    }
    const timer = window.setTimeout(() => {
      setActiveVariant('navbar');
    }, 1150);
    return () => window.clearTimeout(timer);
  }, [playIntroOnce, variant]);

  const h = height ?? (activeVariant === 'navbar' || activeVariant === 'static' ? 28 : 48);

  if (theme === 'dark') {
    return <KalaSvg variant={activeVariant} iconOnly={iconOnly} isDark={true} height={h} className={className} />;
  }
  if (theme === 'light') {
    return <KalaSvg variant={activeVariant} iconOnly={iconOnly} isDark={false} height={h} className={className} />;
  }
  return (
    <span className={`inline-flex items-center select-none ${className}`}>
      <KalaSvg variant={activeVariant} iconOnly={iconOnly} isDark={false} height={h} className="block dark:hidden" />
      <KalaSvg variant={activeVariant} iconOnly={iconOnly} isDark={true} height={h} className="hidden dark:block" />
    </span>
  );
}
