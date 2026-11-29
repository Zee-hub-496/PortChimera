import { motion, useReducedMotion } from 'framer-motion';

/**
 * Small "document being read" indicator. Mount it ONLY while the server reports that the document
 * is processing, so it never suggests progress the API has not reported. It unmounts when the
 * status changes. Static for reduced motion.
 */
export default function ProcessingScan({
  label = 'AI is reading the document',
}: {
  label?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <div
      role="status"
      className="relative flex items-center gap-3 overflow-hidden rounded-lg border border-line bg-surface-2 p-3 text-sm text-fg"
    >
      <div
        className="relative h-10 w-8 shrink-0 rounded border border-line bg-surface"
        aria-hidden="true"
      >
        <div className="mx-1 mt-2 h-0.5 rounded bg-line" />
        <div className="mx-1 mt-1.5 h-0.5 rounded bg-line" />
        <div className="mx-1 mt-1.5 h-0.5 w-1/2 rounded bg-line" />
        {!reduce && (
          <motion.div
            className="absolute inset-x-0 h-1 bg-accent/60"
            initial={{ top: 0 }}
            animate={{ top: '100%' }}
            transition={{
              duration: 1.4,
              repeat: Infinity,
              repeatType: 'reverse',
              ease: 'easeInOut',
            }}
          />
        )}
      </div>
      <span>{label}...</span>
    </div>
  );
}
