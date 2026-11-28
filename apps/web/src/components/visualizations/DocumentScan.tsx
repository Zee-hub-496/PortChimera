import { motion, useReducedMotion } from 'framer-motion';
import { ScanLine, ShieldCheck } from 'lucide-react';
import { EASE } from '../motion/motionTokens.ts';

interface Field {
  label: string;
  value: string;
  evidence: string;
}

// Synthetic values, the same as the demo documents in fixtures/documents.
const FIELDS: readonly Field[] = [
  { label: 'Invoice number', value: 'INV-2026-0042', evidence: '"Invoice No: INV-2026-0042"' },
  { label: 'Total value', value: 'USD 6,000.00', evidence: '"Total: USD 6,000.00"' },
  { label: 'Gross weight', value: '500 kg', evidence: '"Total Gross Weight: 500 kg"' },
];

/**
 * Illustration of how a document is read: a scan line passes over the page, each field lights up
 * and its evidence quote appears. It plays once. It is NOT a live AI call; the real extraction
 * lives on the shipment's Documents tab and only shows success when the API confirms it.
 */
export default function DocumentScan({ className = '' }: { className?: string }) {
  const reduce = useReducedMotion();
  const step = 0.7;
  return (
    <figure className={`m-0 ${className}`}>
      <div className="relative overflow-hidden rounded-xl border border-line bg-surface p-4 shadow-card">
        <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted">
          <ScanLine size={14} aria-hidden="true" /> commercial-invoice.pdf
        </div>
        <ul className="space-y-2">
          {FIELDS.map((f, i) => (
            <motion.li
              key={f.label}
              className="rounded-lg border border-line bg-surface-2 p-2.5 text-sm"
              initial={reduce ? false : { opacity: 0.35 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: 0.5 + i * step, duration: 0.4 }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-muted">{f.label}</span>
                <span className="tabular font-mono font-bold text-fg">{f.value}</span>
              </div>
              <motion.p
                className="mt-1 flex items-center gap-1.5 text-xs text-teal-text"
                initial={reduce ? false : { opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.8 + i * step, duration: 0.4 }}
              >
                <ShieldCheck size={12} aria-hidden="true" /> Evidence: {f.evidence}
              </motion.p>
            </motion.li>
          ))}
        </ul>
        {!reduce && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-transparent via-accent/25 to-transparent"
            initial={{ y: '-100%' }}
            whileInView={{ y: '420%' }}
            viewport={{ once: true }}
            transition={{ duration: 2.4, ease: EASE }}
          />
        )}
      </div>
      <figcaption className="mt-2 text-xs text-muted">
        Illustration with synthetic values. Real extractions show a quote for every value and need a
        person to approve them.
      </figcaption>
    </figure>
  );
}
