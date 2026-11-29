import { motion, useReducedMotion } from 'framer-motion';
import { DURATION, EASE } from './motionTokens.ts';

interface Props {
  d: string;
  stroke?: string;
  strokeWidth?: number;
  className?: string;
  /** Seconds. */
  duration?: number;
  delay?: number;
  /** Draw when scrolled into view (default) instead of on mount. */
  inView?: boolean;
}

/** An SVG path that draws itself once. Reduced motion shows the finished line at once. */
export function AnimatedPath({
  d,
  stroke = 'currentColor',
  strokeWidth = 2,
  className,
  duration = DURATION.slow * 1.6,
  delay = 0,
  inView = true,
}: Props) {
  const reduce = useReducedMotion();
  const common = {
    d,
    stroke,
    strokeWidth,
    className,
    fill: 'none',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  if (reduce) return <path {...common} />;
  return (
    <motion.path
      {...common}
      initial={{ pathLength: 0, opacity: 0 }}
      {...(inView
        ? { whileInView: { pathLength: 1, opacity: 1 }, viewport: { once: true, margin: '-40px' } }
        : { animate: { pathLength: 1, opacity: 1 } })}
      transition={{ duration, delay, ease: EASE }}
    />
  );
}
