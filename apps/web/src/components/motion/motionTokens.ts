import type { Transition, Variants } from 'framer-motion';

/** One place for durations and easing, so every animation in the app feels the same. */
export const DURATION = { fast: 0.18, base: 0.45, slow: 0.9 } as const;
export const EASE = [0.22, 1, 0.36, 1] as const;

export const baseTransition: Transition = { duration: DURATION.base, ease: EASE };

/** Fade and rise. Transform and opacity only, so it never causes layout shifts. */
export const riseVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  shown: { opacity: 1, y: 0, transition: baseTransition },
};

export const fadeVariants: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: DURATION.base } },
};

export const staggerVariants = (gap = 0.08): Variants => ({
  hidden: {},
  shown: { transition: { staggerChildren: gap } },
});

/** Shared rule for scroll reveals: play once, a little before the element is fully visible. */
export const VIEWPORT_ONCE = { once: true, margin: '-60px' } as const;
