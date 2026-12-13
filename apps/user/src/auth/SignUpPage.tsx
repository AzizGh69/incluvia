import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useTranslation } from '@dauphine-ey/i18n';
import { Button, TextField } from '@dauphine-ey/ui';
import { DISPLAY_NAME_MAX, PASSWORD_MAX, PASSWORD_MIN } from '../api';
import { ApiError, ERROR_CODES } from '../api/types';
import { ErrorSummary, type FieldProblem } from '../components/form/ErrorSummary';
import { FormAlert } from '../components/form/FormAlert';
import { PasswordField } from '../components/form/PasswordField';
import { focusField } from '../components/form/focusField';
import { generalErrorKey, invalidFields } from '../components/form/errorText';
import { AuthPage } from './AuthPage';
import { useAuth } from './AuthContext';
import { ltrInput, looksLikeEmail } from './emailField';
import { authPath, nextFrom } from './redirect';

const FIELD_IDS = { email: 'signup-email', password: 'signup-password', display_name: 'signup-name' } as const;

/**
 * /signup: always a "user" account, in the interface language (D-35). It asks nothing about a disability:
 * that is sensitive data, and posting a review does not need it (CONTEXT.md 8).
 */
export function SignUpPage() {
  const { t } = useTranslation();
  const { account, signUp } = useAuth();
  const next = nextFrom(useLocation().search);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [problems, setProblems] = useState<FieldProblem[]>([]);
  const [alert, setAlert] = useState<{ text: string; logInLink?: boolean } | null>(null);
  const [pending, setPending] = useState(false);
  const summary = useRef<HTMLDivElement>(null);

  if (account) return <Navigate to={next} replace state={{ afterAuth: true }} />;

  const errorOf = (id: string) => problems.find((p) => p.id === id)?.message;

  const show = (found: FieldProblem[]) => {
    setProblems(found);
    if (found.length > 1) requestAnimationFrame(() => summary.current?.focus());
    else if (found.length === 1) requestAnimationFrame(() => focusField(found[0].id));
  };

  const messages = {
    email: () => (email.trim() ? t('auth.errors.emailInvalid') : t('auth.errors.emailMissing')),
    password: () => {
      if (!password) return t('auth.errors.passwordMissing');
      return password.length > PASSWORD_MAX ? t('auth.errors.passwordLong', { max: PASSWORD_MAX }) : t('auth.errors.passwordShort', { min: PASSWORD_MIN });
    },
    display_name: () => (displayName.trim() ? t('auth.errors.displayNameLong', { max: DISPLAY_NAME_MAX }) : t('auth.errors.displayNameMissing')),
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setAlert(null);
    const wrong: (keyof typeof FIELD_IDS)[] = [];
    if (!looksLikeEmail(email)) wrong.push('email');
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) wrong.push('password');
    if (!displayName.trim() || displayName.trim().length > DISPLAY_NAME_MAX) wrong.push('display_name');
    show(wrong.map((field) => ({ id: FIELD_IDS[field], message: messages[field]() })));
    if (wrong.length > 0) return;

    setPending(true);
    try {
      await signUp({ email, password, displayName });
    } catch (error) {
      setPending(false);
      if (error instanceof ApiError && error.code === ERROR_CODES.conflict) {
        setAlert({ text: t('auth.errors.emailTaken'), logInLink: true });
        show([{ id: FIELD_IDS.email, message: t('auth.errors.emailTakenShort') }]);
      } else if (error instanceof ApiError && error.code === ERROR_CODES.invalidInput) {
        const fields = invalidFields(error).filter((f): f is keyof typeof FIELD_IDS => f in FIELD_IDS);
        show(fields.map((field) => ({ id: FIELD_IDS[field], message: messages[field]() })));
        if (fields.length === 0) setAlert({ text: t('errors.unknown') });
      } else {
        setAlert({ text: t(generalErrorKey(error)) });
      }
    }
  };

  return (
    <AuthPage
      title={t('auth.signUp.title')}
      intro={<><p>{t('auth.signUp.intro')}</p><p>{t('auth.signUp.privacy')}</p>
        <p><Link to="/trust" className="inline-flex min-h-11 items-center font-semibold text-accent-ink underline underline-offset-4 focus-visible:focus-ring">{t('trust.link')}</Link></p></>}
    >
      <form noValidate onSubmit={submit} className="grid gap-5">
        <FormAlert>
          {alert && (
            <>
              {alert.text}{' '}
              {alert.logInLink && (
                <Link to={authPath('login', next)} replace className="underline underline-offset-4">{t('auth.signUp.toLogIn')}</Link>
              )}
            </>
          )}
        </FormAlert>
        {problems.length > 1 && <ErrorSummary ref={summary} problems={problems} headingLevel={2} />}
        <TextField
          id={FIELD_IDS.display_name} label={t('auth.displayName')} description={t('auth.displayNameHelp')}
          autoComplete="nickname" isRequired validationBehavior="aria" maxLength={DISPLAY_NAME_MAX}
          value={displayName} onChange={setDisplayName} errorMessage={errorOf(FIELD_IDS.display_name)}
        />
        <TextField
          id={FIELD_IDS.email} label={t('auth.email')} type="email" autoComplete="email" isRequired
          validationBehavior="aria" value={email} onChange={setEmail} errorMessage={errorOf(FIELD_IDS.email)} className={ltrInput}
        />
        <PasswordField
          id={FIELD_IDS.password} label={t('auth.password')} autoComplete="new-password"
          description={t('auth.passwordHelp', { min: PASSWORD_MIN })}
          value={password} onChange={setPassword} error={errorOf(FIELD_IDS.password)}
        />
        <Button type="submit" size="lg" isPending={pending}>
          {pending ? t('auth.signUp.pending') : t('auth.signUp.submit')}
        </Button>
      </form>
      <p className="mt-6">
        {t('auth.signUp.hasAccount')}{' '}
        <Link to={authPath('login', next)} replace className="font-semibold text-brand-700 underline underline-offset-4">
          {t('auth.signUp.toLogIn')}
        </Link>
      </p>
    </AuthPage>
  );
}
