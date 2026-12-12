import { screen, waitFor, within } from '@testing-library/react';
import { delay, http } from 'msw';
import { expect, it } from 'vitest';
import { auditId } from '../mocks/ids';
import { API, open } from './helpers';
import { server } from './setup';

it('does not close the next criterion when the previous one finishes saving', async () => {
  // The first save is slow, then goes to the normal fictional server.
  server.use(http.put(`${API}/association/audits/:id/evidence/:criterion`, async () => { await delay(300); }));
  const { user } = open(`/association/audits/${auditId(5)}`, 'associationAriana');
  const list = within(await screen.findByRole('region', { name: 'Formulaire de visite' }));
  const names = (await list.findAllByRole('button', { name: /^Évaluer : / })).map((item) => item.getAttribute('aria-label')!);
  await user.click(list.getByRole('button', { name: names[0] }));
  await user.click(list.getByRole('radio', { name: 'Adapté' }));
  await user.click(list.getByRole('button', { name: 'Confirmer' }));
  await user.click(list.getByRole('button', { name: names[1] }));
  expect(await list.findByRole('button', { name: names[0].replace('Évaluer', 'Modifier') })).toBeInTheDocument();
  await delay(600);
  expect(list.getByRole('button', { name: 'Confirmer' })).toBeInTheDocument();
});

it('fills the form from the conversation, and keeps a form that the auditor is using', async () => {
  const { user } = open(`/association/audits/${auditId(5)}`, 'associationAriana');
  const form = within(await screen.findByRole('region', { name: 'Formulaire de visite' }));
  await user.click(await form.findByRole('button', { name: 'Évaluer : Menu en braille' }));
  await user.type(form.getByLabelText(/^Note/), 'Menu lu par');
  await user.type(screen.getByLabelText(/Votre observation/), 'Pas de menu en braille.{Enter}');
  const link = await screen.findByRole('button', { name: /Voir dans le formulaire : ?Menu en braille/ });
  expect(form.getByLabelText(/^Note/)).toHaveValue('Menu lu par');
  await user.click(link);
  await waitFor(() => expect(form.getByRole('region', { name: 'Menu en braille' }).closest('li')).toHaveFocus());
});
