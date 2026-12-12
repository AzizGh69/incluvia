import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useTranslation } from '@dauphine-ey/i18n';
import { Button } from '@dauphine-ey/ui';
import { IMAGE_TYPES } from '../../api';
import { FieldMessages, describedBy } from './FieldMessage';

interface Props {
  id: string;
  label: string;
  description: string;
  file: File | null;
  onChoose: (file: File) => void;
  onRemove: () => void;
  error?: string;
  /** The error comes from choosing a file (or from the API's 413): screen readers hear it at once. */
  announceError?: boolean;
}

/**
 * Optional image, with a preview and a "remove" button. packages/ui has no file field yet (to propose to Hiba).
 * The real file input is visually hidden but keeps the keyboard focus, so its button is in the interface
 * language rather than the browser's. It is emptied after each choice, so the same file can be chosen again.
 */
export function ImageField({ id, label, description, file, onChoose, onRemove, error, announceError = false }: Props) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const remove = () => {
    if (input.current) input.current.value = '';
    onRemove();
    input.current?.focus();
  };

  return (
    <div className="flex flex-col gap-1.5">
      <p id={`${id}-label`} className="font-medium text-ink">{label}</p>
      <FieldMessages id={id} description={description} />
      {file && preview && (
        <figure className="mt-1">
          <img src={preview} alt={t('reviewForm.imagePreview', { name: file.name })} className="max-h-48 max-w-full rounded-xl border border-line-subtle object-contain" />
          <figcaption dir="auto" className="mt-1 text-sm break-all text-ink-muted">{file.name}</figcaption>
        </figure>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <input
          ref={input} id={id} type="file" accept={IMAGE_TYPES.join(',')} className="peer sr-only"
          aria-labelledby={`${id}-label ${id}-button`} aria-describedby={describedBy(id, description, error)}
          aria-invalid={error ? true : undefined}
          onChange={(e) => { const chosen = e.target.files?.[0]; if (chosen) onChoose(chosen); e.target.value = ''; }}
        />
        <label
          htmlFor={id} id={`${id}-button`}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-brand-700 bg-surface px-4 font-medium text-brand-700 hover:bg-brand-50 peer-focus:focus-ring peer-aria-invalid:border-danger"
        >
          <ImagePlus aria-hidden className="size-5 shrink-0" />
          {file ? t('reviewForm.changeImage') : t('reviewForm.chooseImage')}
        </label>
        {file && (
          <Button variant="ghost" onPress={remove}>
            <Trash2 aria-hidden />
            {t('reviewForm.removeImage')}
          </Button>
        )}
      </div>
      {/* The alert region is always in the page, so a message put in it is read as soon as it appears. */}
      <div role="alert">{announceError && <FieldMessages id={id} error={error} />}</div>
      {!announceError && <FieldMessages id={id} error={error} />}
    </div>
  );
}
