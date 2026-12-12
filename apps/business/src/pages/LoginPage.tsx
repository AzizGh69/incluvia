import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CircleAlert, Info } from 'lucide-react';
import { Button, Card, TextField } from '@dauphine-ey/ui';
import { ApiError, IS_FAKE_API } from '../api/client';
import { SAMPLE_ACCOUNT } from '../api/fakeData';
import { safeReturnPath, useAuth } from '../auth/AuthContext';
import { Page } from '../components/Page';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type LoginErrors = { email?: string; password?: string; form?: string };

export function LoginPage() {
  const { t } = useTranslation();
  const { session, logIn } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const returnPath = safeReturnPath(params.get('retour'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Already logged in: go straight to the space.
  if (session) return <Navigate to={returnPath} replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const found: LoginErrors = {};
    if (!email.trim()) found.email = t('errors.required');
    else if (!EMAIL_PATTERN.test(email.trim())) found.email = t('errors.email');
    if (!password) found.password = t('errors.required');
    setErrors(found);
    if (found.email || found.password) {
      // Put the cursor in the first wrong field, so people know where to look.
      requestAnimationFrame(() => document.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus());
      return;
    }

    setIsSubmitting(true);
    try {
      await logIn({ email: email.trim(), password });
      // The login button disappears: ask the layout to put the focus on the page content.
      navigate(returnPath, { replace: true, state: { focusContent: true } });
    } catch (error) {
      const wrongLogin = error instanceof ApiError && error.code === 'not_logged_in';
      setErrors({ form: t(wrongLogin ? 'errors.wrongLogin' : 'errors.generic') });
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
