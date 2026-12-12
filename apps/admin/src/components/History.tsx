import { Card } from '@dauphine-ey/ui';
import type { Mission } from '../api/schemas';
import { formatDateTime } from './common';

/** Who did what, and why, newest first. */
export function History({ missions }: { missions: Mission[] }) {
  const steps = missions.flatMap((mission) => mission.history).sort((a, b) => b.at.localeCompare(a.at));
  return (
    <Card as="section" headingLevel={2} title="Historique">
      <ol className="flex flex-col divide-y divide-line-subtle">
        {steps.map((step, index) => (
          <li key={index} className="py-3">
            <p className="font-medium">{step.action}</p>
            <p className="text-sm text-ink-muted">{step.by}, {formatDateTime(step.at)}</p>
            {step.reason && <p>« {step.reason} »</p>}
          </li>
        ))}
      </ol>
    </Card>
  );
}
