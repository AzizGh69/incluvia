import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Trans, useLanguage, useTranslation } from '@dauphine-ey/i18n';
import { Button, StarRatingInput, TextField, useUi } from '@dauphine-ey/ui';
import { COMMENT_MAX, IMAGE_MAX_BYTES, isAcceptedImage, postReview, type ReviewInput } from '../api';
import { ApiError, ERROR_CODES, type Review } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { dropDraft, keepDraft, readDraft } from '../auth/drafts';
import { authPath, WRITE_REVIEW_HASH } from '../auth/redirect';
import { ErrorSummary, type FieldProblem } from '../components/form/ErrorSummary';
import { FormAlert } from '../components/form/FormAlert';
import { ImageField } from '../components/form/ImageField';
import { focusField } from '../components/form/focusField';
import { generalErrorKey, invalidFields } from '../components/form/errorText';

const IDS = { stars: 'review-stars', comment: 'review-comment', image: 'review-image' } as const;
type Field = keyof typeof IDS;

interface Props {
  placeId: string;
  onPosted: (review: Review) => void;
  onCancel: () => void;
}

/**
 * The review form (D-11): stars required, comment and image optional. A review the bad-word filter refuses
 * is not published (D-10): everything stays filled in, and the focus goes to the comment to edit.
 */
export function ReviewForm({ placeId, onPosted, onCancel }: Props) {
  const { t } = useTranslation();
  const { formatNumber } = useUi();
  const { tag } = useLanguage();
  const { account, token, expireSession } = useAuth();
  const queryClient = useQueryClient();

  // What was typed before an expired session, back from the login page.
  const draftKey = `review:${placeId}`;
  const [draft] = useState(() => readDraft<ReviewInput>(draftKey));
  useEffect(() => dropDraft(draftKey), [draftKey]);
  const [stars, setStars] = useState(draft?.stars ?? 0);
  const [comment, setComment] = useState(draft?.comment ?? '');
  const [image, setImage] = useState<File | null>(draft?.image ?? null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  // An image refused when it is chosen (or by the API, 413) is announced at once in the image field's own
  // alert region. Errors found when sending are not: the summary or the focus already gives them.
  const [imageAlert, setImageAlert] = useState(false);
  const [alert, setAlert] = useState<{ text: string; logIn?: boolean } | null>(null);
  const summary = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const megabytes = useMemo(
    () => new Intl.NumberFormat(tag, { style: 'unit', unit: 'megabyte', maximumFractionDigits: 1 }),
    [tag],
  );
  const maxSize = megabytes.format(IMAGE_MAX_BYTES / 1024 / 1024);

  const show = (found: Partial<Record<Field, string>>) => {
    setImageAlert(false);
    setErrors(found);
    const fields = (Object.keys(IDS) as Field[]).filter((f) => found[f]);
    if (fields.length > 1) requestAnimationFrame(() => summary.current?.focus());
    else if (fields.length === 1) requestAnimationFrame(() => focusField(IDS[fields[0]]));
  };

  const mutation = useMutation({
    // Offline, TanStack Query would pause the review and send it by itself once back online. Instead the
    // request runs, is refused at once (api/offline.ts) and the form says so: the person decides when to send.
    networkMode: 'always',
    mutationFn: (input: ReviewInput) => postReview(token ?? '', placeId, input),
    onSuccess: async (review) => {
      // The page and its list are loaded again: the new review comes first, and the count and average change.
      await queryClient.invalidateQueries({ queryKey: ['establishments', placeId] });
      onPosted(review);
    },
    onError: (error) => {
      const code = error instanceof ApiError ? error.code : null;
      if (code === ERROR_CODES.badWords) {
        setAlert({ text: t('reviewForm.blocked') });
        show({ comment: t('reviewForm.badWords') });
      } else if (code === ERROR_CODES.fileTooLarge) {
        // Like an image refused when chosen: the image is taken out, and the field says why, once.
        refuseImage(t('reviewForm.imageTooLargeServer', { max: maxSize }), errors);
      } else if (code === ERROR_CODES.invalidInput) {
        const fields = invalidFields(error).filter((f): f is Field => f in IDS);
        setAlert({ text: t('reviewForm.notSent') });
        show(Object.fromEntries(fields.map((f) => [f, t(`reviewForm.invalid.${f}`)])));
      } else if (code === ERROR_CODES.notLoggedIn) {
        // The token was refused: the session ends now, and the form stays open with everything typed.
        expireSession();
        setAlert({ text: t('errors.sessionExpired'), logIn: true });
      } else if (code === ERROR_CODES.forbidden) {
        // A business or admin account: logging in again would not help. Everything typed stays in the form.
        setAlert({ text: t('reviewForm.forbidden') });
      } else if (code === ERROR_CODES.imagesUnavailable) {
        setAlert({ text: t('reviewForm.imagesUnavailable') });
      } else if (code === ERROR_CODES.tooManyRequests) {
        setAlert({ text: t('reviewForm.tooMany') });
      } else {
        setAlert({ text: t(generalErrorKey(error)) });
      }
    },
  });

  /** Refuses the image: no file is kept, the alert says why, and the focus goes back to the image button. */
  function refuseImage(message: string, current: Partial<Record<Field, string>>) {
    setImage(null);
    setErrors({ ...current, image: message });
    setImageAlert(true);
    // The file input is always in the page, so it can take the focus now, without waiting for a frame.
    focusField(IDS.image);
  }

  const chooseImage = (file: File) => {
    const { image: _, ...others } = errors;
    if (!isAcceptedImage(file)) return refuseImage(t('reviewForm.imageType'), others);
    if (file.size > IMAGE_MAX_BYTES) {
      return refuseImage(t('reviewForm.imageTooLarge', { size: megabytes.format(file.size / 1024 / 1024), max: maxSize }), others);
    }
    setErrors(others);
    setImageAlert(false);
    setImage(file);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (mutation.isPending) return;
    setAlert(null);
    const found: Partial<Record<Field, string>> = {};
    if (stars < 1) found.stars = t('reviewForm.starsMissing');
    show(found);
    if (Object.keys(found).length > 0) return;
    mutation.mutate({ stars, comment: comment.trim() || null, image });
  };

  const problems: FieldProblem[] = (Object.keys(IDS) as Field[])
    .filter((f) => errors[f])
    .map((f) => ({ id: IDS[f], message: errors[f]! }));
  const remaining = COMMENT_MAX - comment.length;

  return (
    <form noValidate onSubmit={submit} aria-labelledby="review-form-title" className="grid gap-5 rounded-2xl border-2 border-brand-700 bg-surface p-4">
      <div>
        <h3 id="review-form-title" ref={heading} tabIndex={-1} className="text-lg font-semibold">{t('reviewForm.title')}</h3>
        <p className="mt-1 text-sm text-ink-muted">{t('reviewForm.intro')}</p>
        {account && (
          <p className="mt-1 text-sm text-ink-muted">
            <Trans i18nKey="reviewForm.postingAs" values={{ name: account.display_name }} components={{ name: <bdi className="font-semibold text-ink" /> }} />
          </p>
        )}
      </div>

      <FormAlert>
        {alert && (
          <>
            {alert.text}{' '}
            {alert.logIn && (
              <Link
                to={authPath('login', `/place/${placeId}${WRITE_REVIEW_HASH}`)}
                onClick={() => keepDraft(draftKey, { stars, comment, image })}
                className="underline underline-offset-4"
              >
                {t('account.logIn')}
              </Link>
            )}
          </>
        )}
      </FormAlert>
      {problems.length > 1 && <ErrorSummary ref={summary} problems={problems} headingLevel={4} />}

      {/* Hiba's StarRatingInput has no id: the wrapper gives the error summary somewhere to lead to. */}
      <div id={IDS.stars}>
        <StarRatingInput label={t('reviewForm.stars')} value={stars} onChange={(n) => { setStars(n); if (errors.stars) setErrors({ ...errors, stars: undefined }); }} isRequired errorMessage={errors.stars} />
      </div>

      <div>
        <TextField
          id={IDS.comment} label={t('reviewForm.comment')} multiline rows={5} maxLength={COMMENT_MAX}
          validationBehavior="aria" value={comment}
          onChange={(value) => { setComment(value); if (errors.comment) setErrors({ ...errors, comment: undefined }); }}
          description={t('reviewForm.commentHelp', { max: formatNumber(COMMENT_MAX), used: formatNumber(comment.length) })}
          errorMessage={errors.comment}
        />
        {/* Said only near the limit, not at every key. */}
        <p role="status" className="sr-only">
          {remaining <= 100 ? t('reviewForm.remaining', { count: remaining, n: formatNumber(remaining) }) : ''}
        </p>
      </div>

      <ImageField
        id={IDS.image} label={t('reviewForm.image')} description={t('reviewForm.imageHelp', { max: maxSize })}
        file={image} onChoose={chooseImage}
        onRemove={() => { setImage(null); setImageAlert(false); setErrors({ ...errors, image: undefined }); }}
        error={errors.image} announceError={imageAlert}
      />

      <div className="flex flex-wrap gap-2">
        <Button type="submit" isPending={mutation.isPending}>
          {mutation.isPending ? t('reviewForm.pending') : t('reviewForm.submit')}
        </Button>
        <Button variant="secondary" onPress={onCancel} isDisabled={mutation.isPending}>{t('reviewForm.cancel')}</Button>
      </div>
    </form>
  );
}
