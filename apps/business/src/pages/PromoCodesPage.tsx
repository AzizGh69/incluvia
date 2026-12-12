import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { CircleCheck, CircleX, Clock, Plus, type LucideIcon } from 'lucide-react';
import { Button, Card, cx } from '@dauphine-ey/ui';
import { ApiError } from '../api/client';
import { useCreatePromoCode, usePromoCodes } from '../api/queries';
import type { PromoCode } from '../api/types';
import { Page } from '../components/Page';
import { LoadError, Loading } from '../components/QueryState';
import { RequireEstablishment } from '../components/RequireEstablishment';
import { FormAlert, FormTextField, errorText, focusFirstError } from '../forms/fields';
import { promoCodeSchema, type PromoCodeInput, type PromoCodeOutput } from '../forms/schemas';
import { useFormat } from '../format';

type CodeState = 'active' | 'upcoming' | 'expired';

/** Each state has its own icon and word, so it never relies on colour alone. */
const STATE_STYLES: Record<CodeState, { Icon: LucideIcon; className: string }> = {
  active: { Icon: CircleCheck, className: 'bg-brand-50 text-brand-950 ring-brand-700/40' },
  upcoming: { Icon: Clock, className: 'bg-canvas text-ink ring-line' },
  expired: { Icon: CircleX, className: 'bg-canvas text-ink-muted ring-line' },
};

export function PromoCodesPage() {
  const { t } = useTranslation();
  return (
    <Page title={t('promoCodes.title')}>
      <p className="-mt-3 max-w-prose text-ink-muted">{t('promoCodes.intro')}</p>
      <RequireEstablishment>
        {(establishment) => (
          <div key={establishment.id} className="flex flex-col gap-6">
            <NewPromoCode establishmentId={establishment.id} />
            <PromoCodeList establishmentId={establishment.id} />
          </div>
        )}
      </RequireEstablishment>
    </Page>
  );
}

function NewPromoCode({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation();
  const createCode = useCreatePromoCode(establishmentId);
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const { control, handleSubmit, formState, reset, setError } = useForm<PromoCodeInput, unknown, PromoCodeOutput>({
    resolver: zodResolver(promoCodeSchema),
    defaultValues: { code: '', description: '', valid_from: '', valid_until: '' },
    shouldFocusError: false,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setCreated(null);
    try {
      const promoCode = await createCode.mutateAsync(values);
      reset();
      setCreated(promoCode.code);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'conflict') {
        setError('code', { message: 'errors.codeTaken' });
        focusFirstError();
      } else {
        setFormError(errorText(t, error));
      }
    }
  }, focusFirstError);

  return (
    <Card as="section" title={t('promoCodes.newTitle')} headingLevel={2}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        {formError && <FormAlert>{formError}</FormAlert>}
        {/* role="status": the new code is announced without moving the cursor, so another one can follow. */}
        <div role="status">
          {created && (
            <p className="flex items-start gap-2 rounded-xl border-2 border-score-high p-3 font-medium text-ink">
              <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-score-high" />
              {t('promoCodes.created', { code: created })}
            </p>
          )}
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <FormTextField
            control={control}
            name="code"
            label={t('promoCodes.code')}
            description={t('promoCodes.codeHelp')}
            autoComplete="off"
            isRequired
          />
          <FormTextField
            control={control}
            name="description"
            label={t('promoCodes.description')}
            description={t('promoCodes.descriptionHelp')}
            isRequired
          />
          {/* Native date fields: typed with the keyboard or picked from a calendar, in every browser. */}
          <FormTextField
            control={control}
            name="valid_from"
            label={t('promoCodes.validFrom')}
            description={t('promoCodes.dateHelp')}
            type="date"
          />
          <FormTextField
            control={control}
            name="valid_until"
            label={t('promoCodes.validUntil')}
            description={t('promoCodes.dateHelp')}
            type="date"
          />
        </div>
        <div>
          <Button type="submit" isPending={formState.isSubmitting}>
            <Plus aria-hidden />
            {formState.isSubmitting ? t('promoCodes.submitting') : t('promoCodes.submit')}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function PromoCodeList({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation();
  const { data, isPending, isError } = usePromoCodes(establishmentId);

  return (
    <section aria-labelledby="promo-code-list" className="flex flex-col gap-4">
      <h2 id="promo-code-list" className="text-xl font-semibold text-ink">
        {t('promoCodes.listTitle')}
      </h2>
      {isPending ? (
        <Loading />
      ) : isError ? (
        <LoadError />
      ) : data.length === 0 ? (
        <p className="text-ink">{t('promoCodes.empty')}</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {data.map((promoCode) => (
            <li key={promoCode.id}>
              <PromoCodeCard promoCode={promoCode} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PromoCodeCard({ promoCode }: { promoCode: PromoCode }) {
  const { t } = useTranslation();
  const format = useFormat();
  const state = codeState(promoCode);
  const { Icon, className } = STATE_STYLES[state];
  const from = promoCode.valid_from ? format.date(promoCode.valid_from) : null;
  const until = promoCode.valid_until ? format.date(promoCode.valid_until) : null;
  const period =
    from && until
      ? t('promoCodes.period.both', { from, until })
      : from
        ? t('promoCodes.period.from', { from })
        : until
          ? t('promoCodes.period.until', { until })
          : t('promoCodes.period.always');

  return (
    <Card className="h-full">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* dir="auto": a Latin code reads left to right even in Arabic, an Arabic code right to left. */}
          <h3 dir="auto" className="text-xl font-bold tracking-wide text-ink">
            {promoCode.code}
          </h3>
          <span
            className={cx(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset',
              className,
            )}
          >
            <Icon aria-hidden className="size-4 shrink-0" />
            {t(`promoCodes.state.${state}`)}
          </span>
        </div>
        <p dir="auto" className="text-ink">
          {promoCode.description}
        </p>
        <p className="text-sm text-ink-muted">{period}</p>
      </div>
    </Card>
  );
}

/** Compares with today's date on this device: "2026-12-12" strings sort like dates. */
function codeState({ valid_from, valid_until }: PromoCode): CodeState {
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (valid_until && valid_until < today) return 'expired';
  if (valid_from && valid_from > today) return 'upcoming';
  return 'active';
}
