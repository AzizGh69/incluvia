import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { createMemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { App } from '../app/App';
import { routes } from '../app/routes';
import { texts } from '../texts';
import { API, place, refusal, review, server, state } from './server';

const PLACE = `/place/${place.id}`;
const POST = `${API}/establishments/:id/reviews`;
const button = (name: string | RegExp) => screen.findByRole('button', { name });
const photo = (name = 'entree.jpg', type = 'image/jpeg') => new File(['x'], name, { type });

function open(path: string, token?: string) {
  if (token) {
    const account = { id: place.id, display_name: 'Nour', role: 'user' };
    sessionStorage.setItem('dauphine-user:session', JSON.stringify({ access_token: token, account }));
  }
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<App router={router} />);
  return { router, user: userEvent.setup() };
}

describe('reading', () => {
  it('goes from the list to a place with its scores and reviews, without an account', async () => {
    const { user } = open('/places');
    await user.click(await screen.findByRole('link', { name: place.name }));
    expect(await screen.findByRole('heading', { level: 1, name: place.name })).toBeInTheDocument();
    expect(await screen.findByText(/Avis de Exemple 1/)).toBeInTheDocument();
    expect(screen.getByText(/Score global :/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/E-mail/)).toBeNull();
  });

  it('shows a comment as text, in the direction of its language', async () => {
    state.reviews = [review(1, { comment: '<img src=x onerror=alert(1)> مرحبا' })];
    open(PLACE);
    const comment = await screen.findByText(/onerror/);
    expect(comment).toHaveAttribute('dir', 'auto');
    expect(comment.querySelector('img')).toBeNull();
  });

  it('loads the next reviews and continues from the first new one', async () => {
    state.reviews = Array.from({ length: 12 }, (_, index) => review(index + 1));
    const { user } = open(PLACE);
    await user.click(await button('Voir plus d’avis'));
    const eleventh = await screen.findByText(/Avis de Exemple 11,/);
    expect(document.activeElement).toContainElement(eleventh);
    expect(screen.queryByRole('button', { name: 'Voir plus d’avis' })).toBeNull();
  });

  it('says when a photo is missing, and when a place does not exist', async () => {
    state.reviews = [review(1, { image_url: '/api/review-images/x.jpg' })];
    const { router } = open(PLACE);
    const image = await screen.findByRole('img', { name: /Photo jointe à l’avis de Exemple 1/ });
    expect(image).toHaveAttribute('src', `${API}/review-images/x.jpg`);
    fireEvent.error(image);
    expect(await screen.findByText(texts.reviews.imageMissing)).toBeInTheDocument();
    await router.navigate('/place/unknown');
    expect(await screen.findByText(texts.errors.not_found)).toBeInTheDocument();
  });
});

describe('writing', () => {
  it('asks for an account in place, then publishes the review with its photo', async () => {
    const { user, router } = open(PLACE);
    await user.click(await screen.findByRole('link', { name: 'Écrire un avis' }));
    await user.click(await button(texts.session.toSignUp));
    await user.type(screen.getByLabelText(/Nom affiché/), 'Nour');
    await user.type(screen.getByLabelText(/E-mail/), 'nour@example.com');
    await user.type(screen.getByLabelText(/Mot de passe/), 'a-long-password');
    await user.click(await button('Créer un compte'));
    await user.click(await screen.findByRole('radio', { name: '4 étoiles' }));
    await user.type(screen.getByLabelText(/Votre commentaire/), 'Entrée facile.');
    await user.upload(screen.getByLabelText('Photo'), photo());
    expect(await screen.findByRole('img', { name: 'Aperçu de votre photo : entree.jpg' })).toBeInTheDocument();
    await user.click(await button('Publier mon avis'));

    const message = await screen.findByText(texts.reviews.published);
    expect(router.state.location.pathname).toBe(PLACE);
    expect(document.activeElement).toContainElement(message);
    expect(await screen.findByText(/Avis de Nour/)).toBeInTheDocument();
    expect(state.posted).toEqual([{ stars: '4', comment: 'Entrée facile.', image: 'entree.jpg' }]);
  });

  it('keeps a refused comment and lets the person correct it', async () => {
    const { user } = open(`${PLACE}/review`, 'good');
    await user.click(await screen.findByRole('radio', { name: '2 étoiles' }));
    const comment = screen.getByLabelText(/Votre commentaire/);
    await user.type(comment, 'Un mot grossier');
    await user.click(await button('Publier mon avis'));
    expect(await screen.findByText(texts.write.badWords)).toBeInTheDocument();
    expect(comment).toHaveValue('Un mot grossier');
    await waitFor(() => expect(comment).toHaveFocus());
    expect(state.posted).toEqual([]);

    await user.clear(comment);
    await user.type(comment, 'Un mot poli');
    expect(screen.queryByText(texts.write.badWords)).toBeNull();
    await user.click(await button('Publier mon avis'));
    expect(await screen.findByText(texts.reviews.published)).toBeInTheDocument();
  });

  it('keeps everything typed when the session has expired', async () => {
    const { user } = open(`${PLACE}/review`, 'old');
    await user.click(await screen.findByRole('radio', { name: '5 étoiles' }));
    await user.type(screen.getByLabelText(/Votre commentaire/), 'À garder');
    await user.upload(screen.getByLabelText('Photo'), photo());
    await user.click(await button('Publier mon avis'));
    expect(await screen.findByText(texts.write.kept)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/E-mail/), 'nour@example.com');
    await user.type(screen.getByLabelText(/Mot de passe/), 'a-long-password');
    await user.click(await button('Se connecter'));
    expect(await screen.findByLabelText(/Votre commentaire/)).toHaveValue('À garder');
    await user.click(await button('Publier mon avis'));
    await screen.findByText(texts.reviews.published);
    expect(state.posted).toEqual([{ stars: '5', comment: 'À garder', image: 'entree.jpg' }]);
  });

  it('asks for stars, and goes to them', async () => {
    const { user } = open(`${PLACE}/review`, 'good');
    await user.click(await button('Publier mon avis'));
    expect(await screen.findByText(texts.write.starsMissing)).toBeInTheDocument();
    expect(document.activeElement).toHaveAttribute('type', 'radio');
    expect(state.posted).toEqual([]);
  });

  it('can remove the photo, back to its field', async () => {
    const { user } = open(`${PLACE}/review`, 'good');
    const input = await screen.findByLabelText('Photo');
    await user.upload(input, photo());
    expect(await button('Retirer la photo')).toHaveFocus();
    await user.click(await button('Retirer la photo'));
    expect(screen.queryByRole('img', { name: /Aperçu/ })).toBeNull();
    expect(input).toHaveFocus();
  });

  it('refuses a photo that is too large or of another type before sending it', async () => {
    open(`${PLACE}/review`, 'good');
    const input = await screen.findByLabelText('Photo');
    const choose = (file: File) => fireEvent.change(input, { target: { files: [file] } });
    choose(photo('doc.pdf', 'application/pdf'));
    expect(await screen.findByText(texts.write.photoType)).toBeInTheDocument();
    const large = photo();
    Object.defineProperty(large, 'size', { value: 10 * 1024 * 1024 + 1 });
    choose(large);
    expect(await screen.findByText(texts.write.photoTooLarge)).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it.each([
    [503, 'images_unavailable', undefined, texts.write.photosUnavailable],
    [429, 'too_many_requests', undefined, texts.write.tooMany],
    [413, 'file_too_large', undefined, texts.write.photoTooLarge],
    [422, 'invalid_input', 'image', texts.write.photoRefused],
    [500, 'x', undefined, texts.unknownError],
  ])('explains the refusal %s %s and keeps the text', async (status, code, field, message) => {
    server.use(http.post(POST, () => refusal(status, code, field)));
    const { user } = open(`${PLACE}/review`, 'good');
    await user.click(await screen.findByRole('radio', { name: '3 étoiles' }));
    await user.type(screen.getByLabelText(/Votre commentaire/), 'Texte');
    await user.click(await button('Publier mon avis'));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText(/Votre commentaire/)).toHaveValue('Texte');
  });

  it('sends one review for two quick presses', async () => {
    let sent = 0;
    server.use(http.post(POST, async () => {
      sent += 1;
      await delay(50);
      return HttpResponse.json(review(99), { status: 201 });
    }));
    const { user } = open(`${PLACE}/review`, 'good');
    await user.click(await screen.findByRole('radio', { name: '3 étoiles' }));
    await user.dblClick(await button('Publier mon avis'));
    await screen.findByText(texts.reviews.published);
    expect(sent).toBe(1);
  });
});

describe('account', () => {
  it.each([
    ['nour@example.com', 'wrong-password', texts.errors.invalid_credentials],
    ['cafe@example.com', 'a-long-password', texts.session.wrongRole],
    ['nour', 'a-long-password', texts.session.emailInvalid],
  ])('explains why %s with %s cannot enter', async (email, password, message) => {
    const { user } = open(`${PLACE}/review`);
    await user.type(await screen.findByLabelText(/E-mail/), email);
    await user.type(screen.getByLabelText(/Mot de passe/), password);
    await user.click(await button('Se connecter'));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(sessionStorage.getItem('dauphine-user:session')).toBeNull();
  });

  it('says when an email is already used', async () => {
    const { user } = open(`${PLACE}/review`);
    await user.click(await button(texts.session.toSignUp));
    await user.type(screen.getByLabelText(/Nom affiché/), 'Nour');
    await user.type(screen.getByLabelText(/E-mail/), 'used@example.com');
    await user.type(screen.getByLabelText(/Mot de passe/), 'a-long-password');
    await user.click(await button('Créer un compte'));
    expect(await screen.findByText(texts.session.emailUsed)).toBeInTheDocument();
  });
});

describe('reporting', () => {
  it('asks for an account, then sends the reason', async () => {
    const { user } = open(PLACE);
    await user.click(await button('Signaler l’avis de Exemple 1'));
    await user.type(screen.getByLabelText(/E-mail/), 'nour@example.com');
    await user.type(screen.getByLabelText(/Mot de passe/), 'a-long-password');
    await user.click(await button('Se connecter'));
    const reason = await screen.findByLabelText(/Pourquoi signaler/);
    await user.click(await button('Envoyer le signalement'));
    expect(await screen.findByText(texts.report.reasonMissing)).toBeInTheDocument();
    await user.type(reason, 'Donne le nom d’un employé.');
    await user.click(await button('Envoyer le signalement'));
    const message = await screen.findByText(texts.report.done);
    expect(document.activeElement).toContainElement(message);
    expect(state.reports).toEqual([{ review: review(1).id, reason: 'Donne le nom d’un employé.' }]);
    // It stays visible until an admin decides.
    expect(screen.getByText(/Avis de Exemple 1/)).toBeInTheDocument();
  });

  it('can be cancelled, back to its button', async () => {
    const { user } = open(PLACE, 'good');
    const report = await button('Signaler l’avis de Exemple 1');
    await user.click(report);
    const card = report.closest('li')!;
    await user.click(within(card).getByRole('button', { name: 'Annuler' }));
    expect(report).toHaveFocus();
    expect(within(card).queryByLabelText(/Pourquoi signaler/)).toBeNull();
  });
});
