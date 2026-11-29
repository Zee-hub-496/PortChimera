import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShieldCheck, Ship } from 'lucide-react';
import ExposureCard from '../components/ExposureCard.tsx';
import FadeIn from '../components/FadeIn.tsx';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LinkButton,
  PageHeader,
  Skeleton,
} from '../components/uiKit.ts';
import {
  EXPOSURE_STATE_LABELS,
  EXPOSURE_STATE_MEANINGS,
  EXPOSURE_STATE_TONES,
  describeNews,
  formatRoutePath,
  shipmentOptionLabel,
} from '../lib/exposureView.ts';
import { getExposure, listShipmentChoices } from '../lib/intelligenceApi.ts';
import { useAsync } from '../lib/useAsync.ts';

const FIELD =
  'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';

const loadShipments = () => listShipmentChoices();

export function ExposureView({ shipmentId }: { shipmentId: string }) {
  const load = useCallback(() => getExposure(shipmentId), [shipmentId]);
  const { data, error, loading, reload } = useAsync(load);

  if (error && !data) {
    return (
      <ErrorState
        title="Could not check this shipment"
        message={error}
        action={
          <Button variant="secondary" onClick={() => reload(false)}>
            Try again
          </Button>
        }
      />
    );
  }
  if (!data) {
    return (
      <div className="flex flex-col gap-3" aria-label="Checking exposure" aria-busy="true">
        <Skeleton className="h-28" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const news = describeNews(data.news, data.eventsChecked);
  const state = data.assessment?.state ?? 'NO_KNOWN_EXPOSURE';
  const items = data.assessment?.items ?? [];

  return (
    <FadeIn className="flex flex-col gap-4">
      <Card as="section" aria-label="Summary" className="p-4">
        {data.route.status === 'found' ? (
          <>
            <p className="text-xs font-semibold text-muted">
              Planned route (fastest, illustrative data)
            </p>
            <p className="mt-1 text-sm font-medium">{formatRoutePath(data.route.path)}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2" role="status">
              <Badge tone={EXPOSURE_STATE_TONES[state]}>{EXPOSURE_STATE_LABELS[state]}</Badge>
              <span className="text-sm text-fg">{EXPOSURE_STATE_MEANINGS[state]}</span>
            </div>
          </>
        ) : (
          <p role="status" className="text-sm text-fg">
            This shipment has no route in the network, so there is nothing to compare.
          </p>
        )}
        <p
          className={`mt-3 rounded-lg p-2 text-sm ${news.tone === 'warn' ? 'bg-warn-soft text-fg' : 'bg-surface-2 text-muted'}`}
        >
          {news.text}
        </p>
        <div className="mt-3 flex gap-2">
          <Button
            variant="ghost"
            onClick={() => reload(false)}
            disabled={loading}
            aria-busy={loading}
          >
            Check again
          </Button>
          <LinkButton to="/intelligence/world-monitor" variant="ghost">
            Open World Monitor
          </LinkButton>
        </div>
      </Card>

      {items.length === 0 && data.route.status === 'found' && (
        <EmptyState
          icon={ShieldCheck}
          title="No reports touch this route"
          description="None of the reports checked name a place or sea region on this route. New reports can appear at any time."
        />
      )}

      {items.length > 0 && (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.eventId}>
              <ExposureCard
                item={item}
                shipmentId={data.shipment.id}
                canSimulate={data.simulatableEventIds.includes(item.eventId)}
              />
            </li>
          ))}
        </ul>
      )}

      <p className="text-xs text-muted">{data.notice}</p>
    </FadeIn>
  );
}

export default function ShipmentExposure() {
  const [params, setParams] = useSearchParams();
  const shipments = useAsync(loadShipments);
  const wanted = params.get('shipment') ?? '';
  const [selected, setSelected] = useState(wanted);

  // Pick the first shipment when none is chosen yet.
  useEffect(() => {
    const first = shipments.data?.[0];
    if (!selected && first) setSelected(first.id);
  }, [shipments.data, selected]);

  const choose = (id: string) => {
    setSelected(id);
    setParams(id ? { shipment: id } : {}, { replace: true });
  };

  return (
    <div>
      <PageHeader
        title="Shipment Exposure"
        description="Compare reported maritime events with the planned route of one of your shipments. The comparison is geographic and rule-based. It never changes a shipment."
      />

      {shipments.error && !shipments.data && (
        <ErrorState title="Could not load your shipments" message={shipments.error} />
      )}
      {!shipments.data && !shipments.error && <Skeleton className="h-10" />}

      {shipments.data && shipments.data.length === 0 && (
        <EmptyState
          icon={Ship}
          title="No shipments yet"
          description="Create a shipment first. Its route is then compared with recent maritime reports."
          action={<LinkButton to="/shipments">Go to shipments</LinkButton>}
        />
      )}

      {shipments.data && shipments.data.length > 0 && (
        <>
          <label className="mb-4 block max-w-xl">
            <span className="mb-1 block text-xs font-semibold text-muted">Shipment</span>
            <select value={selected} onChange={(e) => choose(e.target.value)} className={FIELD}>
              {shipments.data.map((s) => (
                <option key={s.id} value={s.id}>
                  {shipmentOptionLabel(s)}
                </option>
              ))}
            </select>
          </label>
          {selected && <ExposureView key={selected} shipmentId={selected} />}
        </>
      )}
    </div>
  );
}
