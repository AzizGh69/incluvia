import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CircleCheck, ClipboardList, Plus, Send } from 'lucide-react';
import { Button, Card, StatusLabel } from '@dauphine-ey/ui';
import { ApiError } from '../api/client';
import { useRequests, useSendUpdateRequest } from '../api/queries';
import type { BusinessRequest } from '../api/types';
import { ButtonLink } from '../components/ButtonLink';
import { Page } from '../components/Page';
import { LoadError, Loading } from '../components/QueryState';
import { RequireEstablishment } from '../components/RequireEstablishment';
import { FormAlert, FormTextField, errorText, focusFirstError } from '../forms/fields';
import { updateSchema, type UpdateInput } from '../forms/schemas';
import { useFormat } from '../format';

export function RequestsPage() {
  const { t } = useTranslation();
  const { state } = useLocation();
  const justSent = (state as { sent?: boolean } | null)?.sent === true;

  return (
    <Page
      title={t('requests.title')}
      actions={
        <ButtonLink to="/demandes/nouvelle">
          <Plus aria-hidden />
          {t('requests.new')}
        </ButtonLink>
      }
    >
      {/* role="status": read by screen readers without interrupting them. */}
      {justSent && (
        <p role="status" className="flex items-start gap-2 rounded-2xl border-2 border-score-high p-4 font-medium text-ink">
          <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-score-high" />
          {t('requests.sent')}
        </p>
      )}
      <p className="max-w-prose text-ink-muted">{t('requests.intro')}</p>
      <RequireEstablishment>
        {/* key: switching establishment starts again from a clean form. */}
        {(establishment) => <EstablishmentRequests key={establishment.id} establishmentId={establishment.id} />}
      </RequireEstablishment>
    </Page>
  );
}

function EstablishmentRequests({ establishmentId }: { establishmentId: string }) {
  const { t } = useTranslation();
  const { data, isPending, isError } = useRequests(establishmentId);
  const [updateSent, setUpdateSent] = useState(false);
  const sentMessage = useRef<HTMLParagraphElement>(null);

  // The form disappears once sent: move the cursor to the confirmation, so it is read and the focus is not lost.
  useEffect(() => {
    if (updateSent) sentMessage.current?.focus();
  }, [updateSent]);

  if (isPending) return <Loading />;
  if (isError) return <LoadError />;
  const hasPending = data.items.some((request) => request.status === 'pending');
  const hasPublished = data.items.some((request) => request.status === 'published');

  return (
    <>
      <Card as="section" title={t('requests.update.title')} headingLevel={2}>
        {updateSent ? (
          <p ref={sentMessage} tabIndex={-1} className="flex items-start gap-2 font-medium text-ink focus-visible:focus-ring">
            <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-score-high" />
            {t('requests.update.sent')}
          </p>
        ) : hasPending ? (
          // Only one request at a time (409 in the contract): say why rather than show a form that would fail.
          <p className="max-w-prose text-ink">{t('requests.update.pending')}</p>
        ) : !hasPublished ? (
          // An update only makes sense once a first visit has been published.
          <p className="max-w-prose text-ink">{t('requests.update.notYet')}</p>
        ) : (
          <UpdateForm establishmentId={establishmentId} onSent={() => setUpdateSent(true)} />
        )}
      </Card>

      <section aria-labelledby="request-history" className="flex flex-col gap-4">
        <h2 id="request-history" className="text-xl font-semibold text-ink">
          {t('requests.listTitle')}
        </h2>
        {data.items.length === 0 ? (
          <p className="text-ink">{t('requests.empty')}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {newestFirst(data.items).map((request) => (
              <li key={request.id}>
                <RequestCard request={request} headingLevel={3} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function UpdateForm({ establishmentId, onSent }: { establishmentId: string; onSent: () => void }) {
  const { t } = useTranslation();
  const sendUpdate = useSendUpdateRequest(establishmentId);
  const [formError, setFormError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<UpdateInput>({
    resolver: zodResolver(updateSchema),
    defaultValues: { services_added: '' },
    shouldFocusError: false,
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await sendUpdate.mutateAsync(values);
      onSent();
    } catch (error) {
      const alreadyPending = error instanceof ApiError && error.code === 'conflict';
      setFormError(alreadyPending ? t('requests.update.pending') : errorText(t, error));
    }
  }, focusFirstError);

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col items-start gap-4">
      <p className="max-w-prose text-ink">{t('requests.update.intro')}</p>
      {formError && <FormAlert>{formError}</FormAlert>}
      <FormTextField
        control={control}
        name="services_added"
        label={t('requests.update.field')}
        description={t('requests.update.help')}
        multiline
        rows={3}
        isRequired
        className="w-full max-w-2xl"
      />
      <Button type="submit" isPending={formState.isSubmitting}>
        <Send aria-hidden className="rtl:-scale-x-100" />
        {formState.isSubmitting ? t('requests.update.submitting') : t('requests.update.submit')}
      </Button>
    </form>
  );
}

function RequestCard({ request, headingLevel = 2 }: { request: BusinessRequest; headingLevel?: 2 | 3 }) {
  const { t } = useTranslation();
  const format = useFormat();

  return (
    <Card title={t(`requests.type.${request.type}`)} headingLevel={headingLevel}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* Only "pending", "published" or "rejected": a business never learns that a visit is planned (D-30). */}
          <StatusLabel status={request.status} />
          <span className="text-sm text-ink-muted">
            <time dateTime={request.sent_on}>{t('requests.sentOn', { date: format.date(request.sent_on) })}</time>
          </span>
          {request.published_on && (
            <span className="text-sm text-ink-muted">
              <time dateTime={request.published_on}>
                {t('requests.publishedOn', { date: format.date(request.published_on) })}
              </time>
            </span>
          )}
        </div>

        {request.message && (
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-ink">{t('requests.yourMessage')}</p>
            {/* Written by the business: dir="auto" follows its own language. */}
            <p dir="auto" className="text-ink">
              {request.message}
            </p>
          </div>
        )}

        {request.status === 'rejected' && request.rejection_reason && (
          <div className="flex flex-col gap-1 rounded-xl border-2 border-danger p-3">
            <p className="text-sm font-medium text-danger">{t('requests.rejectionReason')}</p>
            <p dir="auto" className="text-ink">
              {request.rejection_reason}
            </p>
          </div>
        )}

        {request.status === 'published' && (
          <div>
            <ButtonLink to="/rapport" variant="secondary">
              <ClipboardList aria-hidden />
              {t('requests.seeReport')}
            </ButtonLink>
          </div>
        )}
      </div>
    </Card>
  );
}

export function newestFirst(requests: BusinessRequest[]) {
  return [...requests].sort((a, b) => b.sent_on.localeCompare(a.sent_on));
}
