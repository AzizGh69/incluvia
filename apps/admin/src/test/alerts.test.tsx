import { screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { alertReasons } from '../domain/alerts';
import { alertId } from '../mocks/ids';
import { readState } from '../mocks/store';
import { open } from './helpers';

const stored = (n: number) => readState().alerts.find((item) => item.id === alertId(n))!;
const card = async (name: string) => within((await screen.findByRole('heading', { level: 2, name })).closest('section')!);

it('shows the most urgent alert first, with its reason and the sentences behind it', async () => {
  open('/admin/alerts', 'admin');
  const jasmin = await card('Café Exemple Jasmin');
  expect(jasmin.getByText('3 personnes différentes signalent le même problème sur 90 jours.')).toBeInTheDocument();
  expect(jasmin.getByText(/contredisent la dernière visite.*accès aux toilettes/)).toBeInTheDocument();
  expect(jasmin.getByText('المرحاض مغلق').tagName).toBe('MARK');
  expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Restaurant Exemple Oliviers');
});

it('keeps the note with the action, and a closed alert leaves the list', async () => {
  const { user } = open('/admin/alerts', 'admin');
  const jasmin = await card('Café Exemple Jasmin');
  await user.type(jasmin.getByLabelText(/Note interne/), 'Appel prévu');
  await user.click(jasmin.getByRole('button', { name: 'Marquer comme réglée' }));
  expect(await screen.findByText('Café Exemple Jasmin : réglée.')).toBeInTheDocument();
  expect(stored(1)).toMatchObject({ status: 'resolved', note: 'Appel prévu' });
  expect(screen.queryByRole('heading', { level: 2, name: 'Café Exemple Jasmin' })).toBeNull();
});

it('asks for a new visit, then leads to its planning', async () => {
  const { user } = open('/admin/alerts', 'admin');
  await user.click((await card('Café Exemple Jasmin')).getByRole('button', { name: 'Demander une nouvelle visite' }));
  expect(await screen.findByText('Café Exemple Jasmin : nouvelle visite demandée.')).toBeInTheDocument();
  const link = (await card('Café Exemple Jasmin')).getByRole('link', { name: 'Planifier la visite' });
  expect(link).toHaveAttribute('href', `/admin/requests/${stored(1).request_id}`);
});

it('explains a drop with its numbers', () => {
  const [drop, chance] = alertReasons({
    kind: 'rating_drop',
    facts: { people: 3, days: 45, contradicts: [], recent_average: 1.7, previous_average: 4.8, previous_count: 4, chance: 0.0286 },
  });
  expect(drop).toContain('de 4,8 à 1,7 étoiles');
  expect(chance).toContain('3 %');
});
