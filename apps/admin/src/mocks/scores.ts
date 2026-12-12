import type { Evidence, Score } from '../api/schemas';
import { AREAS, CRITERIA, NEED_CODES, type Area } from '../domain/ontology';

const points = { met: 9, partly_met: 5.5, not_met: 2 };
const round = (value: number) => Math.round(value * 10) / 10;
const mean = (values: number[]) => (values.length ? round(values.reduce((sum, value) => sum + value, 0) / values.length) : null);

/**
 * ILLUSTRATIVE ONLY. The project has no scoring formula (CONTEXT.md D-31): the real suggestions come from the AI
 * of the backend. This average only gives the demo plausible numbers.
 */
export function demoScores(evidence: Evidence[]): Omit<Score, 'invalid'>[] {
  const usable = evidence.filter((item) => item.result !== 'not_applicable');
  const of = (area: Area) => usable.filter((item) => area === 'overall' || CRITERIA[item.criterion].needs.includes(area));
  const values = Object.fromEntries(
    NEED_CODES.map((need) => [need, mean(of(need).map((item) => points[item.result as keyof typeof points]))]),
  ) as Record<Area, number | null>;
  values.overall = mean(NEED_CODES.map((need) => values[need]).filter((value) => value !== null));
  return AREAS.map((area) => ({
    area,
    suggested_value: values[area],
    confirmed_value: null,
    reason: values[area] === null ? null : explain(of(area)),
    criteria: of(area).map((item) => item.criterion),
    correction_reason: null,
  }));
}

function explain(evidence: Evidence[]): string {
  const names = (result: Evidence['result']) =>
    evidence.filter((item) => item.result === result).map((item) => CRITERIA[item.criterion].label.toLowerCase()).join(', ');
  const parts = [
    names('met') && `Points favorables : ${names('met')}.`,
    names('partly_met') && `Points partiels : ${names('partly_met')}.`,
    names('not_met') && `Obstacles : ${names('not_met')}.`,
  ];
  return parts.filter(Boolean).join(' ');
}
