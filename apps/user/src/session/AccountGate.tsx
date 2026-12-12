import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, TextField } from '@dauphine-ey/ui';
import { api } from '../api/api';
import { ApiError } from '../api/errors';
import { ErrorNotice } from '../app/feedback';
import { useFocusFirstError } from '../app/useFocusFirstError';
import { texts } from '../texts';
import { useSession } from './session';

const t = texts.session;

interface AccountGateProps {
  /** Why an account is needed here. */
  reason: string;
  /** Shown instead after an expired session: nothing typed is lost. */
  expiredReason: string;
  headingLevel: 2 | 4;
  children: ReactNode;
}

/** An account is asked only to post or report a review (D-11), in place, so that the person never loses where they were. */
export function AccountGate({ reason, expiredReason, headingLevel, children }: AccountGateProps) {
  const { account, expired } = useSession();
  const open = account?.role === 'user';
  const content = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);

  // The login form and the content replace each other: the keyboard follows.
  useEffect(() => {
    if (wasOpen.current !== open) content.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <div ref={content} tabIndex={-1} className="flex flex-col gap-4">
      {open ? children : (
        <>
          <p role={expired ? 'alert' : undefined}>{expired ? expiredReason : reason}</p>
          <AccountForm Heading={`h${headingLevel}`} />
        </>
      )}
    </div>
  );
}

type Field = 'display_name' | 'email' | 'password';

function AccountForm({ Heading }: { Heading: 'h2' | 'h4' }) {
  const { logIn } = useSession();
  const [isNew, setIsNew] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const form = useRef<HTMLFormElement>(null);
  useFocusFirstError(form, errors);

  const enter = useMutation({
    mutationFn: async ({ email, password, name }: { email: string; password: string; name: string }) => {
      const session = await (isNew ? api.signUp(email, password, name) : api.logIn(email, password));
      if (session.account.role !== 'user') throw new ApiError('wrong_role');
      return session;
    },
    onSuccess: logIn,
    onError: (error) => {
      const fields = error instanceof ApiError ? error.fields : [];
      setErrors({
        ...(fields.includes('display_name') && { display_name: t.nameMissing }),
        ...(fields.includes('email') && { email: t.emailInvalid }),
        ...(fields.includes('password') && { password: t.passwordShort }),
      });
    },
  });

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (enter.isPending) return;
    const data = new FormData(event.currentTarget);
    const value = (name: Field) => String(data.get(name) ?? '');
    const [email, password, name] = [value('email').trim(), value('password'), value('display_name').trim()];
    const found: typeof errors = {};
    if (isNew && !name) found.display_name = t.nameMissing;
    if (name.length > 120) found.display_name = t.nameTooLong;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) found.email = t.emailInvalid;
    if (!password) found.password = t.passwordMissing;
    if (isNew && (password.length < 8 || password.length > 128)) found.password = t.passwordShort;
    setErrors(found);
    enter.reset();
    if (Object.keys(found).length === 0) enter.mutate({ email, password, name });
  };

  const code = enter.error instanceof ApiError ? enter.error.code : null;
  const problem = code === 'conflict' ? t.emailUsed : code === 'wrong_role' ? t.wrongRole : enter.error;
  const title = isNew ? t.signUp : t.logIn;
  return (
    <form ref={form} noValidate onSubmit={submit} aria-label={title} className="flex max-w-md flex-col gap-4">
      <Heading className="text-lg font-semibold">{title}</Heading>
      {isNew && (
        <TextField
          name="display_name" label={t.name} description={t.nameHelp} autoComplete="nickname" isRequired validationBehavior="aria"
          errorMessage={errors.display_name}
        />
      )}
      <TextField
        name="email" type="email" label={t.email} autoComplete="email" isRequired validationBehavior="aria" errorMessage={errors.email}
      />
      <TextField
        name="password" type="password" label={t.password} description={isNew ? t.passwordHelp : undefined}
        autoComplete={isNew ? 'new-password' : 'current-password'} isRequired validationBehavior="aria" errorMessage={errors.password}
      />
      {Object.keys(errors).length === 0 && <ErrorNotice error={problem} />}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" isPending={enter.isPending}>{title}</Button>
        <Button
          variant="ghost"
          onPress={() => {
            setIsNew(!isNew);
            setErrors({});
            enter.reset();
          }}
        >
          {isNew ? t.toLogIn : t.toSignUp}
        </Button>
      </div>
    </form>
  );
}
