import { useTranslation } from '@dauphine-ey/i18n';
import { BASEMAPS, type Basemap } from '../map/basemap';
import { useMap } from '../map/MapContext';

/** A small drawing of each look, not a screenshot. */
const THUMBNAILS: Record<Basemap, string> = {
  standard: 'linear-gradient(115deg, transparent 46%, #fff 46% 54%, transparent 54%), linear-gradient(20deg, #a8d7e2 32%, #f7f4ee 32% 68%, #d9ebd0 68%)',
  satellite: 'linear-gradient(115deg, transparent 47%, #d8cfb4 47% 52%, transparent 52%), linear-gradient(20deg, #16445a 32%, #8a7a52 32% 68%, #4b5d36 68%)',
  contrast: 'linear-gradient(115deg, transparent 46%, #ffd75e 46% 54%, transparent 54%), linear-gradient(20deg, #0a3f66 32%, #0c1319 32% 68%, #14271c 68%)',
};

/** The look of the map, as three pictures. `name` keeps the two places that show this choice apart. */
export function MapStyleField({ name }: { name: string }) {
  const { t } = useTranslation();
  const { look, setLook } = useMap();
  if (!look || !setLook) return null;
  return (
    <fieldset>
      <legend className="mb-2 font-bold">{t('look.title')}</legend>
      <div className="grid grid-cols-3 gap-2">
        {BASEMAPS.map((basemap) => (
          <label
            key={basemap}
            className="relative grid cursor-pointer gap-1.5 rounded-2xl border-2 border-line-subtle p-1.5 text-center text-xs font-semibold has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:focus-ring"
          >
            <input type="radio" name={name} value={basemap} checked={look.basemap === basemap} className="sr-only" onChange={() => setLook({ ...look, basemap })} />
            <span aria-hidden className="h-14 rounded-xl ring-1 ring-black/10" style={{ background: THUMBNAILS[basemap] }} />
            {t(`look.${basemap}`)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
