import { useId, type FormEvent, type RefObject } from 'react';
import { Button, Dialog, DialogTrigger, Popover } from 'react-aria-components';
import { useLocation, useNavigate } from 'react-router';
import { List, Map as MapIcon, Menu, Search, Shapes } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { Logo, cx, useUi } from '@dauphine-ey/ui';
import { showAnswerPlaces, useShownAnswer } from '../assistant/assistantLayout';
import { MAIN_CATEGORIES, categoryLook } from '../data/categoryLook';
import { OTHER_KINDS, usePlaces } from '../places/PlacesContext';
import { useView } from '../places/useView';
import { searchWithView } from '../places/view';
import { AccountButton } from './AccountButton';
import { BusinessLink } from './BusinessLink';
import { LanguageSelect } from './LanguageSelect';
import { PreferencesButton } from './PreferencesButton';
import { ThemeButton, ThemeField } from './ThemeField';
import { SHORT, WIDE, useMedia } from './useMedia';

/** The bar over the map: the search, the preferences, the list, then the language and the account (in a menu when there is little room). */
export function TopBar({ ref, placeOpen }: { ref: RefObject<HTMLElement | null>; placeOpen: boolean }) {
  const { t } = useTranslation();
  const wide = useMedia(WIDE);
  return (
    <header ref={ref} className="@container pointer-events-auto shrink-0 rounded-3xl bg-surface p-2 text-ink shadow-float short:p-1.5">
      <div className="flex items-center gap-2 lg:gap-3">
      <h1 className="shrink-0 ps-1.5 max-sm:ps-0.5">
        <span className="sr-only">{t('app.title')}</span>
        <Logo className="h-11 max-lg:hidden" />
        <Logo mark className="h-10 max-sm:short:hidden lg:hidden" />
      </h1>
      <SearchField />
      <div className="flex shrink-0 items-center gap-2 lg:ms-auto">
        <PreferencesButton variant="bar" />
        <ListButton placeOpen={placeOpen} />
      </div>
      {wide ? (
        <div className="flex shrink-0 items-center gap-2 border-s border-line-subtle ps-3">
          <ThemeButton />
          <LanguageSelect />
          <AccountButton />
        </div>
      ) : <SettingsMenu />}
      </div>
    </header>
  );
}

/** Filters the map and the list while typing. Enter moves the map to the results. */
function SearchField() {
  const { t } = useTranslation();
  const { formatNumber } = useUi();
  const { browse, setBrowse, shownPlaces, fitPlaces } = usePlaces();
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    fitPlaces(shownPlaces);
  };
  return (
    <form role="search" onSubmit={submit} className="relative min-w-0 flex-1 lg:min-w-40 lg:max-w-96">
      <label htmlFor={id} className="sr-only">{t('search.label')}</label>
      <Search aria-hidden className="pointer-events-none absolute start-3.5 top-3 size-5 text-ink-muted" />
      <input
        id={id} type="search" value={browse.text} placeholder={t('search.placeholder')} autoComplete="off" enterKeyHint="search"
        onChange={(event) => setBrowse({ text: event.target.value })}
        className="h-11 w-full rounded-2xl border border-line bg-canvas ps-11 pe-3 text-base text-ink placeholder:text-ink-muted"
      />
      <span role="status" className="sr-only">
        {browse.text.trim() ? t('list.found', { count: shownPlaces.length, n: formatNumber(shownPlaces.length) }) : ''}
      </span>
    </form>
  );
}

/** Opens or closes the list. From a place, it goes back to the list. */
function ListButton({ placeOpen }: { placeOpen: boolean }) {
  const { t } = useTranslation();
  const [view, setView] = useView();
  const { search } = useLocation();
  const navigate = useNavigate();
  const wide = useMedia(WIDE);
  const shownAnswer = useShownAnswer();
  const open = view === 'list' && !placeOpen && shownAnswer === null;
  const press = () => {
    // The places of the assistant's answer had taken the list's room.
    if (shownAnswer !== null) {
      showAnswerPlaces(null);
      if (view === 'list' && !placeOpen) return;
    }
    if (placeOpen) void navigate({ pathname: '/', search: searchWithView(search, 'list', wide).toString() });
    else setView(open ? 'map' : 'list');
  };
  const Icon = open && !wide ? MapIcon : List;
  return (
    <button
      type="button" aria-pressed={open} onClick={press} aria-label={t('view.list')}
      className={cx(
        'inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-3.5 font-semibold max-sm:px-3',
        open ? 'bg-fill text-on-fill' : 'border border-line bg-surface text-ink hover:bg-canvas',
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0" />
      <span className="max-sm:hidden lg:@max-[66rem]:hidden">{t('view.list')}</span>
    </button>
  );
}

function SettingsMenu() {
  const { t } = useTranslation();
  const short = useMedia(SHORT);
  return (
    <DialogTrigger>
      <Button
        aria-label={t('menu.button')}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-2xl border border-line bg-surface text-ink hover:bg-canvas data-focus-visible:focus-ring"
      >
        <Menu aria-hidden className="size-5" />
      </Button>
      <Popover
        // In full screen, the browser only draws what is inside the full screen element.
        placement="bottom end" UNSTABLE_portalContainer={document.fullscreenElement ?? undefined}
        className="w-[min(21rem,calc(100vw-1.5rem))] overflow-auto rounded-3xl bg-surface shadow-float"
      >
        <Dialog aria-label={t('menu.button')} className="grid gap-4 p-4 outline-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LanguageSelect />
            <AccountButton />
          </div>
          <ThemeField name="menu-theme" />
          {short && <CategorySelect />}
          <BusinessLink />
        </Dialog>
      </Popover>
    </DialogTrigger>
  );
}

/** The main kinds of places, then one button for all the others, if the map has any. */
function useKinds(): { value: string; label: string }[] {
  const { t } = useTranslation();
  const { places } = usePlaces();
  const kinds = new Set(places.map((place) => place.category));
  const main = MAIN_CATEGORIES.filter((category) => kinds.delete(category)).map((value) => ({ value, label: t(`kinds.${value}` as 'kinds.cafe') }));
  return kinds.size > 0 ? [...main, { value: OTHER_KINDS, label: t('kinds.others') }] : main;
}

/** One kind of place at a time, as buttons over the map. */
export function CategoryChips() {
  const { t } = useTranslation();
  const { browse, setBrowse } = usePlaces();
  const kinds = useKinds();
  if (kinds.length < 2) return null;
  return (
    <div role="group" aria-label={t('search.categories')} className="flex gap-2">
      {kinds.map(({ value, label }) => {
        const Icon = value === OTHER_KINDS ? Shapes : categoryLook(value).icon;
        const on = browse.category === value;
        return (
          <button
            key={value} type="button" aria-pressed={on} onClick={() => setBrowse({ category: on ? null : value })}
            className={cx(
              'inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-semibold shadow-control',
              on ? 'bg-fill text-on-fill' : 'bg-surface text-ink hover:bg-canvas',
            )}
          >
            <Icon aria-hidden className="size-4.5 shrink-0" />{label}
          </button>
        );
      })}
    </div>
  );
}

/** The same choice in the menu, where there is no room for the buttons. */
function CategorySelect() {
  const { t } = useTranslation();
  const { browse, setBrowse } = usePlaces();
  const kinds = useKinds();
  const id = useId();
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">{t('search.categories')}</label>
      <select
        id={id} value={browse.category ?? ''} onChange={(event) => setBrowse({ category: event.target.value || null })}
        className="h-11 cursor-pointer rounded-2xl border border-line bg-surface ps-3 pe-8 text-base"
      >
        <option value="">{t('search.all')}</option>
        {kinds.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
  );
}
