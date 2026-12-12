import { Ban, CircleCheck, CircleDashed, CircleHelp, CircleX, ClipboardCheck, Clock, Contrast, MinusCircle, Pencil, TriangleAlert, type LucideIcon } from 'lucide-react';
import { StatusLabel } from '@dauphine-ey/ui';
import type { AccountStatus, RequestStatus, RequestType } from '../api/schemas';
import { STATE_LABELS, type CriterionState } from '../domain/coverage';
import { MISSION_LABELS, type MissionStatus } from '../domain/workflow';
import { Pill, type PillTone } from './common';

const uiStatus = {
  pending: 'pending', visit_planned: 'visitPlanned', visited: 'visited', published: 'published', rejected: 'rejected',
} as const;
export const RequestStatusLabel = ({ status }: { status: RequestStatus }) => <StatusLabel status={uiStatus[status]} />;

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pending: 'En attente', visit_planned: 'Visite planifiée', visited: 'Visitée, à confirmer', published: 'Publiée', rejected: 'Refusée',
};
export const REQUEST_TYPE_LABELS: Record<RequestType, string> = { opening: 'Ouverture', update: 'Mise à jour' };

type Look = [PillTone, LucideIcon];

const missionLooks: Record<MissionStatus, Look> = {
  assigned: ['wait', Clock], accepted: ['active', CircleCheck], declined: ['stop', Ban], in_progress: ['active', Pencil],
  submitted: ['wait', ClipboardCheck], under_review: ['active', ClipboardCheck], returned: ['wait', CircleHelp],
  confirmed: ['done', CircleCheck], rejected: ['stop', CircleX],
};
export function MissionLabel({ status }: { status: MissionStatus }) {
  const [tone, Icon] = missionLooks[status];
  return <Pill tone={tone} Icon={Icon}>{MISSION_LABELS[status]}</Pill>;
}

const accountLooks: Record<AccountStatus, [...Look, string]> = {
  pending: ['wait', Clock, 'À approuver'], active: ['done', CircleCheck, 'Actif'], suspended: ['stop', Ban, 'Suspendu'],
};
export function AccountStatusLabel({ status }: { status: AccountStatus | undefined }) {
  if (!status) return <span className="text-ink-muted">Non suivi par le serveur</span>;
  const [tone, Icon, label] = accountLooks[status];
  return <Pill tone={tone} Icon={Icon}>{label}</Pill>;
}

const stateLooks: Record<CriterionState, Look> = {
  not_assessed: ['neutral', CircleDashed], awaiting_confirmation: ['wait', Clock], conflicting: ['stop', TriangleAlert],
  unknown: ['wait', CircleHelp], confirmed_met: ['done', CircleCheck], confirmed_partly_met: ['active', Contrast],
  confirmed_not_met: ['stop', CircleX], not_applicable: ['neutral', MinusCircle],
};
export function StateLabel({ state }: { state: CriterionState }) {
  const [tone, Icon] = stateLooks[state];
  return <Pill tone={tone} Icon={Icon}>{STATE_LABELS[state]}</Pill>;
}
