import { NeedIcon, ScoreBadge } from '@dauphine-ey/ui';
import type { AuditDetails, Evidence, Score } from '../../api/schemas';
import { scoreBasis } from '../../domain/scores';
import { AREA_LABELS, CRITERIA, SOURCE_LABELS, type Area } from '../../domain/ontology';

function EvidenceGroup({ title, items }: { title: string; items: Evidence[] }) {
  if (!items.length) return null;
  return (
    <div>
      <h4 className="font-medium">{title}</h4>
      <ul className="list-disc ps-5">
        {items.map((item) => (
          <li key={item.criterion}>
            {CRITERIA[item.criterion].label}{item.note && ` : ${item.note}`}
            {item.source === 'staff_statement' && <strong> ({SOURCE_LABELS.staff_statement})</strong>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ScoreHeading({ area }: { area: Area }) {
  return (
    <h3 className="flex items-center gap-2 text-lg font-semibold">
      <NeedIcon need={area} className="size-5 shrink-0 text-brand-700" /> {AREA_LABELS[area]}
    </h3>
  );
}

/** A suggested score is never shown alone: here are the observations it comes from, and what is not known. */
export function ScoreExplanation({ area, audit, score }: { area: Area; audit: AuditDetails; score: Score | undefined }) {
  const basis = scoreBasis(area, audit);
  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap items-center gap-2">
        <span className="text-ink-muted">Suggéré par l’assistant :</span>
        {score?.invalid ? (
          <strong className="text-danger">score illisible ou hors de 0 à 10, ignoré</strong>
        ) : score?.suggested_value != null ? (
          <ScoreBadge score={score.suggested_value} need={area} size="sm" />
        ) : (
          <strong>aucun score</strong>
        )}
      </p>
      {score?.reason
        ? <p>{score.reason}</p>
        : score && !score.invalid && score.suggested_value !== null && (
            <p className="text-ink-muted">Plus d’explication : un critère a changé depuis la suggestion.</p>
          )}
      <details>
        <summary className="cursor-pointer font-medium text-brand-700">Voir les observations</summary>
        <div className="mt-2 flex flex-col gap-2 text-sm">
          <EvidenceGroup title="Favorable" items={basis.positive} />
          <EvidenceGroup title="Partiel" items={basis.mixed} />
          <EvidenceGroup title="Défavorable" items={basis.negative} />
          <EvidenceGroup title="Non applicable, sans effet sur le score" items={basis.notApplicable} />
          {basis.unknown.length > 0 && <p><strong>Inconnu :</strong> {basis.unknown.join(', ')}.</p>}
        </div>
      </details>
    </div>
  );
}
