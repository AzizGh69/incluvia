import type { Alert, AlertPriority, AlertStatus, IssueCode } from '../api/schemas';
import { CRITERIA } from './ontology';

export const PRIORITY_LABELS: Record<AlertPriority, string> = { critical: 'Urgent', high: 'Important', medium: 'À surveiller' };

export const ALERT_STATUS_LABELS: Record<AlertStatus, string> = {
  new: 'Nouvelle', investigating: 'En cours d’examen', business_contacted: 'Établissement contacté',
  visit_requested: 'Nouvelle visite demandée', resolved: 'Réglée', dismissed: 'Écartée',
};

export const ISSUE_LABELS: Record<IssueCode, string> = {
  entrance: 'Entrée et rampe', circulation: 'Circulation à l’intérieur', toilets: 'Toilettes', equipment: 'Ascenseur ou parking',
  communication: 'Communication avec le personnel', information: 'Braille, audio et repères tactiles', staff: 'Accueil et aide',
  injury: 'Chute ou blessure', refused_entry: 'Accès refusé', trapped: 'Personne bloquée', discrimination: 'Humiliation ou discrimination',
  unsafe: 'Danger pour la sécurité',
};

const number = new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 1 });
const percent = (value: number) => (value < 0.01 ? 'moins de 1 %' : `${Math.round(value * 100)} %`);

export function alertTitle({ kind, issue }: Pick<Alert, 'kind' | 'issue'>): string {
  if (kind === 'rating_drop' || !issue) return 'Baisse inhabituelle des notes';
  return `${kind === 'incident' ? 'Incident signalé' : 'Problème répété'} : ${ISSUE_LABELS[issue].toLowerCase()}`;
}

/** Why the alert exists, in sentences, from its numbers only. */
export function alertReasons({ kind, facts }: Pick<Alert, 'kind' | 'facts'>): string[] {
  const { people, days } = facts;
  const reasons: string[] = [];
  if (kind === 'rating_drop') {
    reasons.push(`La moyenne est passée de ${number.format(facts.previous_average ?? 0)} à ${number.format(facts.recent_average ?? 0)} étoiles : ${people} personnes sur les ${days} derniers jours, ${facts.previous_count} avant.`);
    if (facts.chance !== null) reasons.push(`Une telle baisse par hasard est peu probable (${percent(facts.chance)}).`);
  } else if (kind === 'incident') {
    reasons.push(people === 1
      ? 'Une personne raconte un incident grave. Un seul avis suffit pour alerter : il reste à vérifier.'
      : `${people} personnes racontent un incident grave sur ${days} jours.`);
  } else {
    reasons.push(`${people} personnes différentes signalent le même problème sur ${days} jours.`);
  }
  if (facts.contradicts.length > 0) {
    reasons.push(`Ces avis contredisent la dernière visite, qui avait noté « respecté » pour : ${facts.contradicts.map((code) => CRITERIA[code].label.toLowerCase()).join(', ')}.`);
  }
  return reasons;
}
