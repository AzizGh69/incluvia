import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it, vi } from 'vitest';
import { reviewId } from '../mocks/ids';
import { readState, writeState } from '../mocks/store';
import { API, open } from './helpers';
import { server } from './setup';

const button = (name: string | RegExp) => screen.findByRole('button', { name });
const card = async (name: string) => (await screen.findByRole('heading', { level: 2, name })).closest('section')!;
const stored = (n: number) => readState().reviews.find((item) => item.id === reviewId(n))!;

beforeEach(() => {
  // Missing in jsdom.
  URL.createObjectURL = vi.fn(() => 'blob:example');
  URL.revokeObjectURL = vi.fn();
});

it('shows the reported reviews first, with their reasons', async () => {
  open('/admin/reviews', 'admin');
  const jasmin = await card('Café Exemple Jasmin');
  expect(within(jasmin).getByText('Ce commentaire donne l’adresse d’un employé.')).toBeInTheDocument();
  expect(within(jasmin).getByText('Signalements (2)')).toBeInTheDocument();
  expect(screen.getAllByRole('listitem').filter((item) => item.querySelector('blockquote'))).toHaveLength(2);
  expect(screen.queryByText(/Publicité/)).toBeNull();
});

it('hides a review, says so, and can show it again', async () => {
  const { user } = open('/admin/reviews', 'admin');
  await user.click(await button('Masquer l’avis de Exemple Visiteur B'));
  const message = await screen.findByText(/Exemple Visiteur B sur Café Exemple Jasmin est masqué/);
  expect(screen.queryByRole('heading', { level: 2, name: 'Café Exemple Jasmin' })).toBeNull();
  // The button is gone: the keyboard continues from the message.
  expect(document.activeElement).toContainElement(message);
  expect(stored(2)).toMatchObject({ status: 'hidden', reports: [{ handled: true }, { handled: true }] });

  await user.selectOptions(screen.getByLabelText('Afficher'), 'Masqués');
  await user.click(await button('Réafficher l’avis de Exemple Visiteur B'));
  expect(await screen.findByText(/est de nouveau visible/)).toBeInTheDocument();
  expect(stored(2).status).toBe('visible');
});

it('keeps a review and closes its reports', async () => {
  const { user } = open('/admin/reviews', 'admin');
  await user.click(await button('Garder l’avis de Exemple Visiteur C'));
  expect(await screen.findByText(/reste visible. Ses signalements sont traités/)).toBeInTheDocument();
  expect(stored(3)).toMatchObject({ status: 'visible', reports: [{ handled: true }] });
  expect(screen.queryByRole('heading', { level: 2, name: 'Restaurant Exemple Oliviers' })).toBeNull();
});

it('lets an administrator hide a review that nobody reported', async () => {
  const { user } = open('/admin/reviews?show=all', 'admin');
  expect(await button('Masquer l’avis de Exemple Visiteur A')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Garder l’avis de Exemple Visiteur A' })).toBeNull();
  await user.click(await button('Masquer l’avis de Exemple Visiteur A'));
  await waitFor(() => expect(stored(1).status).toBe('hidden'));
});

it('does not say "hidden" when the server refuses', async () => {
  server.use(http.post(`${API}/admin/reviews/:id/status`, () => HttpResponse.json({ code: 'x', message: 'x' }, { status: 500 })));
  const { user } = open('/admin/reviews', 'admin');
  await user.click(await button('Masquer l’avis de Exemple Visiteur B'));
  expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
  expect(screen.queryByText(/est masqué/)).toBeNull();
  expect(await button('Masquer l’avis de Exemple Visiteur B')).toBeEnabled();
});

it('loads an image only when asked, with the login token', async () => {
  const tokens: (string | null)[] = [];
  server.events.on('request:start', ({ request }) => {
    if (request.url.endsWith('/image')) tokens.push(request.headers.get('Authorization'));
  });
  const { user } = open('/admin/reviews', 'admin');
  const show = await button('Voir l’image jointe à l’avis de Exemple Visiteur C');
  expect(tokens).toEqual([]);
  await user.click(show);
  expect(await screen.findByRole('img', { name: /Jointe à l’avis de Exemple Visiteur C/ })).toHaveAttribute('src', 'blob:example');
  expect(tokens).toEqual([expect.stringMatching(/^Bearer /)]);
  await user.click(await button(/Cacher l’image jointe/));
  expect(screen.queryByRole('img', { name: /Jointe à/ })).toBeNull();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:example');
  server.events.removeAllListeners();
});

it('explains that images are unavailable', async () => {
  server.use(http.get(`${API}/admin/reviews/:id/image`, () => HttpResponse.json({ code: 'images_unavailable', message: 'x' }, { status: 503 })));
  const { user } = open('/admin/reviews', 'admin');
  await user.click(await button(/Voir l’image jointe/));
  expect(await screen.findByText('Les images sont indisponibles pour le moment.')).toBeInTheDocument();
});

it('shows a comment as text, in the direction of its language', async () => {
  const state = readState();
  state.reviews[1].comment = '<img src=x onerror=alert(1)> مرحبا';
  writeState(state);
  open('/admin/reviews', 'admin');
  const comment = await screen.findByText(/onerror/);
  expect(comment).toHaveAttribute('dir', 'auto');
  expect(comment.querySelector('img')).toBeNull();
});

it('counts the reported reviews on the dashboard', async () => {
  open('/admin', 'admin');
  const tile = await screen.findByRole('link', { name: /Avis signalés/ });
  expect(tile).toHaveTextContent('2');
  expect(tile).toHaveAttribute('href', '/admin/reviews');
  expect(screen.getByRole('link', { name: 'Avis signalé : Café Exemple Jasmin' })).toBeInTheDocument();
});

it('says when nothing waits', async () => {
  const state = readState();
  state.reviews = [];
  writeState(state);
  open('/admin/reviews', 'admin');
  expect(await screen.findByText('Aucun avis signalé n’attend de décision.')).toBeInTheDocument();
});
