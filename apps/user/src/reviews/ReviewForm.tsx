import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CircleAlert } from 'lucide-react';
import { Button, StarRatingInput, TextField } from '@dauphine-ey/ui';
import { api, type NewReview } from '../api/api';
import { ApiError } from '../api/errors';
import { ErrorNotice } from '../app/feedback';
import { useFocusFirstError } from '../app/useFocusFirstError';
import { useSession } from '../session/session';
import { texts } from '../texts';

const t = texts.write;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_COMMENT = 2000;
// A form sends each new line as two characters, and the server counts both.
const sentLength = (text: string) => text.replace(/\r?\n/g, '\r\n').length;

type Errors = Partial<Record<'stars' | 'comment' | 'image', string>>;

/** The refusals of the server that one field can fix. */
function fieldErrors(error: unknown): Errors {
  if (!(error instanceof ApiError)) return {};
  // The text stays in the field, to be corrected (D-10).
  if (error.code === 'bad_words') return { comment: t.badWords };
  if (error.code === 'file_too_large') return { image: t.photoTooLarge };
  if (error.fields.includes('image')) return { image: t.photoRefused };
  if (error.fields.includes('comment')) return { comment: t.commentTooLong };
  return {};
}

interface ReviewFormProps {
  placeId: string;
  draft: NewReview;
  onChange: (draft: NewReview) => void;
  onPosted: () => void;
}

export function ReviewForm({ placeId, draft, onChange, onPosted }: ReviewFormProps) {
  const { account } = useSession();
  const [errors, setErrors] = useState<Errors>({});
  const form = useRef<HTMLFormElement>(null);
  const post = useMutation({
    mutationFn: () => api.postReview(placeId, draft),
    onSuccess: onPosted,
    onError: (error) => setErrors(fieldErrors(error)),
  });
  // Only after sending: correcting one field must not move the keyboard to another.
  const [refused, setRefused] = useState<Errors>({});
  useFocusFirstError(form, refused);
  useEffect(() => {
    if (post.error) setRefused(fieldErrors(post.error));
  }, [post.error]);

  const change = (part: Partial<NewReview>) => {
    onChange({ ...draft, ...part });
    setErrors((old) => Object.fromEntries(Object.entries(old).filter(([name]) => !(name in part))));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (post.isPending) return;
    const found: Errors = {};
    if (!draft.stars) found.stars = t.starsMissing;
    if (sentLength(draft.comment) > MAX_COMMENT) found.comment = t.commentTooLong;
    post.reset();
    setErrors(found);
    setRefused(found);
    if (Object.keys(found).length === 0) post.mutate();
  };

  const code = post.error instanceof ApiError ? post.error.code : null;
  const general = code === 'images_unavailable' ? t.photosUnavailable : code === 'too_many_requests' ? t.tooMany : post.error;
  const inField = Object.keys(fieldErrors(post.error)).length > 0;
  return (
    <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-6">
      <StarRatingInput label={t.stars} value={draft.stars} onChange={(stars) => change({ stars })} isRequired errorMessage={errors.stars} />
      <TextField
        label={t.comment} description={t.commentHelp} multiline rows={6} value={draft.comment}
        onChange={(comment) => change({ comment })} errorMessage={errors.comment}
      />
      <PhotoField
        image={draft.image} error={errors.image} onChange={(image) => change({ image })}
        onRefuse={(image) => setErrors((old) => ({ ...old, image }))}
      />
      {!inField && <ErrorNotice error={general} />}
      {account && <p className="text-ink-muted">{t.publicName(account.display_name)}</p>}
      <Button type="submit" size="lg" className="self-start" isPending={post.isPending}>{post.isPending ? t.sending : t.submit}</Button>
    </form>
  );
}

interface PhotoFieldProps {
  image: File | null;
  error?: string;
  onChange: (image: File | null) => void;
  onRefuse: (reason: string) => void;
}

function PhotoField({ image, error, onChange, onRefuse }: PhotoFieldProps) {
  const [preview, setPreview] = useState<string>();
  const input = useRef<HTMLInputElement>(null);
  const removed = useRef(false);
  useEffect(() => {
    if (!image) return;
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => {
      URL.revokeObjectURL(url);
      setPreview(undefined);
    };
  }, [image]);
  // The field is shown again after a photo is removed: the keyboard goes back to it.
  useEffect(() => {
    if (!image && removed.current) input.current?.focus();
    removed.current = false;
  }, [image]);

  return (
    <div className="flex flex-col gap-1.5" data-invalid={error ? true : undefined}>
      <label htmlFor="photo" className="font-medium">{t.photo}</label>
      <input
        ref={input} id="photo" type="file" hidden={image !== null} accept={TYPES.join(',')} aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'photo-help photo-error' : 'photo-help'}
        className="max-w-full cursor-pointer rounded-xl border-2 border-line bg-surface p-2 file:me-3 file:min-h-10 file:cursor-pointer file:rounded-lg file:bg-brand-100 file:px-3 file:text-brand-900 aria-invalid:border-danger"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // The browser then accepts the same file again, after a mistake.
          event.target.value = '';
          if (!file) return;
          if (!TYPES.includes(file.type)) onRefuse(t.photoType);
          else if (file.size > MAX_IMAGE) onRefuse(t.photoTooLarge);
          else onChange(file);
        }}
      />
      <p id="photo-help" className="text-sm text-ink-muted">{t.photoHelp}</p>
      {error && (
        <p id="photo-error" role="alert" className="flex items-start gap-1.5 text-sm font-medium text-danger">
          <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}
      {image && preview && (
        <div className="mt-2 flex flex-col items-start gap-2">
          <img src={preview} alt={t.photoPreview(image.name)} className="max-h-64 max-w-full rounded-xl border border-line-subtle" />
          <p className="max-w-full break-all" role="status">{image.name}</p>
          <Button
            variant="secondary" autoFocus
            onPress={() => {
              removed.current = true;
              onChange(null);
            }}
          >
            {t.photoRemove}
          </Button>
        </div>
      )}
    </div>
  );
}
