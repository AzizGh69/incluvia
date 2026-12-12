import { Navigate, useLocation } from 'react-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { Button, Card, TextField, completeLogin } from '@dauphine-ey/ui';
import { api } from '../api/endpoints';
import { ErrorNotice, Notice, PageTitle } from '../components/common';
import { config } from '../config';
import { canUseApp, homeOf, useSession } from './session';

const schema = z.object({
  email: z.string().transform((value) => completeLogin(value, import.meta.env.VITE_SHORT_LOGINS)).pipe(z.email('Entrez une adresse e-mail valide.')),
  password: z.string().min(1, 'Entrez votre mot de passe.'),
});

const demoLogins = [
  { id: '10000000-0000-4000-8000-000000000001', label: 'Administration' },
  { id: '10000000-0000-4000-8000-000000000002', label: 'Association Exemple Accès (Tunis)' },
  { id: '10000000-0000-4000-8000-000000000003', label: 'Association Exemple Signes (Ariana)' },
];

export function LogIn() {
  const { account, expired, logIn } = useSession();
  const { state } = useLocation();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } });
  const real = useMutation({ mutationFn: ({ email, password }: z.infer<typeof schema>) => api.logIn(email, password), onSuccess: logIn, gcTime: 0 });
  const demo = useMutation({ mutationFn: api.demoLogIn, onSuccess: logIn });

  if (account && canUseApp(account.role)) {
    const home = homeOf(account.role);
    // Only back to a page of the same space: another role would be refused there.
    const from: unknown = state?.from;
    return <Navigate to={typeof from === 'string' && from.startsWith(home) ? from : home} replace />;
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center p-4">
      <PageTitle title="Connexion">Espace de l’administration et des associations d’audit.</PageTitle>
      {expired && (
        <div className="mb-4">
          <Notice tone="warning" title="Votre connexion a expiré" live>Connectez-vous de nouveau pour revenir à la même page.</Notice>
        </div>
      )}
      {config.demo ? (
        <Card as="section" headingLevel={2} title="Démonstration : choisir un rôle">
          <p className="mb-4 text-ink-muted">Connexion fictive, sans mot de passe. Aucune donnée réelle, aucune association partenaire réelle.</p>
          <div className="flex flex-col gap-2">
            {demoLogins.map((item) => (
              <Button key={item.id} variant="secondary" isDisabled={demo.isPending} onPress={() => demo.mutate(item.id)}>{item.label}</Button>
            ))}
          </div>
          <div className="mt-4"><ErrorNotice error={demo.error} /></div>
        </Card>
      ) : (
        <Card as="section">
          <form noValidate className="flex flex-col gap-4" onSubmit={form.handleSubmit((values) => real.mutate(values))}>
            <Controller control={form.control} name="email" render={({ field: { ref: _, ...field }, fieldState }) => (
              <TextField {...field} label="E-mail" type="email" autoComplete="username" isRequired validationBehavior="aria" errorMessage={fieldState.error?.message} />
            )} />
            <Controller control={form.control} name="password" render={({ field: { ref: _, ...field }, fieldState }) => (
              <TextField {...field} label="Mot de passe" type="password" autoComplete="current-password" isRequired validationBehavior="aria" errorMessage={fieldState.error?.message} />
            )} />
            {account && !canUseApp(account.role) && <Notice tone="danger" live>Ce compte n’a pas accès à cet espace.</Notice>}
            <ErrorNotice error={real.error} />
            <Button type="submit" isDisabled={real.isPending}>{real.isPending ? 'Connexion…' : 'Se connecter'}</Button>
          </form>
        </Card>
      )}
    </main>
  );
}
