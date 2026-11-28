import { useState } from 'react';
import { ExternalLink, FlaskConical, Route as RouteIcon } from 'lucide-react';
import type { ExposureItem, ExposureSimulationResponse } from '@portchimera/core/v2';
import { Badge, Button, Card, LinkButton, Spinner } from './uiKit.ts';
import { simulateExposure } from '../lib/intelligenceApi.ts';
import {
  EXPOSURE_STATE_LABELS,
  EXPOSURE_STATE_TONES,
  SIMULATION_STATUS_LABELS,
  describeAdded,
  simulationTone,
} from '../lib/exposureView.ts';
import { SOURCE_CLASS_LABELS, SOURCE_CLASS_TONES, formatUtc } from '../lib/intelligenceView.ts';

function SimulationResult({ result }: { result: ExposureSimulationResponse }) {
  const added = describeAdded(result.added);
  return (
    <div role="status" className="mt-3 rounded-lg border border-line bg-surface-2 p-3 text-sm">
      <p className="flex flex-wrap items-center gap-2 font-semibold">
        What-if result
        <Badge tone={simulationTone(result.status)}>
          {SIMULATION_STATUS_LABELS[result.status] ?? result.status}
        </Badge>
      </p>
      <p className="mt-1 text-fg">{result.explanation}</p>
      {result.baseline && (
        <p className="mt-2">
          <span className="font-semibold">Planned route: </span>
          {result.baseline.pathNames.join(' > ')}
        </p>
      )}
      {result.disrupted && (
        <p className="mt-1">
          <span className="font-semibold">Alternative route: </span>
          {result.disrupted.pathNames.join(' > ')}
        </p>
      )}
      {added && (
        <p className="mt-1">
          <span className="font-semibold">Difference: </span>
          {added}
        </p>
      )}
      <p className="mt-2 text-xs text-muted">{result.notice}</p>
    </div>
  );
}

/** One report compared with the route: what it says, how it connects, what is and is not known. */
export default function ExposureCard({
  item,
  shipmentId,
  canSimulate,
}: {
  item: ExposureItem;
  shipmentId: string;
  canSimulate: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ExposureSimulationResponse | null>(null);
  const published = formatUtc(item.publishedAt);

  async function run() {
    setBusy(true);
    setError('');
    try {
      setResult(await simulateExposure(shipmentId, item.eventId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The what-if calculation failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card as="article" className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={EXPOSURE_STATE_TONES[item.state]}>{EXPOSURE_STATE_LABELS[item.state]}</Badge>
        <Badge tone={SOURCE_CLASS_TONES[item.sourceClass]}>
          {SOURCE_CLASS_LABELS[item.sourceClass]}
        </Badge>
      </div>
      <h3 className="mt-2 text-base font-semibold leading-snug">
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
          {item.headline}
          <ExternalLink
            size={14}
            aria-hidden="true"
            className="ml-1 inline-block align-[-2px] text-muted"
          />
          <span className="sr-only"> (opens the original article in a new tab)</span>
        </a>
      </h3>
      <p className="mt-1 text-xs text-muted">
        {item.source} · Published: {published ?? 'not provided'}
      </p>

      <dl className="mt-3 grid gap-3 text-sm md:grid-cols-2">
        <div className="md:col-span-2">
          <dt className="font-semibold">How it connects to the route</dt>
          <dd className="text-fg">{item.geographicConnection}</dd>
        </div>
        <div className="md:col-span-2">
          <dt className="font-semibold">Why it may matter</dt>
          <dd className="text-fg">{item.why}</dd>
        </div>
        <div>
          <dt className="font-semibold text-success">What is verified</dt>
          <dd>
            <ul className="mt-1 list-disc pl-5 text-fg">
              {item.verified.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt className="font-semibold text-warn">What is uncertain</dt>
          <dd>
            <ul className="mt-1 list-disc pl-5 text-fg">
              {item.uncertain.map((v) => (
                <li key={v}>{v}</li>
              ))}
            </ul>
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        <LinkButton to={`/shipments/${shipmentId}`} variant="secondary">
          <RouteIcon size={16} aria-hidden="true" /> View shipment
        </LinkButton>
        <LinkButton to={`/shipments/${shipmentId}/route`} variant="secondary">
          Open crisis simulator
        </LinkButton>
        {canSimulate ? (
          <Button variant="secondary" onClick={run} disabled={busy} aria-busy={busy}>
            <FlaskConical size={16} aria-hidden="true" /> Compare alternative routes
          </Button>
        ) : (
          <p className="self-center text-xs text-muted">
            This report does not map to a closure or port disruption the simulator can model, so
            there is no automatic comparison.
          </p>
        )}
      </div>
      {busy && <Spinner label="Calculating" className="mt-2" />}
      {error && (
        <p role="alert" className="mt-2 rounded-lg bg-danger-soft p-2 text-sm text-fg">
          {error}
        </p>
      )}
      {result && <SimulationResult result={result} />}
    </Card>
  );
}
