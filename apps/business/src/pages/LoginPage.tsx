import { useState, type FormEvent } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CircleAlert, Info } from 'lucide-react';
import { Button, Card, TextField, completeLogin } from '@dauphine-ey/ui';
import { ApiError, IS_FAKE_API } from '../api/client';
import { SAMPLE_ACCOUNT } from '../api/fakeData';
import { safeReturnPath, useAuth } from '../auth/AuthContext';
import { Page } from '../components/Page';
import { errorText, focusFirstError } from '../forms/fields';
import { EMAIL_PATTERN } from '../forms/schemas';

type LoginErrors = { email?: string; password?: string; form?: string };

export function LoginPage() {
  const { t } = useTranslation();
  const { session, logIn } = useAuth();
  const [params] = useSearchParams();
  const returnPath = safeReturnPath(params.get('retour'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Once logged in, go to the page asked for, with the cursor on its content.
  if (session) return <Navigate to={returnPath} replace state={{ focusContent: true }} />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const login = completeLogin(email, import.meta.env.VITE_SHORT_LOGINS);
    const found: LoginErrors = {};
    if (!login) found.email = t('errors.required');
    else if (!EMAIL_PATTERN.test(login)) found.email = t('errors.email');
    if (!password) found.password = t('errors.required');
    setErrors(found);
    if (found.email || found.password) {
      // Put the cursor in the first wrong field, so people know where to look.
      focusFirstError();
      return;
    }

    setIsSubmitting(true);
    try {
      // Once saved, the page moves on by itself (see above).
      await logIn({ email: login, password });
    } catch (error) {
      const code = error instanceof ApiError ? error.code : null;
      setErrors({
        form:
          code === 'invalid_credentials' ? t('errors.wrongLogin')
          : code === 'forbidden' ? t('errors.notBusiness')
          : errorText(t, error),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <Page title={t('login.title')}>
        <p className="-mt-3 text-ink-muted">{t('login.intro')}</p>

        {IS_FAKE_API && (
          <div className="flex gap-3 rounded-2xl border border-line-subtle bg-brand-50 p-4 text-brand-950">
            <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-semibold">{t('login.demoTitle')}</p>
              <p className="text-sm">{t('login.demoHint', { email: SAMPLE_ACCOUNT.email })}</p>
            </div>
          </div>
        )}

        <Card>
          <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* role="alert": screen readers read this message as soon as it appears. */}
            {errors.form && (
              <p role="alert" className="flex items-start gap-2 rounded-xl border-2 border-danger p-3 font-medium text-danger">
                <CircleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
                {errors.form}
              </p>
            )}
            <TextField
              label={t('login.email')}
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={setEmail}
              errorMessage={errors.email}
              isRequired
              validationBehavior="aria"
            />
            <TextField
              label={t('login.password')}
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
              errorMessage={errors.password}
              isRequired
              validationBehavior="aria"
            />
            <Button type="submit" size="lg" isPending={isSubmitting}>
              {isSubmitting ? t('login.submitting') : t('login.submit')}
            </Button>
          </form>
        </Card>

        <p className="text-ink">
          {t('login.noAccount')}{' '}
          <Link to="/inscription" className="font-medium text-brand-700 underline underline-offset-4 focus-visible:focus-ring">
            {t('login.signUp')}
          </Link>
        </p>
      </Page>
    </div>
  );
}
