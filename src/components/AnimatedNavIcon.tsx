import { motion, useReducedMotion } from 'motion/react';

type IconKind =
  | 'home'
  | 'tasks'
  | 'notes'
  | 'calendar'
  | 'patungan'
  | 'bell'
  | 'compose'
  | 'sparkle'
  | 'folder'
  | 'timer';

interface AnimatedNavIconProps {
  kind: IconKind;
  active?: boolean;
  hovered?: boolean;
  className?: string;
}

/**
 * Interactive tactile SVG icons that respond with purposeful micro-motion
 * on hover, press, or active state (respecting prefers-reduced-motion).
 */
export function AnimatedNavIcon({
  kind,
  active = false,
  hovered = false,
  className = 'h-4 w-4'
}: AnimatedNavIconProps) {
  const reduce = useReducedMotion();
  const engaged = !reduce && (active || hovered);

  if (kind === 'home') {
    return (
      <motion.svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        <motion.rect
          x="3"
          y="3"
          width="7.5"
          height="7.5"
          rx="2"
          animate={engaged ? { scale: 1.08, rotate: -4 } : { scale: 1, rotate: 0 }}
          transition={{ type: 'spring', duration: 0.35, bounce: 0.25 }}
          style={{ transformOrigin: '6.75px 6.75px' }}
        />
        <motion.rect
          x="13.5"
          y="3"
          width="7.5"
          height="7.5"
          rx="2"
          animate={engaged ? { y: -1, x: 0.8 } : { y: 0, x: 0 }}
          transition={{ type: 'spring', duration: 0.35, bounce: 0.25 }}
        />
        <motion.rect
          x="3"
          y="13.5"
          width="7.5"
          height="7.5"
          rx="2"
          animate={engaged ? { y: 0.8, x: -0.5 } : { y: 0, x: 0 }}
          transition={{ type: 'spring', duration: 0.35, bounce: 0.25 }}
        />
        <motion.rect
          x="13.5"
          y="13.5"
          width="7.5"
          height="7.5"
          rx="2"
          animate={engaged ? { scale: 1.08, rotate: 5 } : { scale: 1, rotate: 0 }}
          transition={{ type: 'spring', duration: 0.35, bounce: 0.25 }}
          style={{ transformOrigin: '17.25px 17.25px' }}
        />
      </motion.svg>
    );
  }

  if (kind === 'tasks') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        <motion.path
          d="M9 11.5L12 14.5L21.5 4.5"
          animate={
            engaged
              ? { pathLength: [0.35, 1], scale: [0.96, 1.04, 1] }
              : { pathLength: 1, scale: 1 }
          }
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          style={{ transformOrigin: '14px 10px' }}
        />
      </svg>
    );
  }

  if (kind === 'notes') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
        <polyline points="14 2 14 8 20 8" />
        <motion.path
          d="M8 13h8"
          animate={engaged ? { pathLength: [0.35, 1] } : { pathLength: 1 }}
          transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
        />
        <motion.path
          d="M8 17h5.5"
          animate={engaged ? { pathLength: [0.35, 1] } : { pathLength: 1 }}
          transition={{ duration: 0.28, delay: 0.04, ease: [0.23, 1, 0.32, 1] }}
        />
      </svg>
    );
  }

  if (kind === 'calendar') {
    return (
      <motion.svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        animate={engaged ? { y: [0, -1.5, 0] } : { y: 0 }}
        transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
      >
        <rect x="3" y="4" width="18" height="18" rx="2.5" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
        <motion.circle
          cx="12"
          cy="15.5"
          r="1.6"
          fill="currentColor"
          animate={engaged ? { scale: [0.8, 1.35, 1] } : { scale: 1 }}
          transition={{ duration: 0.3 }}
        />
      </motion.svg>
    );
  }

  if (kind === 'patungan') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <motion.circle
          cx="9"
          cy="7"
          r="4"
          animate={engaged ? { y: -1.3 } : { y: 0 }}
          transition={{ type: 'spring', duration: 0.35, bounce: 0.3 }}
        />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <motion.path
          d="M16 3.13a4 4 0 0 1 0 7.75"
          animate={engaged ? { x: 1 } : { x: 0 }}
          transition={{ type: 'spring', duration: 0.35, bounce: 0.25 }}
        />
      </svg>
    );
  }

  if (kind === 'bell') {
    return (
      <motion.svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        style={{ transformOrigin: '12px 3px' }}
        animate={engaged ? { rotate: [0, -14, 12, -7, 4, 0] } : { rotate: 0 }}
        transition={{ duration: 0.48, ease: [0.23, 1, 0.32, 1] }}
      >
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </motion.svg>
    );
  }

  if (kind === 'compose' || kind === 'sparkle') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
      >
        <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <motion.g
          animate={
            engaged
              ? { rotate: [0, -8, 4, 0], x: [0, -0.6, 0.4, 0], y: [0, 0.6, -0.3, 0] }
              : { rotate: 0, x: 0, y: 0 }
          }
          transition={{ duration: 0.34, ease: [0.23, 1, 0.32, 1] }}
          style={{ transformOrigin: '16px 8px' }}
        >
          <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
        </motion.g>
      </svg>
    );
  }

  if (kind === 'folder') {
    return (
      <motion.svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        animate={engaged ? { scale: 1.05 } : { scale: 1 }}
        transition={{ duration: 0.18 }}
      >
        <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
      </motion.svg>
    );
  }

  return (
    <motion.svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      animate={engaged ? { rotate: 20 } : { rotate: 0 }}
      transition={{ type: 'spring', duration: 0.35, bounce: 0.25 }}
    >
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2.5 1.5" />
      <path d="M9 2h6" />
    </motion.svg>
  );
}
