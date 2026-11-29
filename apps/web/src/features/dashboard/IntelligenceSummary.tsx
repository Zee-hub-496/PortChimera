import { ArrowRight, ExternalLink, Fuel, Radar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, ErrorState, Skeleton } from '../../components/uiKit.ts';
import { getEnergy, getNews } from '../../lib/intelligenceApi.ts';
import {
  CATEGORY_LABELS,
  energyFreshness,
  formatDay,
  formatPct,
  formatPrice,
  formatUtc,
  newsFreshness,
  pctTone,
} from '../../lib/intelligenceView.ts';
import { useAsync } from '../../lib/useAsync.ts';

const loadNews = () => getNews({ page: 1 });
const loadEnergy = () => getEnergy();

/**
 * Two small cards for the dashboard: the newest maritime reports and the Brent price. They load
 * on their own and fail on their own, so a slow news source never blocks the shipment numbers.
 * Everything shown comes from the same endpoints as the World Monitor and Energy Watch pages.
 */
export default function IntelligenceSummary() {
  const news = useAsync(loadNews);
  const energy = useAsync(loadEnergy);
  const items = news.data?.items.slice(0, 3) ?? [];
  const note = news.data ? newsFreshness(news.data.meta) : null;
  const energyNote = energy.data ? energyFreshness(energy.data) : null;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card as="section" aria-labelledby="dash-news" className="p-4 lg:col-span-2">
        <div className="flex items-center justify-between gap-2">
          <h2 id="dash-news" className="flex items-center gap-2 text-base font-bold">
            <Radar size={16} className="text-accent" aria-hidden="true" /> Latest maritime reports
          </h2>
          <Link
            to="/intelligence/world-monitor"
            className="inline-flex items-center gap-1 text-sm font-semibold text-accent"
          >
            World Monitor <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {news.error && (
          <ErrorState
            className="mt-3"
            message={news.error}
            action={
              <Button variant="secondary" onClick={() => news.reload(false)}>
                Try again
              </Button>
            }
          />
        )}
        {!news.data && !news.error && (
          <div className="mt-3 space-y-2" aria-busy="true">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        )}
        {news.data && items.length === 0 && (
          <p className="mt-3 text-sm text-muted">No reports are available right now.</p>
        )}
        {items.length > 0 && (
          <ul className="mt-3 divide-y divide-line">
            {items.map((e) => (
              <li key={e.id} className="py-2">
                <a
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-fg hover:underline"
                >
                  {e.headline}
                  <ExternalLink size={12} aria-hidden="true" className="ml-1 inline text-muted" />
                  <span className="sr-only"> (opens the original article in a new tab)</span>
                </a>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <Badge>{CATEGORY_LABELS[e.category]}</Badge>
                  <span>{e.source}</span>
                  <span>{formatUtc(e.publishedAt) ?? 'time unknown'}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
        {note && (
          <p className="mt-2 text-xs text-muted">
            {note.title}. {note.text}
          </p>
        )}
      </Card>

      <Card as="section" aria-labelledby="dash-energy" className="p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="dash-energy" className="flex items-center gap-2 text-base font-bold">
            <Fuel size={16} className="text-accent" aria-hidden="true" /> Brent crude
          </h2>
          <Link
            to="/intelligence/energy"
            className="inline-flex items-center gap-1 text-sm font-semibold text-accent"
          >
            Energy Watch <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {energy.error && (
          <ErrorState
            className="mt-3"
            message={energy.error}
            action={
              <Button variant="secondary" onClick={() => energy.reload(false)}>
                Try again
              </Button>
            }
          />
        )}
        {!energy.data && !energy.error && <Skeleton className="mt-3 h-20" />}
        {energy.data?.state === 'NOT_CONFIGURED' && (
          <p className="mt-3 text-sm text-muted">Energy data is not set up on the server yet.</p>
        )}
        {energy.data?.state === 'OK' && energy.data.summary && (
          <div className="mt-3">
            <p className="tabular text-3xl font-semibold tracking-tight">
              {formatPrice(energy.data.summary.latest.value)}
            </p>
            <p className="text-sm text-muted">{energy.data.unit}</p>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
              <span>Price date: {formatDay(energy.data.summary.latest.date)}</span>
              <Badge tone={pctTone(energy.data.summary.dailyChangePct)}>
                {formatPct(energy.data.summary.dailyChangePct)} daily
              </Badge>
            </p>
            {energyNote && (
              <p className="mt-2 text-xs text-muted">
                {energyNote.title}. {energyNote.text}
              </p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
