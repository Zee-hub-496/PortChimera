import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CheckCircle2,
  FileText,
  MessageSquare,
  Newspaper,
  Route as RouteIcon,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { MaritimeMapLazy } from '../../components/MaritimeMapTyped.ts';
import type { MapRoute, MapStop } from '../../components/MaritimeMapTyped.ts';
import { Badge, Button, Card } from '../../components/uiKit.ts';
import DocumentScan from '../../components/visualizations/DocumentScan.tsx';
import { ScrollReveal } from '../../components/motion/ScrollReveal.tsx';
import {
  DEMO_DOCUMENTS,
  DEMO_PORTS,
  DEMO_SHIPMENT,
  OBJECTIVE_LABELS,
  planDemoRoute,
  runDemoCrossCheck,
  simulateDemoPortClosure,
} from './demoEngine.ts';
import type { DemoFinding, DemoRoute, Objective } from './demoEngine.ts';
import { COPILOT_SCRIPT } from './copilotScript.ts';
import { NEWS_SNAPSHOT, NEWS_SNAPSHOT_SAVED_AT } from './seed/newsSnapshot.ts';
import {
  CATEGORY_LABELS,
  SOURCE_CLASS_LABELS,
  formatAge,
  formatUtc,
} from '../../lib/intelligenceView.ts';
import type { CategoryId, SourceClassId } from '../../lib/intelligenceView.ts';

const TABS = [
  { id: 'documents', label: 'Documents and cross-check', Icon: FileText },
  { id: 'routing', label: 'Route and crisis', Icon: RouteIcon },
  { id: 'intelligence', label: 'News snapshot', Icon: Newspaper },
  { id: 'copilot', label: 'Copilot preview', Icon: MessageSquare },
] as const;
type TabId = (typeof TABS)[number]['id'];

const stopsOf = (r: DemoRoute): MapStop[] =>
  r.path.flatMap((code) => {
    const p = DEMO_PORTS.find((x) => x.code === code);
    return p ? [{ code: p.code, name: p.name, lat: p.lat, lon: p.lon }] : [];
  });

const usd = (n: number): string => `$${Math.round(n).toLocaleString('en-US')}`;

function Metrics({ route, title }: { route: DemoRoute; title: string }) {
  const t = route.totals;
  return (
    <Card className="p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</p>
      <p className="mt-1 text-sm font-bold text-fg">{route.names.join(' to ')}</p>
      {t && (
        <dl className="tabular mt-3 grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-muted">Transit</dt>
            <dd className="font-mono font-bold text-fg">{t.transitDays.toFixed(1)} days</dd>
          </div>
          <div>
            <dt className="text-muted">Freight</dt>
            <dd className="font-mono font-bold text-fg">{usd(t.freightCostUsd)}</dd>
          </div>
          <div>
            <dt className="text-muted">Distance</dt>
            <dd className="font-mono font-bold text-fg">
              {Math.round(t.distanceKm).toLocaleString('en-US')} km
            </dd>
          </div>
          <div>
            <dt className="text-muted">Risk score</dt>
            <dd className="font-mono font-bold text-fg">{t.riskScore.toFixed(2)}</dd>
          </div>
        </dl>
      )}
    </Card>
  );
}

// ---------- Documents and cross-check ----------

type Decision = 'accepted' | 'resolved' | 'dismissed';

function DocumentsPanel() {
  const [fixed, setFixed] = useState(false);
  const [ran, setRan] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const report = useMemo(() => runDemoCrossCheck(fixed), [fixed]);
  const inv = DEMO_DOCUMENTS.commercial_invoice;
  const pl = fixed ? { value: '500', unit: 'kg' } : DEMO_DOCUMENTS.packing_list.grossWeight;
  const co = DEMO_DOCUMENTS.certificate_of_origin;

  const decide = (f: DemoFinding, d: Decision) => setDecisions((m) => ({ ...m, [f.key]: d }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <Card className="p-4">
          <h3 className="text-sm font-bold text-fg">Synthetic documents (made-up values)</h3>
          <dl className="tabular mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-3 rounded-lg bg-surface-2 p-2">
              <dt className="text-muted">Commercial invoice, gross weight</dt>
              <dd className="font-mono font-bold text-fg">{inv.grossWeight}</dd>
            </div>
            <div className="flex justify-between gap-3 rounded-lg bg-surface-2 p-2">
              <dt className="text-muted">Packing list, gross weight</dt>
              <dd className="font-mono font-bold text-fg">
                {pl.value} {pl.unit}
              </dd>
            </div>
            <div className="flex justify-between gap-3 rounded-lg bg-surface-2 p-2">
              <dt className="text-muted">Certificate of origin, country</dt>
              <dd className="font-mono font-bold text-fg">{co.originCountry}</dd>
            </div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setRan(true);
                setDecisions({});
              }}
            >
              Run cross-check
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setFixed((v) => !v);
                setRan(false);
                setDecisions({});
              }}
            >
              {fixed ? 'Restore the planted 650 kg' : 'Correct the packing list to 500 kg'}
            </Button>
          </div>
        </Card>
        <DocumentScan />
      </div>

      <div aria-live="polite">
        {!ran && (
          <Card className="p-6 text-sm text-muted">
            Press <strong className="text-fg">Run cross-check</strong>. The same fixed rules that
            the real app uses compare the three documents. No AI is involved in this step.
          </Card>
        )}
        {ran && (
          <div className="space-y-3">
            <p className="text-sm text-muted">
              Compared {report.documentsCompared.length} documents.{' '}
              <strong className="text-fg">{report.findings.length}</strong> possible inconsistenc
              {report.findings.length === 1 ? 'y' : 'ies'}.
            </p>
            {report.findings.length === 0 && (
              <Card className="flex items-center gap-2 p-4 text-sm text-fg">
                <CheckCircle2 size={18} className="text-success" aria-hidden="true" /> No
                differences found in the compared fields.
              </Card>
            )}
            {report.findings.map((f) => (
              <Card key={f.key} className="p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldAlert size={18} className="text-warn" aria-hidden="true" />
                  <span className="font-bold text-fg">{f.field}</span>
                  <Badge tone={f.severity === 'high' ? 'danger' : 'warn'}>
                    {f.severity} severity
                  </Badge>
                  {decisions[f.key] && <Badge tone="info">{decisions[f.key]}</Badge>}
                </div>
                <p className="mt-2 text-sm text-fg">{f.explanation}</p>
                <p className="mt-1 text-xs text-muted">{f.recommendedAction}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => decide(f, 'accepted')}>
                    Accept
                  </Button>
                  <Button variant="secondary" onClick={() => decide(f, 'resolved')}>
                    Resolve
                  </Button>
                  <Button variant="ghost" onClick={() => decide(f, 'dismissed')}>
                    Dismiss
                  </Button>
                </div>
                <p className="mt-2 text-xs text-muted">
                  Your choice is kept only in this page. Nothing is saved.
                </p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Route and crisis ----------

const SAMPLES = [
  { id: 'rtm-khi', from: 'NLRTM', to: 'PKKHI', label: 'Rotterdam to Karachi' },
  { id: 'sha-khi', from: 'CNSHA', to: 'PKKHI', label: 'Shanghai to Karachi' },
  { id: 'sin-jea', from: 'SGSIN', to: 'AEJEA', label: 'Singapore to Jebel Ali' },
] as const;

function RoutingPanel() {
  const [sampleId, setSampleId] = useState<string>(SAMPLES[0].id);
  const [objective, setObjective] = useState<Objective>('fastest');
  const [closed, setClosed] = useState('');
  const sample = SAMPLES.find((s) => s.id === sampleId) ?? SAMPLES[0];

  const base = useMemo(() => planDemoRoute(sample.from, sample.to, objective), [sample, objective]);
  const onRoute = base.path.slice(1, -1);
  const closedHere = closed !== '' && onRoute.includes(closed);
  const sim = useMemo(
    () => (closedHere ? simulateDemoPortClosure(closed, sample.from, sample.to, objective) : null),
    [closedHere, closed, sample, objective],
  );

  const routes: MapRoute[] = [];
  if (sim?.baseline) {
    routes.push({ id: 'before', tone: 'blocked', stops: stopsOf(sim.baseline) });
    if (sim.disrupted)
      routes.push({ id: 'after', tone: 'alternative', stops: stopsOf(sim.disrupted) });
  } else if (base.status === 'found') {
    routes.push({ id: 'route', tone: 'primary', stops: stopsOf(base) });
  }
  const ports = DEMO_PORTS.filter((p) =>
    routes.some((r) => r.stops.some((s) => s.code === p.code)),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        <fieldset>
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">
            Sample shipment
          </legend>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <Button
                key={s.id}
                variant={s.id === sampleId ? 'primary' : 'secondary'}
                aria-label={`${s.label}${s.id === sampleId ? ' (selected)' : ''}`}
                onClick={() => {
                  setSampleId(s.id);
                  setClosed('');
                }}
              >
                {s.label}
              </Button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">
            Objective
          </legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(OBJECTIVE_LABELS) as Objective[]).map((o) => (
              <Button
                key={o}
                variant={o === objective ? 'primary' : 'secondary'}
                aria-label={`${OBJECTIVE_LABELS[o]}${o === objective ? ' (selected)' : ''}`}
                onClick={() => {
                  setObjective(o);
                  setClosed('');
                }}
              >
                {OBJECTIVE_LABELS[o]}
              </Button>
            ))}
          </div>
        </fieldset>
      </div>

      <MaritimeMapLazy
        ports={ports}
        routes={routes}
        disruptedCodes={closedHere ? [closed] : []}
        highlightCodes={[sample.from, sample.to]}
        height={340}
        fit="route"
        ariaLabel={`Map of the ${OBJECTIVE_LABELS[objective].toLowerCase()} route for ${sample.label}`}
      />

      <div className="grid gap-4 md:grid-cols-2" aria-live="polite">
        {sim ? (
          <>
            {sim.baseline && <Metrics route={sim.baseline} title="Before the closure" />}
            {sim.disrupted ? (
              <Metrics route={sim.disrupted} title="Proposed route" />
            ) : (
              <Card className="p-4 text-sm text-fg">No alternative route exists.</Card>
            )}
            <Card className="p-4 text-sm text-fg md:col-span-2">{sim.explanation}</Card>
          </>
        ) : (
          base.status === 'found' && (
            <Metrics route={base} title={`${OBJECTIVE_LABELS[objective]} route`} />
          )
        )}
      </div>

      <Card className="p-4">
        <h3 className="text-sm font-bold text-fg">What if a port closes?</h3>
        <p className="mt-1 text-xs text-muted">
          You start the simulation. Nothing is rerouted automatically, and nothing is saved.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {onRoute.length === 0 && (
            <p className="text-sm text-muted">This route has no stop between the two ports.</p>
          )}
          {onRoute.map((code) => (
            <Button
              key={code}
              variant={closed === code ? 'danger' : 'secondary'}
              aria-label={`${closed === code ? 'Reopen' : 'Close'} ${DEMO_PORTS.find((p) => p.code === code)?.name ?? code}`}
              onClick={() => setClosed(closed === code ? '' : code)}
            >
              {closed === code ? 'Reopen ' : 'Close '}
              {DEMO_PORTS.find((p) => p.code === code)?.name ?? code}
            </Button>
          ))}
        </div>
      </Card>
      <p className="text-xs text-muted">
        Ports, lanes, times, costs and risk scores are illustrative. Routes come from the same A*
        search the real app uses.
      </p>
    </div>
  );
}

// ---------- News snapshot ----------

function SnapshotPanel() {
  const ageSeconds = Math.max(0, (Date.now() - Date.parse(NEWS_SNAPSHOT_SAVED_AT)) / 1000);
  return (
    <div className="space-y-4">
      <div role="note" className="rounded-xl bg-warn-soft p-3 text-sm text-fg">
        <p className="font-semibold">Saved snapshot, not live</p>
        <p className="mt-0.5 text-muted">
          These are real reports saved on {formatUtc(NEWS_SNAPSHOT_SAVED_AT)} (
          {formatAge(ageSeconds)}). They may be outdated, and media reports are not official
          confirmation. Sign in to see the current World Monitor and Energy Watch.
        </p>
      </div>
      <ul className="grid gap-3 md:grid-cols-2">
        {NEWS_SNAPSHOT.map((e) => (
          <li key={e.id}>
            <Card as="article" className="h-full p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>{CATEGORY_LABELS[e.category as CategoryId] ?? e.category}</Badge>
                <Badge tone="warn">
                  {SOURCE_CLASS_LABELS[e.sourceClass as SourceClassId] ?? e.sourceClass}
                </Badge>
              </div>
              <h3 className="mt-2 text-sm font-semibold leading-snug text-fg">
                <a
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  {e.headline}
                  <span className="sr-only"> (opens the original article in a new tab)</span>
                </a>
              </h3>
              <p className="mt-2 text-xs text-muted">
                {e.source}. Published {formatUtc(e.publishedAt) ?? 'at an unknown time'}.
              </p>
            </Card>
          </li>
        ))}
      </ul>
      <Card className="p-4 text-sm text-muted">
        Energy Watch shows the Brent price from the U.S. Energy Information Administration. The demo
        does not show prices, because a saved price would look current when it is not.
      </Card>
    </div>
  );
}

// ---------- Copilot preview ----------

function CopilotPanel() {
  const [picked, setPicked] = useState<number | null>(null);
  const reduce = useReducedMotion();
  const answer = picked === null ? null : COPILOT_SCRIPT[picked];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-4">
        <h3 className="text-sm font-bold text-fg">Chimera Copilot, demonstration</h3>
        <p className="mt-1 text-xs text-muted">
          These answers are written in advance. They are not live Gemini responses and they do not
          use your data.
        </p>
        <ul className="mt-3 space-y-2">
          {COPILOT_SCRIPT.map((q, i) => (
            <li key={q.question}>
              <Button
                variant={picked === i ? 'primary' : 'secondary'}
                className="w-full justify-start text-left"
                onClick={() => setPicked(i)}
              >
                {q.question}
              </Button>
            </li>
          ))}
        </ul>
      </Card>
      <div aria-live="polite">
        <AnimatePresence mode="wait">
          {answer && (
            <motion.div
              key={picked}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Card className="p-4">
                <Badge tone="info">Demonstration response</Badge>
                <p className="mt-3 text-sm text-fg">{answer.answer}</p>
                <p className="mt-3 text-xs text-muted">{answer.note}</p>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
        {!answer && (
          <Card className="p-6 text-sm text-muted">Pick a question to see a sample answer.</Card>
        )}
      </div>
    </div>
  );
}

export default function DemoPage() {
  const [tab, setTab] = useState<TabId>('documents');
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Arrow keys move between tabs, as in the WAI-ARIA tabs pattern.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next =
      e.key === 'ArrowRight'
        ? i + 1
        : e.key === 'ArrowLeft'
          ? i - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? TABS.length - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    const t = TABS[(next + TABS.length) % TABS.length];
    if (t) {
      setTab(t.id);
      refs.current[t.id]?.focus();
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div
        role="status"
        className="mb-6 rounded-xl border border-warn bg-warn-soft p-3 text-sm font-semibold text-warn"
      >
        DEMO MODE. Synthetic data. No real shipment operations.
      </div>
      <ScrollReveal>
        <h1 className="text-3xl font-bold tracking-tight text-fg sm:text-4xl">
          Try PortChimera without an account
        </h1>
        <p className="mt-3 max-w-2xl text-muted">
          Everything on this page runs in your browser on made-up documents and an illustrative port
          network. The cross-check and the route search are the same code the real app uses.
          Shipment {DEMO_SHIPMENT.number}: {DEMO_SHIPMENT.goods}.
        </p>
      </ScrollReveal>

      <div
        role="tablist"
        aria-label="Demo sections"
        onKeyDown={onKey}
        className="mt-8 flex gap-1 overflow-x-auto border-b border-line"
      >
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            ref={(el) => {
              refs.current[id] = el;
            }}
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
              tab === id ? 'border-accent text-fg' : 'border-transparent text-muted hover:text-fg'
            }`}
          >
            <Icon size={16} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`panel-${tab}`}
        aria-labelledby={`tab-${tab}`}
        tabIndex={0}
        className="mt-6"
      >
        {tab === 'documents' && <DocumentsPanel />}
        {tab === 'routing' && <RoutingPanel />}
        {tab === 'intelligence' && <SnapshotPanel />}
        {tab === 'copilot' && <CopilotPanel />}
      </div>

      <p className="mt-10 flex items-center gap-2 text-xs text-muted">
        <XCircle size={14} aria-hidden="true" /> This demo cannot read, change or delete any real
        record.
      </p>
    </div>
  );
}
