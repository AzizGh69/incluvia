import { screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { open } from './helpers';

it('shows what people need, and the messages for one need', async () => {
  const { user } = open('/admin/chats', 'admin');
  expect(await screen.findByRole('heading', { name: 'Besoins d’accessibilité' })).toBeInTheDocument();
  expect(await screen.findByText('Un café accessible en fauteuil à Sfax ?')).toBeInTheDocument();
  expect(screen.getByText('Pas de réponse de l’IA : l’application a répondu elle-même.')).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText('Besoin'), 'hearing');
  expect(await screen.findByText('Hotel for a deaf person in Sousse')).toBeInTheDocument();
  expect(screen.queryByText('Un café accessible en fauteuil à Sfax ?')).toBeNull();
});
