import { useState } from 'react';
import { useController, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Eye, Send } from 'lucide-react';
import { Button, Card } from '@dauphine-ey/ui';
import { useSendOpeningRequest } from '../api/queries';
import { Page } from '../components/Page';
import { useEstablishment } from '../establishment/EstablishmentContext';
import { FormAlert, FormSection, FormTextField, SelectField, errorText as apiErrorText, focusFirstError, useErrorText } from '../forms/fields';
import { CATEGORIES, openingSchema, type OpeningInput, type OpeningOutput } from '../forms/schemas';
import { PositionPicker } from '../map/PositionPicker';

export function NewOpeningRequestPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { select } = useEstablishment();
  const sendOpening = useSendOpeningRequest();
  const errorText = useErrorText();
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, formState } = useForm<OpeningInput, unknown, OpeningOutput>({
    resolver: zodResolver(openingSchema),
    defaultValues: {
      name: '',
      category: '',
      description: '',
      address: '',
      city: '',
      phone: '',
      position: null,
      message: '',
    },
    shouldFocusError: false,
  });
  const { field: positionField, fieldState: positionState } = useController({ control, name: 'position' });

  const onSubmit = handleSubmit(async ({ message, ...establishment }) => {
    setFormError(null);
    try {
      const request = await sendOpening.mutateAsync({ establishment, message });
      // Show the new establishment in the header, then the list of requests with a confirmation.
      select(request.establishment.id);
      navigate('/demandes', { state: { sent: true } });
    } catch (error) {
      setFormError(apiErrorText(t, error));
    }
  }, focusFirstError);

  const categoryOptions = CATEGORIES.map((code) => ({ value: code, label: t(`newOpening.categories.${code}`) }));

  return (
    <Page title={t('newOpening.title')}>
      <div className="-mt-3 flex max-w-prose flex-col gap-3">
        <p className="text-ink-muted">{t('newOpening.intro')}</p>
        {/* Tells the business how the visit works, without ever giving its date (D-30). */}
        <p className="flex items-start gap-2 rounded-2xl border border-line-subtle bg-brand-50 p-4 text-brand-950">
          <Eye aria-hidden className="mt-0.5 size-5 shrink-0" />
          {t('newOpening.visitInfo')}
        </p>
      </div>

      <form noValidate onSubmit={onSubmit} className="flex max-w-3xl flex-col gap-6">
        {formError && <FormAlert>{formError}</FormAlert>}

        <Card>
          <FormSection title={t('newOpening.sectionPlace')}>
            <FormTextField control={control} name="name" label={t('newOpening.name')} autoComplete="organization" isRequired />
            <SelectField
              control={control}
              name="category"
              label={t('newOpening.category')}
              placeholder={t('newOpening.categoryPlaceholder')}
              options={categoryOptions}
              isRequired
            />
            <FormTextField
              control={control}
              name="description"
              label={t('newOpening.description')}
              description={t('newOpening.descriptionHelp')}
              multiline
              rows={3}
            />
          </FormSection>
        </Card>

        <Card>
          <FormSection title={t('newOpening.sectionAddress')}>
            <FormTextField
              control={control}
              name="address"
              label={t('newOpening.address')}
              autoComplete="street-address"
              isRequired
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <FormTextField control={control} name="city" label={t('newOpening.city')} autoComplete="address-level2" isRequired />
              <FormTextField
                control={control}
                name="phone"
                label={t('newOpening.phone')}
                description={t('newOpening.phoneHelp')}
                type="tel"
                autoComplete="tel"
                inputMode="tel"
              />
            </div>
            <PositionPicker
              value={positionField.value}
              onChange={positionField.onChange}
              error={errorText(positionState.error?.message)}
            />
          </FormSection>
        </Card>

        <Card>
          <FormSection title={t('newOpening.sectionMessage')}>
            <FormTextField
              control={control}
              name="message"
              label={t('newOpening.message')}
              description={t('newOpening.messageHelp')}
              multiline
              rows={3}
            />
          </FormSection>
        </Card>

        <div>
          <Button type="submit" size="lg" isPending={formState.isSubmitting}>
            <Send aria-hidden className="rtl:-scale-x-100" />
            {formState.isSubmitting ? t('newOpening.submitting') : t('newOpening.submit')}
          </Button>
        </div>
      </form>
    </Page>
  );
}
