import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, TextField } from '@dauphine-ey/ui';
import { ApiError } from '../../api/client';
import { api } from '../../api/endpoints';
import { queries } from '../../api/queries';
import type { AccountWithPassword } from '../../api/schemas';
import { Empty, ErrorNotice, formatDate, Loaded, Notice, PageTitle } from '../../components/common';
import { Table } from '../../components/Table';

const schema = z.object({
  display_name: z.string().trim().min(1, 'Entrez un nom.').max(120, 'Ce nom est trop long.'),
  email: z.email('Entrez une adresse e-mail valide.'),
});

/** Association members carry out the visits. An administrator makes their account and gives them the password. */
export function Members() {
  const members = useQuery(queries.members());
  const [given, setGiven] = useState<AccountWithPassword | null>(null);
  return (
    <>
      <PageTitle title="Associations">
        Les membres d’associations qui réalisent les visites. Ils évaluent, seule l’administration publie.
      </PageTitle>
      <div className="flex flex-col gap-6">
        {given && <Credentials key={given.password} given={given} onDone={() => setGiven(null)} />}
        <NewMember onCreated={setGiven} />
        <section aria-labelledby="members">
          <h2 id="members" className="mb-3 text-lg font-semibold">Comptes créés</h2>
          <Loaded query={members}>
            {(data) => data.length === 0 ? <Empty>Aucun compte pour le moment.</Empty> : (
              <Table
                caption="Comptes des membres d’associations" rows={data} rowKey={(row) => row.id}
                columns={[
                  { title: 'Nom', cell: (row) => row.display_name },
                  { title: 'E-mail', cell: (row) => <span className="break-all">{row.email}</span> },
                  { title: 'Créé le', cell: (row) => formatDate(row.created_at) },
                  { title: 'Mot de passe', cell: (row) => <RenewPassword id={row.id} name={row.display_name} onRenewed={setGiven} /> },
                ]}
              />
            )}
          </Loaded>
        </section>
      </div>
    </>
  );
}

function NewMember({ onCreated }: { onCreated: (given: AccountWithPassword) => void }) {
  const client = useQueryClient();
  const form = useForm({ resolver: zodResolver(schema), defaultValues: { display_name: '', email: '' } });
  const create = useMutation({
    mutationFn: api.createMember,
    onSuccess: async (given) => {
      form.reset();
      onCreated(given);
      await client.invalidateQueries({ queryKey: ['members'] });
    },
    gcTime: 0, // The answer has a password: it is not kept.
  });
  const taken = create.error instanceof ApiError && create.error.code === 'conflict';
  return (
    <Card as="section" headingLevel={2} title="Créer un compte">
      <form noValidate className="flex flex-col gap-4" onSubmit={form.handleSubmit((values) => create.mutate(values))}>
        <div className="grid gap-4 md:grid-cols-2">
          <Controller control={form.control} name="display_name" render={({ field: { ref: _, ...field }, fieldState }) => (
            <TextField {...field} label="Nom du membre et de son association" autoComplete="off" isRequired validationBehavior="aria" errorMessage={fieldState.error?.message} />
          )} />
          <Controller control={form.control} name="email" render={({ field: { ref: _, ...field }, fieldState }) => (
            <TextField
              {...field} label="E-mail" type="email" autoComplete="off" isRequired validationBehavior="aria"
              errorMessage={fieldState.error?.message ?? (taken ? 'Un compte utilise déjà cette adresse.' : undefined)}
            />
          )} />
        </div>
        {!taken && <ErrorNotice error={create.error} />}
        <Button type="submit" className="self-start" isDisabled={create.isPending}>{create.isPending ? 'Création…' : 'Créer le compte'}</Button>
      </form>
    </Card>
  );
}

function RenewPassword({ id, name, onRenewed }: { id: string; name: string; onRenewed: (given: AccountWithPassword) => void }) {
  const [asking, setAsking] = useState(false);
  const renew = useMutation({
    mutationFn: () => api.renewPassword(id),
    onSuccess: (given) => {
      setAsking(false);
      onRenewed(given);
    },
    gcTime: 0,
  });
  if (!asking) {
    return <Button variant="ghost" aria-label={`Nouveau mot de passe pour ${name}`} onPress={() => setAsking(true)}>Nouveau mot de passe</Button>;
  }
  return (
    <div className="flex flex-col gap-2">
      <p>L’ancien ne marchera plus.</p>
      <div className="flex flex-wrap gap-2">
        <Button autoFocus isDisabled={renew.isPending} onPress={() => renew.mutate()}>Remplacer</Button>
        <Button variant="ghost" onPress={() => setAsking(false)}>Annuler</Button>
      </div>
      <ErrorNotice error={renew.error} />
    </div>
  );
}

/** Shown once: the server keeps only a hash of the password. */
function Credentials({ given, onDone }: { given: AccountWithPassword; onDone: () => void }) {
  const [copied, setCopied] = useState<boolean | null>(null);
  const box = useRef<HTMLDivElement>(null);
  // It appears above the form: the focus goes there, so that nobody misses it.
  useEffect(() => box.current?.focus(), []);
  const text = `${window.location.origin}\nE-mail : ${given.account.email}\nMot de passe : ${given.password}`;
  return (
    <div ref={box} tabIndex={-1} className="outline-none">
      <Notice tone="success" title={`Accès de ${given.account.display_name}`}>
        <p>Transmettez ces informations à cette personne. Le mot de passe ne sera plus affiché.</p>
        <dl className="my-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt>E-mail</dt><dd className="break-all font-semibold">{given.account.email}</dd>
          <dt>Mot de passe</dt><dd className="font-mono text-lg font-semibold">{given.password}</dd>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onPress={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}
          >
            Copier les accès
          </Button>
          <Button variant="ghost" onPress={onDone}>J’ai transmis les accès</Button>
        </div>
        <p role="status" className="mt-2">{copied === true ? 'Copié.' : copied === false ? 'La copie n’a pas marché. Notez le mot de passe.' : ''}</p>
      </Notice>
    </div>
  );
}
