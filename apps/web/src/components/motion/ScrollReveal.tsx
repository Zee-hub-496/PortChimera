import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { VIEWPORT_ONCE, baseTransition, riseVariants, staggerVariants } from './motionTokens.ts';

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Seconds to wait before the animation starts. */
  delay?: number;
}

/** Fades and lifts its content once when it scrolls into view. Static for reduced motion. */
export function ScrollReveal({ children, className, delay = 0 }: RevealProps) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ ...baseTransition, delay }}
    >
      {children}
    </motion.div>
  );
}

/** Wrap a group of <StaggerItem> children so they enter one after another. */
export function StaggerContainer({
  children,
  className,
  gap = 0.08,
  as = 'div',
}: {
  children: ReactNode;
  className?: string;
  gap?: number;
  /** Use 'ul' when the children are <StaggerItem as="li">. */
  as?: 'div' | 'ul';
}) {
  const reduce = useReducedMotion();
  if (reduce) {
    return as === 'ul' ? (
      <ul className={className}>{children}</ul>
    ) : (
      <div className={className}>{children}</div>
    );
  }
  const shared = {
    className,
    variants: staggerVariants(gap),
    initial: 'hidden',
    whileInView: 'shown',
    viewport: VIEWPORT_ONCE,
  } as const;
  return as === 'ul' ? (
    <motion.ul {...shared}>{children}</motion.ul>
  ) : (
    <motion.div {...shared}>{children}</motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  as = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'li';
}) {
  const reduce = useReducedMotion();
  if (reduce) {
    return as === 'li' ? (
      <li className={className}>{children}</li>
    ) : (
      <div className={className}>{children}</div>
    );
  }
  return as === 'li' ? (
    <motion.li className={className} variants={riseVariants}>
      {children}
    </motion.li>
  ) : (
    <motion.div className={className} variants={riseVariants}>
      {children}
    </motion.div>
  );
}
