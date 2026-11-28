import { motion, useReducedMotion } from 'framer-motion';
import {
  BadgeCheck,
  Bot,
  Calculator,
  FileSearch,
  Newspaper,
  Route as RouteIcon,
  Scale,
  Tags,
  UserCheck,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { EASE } from '../motion/motionTokens.ts';

interface Step {
  title: string;
  note: string;
  Icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean }>;
}

const DOCUMENT_FLOW: readonly Step[] = [
  { title: 'Gemini reads', note: 'Suggests values and quotes evidence', Icon: Bot },
  { title: 'Rules verify', note: 'Same inputs, same result', Icon: Calculator },
  { title: 'You approve', note: 'Nothing is trusted until a person decides', Icon: UserCheck },
  { title: 'A* plans', note: 'Compares routes, re-plans on a closure', Icon: RouteIcon },
];

const INTELLIGENCE_FLOW: readonly Step[] = [
  { title: 'News sources', note: 'GDELT and official links', Icon: Newspaper },
  { title: 'Classification', note: 'Rules, not AI', Icon: Tags },
  { title: 'Shipment exposure', note: 'Route compared with events', Icon: Scale },
  { title: 'Copilot explains', note: 'Read-only, shows sources', Icon: FileSearch },
];

function Connector({ delay }: { delay: number }) {
  const reduce = useReducedMotion();
  const cls = 'origin-center bg-gradient-to-r from-violet to-ocean h-6 w-0.5 md:h-0.5 md:w-10';
  if (reduce) return <div aria-hidden="true" className={cls} />;
  return (
    <motion.div
      aria-hidden="true"
      className={cls}
      initial={{ scale: 0 }}
      whileInView={{ scale: 1 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay, ease: EASE }}
    />
  );
}

function Row({ title, steps }: { title: string; steps: readonly Step[] }) {
  const reduce = useReducedMotion();
  return (
    <div>
      <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-muted">{title}</h3>
      <ol className="flex flex-col items-center gap-0 md:flex-row md:items-stretch md:justify-between">
        {steps.map((s, i) => (
          <li key={s.title} className="flex flex-col items-center md:flex-row">
            <motion.div
              className="w-full max-w-xs rounded-xl border border-line bg-surface p-4 shadow-card md:w-44"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.25, duration: 0.45, ease: EASE }}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <s.Icon size={18} aria-hidden={true} />
              </span>
              <p className="mt-2 text-sm font-bold text-fg">{s.title}</p>
              <p className="mt-0.5 text-xs text-muted">{s.note}</p>
            </motion.div>
            {i < steps.length - 1 && <Connector delay={i * 0.25 + 0.3} />}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Two flows side by side: how a document becomes a decision, and how news becomes an explanation. */
export default function ArchitectureFlow() {
  return (
    <div className="space-y-10">
      <Row title="Documents and routing" steps={DOCUMENT_FLOW} />
      <Row title="Maritime intelligence" steps={INTELLIGENCE_FLOW} />
      <p className="flex items-center gap-2 text-xs text-muted">
        <BadgeCheck size={14} aria-hidden="true" /> AI suggests and explains. Fixed rules decide
        what is flagged. People approve.
      </p>
    </div>
  );
}
