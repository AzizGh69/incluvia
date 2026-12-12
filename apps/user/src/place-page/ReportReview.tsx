import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router';
import { CircleCheck, Flag } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { Button, TextField } from '@dauphine-ey/ui';
import { REPORT_REASON_MAX, reportReview } from '../api';
import { ApiError, ERROR_CODES, type Review } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { dropDraft, keepDraft, readDraft } from '../auth/drafts';
import { authPath, reportHash } from '../auth/redirect';
import { generalErrorKey } from '../components/form/errorText';
import { focusField } from '../components/form/focusField';
import { FormAlert } from '../components/form/FormAlert';

interface Props {
  placeId: string;
  review: Review;
}

/**
 * "Report" under a review (D-34). It needs an account, like posting: without one it leads to the login page,
 * which comes back here with the form open. The review stays visible until an admin decides.
 */
export function ReportReview({ placeId, review }: Props) {
  const { t } = useTranslation();
  const { account, expired } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const opener = useRef<HTMLDivElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);

  // Back from the login page: open the form, then take the anchor out of the address.
  const asked = location.hash === reportHash(review.id);
  useEffect(() => {
    if (!asked || !account) return;
    setOpen(true);
    void navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: location.state });
  }, [asked, account, navigate, location.pathname, location.search, location.state]);

  useEffect(() => { if (sent) thanks.current?.focus(); }, [sent]);

  if (sent) {
    return (
      <p ref={thanks} tabIndex={-1} role="status" className="mt-3 flex items-start gap-2 rounded-xl border-2 border-brand-700 bg-surface p-3">
        <CircleCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-700" />
        {t('report.sent')}
      </p>
    );
  }
  // Its name starts with the text shown, then says which review.
  const name = t('report.openFor', { name: review.author_name });
  // After an expired session, the open form stays, with what was typed and a link to log in again.
  if (!account && !(open && expired)) {
    return (
      <Link
        to={authPath('login', `/place/${placeId}${reportHash(review.id)}`)} aria-label={name}
        className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-xl font-medium text-brand-700 underline-offset-4 hover:underline focus-visible:focus-ring"
      >
        <Flag aria-hidden className="size-4 shrink-0" />
        {t('report.open')}
      </Link>
    );
  }
  return (
    <div ref={opener} className="mt-2">
      <Button variant="ghost" aria-label={name} aria-expanded={open} onPress={() => setOpen(!open)}>
        <Flag aria-hidden />
        {t('report.open')}
      </Button>
      {open && (
        <ReportForm
          placeId={placeId} reviewId={review.id} onSent={() => setSent(true)}
          onCancel={() => {
            setOpen(false);
            opener.current?.querySelector('button')?.focus();
          }}
        />
      )}
    </div>
  );
}

function ReportForm({ placeId, reviewId, onSent, onCancel }: { placeId: string; reviewId: string; onSent: () => void; onCancel: () => void }) {
  const { t } = useTranslation();
  const { token, expireSession } = useAuth();
  const draftKey = `report:${reviewId}`;
  const [reason, setReason] = useState(() => readDraft<string>(draftKey) ?? '');
  const [error, setError] = useState<string>();
  const field = `report-${reviewId}`;

  useEffect(() => {
    dropDraft(draftKey);
    focusField(field);
  }, [draftKey, field]);

  const mutation = useMutation({
    mutationFn: () => reportReview(token ?? '', placeId, reviewId, reason.trim()),
    onSuccess: onSent,
    // The token was refused: the session ends now, and the form stays open with the reason typed.
    onError: (error) => { if (error instanceof ApiError && error.code === ERROR_CODES.notLoggedIn) expireSession(); },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mutation.isPending) return;
    setError(reason.trim() ? undefined : t('report.reasonMissing'));
    if (reason.trim()) mutation.mutate();
    else focusField(field);
  };

  const code = mutation.error instanceof ApiError ? mutation.error.code : null;
  const expired = code === ERROR_CODES.notLoggedIn;
  let problem: string | null = null;
  if (expired) problem = t('report.sessionExpired');
  else if (code === ERROR_CODES.forbidden) problem = t('report.forbidden');
  else if (code === ERROR_CODES.notFound) problem = t('report.gone');
  else if (code === ERROR_CODES.tooManyRequests) problem = t('report.tooMany');
  else if (mutation.error) problem = t(generalErrorKey(mutation.error));

  return (
    <form noValidate onSubmit={submit} aria-label={t('report.title')} className="mt-2 grid gap-4 rounded-xl bg-canvas p-3">
      <TextField
        id={field} label={t('report.reason')} description={t('report.reasonHelp')} multiline rows={3} maxLength={REPORT_REASON_MAX}
        isRequired validationBehavior="aria" value={reason} errorMessage={error}
        onChange={(value) => { setReason(value); setError(undefined); }}
      />
      <FormAlert>
        {problem && (
          <>
            {problem}{' '}
            {expired && (
              <Link
                to={authPath('login', `/place/${placeId}${reportHash(reviewId)}`)} className="underline underline-offset-4"
                onClick={() => keepDraft(draftKey, reason)}
              >
                {t('account.logIn')}
              </Link>
            )}
          </>
        )}
      </FormAlert>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" isPending={mutation.isPending}>{mutation.isPending ? t('reviewForm.pending') : t('report.submit')}</Button>
        <Button variant="secondary" onPress={onCancel} isDisabled={mutation.isPending}>{t('reviewForm.cancel')}</Button>
      </div>
    </form>
  );
}
