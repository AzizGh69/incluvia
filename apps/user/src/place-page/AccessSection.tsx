import { useState } from 'react';
import { Armchair, Braces, Captions, CircleHelp, ClipboardList, Dog, Hand, MessageSquareText, Move, ScanText, SquareParking, Store, Toilet, Type, DoorOpen, BellRing, type LucideIcon } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { NeedIcon, ScoreBadge, cx, useUi } from '@dauphine-ey/ui';
import type { CriterionFinding } from '../api/types';
import { STATUS, itemFindings, needLevel, type ItemFinding } from '../data/dimensions';
import type { Declared, Place } from '../data/places';
import { NEEDS, type Need } from '../data/scores';
import { MoreButton } from '../components/MoreButton';
import { LevelIcon } from '../places/NeedLevels';
import { usePlaces } from '../places/PlacesContext';
import { StatusIcon, StatusKey } from '../places/StatusIcon';

const ITEM_ICONS: Record<string, LucideIcon> = {
  entrance: DoorOpen, circulation: Move, seating: Armchair, restrooms: Toilet, parking: SquareParking,
  braille: Type, assistanceDogs: Dog, tactile: Braces, screenReader: ScanText,
  written: MessageSquareText, visualAlerts: BellRing, signLanguage: Hand, captions: Captions,
};

interface Props { place: Pick<Place, 'scores' | 'verified'>; criteria: CriterionFinding[]; declared: Declared; full: boolean }

/**
 * The accessibility of a place, by dimension and never as one number. In the summary, the first
 * things seen for each, and "see more" opens the rest there. In the full profile, everything, with what nobody has checked yet.
 */
export function AccessSection({ place, criteria, declared, full }: Props) {
  const { needs } = usePlaces();
  const order = [...NEEDS].sort((a, b) => Number(needs.includes(b)) - Number(needs.includes(a)));
  return (
    <div className="grid gap-3">
    <StatusKey />
    <div className={full ? 'grid items-start gap-4 @3xl:grid-cols-2 @6xl:grid-cols-3' : 'grid gap-2.5'}>
      {order.map((need) => (
        <Dimension key={need} need={need} place={place} full={full} items={itemFindings(need, criteria)} declared={declared} mine={needs.includes(need)} />
      ))}
    </div>
    {full && <General criteria={criteria.filter((c) => c.needs.length === 0)} />}
    </div>
  );
}

/** What the visit recorded without a score: no need is judged on it, such as the ambiance (D-52). */
function General({ criteria }: { criteria: CriterionFinding[] }) {
  const { t } = useTranslation();
  if (criteria.length === 0) return null;
  return (
    <section className="rounded-2xl border border-line-subtle p-3">
      <div className="flex items-center gap-x-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-ink"><ClipboardList aria-hidden className="size-5.5" /></span>
        <h4 className="font-bold">{t('criteriaSection.general')}</h4>
      </div>
      <ul className="mt-2.5 grid gap-px border-t border-line-subtle pt-1">
        {criteria.map(({ criterion, result, note }) => (
          <li key={criterion} className="py-1.5">
            <p className="flex items-center justify-between gap-x-2">
              <span className="text-sm font-semibold">{t(`criteriaSection.criteria.${criterion}`)}</span>
              <StatusIcon status={STATUS[result]} />
            </p>
            {note && <p dir="auto" className="text-sm text-ink-muted">{note}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Dimension({ need, place, items, declared, full, mine }: { need: Need; items: ItemFinding[]; mine: boolean } & Pick<Props, 'place' | 'declared' | 'full'>) {
  const { t } = useTranslation();
  const { strings } = useUi();
  const level = needLevel(place, need);
  const [open, setOpen] = useState(false);
  const all = full || open;
  const known = items.filter((item) => item.status !== 'unknown' || declared[item.id]);
  const shown = all ? items : known.slice(0, 2);
  const Title = full ? 'h4' : 'h3';
  return (
    <section className={cx('rounded-2xl border p-3', mine ? 'border-accent' : 'border-line-subtle')}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-ink"><NeedIcon need={need} className="size-5.5" /></span>
        <div className="min-w-32 flex-1">
          <Title className="font-bold">{strings.needs[need]}</Title>
          {mine && <p className="text-xs font-semibold text-accent">{t('access.mine')}</p>}
        </div>
        {full && place.scores
          ? <ScoreBadge score={place.scores[need]} need={need} size="sm" />
          : <LevelIcon level={level} />}
      </div>
      {shown.length > 0 && (
        <ul className="mt-2.5 grid gap-px border-t border-line-subtle pt-1">
          {shown.map((item) => {
            const ItemIcon = ITEM_ICONS[item.id] ?? CircleHelp;
            return (
              <li key={item.id} className={cx('flex gap-2.5 py-1.5', open && 'reveal')}>
                <ItemIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-ink-muted" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center justify-between gap-x-2">
                    <span className="text-sm font-semibold">{t(`access.items.${item.id}` as 'access.items.entrance')}</span>
                    <StatusIcon status={item.status} />
                  </p>
                  {all && item.note && <p dir="auto" className="text-sm text-ink-muted">{item.note}</p>}
                  {declared[item.id] && (
                    <p className="mt-0.5 flex items-start gap-1.5 text-sm text-listed-ink">
                      <Store aria-hidden className="mt-0.5 size-4 shrink-0" />
                      <span><span className="font-semibold">{t('access.declared')}</span> <bdi>{declared[item.id]}</bdi></span>
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {!full && items.length > 0 && <MoreButton open={open} onToggle={() => setOpen(!open)} about={strings.needs[need]} className="-mb-1.5" />}
    </section>
  );
}
