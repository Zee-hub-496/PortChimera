import { useOutletContext } from 'react-router-dom';
import { PageHeader, Skeleton } from '../components/uiKit.ts';
import { ExposureView } from './ShipmentExposure.tsx';

interface Ctx {
  shipment: { id: string } | null;
}

/** The Intelligence tab of one shipment: the same exposure check as the Shipment Exposure page. */
export default function ShipmentIntelligence() {
  const { shipment } = useOutletContext<Ctx>();
  return (
    <div>
      <PageHeader
        title="Intelligence"
        description="Reported maritime events compared with this shipment's planned route. The comparison is rule-based and never changes the shipment."
      />
      {shipment ? <ExposureView shipmentId={shipment.id} /> : <Skeleton className="h-40" />}
    </div>
  );
}
