import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';
import { Card, NEEDS, NeedIcon, ScoreBadge, cx, levelIcons, levelStyles, useUi, type ScoreLevel } from '@dauphine-ey/ui';
import { ApiError } from '../api/client';
import { useReport } from '../api/queries';
import type { BusinessReport, ReportScore, ResultCode } from '../api/types';
import { Page } from '../components/Page';
import { LoadError, Loading } from '../components/QueryState';
import { RequireEstablishment } from '../components/RequireEstablishment';
import { useFormat } from '../format';

/** Same shapes and colours as the scores, so the whole app speaks one visual language. */
const RESULT_LEVELS: Record<ResultCode, ScoreLevel> = {
  met: 'high',
  partly_met: 'mid',
  not_met: 'low',
  not_applicable: 'none',
};
const RESULT_ORDER: ResultCode[] = ['met', 'partly_met', 'not_met', 'not_applicable'];

export function ReportPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('report.title')}>
      <RequireEstablishment>{(establishment) => <ReportView establishmentId={establishment.id} />}</RequireEstablishment>
    </Page>
  );
}

function ReportView({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation();
  const { data: report, isPending, error } = useReport(establishmentId);

  if (isPending) return <Loading />;
  if (error) {
    // 404: nothing published yet. The message says nothing about a visit, so it cannot warn the business (D-30).
    if (error instanceof ApiError && error.code === 'not_found') {
      return (
        <Card title={t('report.notYetTitle')} headingLevel={2}>
          <p className="text-ink">{t('report.notYetText')}</p>
        </Card>
      );
    }
    return <LoadError />;
  }
  return <Report report={report} />;
}

function Report({ report }: { report: BusinessReport }) {
  const { t } = useTranslation();
  const format = useFormat();

  return (
    <div className="flex flex-col gap-6">
      <div className="-mt-3 flex max-w-prose flex-col gap-3">
        <p className="text-ink-muted">
          <time dateTime={report.published_on}>{t('report.publishedOn', { date: format.date(report.published_on) })}</time>
        </p>
        {/* The report never names the auditor nor gives the visit date. */}
        <p className="flex items-start gap-2 rounded-2xl border border-line-subtle bg-brand-50 p-4 text-brand-950">
          <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
          {t('report.anonymity')}
        </p>
      </div>

      <Card as="section" title={t('report.scoresTitle')} headingLevel={2}>
        <ul className="flex flex-col divide-y divide-line-subtle">
          {sortScores(report.scores).map((score) => (
            <ScoreRow key={score.area} score={score} />
          ))}
        </ul>
      </Card>

      <Card as="section" title={t('report.criteriaTitle')} headingLevel={2}>
        <div className="flex flex-col gap-5">
          <ResultCounts report={report} />
          <ul className="grid gap-3 md:grid-cols-2">
            {report.criteria.map((finding) => (
              <li key={finding.criterion} className="flex flex-col gap-2 rounded-xl border border-line-subtle bg-canvas p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-semibold text-ink">{t(`report.criteria.${finding.criterion}`)}</h3>
                  <ResultLabel result={finding.result} />
                </div>
                {finding.note && (
                  // Written by the auditor: dir="auto" follows the language of the note.
                  <p dir="auto" className="text-ink">
                    {finding.note}
                  </p>
                )}
                {/* General information, such as the ambiance, concerns no need in particular (D-52). */}
                {finding.needs.length > 0 && <NeedsConcerned needs={finding.needs} />}
              </li>
            ))}
          </ul>
        </div>
      </Card>
    </div>
  );
}

function ScoreRow({ score }: { score: ReportScore }) {
  const { strings } = useUi();
  const name = score.area === 'overall' ? strings.overall : strings.needs[score.area];
  return (
    <li className="flex flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:gap-4">
      <div className="flex shrink-0 flex-col items-start gap-2 sm:w-64">
        <h3 className="flex items-center gap-2 font-semibold text-ink">
          <NeedIcon need={score.area} aria-hidden className="size-5 shrink-0 text-brand-700" />
          {name}
        </h3>
        <ScoreBadge score={score.value} need={score.area} />
      </div>
      {score.reason && (
        <p dir="auto" className="text-ink sm:pt-1">
          {score.reason}
        </p>
      )}
    </li>
  );
}

/** "Respecté", "En partie"…: an icon and a word, never a colour alone. */
function ResultLabel({ result }: { result: ResultCode }) {
  const { t } = useTranslation();
  const level = RESULT_LEVELS[result];
  const Icon = levelIcons[level];
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium', levelStyles[level])}>
      <Icon aria-hidden className="size-4 shrink-0" />
      {t(`report.results.${result}`)}
    </span>
  );
}

/** How many criteria have each result, to see the overall picture before the details. */
function ResultCounts({ report }: { report: BusinessReport }) {
  const { t } = useTranslation();
  const format = useFormat();
  const counts = RESULT_ORDER.map((result) => ({
    result,
    count: report.criteria.filter((finding) => finding.result === result).length,
  })).filter(({ count }) => count > 0);

  return (
    <ul aria-label={t('report.criteriaCount')} className="flex flex-wrap gap-2">
      {counts.map(({ result, count }) => (
        <li key={result} className="flex items-center gap-1.5">
          <ResultLabel result={result} />
          <span className="font-bold text-ink">{format.number(count, 0)}</span>
        </li>
      ))}
    </ul>
  );
}

function NeedsConcerned({ needs }: { needs: BusinessReport['criteria'][number]['needs'] }) {
  const { t } = useTranslation();
  const { strings } = useUi();
  const format = useFormat();
  return (
    <p className="text-sm text-ink-muted">
      {t('report.concerns', { needs: format.list(needs.map((need) => strings.needs[need])) })}
    </p>
  );
}

/** Overall score first, then the three needs in the usual order. */
function sortScores(scores: ReportScore[]) {
  const order: ReportScore['area'][] = ['overall', ...NEEDS];
  return [...scores].sort((a, b) => order.indexOf(a.area) - order.indexOf(b.area));
}
