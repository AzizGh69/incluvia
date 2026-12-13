import { useQueries } from '@tanstack/react-query';
import { Cpu, Phone, SlidersHorizontal } from 'lucide-react';
import { Link } from 'react-router';
import { useLanguage, useListFormat, useTranslation } from '@dauphine-ey/i18n';
import { NeedIcon, cx, useUi } from '@dauphine-ey/ui';
import { needLevel } from '../data/dimensions';
import { governorateLabel } from '../data/governorates';
import { BusinessLink } from '../components/BusinessLink';
import { setPreferencesOpen } from '../components/preferencesOpen';
import type { Place, PlaceDetails } from '../data/places';
import { establishmentQuery } from '../data/queries';
import { NEEDS } from '../data/scores';
import { LevelIcon } from '../places/NeedLevels';
import { usePlaces } from '../places/PlacesContext';
import { Rating } from '../places/Rating';
import { VerifiedTag } from '../places/VerifiedTag';
import { isPlaceFact, type LocalResult } from './localAnswer';
import { PlaceCards, PlacesAside } from './RecommendedPlaces';

/** An answer made from the places themselves (localAnswer.ts). It always says that the AI did not write it. */
export function LocalAnswerView({ result, headingId, aside = false }: { result: LocalResult & { place?: PlaceDetails }; headingId: string; aside?: boolean }) {
  const { t } = useTranslation();
  const { strings, formatNumber } = useUi();
  const { language } = useLanguage();
  const list = useListFormat();
  const { places } = usePlaces();
  const found = result.ids.map((id) => places.find((p) => p.id === id)).filter((p) => p !== undefined);
  const { needs, criteria, governorate, city } = result.query;
  const used = [
    ...criteria.map((code) => t(`criteriaSection.criteria.${code}`)), ...needs.map((need) => strings.needs[need]),
    ...(governorate ? [governorateLabel(governorate, language)] : city ? [city] : []),
  ];
  if (result.kind === 'say') return <Sentence result={result} />;
  const lead = found.length === 0 ? t('local.nothing')
    : result.kind === 'compare' ? t('local.compare')
    : result.elsewhere ? t('local.elsewhere', { place: governorate ? governorateLabel(governorate, language) : city })
    : result.said === 'count' ? t('local.say.count', { count: result.total ?? found.length, n: formatNumber(result.total ?? found.length) })
    : t('local.found');
  return (
    <div className="grid gap-2.5 whitespace-normal">
      <p>{lead}</p>
      {result.kind === 'places' && used.length > 0 && <p className="text-sm">{t('local.used', { list: list(used) })}</p>}
      {found.length > 0 && (result.kind === 'compare' ? <Comparison places={found} /> : aside ? <PlacesAside /> : <PlaceCards headingId={headingId} items={found.map((place) => ({ place }))} />)}
      <p className="flex items-start gap-1.5 text-xs text-ink-muted"><Cpu aria-hidden className="mt-0.5 size-3.5 shrink-0" />{t('local.noAi')}</p>
    </div>
  );
}

const small = 'inline-flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-xl border border-accent bg-surface px-3 text-sm font-semibold text-accent-ink hover:bg-accent-soft';

/** A fixed text of the interface, or a fact copied from the profile. What the profile does not hold is said to be missing. */
function Sentence({ result: { said = 'unknown', place } }: { result: LocalResult & { place?: PlaceDetails } }) {
  const { t } = useTranslation();
  const name = place?.name ?? '';
  const missing = isPlaceFact(said) && (said === 'hours' || said === 'price' || (said === 'phone' && !place?.phone));
  return (
    <div className="grid gap-2 whitespace-normal">
      <p>
        {missing ? t('local.say.notInProfile', { name })
          : said === 'address' ? <>{t('local.say.address', { name })} <bdi className="font-semibold">{place?.address}</bdi></>
          : said === 'phone' ? t('local.say.phone', { name })
          : t(`local.say.${said as 'greeting'}`)}
      </p>
      {(missing || said === 'phone') && place?.phone && <a href={`tel:${place.phone.replace(/\s/g, '')}`} dir="ltr" className={small}><Phone aria-hidden className="size-4" />{place.phone}</a>}
      {place && <Link to={`/place/${place.id}`} className="font-semibold text-accent underline underline-offset-4">{t('local.say.open')}</Link>}
      {said === 'business' && <BusinessLink className="-ms-2" />}
      {said === 'preferences' && <button type="button" onClick={() => setPreferencesOpen(true)} className={small}><SlidersHorizontal aria-hidden className="size-4" />{t('preferences.button')}</button>}
    </div>
  );
}

/** The same places, beside the map. */
export function LocalPlaces({ ids, headingId }: { ids: string[]; headingId: string }) {
  const { places } = usePlaces();
  const found = ids.map((id) => places.find((p) => p.id === id)).filter((p) => p !== undefined);
  return <PlaceCards headingId={headingId} titled={false} items={found.map((place) => ({ place }))} />;
}

/** Places side by side, one line per question. No total and no winner: the person weighs what matters to them. */
function Comparison({ places }: { places: Place[] }) {
  const { t } = useTranslation();
  const { strings } = useUi();
  const { needs } = usePlaces();
  const details = useQueries({ queries: places.map((p) => establishmentQuery(p.id)) });
  const cell = 'border-t border-line-subtle px-1.5 py-2 text-start align-top';
  const title = cx(cell, 'font-semibold');
  return (
    <div role="group" tabIndex={0} aria-label={t('local.compare')} className="overflow-x-auto rounded-2xl border border-line-subtle bg-surface p-1.5 text-ink">
      <table className="w-full min-w-72 text-sm">
        <thead>
          <tr>
            <td />
            {places.map((p) => <th key={p.id} scope="col" className="min-w-24 px-1.5 pb-1 text-start align-bottom font-bold"><Link to={`/place/${p.id}`} dir="auto" className="underline underline-offset-2">{p.name}</Link></th>)}
          </tr>
        </thead>
        <tbody>
          {[...NEEDS].sort((a, b) => Number(needs.includes(b)) - Number(needs.includes(a))).map((need) => (
            <tr key={need}>
              <th scope="row" className={title}><NeedIcon need={need} className="mb-0.5 size-4.5 text-accent" />{strings.needs[need]}</th>
              {places.map((p) => {
                const level = needLevel(p, need);
                return <td key={p.id} className={cell}><LevelIcon level={level} /></td>;
              })}
            </tr>
          ))}
          <tr><th scope="row" className={title}>{t('reviewsSection.title')}</th>{places.map((p, i) => <td key={p.id} className={cell}><Rating details={details[i]?.data} /></td>)}</tr>
          <tr><th scope="row" className={title}>{t('local.status')}</th>{places.map((p) => <td key={p.id} className={cell}><VerifiedTag verified={p.verified} /></td>)}</tr>
        </tbody>
      </table>
    </div>
  );
}
