import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useTranslation } from '@dauphine-ey/i18n';
import { Button, TextField, completeLogin } from '@dauphine-ey/ui';
import { ApiError, ERROR_CODES } from '../api/types';
import { ErrorSummary, type FieldProblem } from '../components/form/ErrorSummary';
import { FormAlert } from '../components/form/FormAlert';
import { PasswordField } from '../components/form/PasswordField';
import { focusField } from '../components/form/focusField';
import { generalErrorKey } from '../components/form/errorText';
import { AuthPage } from './AuthPage';
import { useAuth } from './AuthContext';
import { ltrInput, looksLikeEmail } from './emailField';
import { authPath, nextFrom } from './redirect';

/** /login: back to the page the person came from (`next`) once logged in. */
export function LoginPage() {
  const { t } = useTranslation();
  const { account, logIn } = useAuth();
  const next = nextFrom(useLocation().search);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problems, setProblems] = useState<FieldProblem[]>([]);
  const [alert, setAlert] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const summary = useRef<HTMLDivElement>(null);

  // `afterAuth` tells the establishment page that the login page was replaced in the history.
  if (account) return <Navigate to={next} replace state={{ afterAuth: true }} />;

  const errorOf = (id: string) => problems.find((p) => p.id === id)?.message;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setAlert(null);
    const login = completeLogin(email, import.meta.env.VITE_SHORT_LOGINS);
    const found: FieldProblem[] = [];
    if (!login) found.push({ id: 'login-email', message: t('auth.errors.emailMissing') });
    else if (!looksLikeEmail(login)) found.push({ id: 'login-email', message: t('auth.errors.emailInvalid') });
    if (!password) found.push({ id: 'login-password', message: t('auth.errors.passwordMissing') });
    setProblems(found);
    if (found.length > 1) return requestAnimationFrame(() => summary.current?.focus());
    if (found.length === 1) return requestAnimationFrame(() => focusField(found[0].id));

    setPending(true);
    try {
      await logIn(login, password);
    } catch (error) {
      setPending(false);
      setAlert(
        error instanceof ApiError && error.code === ERROR_CODES.invalidCredentials
          ? t('auth.errors.wrongCredentials')
          : t(generalErrorKey(error)),
      );
    }
  };

  return (
    <AuthPage title={t('auth.logIn.title')} intro={<p>{t('auth.logIn.intro')}</p>}>
      <form noValidate onSubmit={submit} className="grid gap-5">
        <FormAlert>{alert}</FormAlert>
        {problems.length > 1 && <ErrorSummary ref={summary} problems={problems} headingLevel={2} />}
        <TextField
          id="login-email" label={t('auth.email')} type="email" autoComplete="email" isRequired
          validationBehavior="aria" value={email} onChange={setEmail} errorMessage={errorOf('login-email')} className={ltrInput}
        />
        <PasswordField
          id="login-password" label={t('auth.password')} autoComplete="current-password"
          value={password} onChange={setPassword} error={errorOf('login-password')}
        />
        <Button type="submit" size="lg" isPending={pending}>
          {pending ? t('auth.logIn.pending') : t('auth.logIn.submit')}
        </Button>
      </form>
      <p className="mt-6">
        {t('auth.logIn.noAccount')}{' '}
        <Link to={authPath('signup', next)} replace className="font-semibold text-brand-700 underline underline-offset-4">
          {t('auth.logIn.toSignUp')}
        </Link>
      </p>
    </AuthPage>
  );
}
