import { Link, useOutletContext } from 'react-router-dom';
import { AlertTriangle, FileText, Radar, Route as RouteIcon } from 'lucide-react';
import { STATUS_LABELS, statusTone } from '../lib/overviewStats.js';
import { Badge, Card, PageHeader, Skeleton } from '../components/ui.jsx';
import { AnimatedPath } from '../components/motion/AnimatedPath.tsx';

const LINKS = [
  {
    to: 'documents',
    label: 'Documents',
    text: 'Upload and review the shipment documents.',
    Icon: FileText,
  },
  {
    to: 'cross-check',
    label: 'Cross-check',
    text: 'Look for possible inconsistencies between documents.',
    Icon: AlertTriangle,
  },
  {
    to: 'route',
    label: 'Route',
    text: 'See an illustrative route between the ports.',
    Icon: RouteIcon,
  },
  {
    to: 'intelligence',
    label: 'Intelligence',
    text: 'Compare recent maritime reports with the route.',
    Icon: Radar,
  },
];

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm text-fg">{children}</dd>
    </div>
  );
}

// Origin and destination joined by a line that draws itself. It shows the two ports, not a route.
function RouteStrip({ origin, destination }) {
  if (!origin || !destination) return null;
  return (
    <div className="mb-5 flex items-center gap-3 rounded-xl bg-surface-2 p-4">
      <div className="text-sm">
        <p className="font-semibold text-fg">{origin.name}</p>
        <p className="font-mono text-xs text-muted">{origin.code}</p>
      </div>
      <svg viewBox="0 0 200 20" className="h-5 min-w-0 flex-1 text-accent" aria-hidden="true">
        <circle cx="6" cy="10" r="4" fill="currentColor" />
        <AnimatedPath d="M10 10 H190" stroke="currentColor" strokeWidth={2.5} inView={false} />
        <circle cx="194" cy="10" r="4" fill="currentColor" />
      </svg>
      <div className="text-right text-sm">
        <p className="font-semibold text-fg">{destination.name}</p>
        <p className="font-mono text-xs text-muted">{destination.code}</p>
      </div>
    </div>
  );
}

const portText = (port) =>
  port ? (
    <>
      {port.name} <span className="font-mono text-muted">({port.code})</span>
    </>
  ) : (
    'Unknown'
  );

export default function ShipmentOverview() {
  const { shipment } = useOutletContext();

  return (
    <div>
      <PageHeader title="Shipment overview" description="The details stored for this shipment." />
      {!shipment ? (
        <Skeleton className="h-40" />
      ) : (
        <Card className="p-5">
          <RouteStrip origin={shipment.origin} destination={shipment.destination} />
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Detail label="Shipment number">
              <span className="font-mono">{shipment.shipmentNumber}</span>
            </Detail>
            <Detail label="Status">
              <Badge tone={statusTone(shipment.status)}>
                {STATUS_LABELS[shipment.status] ?? shipment.status}
              </Badge>
            </Detail>
            <Detail label="Incoterm">
              {shipment.incoterm ? (
                <span className="font-mono">{shipment.incoterm}</span>
              ) : (
                'Not set'
              )}
            </Detail>
            <Detail label="Origin">{portText(shipment.origin)}</Detail>
            <Detail label="Destination">{portText(shipment.destination)}</Detail>
            {shipment.createdAt && (
              <Detail label="Created">{new Date(shipment.createdAt).toLocaleDateString()}</Detail>
            )}
          </dl>
        </Card>
      )}
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {LINKS.map(({ to, label, text, Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex h-full flex-col gap-2 rounded-xl border border-line bg-surface p-4 shadow-card hover:bg-surface-2"
            >
              <Icon size={18} className="text-accent" aria-hidden="true" />
              <span className="font-bold text-fg">{label}</span>
              <span className="text-sm text-muted">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
