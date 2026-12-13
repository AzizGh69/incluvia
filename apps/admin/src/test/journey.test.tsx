import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { request } from '../api/client';
import { config } from '../config';
import { publicEstablishmentSchema } from '../api/schemas';
import { auditId, DEMO, establishmentId, missionId, requestId } from '../mocks/ids';
import { readState, writeState } from '../mocks/store';
import { simulateOffline } from '../offline/connectivity';
import { db, draftKey } from '../offline/db';
import { API, open } from './helpers';
import { server } from './setup';

const button = (name: string | RegExp) => screen.findByRole('button', { name });
const observation = () => screen.findByLabelText(/Votre observation/);
const card = (name: string | RegExp) => screen.findByRole('region', { name });

/** A mission of the Tunis association, started, without any evidence. */
function startedAudit() {
  const state = readState();
  const mission = state.missions.find((item) => item.id === missionId(6))!;
  const audit = {
    ...structuredClone(state.audits[0]), id: auditId(50), request_id: mission.request_id, status: 'in_progress' as const,
    finished_at: null, confirmed_at: null, evidence: [], scores: [], messages: [], auditor_id: DEMO.associationTunis,
  };
  state.audits.push(audit);
  Object.assign(mission, { status: 'in_progress', audit_id: audit.id });
  writeState(state);
  return `/association/audits/${audit.id}`;
}

describe('whole journey', () => {
  it('sends the observation with Enter, and starts a new line with Shift+Enter', async () => {
    const app = open(startedAudit(), 'associationTunis');
    await app.user.type(await observation(), 'Le café est calme.{Shift>}{Enter}{/Shift}Très calme.');
    expect(await observation()).toHaveValue('Le café est calme.\nTrès calme.');
    await app.user.keyboard('{Enter}');
    await waitFor(async () => expect(await observation()).toHaveValue(''));
    expect(await screen.findByText(/Très calme/)).toBeInTheDocument();
  });

  it('goes from the request to the publication', { timeout: 60_000 }, async () => {
    // 1-2. The administrator receives the request and assigns it.
    let app = open('/admin', 'admin');
    await app.user.click(await screen.findByRole('link', { name: 'Demande : Café Exemple Médina' }));
    await app.user.click(await screen.findByRole('radio', { name: /Association Exemple Accès/ }));
    await app.user.click(await button('Confier la mission'));
    expect(await screen.findByText('À accepter')).toBeInTheDocument();
    app.unmount();

    // 3-4. The association accepts and starts.
    app = open('/association', 'associationTunis');
    await app.user.click(await screen.findByRole('link', { name: 'Café Exemple Médina' }));
    await app.user.click(await button('Accepter la mission'));
    await app.user.click(await button('Commencer l’audit'));

    // 5-8. The assistant answers with cards, the auditor confirms, the coverage follows.
    await app.user.type(await observation(), 'L’entrée a une rampe, mais une partie est bloquée. Le café est calme.');
    await app.user.click(await button('Envoyer'));
    await screen.findAllByText(/L’assistant a compris/);
    const ramp = await card('Rampes pour fauteuil roulant');
    expect(within(ramp).getByRole('radio', { name: 'Partiellement adapté' })).toBeChecked();
    expect(screen.getByText('0 critère vérifié sur 10')).toBeInTheDocument();
    await app.user.click(within(ramp).getByRole('radio', { name: 'Non adapté' }));
    await app.user.click(within(ramp).getByRole('button', { name: 'Confirmer' }));
    expect(await screen.findByText('1 critère vérifié sur 10')).toBeInTheDocument();
    const saved = readState().audits.at(-1)!.evidence.find((item) => item.criterion === 'wheelchair_ramps')!;
    expect(saved).toMatchObject({ result: 'not_met', confirmation: 'corrected', ai_original: { result: 'partly_met' } });

    // The rest is recorded directly, to keep the test short.
    const state = readState();
    const audit = state.audits.at(-1)!;
    audit.evidence = state.audits[0].evidence.map((item) => ({ ...item, result: item.criterion === 'wheelchair_ramps' ? 'not_met' : item.result }));
    writeState(state);
    app.unmount();

    // 9. The association ends the visit and sends its report.
    app = open(`/association/audits/${audit.id}/resume`, 'associationTunis');
    await app.user.click(await button('Terminer la visite et demander les scores'));
    const send = await button('Envoyer à l’administration');
    expect(send).toBeDisabled();
    await app.user.click(screen.getByRole('checkbox', { name: /J’ai relu/ }));
    await app.user.click(send);
    expect(await screen.findByText(/L’administration va l’examiner/)).toBeInTheDocument();
    expect(readState().establishments[0].visible_on_map).toBe(false);
    expect(await db.drafts.get(draftKey(DEMO.associationTunis, audit.id))).toBeUndefined();
    app.unmount();

    // 10-12. The administrator reads the evidence, corrects a score with a reason and publishes.
    app = open(`/admin/reports/${audit.id}`, 'admin');
    expect(await screen.findByText(/obstacle\(s\) relevé\(s\), quel que soit le score global/)).toBeInTheDocument();
    const score = screen.getByLabelText('Score confirmé : Mobilité');
    await app.user.clear(score);
    await app.user.type(score, '4');
    await app.user.click(await button('Confirmer et publier'));
    expect(await screen.findByText('Expliquez pourquoi vous changez le score suggéré.')).toBeInTheDocument();
    await app.user.type(screen.getByLabelText(/Motif de la correction : Mobilité/), 'La rampe est inutilisable.');
    await app.user.click(await button('Confirmer et publier'));
    expect(await screen.findByText('Évaluation publiée')).toBeInTheDocument();

    const published = await request(`/establishments/${establishmentId(1)}`, publicEstablishmentSchema);
    expect(published.scores.mobility).toBe(4);
    expect(JSON.stringify(published)).not.toMatch(/auditor|association|message|correction/i);
    expect(readState().audits.at(-1)!.scores.find((item) => item.area === 'mobility')).toMatchObject({
      confirmed_value: 4, correction_reason: 'La rampe est inutilisable.', suggested_value: expect.any(Number),
    });
  });
});

describe('administration', () => {
  it('shows a loading state, then numbers from the data', async () => {
    open('/admin', 'admin');
    expect(screen.getAllByRole('status')[0]).toHaveTextContent('Chargement');
    const tile = await screen.findByRole('link', { name: /Demandes en attente/ });
    expect(tile).toHaveTextContent(String(readState().requests.filter((item) => item.status === 'pending').length));
  });

  it('shows an error on the dashboard, and recovers', async () => {
    server.use(http.get(`${API}/admin/requests`, () => HttpResponse.json({ code: 'http_error', message: 'x' }, { status: 500 })));
    const { user } = open('/admin', 'admin');
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    server.resetHandlers();
    await user.click(await button('Réessayer'));
    expect(await screen.findByRole('link', { name: /Demandes en attente/ })).toBeInTheDocument();
  });

  it('filters requests by status and type, and says when there is none', async () => {
    const { user } = open('/admin/requests', 'admin');
    const rows = async () => (await screen.findAllByRole('row')).length - 1;
    expect(await rows()).toBe(9);
    await user.selectOptions(screen.getByLabelText('Statut'), 'pending');
    expect(await rows()).toBe(2);
    await user.selectOptions(screen.getByLabelText('Type'), 'update');
    expect(await rows()).toBe(1);
    await user.selectOptions(screen.getByLabelText('Statut'), 'rejected');
    expect(await screen.findByText('Aucune demande ne correspond à ces filtres.')).toBeInTheDocument();
  });

  it('searches businesses without accents', async () => {
    const { user } = open('/admin/businesses', 'admin');
    await screen.findByRole('link', { name: 'Café Exemple Médina' });
    await user.type(screen.getByLabelText('Rechercher'), 'medina');
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });

  it('refuses a request only with a reason', async () => {
    const { user } = open(`/admin/requests/${requestId(1)}`, 'admin');
    await user.click(await button('Refuser la demande'));
    await user.click(await button('Confirmer le refus'));
    expect(await screen.findByText('Indiquez un motif.')).toBeInTheDocument();
    expect(readState().requests[0].status).toBe('pending');
    await user.type(screen.getByLabelText(/Motif du refus/), 'Adresse introuvable');
    await user.click(await button('Confirmer le refus'));
    await waitFor(() => expect(readState().requests[0]).toMatchObject({ status: 'rejected', rejection_reason: 'Adresse introuvable' }));
  });

  it('warns that the reason of a refusal must not mention a visit', async () => {
    const { user } = open(`/admin/requests/${requestId(1)}`, 'admin');
    await user.click(await button('Refuser la demande'));
    expect(screen.getByLabelText(/Motif du refus/)).toHaveAccessibleDescription(/Ne parlez jamais d’une visite/);
  });

  it('shows the category in French', async () => {
    open(`/admin/requests/${requestId(1)}`, 'admin');
    expect(await screen.findByText('Café')).toBeInTheDocument();
    expect(screen.queryByText('cafe')).toBeNull();
  });

  // As with the real backend of today.
  describe('without associations on the server', () => {
    const { associationApi } = config;
    beforeEach(() => { config.associationApi = false; });
    afterEach(() => { config.associationApi = associationApi; });

    it('plans a visit without starting it, then opens it', async () => {
      const { user, router } = open(`/admin/requests/${requestId(1)}`, 'admin');
      fireEvent.change(await screen.findByLabelText(/Date et heure de la visite/), { target: { value: '2026-12-20T10:30' } });
      expect(screen.queryByRole('button', { name: 'Ouvrir l’audit' })).toBeNull();
      await user.click(await button('Planifier la visite'));
      expect(await screen.findByText(/Visite prévue le/)).toHaveTextContent('10:30');
      expect(readState().requests[0].status).toBe('visit_planned');
      expect(readState().audits.at(-1)).toMatchObject({
        status: 'planned', started_at: null, planned_for: new Date('2026-12-20T10:30').toISOString(),
      });
      await user.click(await button('Ouvrir l’audit'));
      await waitFor(() => expect(router.state.location.pathname).toBe(`/admin/audits/${readState().audits.at(-1)!.id}`));
      expect(readState().audits.at(-1)!.status).toBe('in_progress');
    });

    it('plans a visit without a date', async () => {
      const { user } = open(`/admin/requests/${requestId(1)}`, 'admin');
      await user.click(await button('Planifier la visite'));
      expect(await screen.findByText(/Visite prévue, sans date/)).toBeInTheDocument();
      expect(readState().audits.at(-1)!.planned_for).toBeNull();
    });
  });

  it('sends a report back, and the association can read why', async () => {
    const { user, unmount } = open(`/admin/reports/${auditId(2)}`, 'admin');
    await user.click(await button('Demander des précisions'));
    await user.type(screen.getByLabelText(/Précisions attendues/), 'Quels horaires le samedi ?');
    await user.click(await button('Renvoyer à l’association'));
    await waitFor(() => expect(readState().missions.find((item) => item.id === missionId(3))!.status).toBe('returned'));
    unmount();
    open(`/association/audits/${auditId(2)}`, 'associationAriana');
    expect(await screen.findByText('Quels horaires le samedi ?')).toBeInTheDocument();
  });

  it('does not offer to publish an unfinished audit', async () => {
    open(`/admin/reports/${auditId(5)}`, 'admin');
    expect(await screen.findByText(/n’attend pas de décision/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Confirmer et publier' })).toBeNull();
  });

  it('blocks the publication of an unknown criterion', async () => {
    const state = readState();
    state.missions.find((item) => item.id === missionId(4))!.status = 'submitted';
    writeState(state);
    open(`/admin/reports/${auditId(3)}`, 'admin');
    expect(await screen.findByText('Information inconnue : Ambiance.')).toBeInTheDocument();
    expect(await button('Confirmer et publier')).toBeDisabled();
  });

  it('refuses a score above 10', async () => {
    const { user } = open(`/admin/reports/${auditId(2)}`, 'admin');
    const field = await screen.findByLabelText('Score confirmé : Audition');
    await user.clear(field);
    await user.type(field, '12');
    await user.click(await button('Confirmer et publier'));
    expect(await screen.findByText('Entrez un nombre de 0 à 10, avec une décimale au plus.')).toBeInTheDocument();
    expect(readState().requests.find((item) => item.id === requestId(2))!.status).toBe('visited');
  });

  it('shows a suggested score outside 0 to 10 as ignored', async () => {
    const state = readState();
    state.audits.find((item) => item.id === auditId(2))!.scores[1].suggested_value = 14;
    writeState(state);
    open(`/admin/reports/${auditId(2)}`, 'admin');
    expect(await screen.findByText('score illisible ou hors de 0 à 10, ignoré')).toBeInTheDocument();
    expect(screen.getByLabelText('Score confirmé : Mobilité')).toHaveValue('');
  });

  it('does not say "published" when the publication fails', async () => {
    server.use(http.post(`${API}/admin/audits/:id/confirm`, () => HttpResponse.json({ code: 'conflict', message: 'x' }, { status: 409 })));
    const { user } = open(`/admin/reports/${auditId(2)}`, 'admin');
    await user.click(await button('Confirmer et publier'));
    expect(await screen.findByRole('alert')).toHaveTextContent('L’état actuel ne permet pas cette action');
    expect(screen.queryByText('Évaluation publiée')).toBeNull();
  });
});

describe('roles', () => {
  it('sends a visitor to the login', async () => {
    const { router } = open('/admin/requests');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  it('says that the session expired, but not after a normal logout', async () => {
    server.use(http.get(`${API}/admin/requests`, () => HttpResponse.json({ code: 'not_logged_in', message: 'x' }, { status: 401 })));
    const { router, unmount } = open('/admin/requests', 'admin');
    expect(await screen.findByText('Votre connexion a expiré')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    unmount();
    server.resetHandlers();
    const { user } = open('/admin', 'admin');
    await user.click(await button(/connecter/));
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    expect(screen.queryByText('Votre connexion a expiré')).toBeNull();
  });

  it('refuses the administration to an association', async () => {
    open('/admin', 'associationTunis');
    expect(await screen.findByRole('heading', { name: 'Accès refusé' })).toBeInTheDocument();
  });

  it('does not show the mission of another association', async () => {
    open(`/association/missions/${missionId(5)}`, 'associationTunis');
    expect(await screen.findByRole('alert')).toHaveTextContent('n’existe pas, ou vous n’y avez pas accès');
  });

  it('only lists the missions of the association', async () => {
    open('/association', 'associationAriana');
    expect(await screen.findByRole('link', { name: 'Boutique Exemple Centrale' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Café Exemple Lac' })).toBeNull();
  });
});

describe('audit', () => {
  it('clarifies a contradiction and keeps both observations', async () => {
    const { user } = open(`/association/audits/${auditId(5)}`, 'associationAriana');
    const conflict = await card(/Contradiction/);
    expect(within(conflict).getByText(/Il y a une rampe/)).toBeInTheDocument();
    expect(within(conflict).getByText(/bloquée par des cartons/)).toBeInTheDocument();
    await user.click(within(conflict).getByRole('radio', { name: 'Rampe présente, mais bloquée' }));
    await user.click(within(conflict).getByRole('button', { name: 'Clarifier' }));
    expect(await screen.findByText(/Contradiction clarifiée/)).toHaveTextContent(/Il y a une rampe.*bloquée par des cartons/);
    const audit = readState().audits.find((item) => item.id === auditId(5))!;
    expect(audit.conflicts[0].observations).toHaveLength(2);
    expect(audit.evidence.find((item) => item.criterion === 'wheelchair_ramps')!.result).toBe('not_met');
  });

  it('does not let an incomplete audit be finished', async () => {
    open(`/association/audits/${auditId(5)}/resume`, 'associationAriana');
    expect(await screen.findByText('1 contradiction(s) à clarifier.')).toBeInTheDocument();
    expect(await button('Terminer la visite et demander les scores')).toBeDisabled();
  });

  it('keeps the report and the draft when sending fails, then sends it once', async () => {
    const path = startedAudit();
    const state = readState();
    const audit = state.audits.at(-1)!;
    audit.evidence = structuredClone(state.audits[0].evidence);
    audit.status = 'awaiting_confirmation';
    writeState(state);
    server.use(http.post(`${API}/association/missions/:id/submit`, () => HttpResponse.error()));
    const { user } = open(`${path}/resume`, 'associationTunis');
    await user.click(await screen.findByRole('checkbox', { name: /J’ai relu/ }));
    await user.click(await button('Envoyer à l’administration'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Pas de connexion au serveur');
    expect(await db.drafts.count()).toBe(1);

    server.resetHandlers();
    await user.dblClick(await button('Envoyer à l’administration'));
    expect(await screen.findByText(/L’administration va l’examiner/)).toBeInTheDocument();
    const steps = readState().missions.find((item) => item.id === missionId(6))!.history.filter((step) => step.action === 'Rapport envoyé');
    expect(steps).toHaveLength(1);
  });

  it('shows a fallback for cards it does not know', async () => {
    const path = startedAudit();
    const state = readState();
    state.audits.at(-1)!.messages = [{
      id: crypto.randomUUID(), author: 'chatbot', text: 'Voici une carte.', language: 'fr', created_at: '2026-12-12T09:00:00Z',
      ui: [{ type: 'camera' }, { type: 'mobility_assessment', criterionId: 'lift', props: {} }],
    }];
    writeState(state);
    open(path, 'associationTunis');
    expect(await screen.findByText(/ne connaît pas/)).toBeInTheDocument();
    expect(screen.getByText(/carte illisible/)).toBeInTheDocument();
  });

  it('keeps the message when the answer of the AI is unreadable', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const path = startedAudit();
    server.use(http.post(`${API}/association/audits/:id/messages`, () => HttpResponse.json({ reply: 'oops' })));
    const { user } = open(path, 'associationTunis');
    await user.type(await observation(), 'Rampe large.');
    await user.click(await button('Envoyer'));
    expect(await screen.findByText('Un élément n’a pas pu être envoyé')).toBeInTheDocument();
    expect(await db.outbox.count()).toBe(1);
  });

  it('continues by hand when the AI is down', async () => {
    const path = startedAudit();
    server.use(http.post(`${API}/association/audits/:id/messages`, () => HttpResponse.json({ code: 'ai_unavailable', message: 'x' }, { status: 503 })));
    const { user } = open(path, 'associationTunis');
    await user.type(await observation(), 'Rampe large.');
    await user.click(await button('Envoyer'));
    expect(await screen.findByText('L’assistant IA ne répond pas')).toBeInTheDocument();
    await user.click(await button('Évaluer : Menu en braille'));
    await user.click(await button('Confirmer'));
    expect(await screen.findByText('Choisissez un résultat.')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Non adapté' }));
    await user.click(await button('Confirmer'));
    expect(await screen.findByText('Confirmé : non adapté')).toBeInTheDocument();
  });

  it('recovers everything after a cut and a refresh, then sends it once', async () => {
    const path = startedAudit();
    let app = open(path, 'associationTunis');
    await observation();
    simulateOffline(true);
    await app.user.type(await observation(), 'La rampe est large.');
    await app.user.click(await button('Garder'));
    expect(await screen.findByText('Pas encore envoyé')).toBeInTheDocument();
    await app.user.type(await observation(), 'Texte non terminé');
    await app.user.click(await button('Évaluer : Menu en braille'));
    await app.user.click(screen.getByRole('radio', { name: 'Non adapté' }));
    await app.user.click(await button('Confirmer'));
    expect(await screen.findByText('1 critère vérifié sur 10')).toBeInTheDocument();
    app.unmount();

    // Reopened, still without a connection.
    app = open(path, 'associationTunis');
    expect(await screen.findByText('La rampe est large.')).toBeInTheDocument();
    expect(await observation()).toHaveValue('Texte non terminé');
    expect(screen.getByText('1 critère vérifié sur 10')).toBeInTheDocument();
    expect(screen.getByText(/ne peut pas les lire tant que/)).toBeInTheDocument();
    expect(readState().audits.at(-1)!.messages).toHaveLength(0);

    simulateOffline(false);
    await app.user.dblClick(await button('Envoyer maintenant'));
    expect(await screen.findByText(/L’assistant a compris/)).toBeInTheDocument();
    await waitFor(async () => expect(await db.outbox.count()).toBe(0));
    const audit = readState().audits.at(-1)!;
    expect(audit.messages.filter((item) => item.author === 'auditor')).toHaveLength(1);
    expect(audit.evidence.find((item) => item.criterion === 'braille_menu')!.result).toBe('not_met');
  });
});
