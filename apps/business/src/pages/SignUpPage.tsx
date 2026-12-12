import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button, Card } from '@dauphine-ey/ui';
import { ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Page } from '../components/Page';
import { FormAlert, FormTextField, errorText, focusFirstError } from '../forms/fields';
import { signUpSchema, type SignUpInput } from '../forms/schemas';
import { isLanguage } from '../i18n';

const linkClass = 'font-medium text-brand-700 underline underline-offset-4 focus-visible:focus-ring';

export function SignUpPage() {
  const { t, i18n } = useTranslation();
  const { session, signUp } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [justSignedUp, setJustSignedUp] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, setError, formState } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { display_name: '', email: '', password: '' },
    // We move the cursor ourselves: the shared fields do not hand their input to React Hook Form.
    shouldFocusError: false,
  });

  // Once logged in, leave this page: a new account goes on to describe its establishment,
  // an account that was already logged in goes to its dashboard.
  if (session) {
    return <Navigate to={justSignedUp ? '/demandes/nouvelle' : '/'} replace state={{ focusContent: true }} />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const language = i18n.resolvedLanguage;
    setJustSignedUp(true);
    try {
      // The account takes the language chosen on this page. Once saved, the page moves on by itself.
      await signUp({ ...values, language: isLanguage(language) ? language : undefined });
    } catch (error) {
      setJustSignedUp(false);
      if (error instanceof ApiError && error.code === 'conflict') {
        setError('email', { message: 'errors.emailTaken' });
        focusFirstError();
      } else {
        setFormError(errorText(t, error));
      }
    }
  }, focusFirstError);

  return (
    <div className="mx-auto max-w-md">
      <Page title={t('signUp.title')}>
        <p className="-mt-3 text-ink-muted">{t('signUp.intro')}</p>

        <Card>
          <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
            {formError && <FormAlert>{formError}</FormAlert>}
            <FormTextField
              control={control}
              name="display_name"
              label={t('signUp.displayName')}
              description={t('signUp.displayNameHelp')}
              autoComplete="organization"
              isRequired
            />
            <FormTextField
              control={control}
              name="email"
              label={t('signUp.email')}
              type="email"
              autoComplete="email"
              isRequired
            />
            <div className="flex flex-col gap-2">
              <FormTextField
                control={control}
                name="password"
                label={t('signUp.password')}
                description={t('signUp.passwordHelp')}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                isRequired
              />
              {/* Seeing what was typed avoids mistakes, which helps a lot with dyslexia. */}
              <label className="flex items-center gap-2.5 text-ink">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(event) => setShowPassword(event.target.checked)}
                  className="size-5 accent-brand-700 focus-visible:focus-ring"
                />
                {t('signUp.showPassword')}
              </label>
            </div>
            <Button type="submit" size="lg" isPending={formState.isSubmitting}>
              {formState.isSubmitting ? t('signUp.submitting') : t('signUp.submit')}
            </Button>
          </form>
        </Card>

        <p className="text-ink">
          {t('signUp.haveAccount')}{' '}
          <Link to="/connexion" className={linkClass}>
            {t('signUp.logIn')}
          </Link>
        </p>
      </Page>
    </div>
  );
}
