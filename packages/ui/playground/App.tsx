import { useEffect, useState, type ReactNode } from 'react';
import { MapPin, Send, ShieldCheck, Trash2 } from 'lucide-react';
import {
  Button,
  Card,
  ChatMessage,
  ChatThread,
  ComfortPanel,
  LOCALE_TAGS,
  NEEDS,
  NeedIcon,
  ScoreBadge,
  ScoreMarker,
  ScoreSummary,
  StarRating,
  StarRatingInput,
  StatusLabel,
  TextField,
  directionOf,
  useComfortSettings,
  useUi,
  UiProvider,
  type RequestStatus,
  type UiLocale,
} from '../src';
import { samples } from './samples';

const LANGUAGES: Array<{ value: UiLocale; label: string }> = [
  { value: 'fr', label: 'Français' },
  { value: 'ar', label: 'العربية' },
  { value: 'en', label: 'English' },
];

const STATUSES: RequestStatus[] = ['pending', 'visitPlanned', 'visited', 'published', 'rejected'];

type Vision = 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia';

const VISIONS: Array<{ value: Vision; label: string }> = [
  { value: 'none', label: 'Aucune (vision habituelle)' },
  { value: 'protanopia', label: 'Protanopie : rouge non perçu' },
  { value: 'deuteranopia', label: 'Deutéranopie : vert non perçu' },
  { value: 'tritanopia', label: 'Tritanopie : bleu non perçu' },
  { value: 'achromatopsia', label: 'Achromatopsie : aucune couleur' },
];

/**
 * Colour matrices for full colour blindness (Machado, Oliveira and Fernandes, 2009),
 * applied in linear RGB, the default colour space of SVG filters.
 */
const VISION_MATRICES: Record<Exclude<Vision, 'none'>, string> = {
  protanopia: '0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0',
  deuteranopia: '0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0',
  tritanopia: '1.255528 -0.076749 -0.178779 0 0  -0.078411 0.930809 0.147602 0 0  0.004733 0.691367 0.303900 0 0  0 0 0 1 0',
  achromatopsia: '0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0',
};

function VisionFilters() {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      {Object.entries(VISION_MATRICES).map(([vision, matrix]) => (
        <filter key={vision} id={`vision-${vision}`}>
          <feColorMatrix type="matrix" values={matrix} />
        </filter>
      ))}
    </svg>
  );
}

export function App() {
  const [locale, setLocale] = useState<UiLocale>('fr');
  const [comfort, setComfort] = useComfortSettings();
  const [vision, setVision] = useState<Vision>('none');

  return (
    <UiProvider locale={locale}>
      <VisionFilters />
      <div
        className="mx-auto flex max-w-5xl flex-col gap-10 px-5 py-8"
        style={{ filter: vision === 'none' ? undefined : `url(#vision-${vision})` }}
      >
        <header className="flex flex-col gap-4 border-b border-line-subtle pb-6">
          <div>
            <h1 className="text-3xl font-bold text-brand-900">Charte graphique Dauphine-Ey</h1>
            <p className="mt-1 text-ink-muted">
              Couleurs, typographie et composants partagés de <code>packages/ui</code>. Les textes et les scores sont des
              exemples.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1.5 font-medium">
              Langue des composants
              <select
                value={locale}
                onChange={(event) => setLocale(event.target.value as UiLocale)}
                className="min-h-11 rounded-xl border-2 border-line bg-surface px-3 focus-visible:focus-ring"
              >
                {LANGUAGES.map((language) => (
                  <option key={language.value} value={language.value} lang={language.value}>
                    {language.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 font-medium">
              Simuler un daltonisme
              <select
                value={vision}
                onChange={(event) => setVision(event.target.value as Vision)}
                className="min-h-11 rounded-xl border-2 border-line bg-surface px-3 focus-visible:focus-ring"
              >
                {VISIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <AxeCheck />
          </div>
          {vision !== 'none' && (
            <p className="text-sm text-ink-muted">
              Simulation de la forme complète. La plupart des personnes daltoniennes ont une forme plus légère.
            </p>
          )}
          <div lang={LOCALE_TAGS[locale]} dir={directionOf(locale)} className="max-w-xl">
            <ComfortPanel value={comfort} onChange={setComfort} />
          </div>
          <p className="text-sm text-ink-muted">
            Ces réglages s’appliquent à toute la page et restent enregistrés sur l’appareil seulement.
          </p>
        </header>

        <main className="flex flex-col gap-10">
          <Section title="Couleurs" note="Le rapport de contraste est calculé sur fond blanc. Texte : 4,5:1 minimum. Bords, icônes et focus : 3:1 minimum.">
            <Swatches />
          </Section>

          <Section title="Typographie" note="Readex Pro, une seule famille pour l’arabe et le latin. L’arabe reçoit plus d’interligne.">
            <Typography />
          </Section>

          <Section title="Boutons" note="Hauteur minimale de 44 px. Le contour de focus apparaît au clavier (touche Tab).">
            <Demo locale={locale}>
              <Buttons />
            </Demo>
          </Section>

          <Section title="Champs" note="Le message d’erreur est lu avec le champ. Exemple : avis bloqué par le filtre de mots.">
            <Demo locale={locale}>
              <Fields />
            </Demo>
          </Section>

          <Section title="Scores" note="Jamais la couleur seule : chaque niveau a son icône, le chiffre sur 10 et un libellé.">
            <Demo locale={locale}>
              <Scores />
            </Demo>
          </Section>

          <Section title="Fiche d’établissement" note="Le score global est toujours affiché avec les quatre besoins.">
            <Demo locale={locale}>
              <EstablishmentCard />
            </Demo>
          </Section>

          <Section title="Étoiles" note="Affichage des avis, et saisie avec les flèches du clavier.">
            <Demo locale={locale}>
              <Stars />
            </Demo>
          </Section>

          <Section title="Statuts des demandes" note="Statuts proposés dans CONTEXT.md, section 6 (Q-06).">
            <Demo locale={locale}>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((status) => (
                  <StatusLabel key={status} status={status} />
                ))}
              </div>
            </Demo>
          </Section>

          <Section title="Chat" note="Vos messages à la fin de la ligne, ceux de l’assistant au début : l’ordre s’inverse en arabe.">
            <Demo locale={locale}>
              <Chat />
            </Demo>
          </Section>

          <Section title="Marqueurs de carte" note="Anneau blanc et ombre pour rester visibles sur l’imagerie satellite.">
            <Demo locale={locale} flush>
              <Markers />
            </Demo>
          </Section>

          <Section title="Icônes des besoins" note="L’autisme utilise le symbole de l’infini, et non la pièce de puzzle que beaucoup de personnes autistes rejettent.">
            <Demo locale={locale}>
              <NeedIcons />
            </Demo>
          </Section>
        </main>
      </div>
    </UiProvider>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-2xl font-semibold text-brand-900">{title}</h2>
        {note && <p className="mt-1 text-sm text-ink-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** Area that takes the selected language and direction, like a real screen would. */
function Demo({ locale, flush, children }: { locale: UiLocale; flush?: boolean; children: ReactNode }) {
  return (
    <div
      lang={LOCALE_TAGS[locale]}
      dir={directionOf(locale)}
      className={`overflow-hidden rounded-2xl border border-line-subtle bg-surface ${flush ? '' : 'p-5'}`}
    >
      {children}
    </div>
  );
}

const TOKENS = [
  'brand-50', 'brand-100', 'brand-200', 'brand-300', 'brand-400', 'brand-500',
  'brand-600', 'brand-700', 'brand-800', 'brand-900', 'brand-950',
  'ink', 'ink-muted', 'line', 'line-subtle', 'canvas', 'focus', 'danger', 'star',
  'score-high', 'score-mid', 'score-low', 'score-none',
];

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastOnWhite(hex: string): number {
  return 1.05 / (luminance(hex) + 0.05);
}

function Swatches() {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    setValues(Object.fromEntries(TOKENS.map((token) => [token, styles.getPropertyValue(`--color-${token}`).trim()])));
  }, []);

  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {TOKENS.map((token) => {
        const hex = values[token] ?? '';
        const ratio = /^#[0-9a-f]{6}$/i.test(hex) ? contrastOnWhite(hex) : null;
        const use = ratio === null ? '' : ratio >= 4.5 ? 'texte' : ratio >= 3 ? 'bords et icônes' : 'fonds seulement';
        return (
          <li key={token} className="overflow-hidden rounded-xl border border-line-subtle bg-surface">
            <div className="h-14 border-b border-line-subtle" style={{ background: `var(--color-${token})` }} />
            <div className="p-2.5 text-sm">
              <div className="font-semibold">{token}</div>
              <div className="font-mono text-ink-muted">{hex}</div>
              {ratio !== null && (
                <div className="text-ink-muted">
                  {ratio.toFixed(1).replace('.', ',')}:1 · {use}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Typography() {
  const rows = [
    { lang: 'fr-TN', dir: 'ltr' as const, title: 'Trouvez des lieux adaptés à vos besoins', body: 'Chaque lieu reçoit un score global sur 10 et un score pour chaque besoin, après une vraie visite.' },
    { lang: 'ar-TN', dir: 'rtl' as const, title: 'اعثر على أماكن تناسب احتياجاتك', body: 'يحصل كل مكان على تقييم عام من 10 وتقييم لكل احتياج، بعد زيارة حقيقية.' },
  ];
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {rows.map((row) => (
        <div key={row.lang} lang={row.lang} dir={row.dir} className="flex flex-col gap-2 rounded-2xl border border-line-subtle bg-surface p-5">
          <p className="text-3xl font-bold text-brand-900">{row.title}</p>
          <p className="text-xl font-semibold">{row.title}</p>
          <p className="text-base">{row.body}</p>
          <p className="text-sm text-ink-muted">{row.body}</p>
        </div>
      ))}
    </div>
  );
}

function Buttons() {
  const { locale } = useUi();
  const t = samples[locale].buttons;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>
        <Send className="rtl:-scale-x-100" aria-hidden />
        {t.post}
      </Button>
      <Button variant="secondary">
        <MapPin aria-hidden />
        {t.map}
      </Button>
      <Button variant="ghost">{t.cancel}</Button>
      <Button variant="danger">
        <Trash2 aria-hidden />
        {t.remove}
      </Button>
      <Button isDisabled>{t.disabled}</Button>
      <Button size="lg">{t.big}</Button>
    </div>
  );
}

function Fields() {
  const { locale } = useUi();
  const t = samples[locale].fields;
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <TextField label={t.name} isRequired />
      <TextField label={t.review} description={t.reviewHelp} placeholder={t.reviewPlaceholder} multiline rows={3} />
      <TextField label={t.review} defaultValue={t.blockedValue} errorMessage={t.blocked} multiline rows={3} className="md:col-span-2" />
    </div>
  );
}

function Scores() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <ScoreBadge score={9.2} />
        <ScoreBadge score={6.5} />
        <ScoreBadge score={3.1} />
        <ScoreBadge score={null} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ScoreBadge score={9.2} need="mobility" size="sm" />
        <ScoreBadge score={6.5} need="sensory" size="sm" />
        <ScoreBadge score={3.1} need="vision" size="sm" />
        <ScoreBadge score={null} need="hearing" size="sm" />
      </div>
      <ScoreBadge score={8.5} size="lg" className="self-start" />
    </div>
  );
}

function EstablishmentCard() {
  const { locale } = useUi();
  const t = samples[locale];
  return (
    <Card
      title={t.establishment}
      headingLevel={3}
      className="max-w-xl"
      footer={
        <>
          <Button variant="secondary">
            <MapPin aria-hidden />
            {t.buttons.map}
          </Button>
          <Button variant="ghost">{t.buttons.post}</Button>
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-ink-muted">{t.category}</span>
        <StarRating value={4.3} />
      </div>
      <ScoreSummary overall={7.2} needs={{ mobility: 4.5, sensory: 8.5, vision: 6, hearing: null }} />
    </Card>
  );
}

function Stars() {
  const { locale } = useUi();
  return (
    <div className="flex flex-wrap items-start gap-10">
      <div className="flex flex-col gap-2">
        <StarRating value={4.5} />
        <StarRating value={3} />
        <StarRating value={1} />
      </div>
      <StarRatingInput label={samples[locale].ratingLabel} defaultValue={4} />
    </div>
  );
}

function Chat() {
  const { locale } = useUi();
  const t = samples[locale];
  const at = (minutes: number) => new Date(2026, 11, 12, 14, minutes);
  return (
    <ChatThread label={t.chatLabel}>
      <ChatMessage from="assistant" time={at(5)}>{t.chat[0]}</ChatMessage>
      <ChatMessage from="me" time={at(6)}>{t.chat[1]}</ChatMessage>
      <ChatMessage from="assistant" time={at(6)}>{t.chat[2]}</ChatMessage>
    </ChatThread>
  );
}

function Markers() {
  const { locale } = useUi();
  const names = samples[locale].markers;
  const spots = [
    { score: 9.1, style: { top: '18%', insetInlineStart: '12%' } },
    { score: 6.4, style: { top: '55%', insetInlineStart: '30%' } },
    { score: 2.8, style: { top: '30%', insetInlineStart: '58%' } },
    { score: null, style: { top: '65%', insetInlineStart: '78%' } },
  ];
  return (
    <div
      className="relative h-60"
      style={{
        background:
          'radial-gradient(circle at 20% 30%, #c9b48a 0 18%, transparent 19%), radial-gradient(circle at 70% 60%, #3d5a3a 0 22%, transparent 23%), radial-gradient(circle at 85% 20%, #e8e2d0 0 12%, transparent 13%), linear-gradient(135deg, #6b7f55, #a39066 45%, #2f4a5c)',
      }}
    >
      {spots.map((spot, index) => (
        <div key={index} className="absolute" style={spot.style}>
          <ScoreMarker score={spot.score} name={names[index]} />
        </div>
      ))}
    </div>
  );
}

function NeedIcons() {
  const { strings } = useUi();
  return (
    <ul className="flex flex-wrap gap-6">
      {(['overall', ...NEEDS] as const).map((need) => (
        <li key={need} className="flex items-center gap-2 font-medium">
          <NeedIcon need={need} className="size-7 text-brand-700" />
          {need === 'overall' ? strings.overall : strings.needs[need]}
        </li>
      ))}
    </ul>
  );
}

interface AxeSummary {
  rules: number;
  violations: Array<{ id: string; impact: string | null | undefined; help: string; count: number }>;
}

/** Runs axe-core on the page: a quick automatic check, which still needs keyboard and screen reader tests. */
function AxeCheck() {
  const [running, setRunning] = useState(false);
  const [summary, setSummary] = useState<AxeSummary | null>(null);

  async function run() {
    setRunning(true);
    const axe = (await import('axe-core')).default;
    const results = await axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    });
    setSummary({
      rules: results.passes.length + results.violations.length,
      violations: results.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, count: v.nodes.length })),
    });
    setRunning(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <Button variant="secondary" onPress={run} isDisabled={running}>
        <ShieldCheck aria-hidden />
        {running ? 'Vérification…' : 'Vérifier l’accessibilité (axe)'}
      </Button>
      <div role="status" className="text-sm">
        {summary &&
          (summary.violations.length === 0 ? (
            <p className="font-medium text-emerald-900">
              Aucun problème détecté sur {summary.rules} règles WCAG 2.2 A et AA. Testez aussi au clavier et au lecteur
              d’écran.
            </p>
          ) : (
            <div className="text-danger">
              <p className="font-medium">{summary.violations.length} problème(s) détecté(s) :</p>
              <ul className="list-disc ps-5">
                {summary.violations.map((v) => (
                  <li key={v.id} data-axe-rule={v.id}>
                    {v.help} ({v.impact}, {v.count} élément(s))
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </div>
    </div>
  );
}
