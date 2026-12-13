import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { textDirection } from '../../../../packages/i18n/src/textDirection.ts';
import { createFakeAssistant, detectLanguage, type ReplyLabels } from './fakeAssistant.ts';
import { createMockApi } from './mock.ts';
import { HISTORY_MAX } from './contract.ts';
import { ApiError, type AssistantQuestion, type EstablishmentDetails } from './types.ts';

const places = JSON.parse(
  readFileSync(new URL('../data/sample-establishments.json', import.meta.url), 'utf8'),
) as EstablishmentDetails[];
const labels = (language: 'fr' | 'ar' | 'en') => (JSON.parse(
  readFileSync(new URL(`../../../../packages/i18n/locales/${language}/user.json`, import.meta.url), 'utf8'),
) as { criteriaSection: ReplyLabels }).criteriaSection;

const answer = createFakeAssistant({ places, labels });
const ask = (text: string, more: Partial<AssistantQuestion> = {}) => answer({ text, history: [], ...more });
const byName = (name: string) => places.find((p) => p.name === name)!;

describe('the reply language and script (D-35)', () => {
  const cases = [
    ['Je cherche un café calme à Tunis', 'fr', 'ltr'],
    ["I'm looking for a quiet café in Tunis", 'en', 'ltr'],
    ['أبحث عن مقهى هادئ في تونس', 'ar', 'rtl'],
    ['نحب قهوة هادية في تونس', 'aeb-Arab', 'rtl'],
    ['n7eb 9ahwa hedya fi tounes', 'aeb-Latn', 'ltr'],
  ] as const;

  for (const [text, language, direction] of cases) {
    it(`answers "${text}" in ${language}, written ${direction}`, () => {
      assert.equal(detectLanguage(text), language);
      const { message } = ask(text);
      assert.equal(message.language, language);
      assert.equal(textDirection(message.text), direction);
    });
  }

  it('answers Arabizi in Latin letters and Tunisian in Arabic letters, whatever the interface language', () => {
    const arabizi = createFakeAssistant({ places, labels, fallbackLanguage: () => 'ar' })({ text: 'n7eb 9ahwa hedya fi tounes', history: [] });
    assert.doesNotMatch(arabizi.message.text, /\p{Script=Arabic}/u);
    const derja = createFakeAssistant({ places, labels, fallbackLanguage: () => 'fr' })({ text: 'نحب قهوة هادية في تونس', history: [] });
    assert.match(derja.message.text, /نحب|لقيت|البلايص/u);
  });

  it('keeps the conversation language, then the interface language, when a message gives no clue', () => {
    assert.equal(detectLanguage('Sousse'), null);
    const history = [{ author: 'user' as const, text: 'n7eb 9ahwa hedya fi tounes' }];
    assert.equal(ask('Sousse', { history }).message.language, 'aeb-Latn');
    assert.equal(createFakeAssistant({ places, labels, fallbackLanguage: () => 'en' })({ text: 'Sousse', history: [] }).message.language, 'en');
  });

  it('uses the language the app asks for', () => {
    assert.equal(ask('Je cherche un café calme à Tunis', { language: 'ar' }).message.language, 'ar');
  });
});

describe('the scripted replies', () => {
  it('shows quiet cafés in Tunis from the ambiance of the audit, without a need', () => {
    const reply = ask('Je cherche un café calme à Tunis');
    assert.deepEqual(reply.actions.map((a) => a.type), ['set_filters', 'show_places']);
    assert.deepEqual(reply.actions[0], { type: 'set_filters', needs: [], criteria: [], min_score: null });
    const cafe = byName('Café Exemple 1');
    assert.deepEqual(reply.actions[1], { type: 'show_places', establishment_ids: [cafe.id] });
    assert.deepEqual(reply.places.map((p) => p.establishment.id), [cafe.id]);
  });

  it('gives reasons and barriers from the audit, never made up', () => {
    // Restaurant Exemple 2 has steps without a ramp: a serious barrier for mobility.
    const reply = ask('Je cherche un restaurant pour fauteuil roulant à Tunis');
    const restaurant = reply.places.find((p) => p.establishment.name === 'Restaurant Exemple 2')!;
    assert.ok(restaurant.reasons.includes('Score mobilité : 2 sur 10'));
    const notes = byName('Restaurant Exemple 2').criteria.filter((c) => c.needs.includes('mobility') && c.result === 'not_met');
    assert.ok(notes.length > 0);
    assert.equal(restaurant.barriers.length, notes.length);
    for (const note of notes) assert.ok(restaurant.barriers.some((b) => b.includes(note.note!)));
    assert.match(reply.message.text, /obstacles/);
  });

  it('quotes scores as they are in the data, sorted by the need asked for', () => {
    const reply = ask('Un lieu pour fauteuil roulant à Sousse');
    const scores = reply.places.map((p) => p.establishment.scores.mobility);
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a));
    for (const place of reply.places) {
      assert.ok(place.reasons[0]!.includes(String(place.establishment.scores.mobility).replace('.', ',')));
    }
  });

  it('never shows a noisy place to someone who asks for a quiet one', () => {
    for (const text of ['Un lieu calme', 'Un lieu calme à Sousse', 'Un lieu calme pour fauteuil roulant']) {
      const reply = ask(text);
      assert.ok(reply.places.length > 0, text);
      for (const { establishment, reasons } of reply.places) {
        const ambiance = places.find((p) => p.id === establishment.id)!.criteria.find((c) => c.criterion === 'ambiance')!;
        assert.equal(ambiance.result, 'met');
        assert.ok(reasons.some((reason) => reason.includes(ambiance.note!)));
      }
    }
  });

  it('opens a place named in full, without confusing "Café Exemple 1" and "Café Exemple 10"', () => {
    const reply = ask('Café Exemple 10');
    assert.deepEqual(reply.actions, [{ type: 'focus_place', establishment_id: byName('Café Exemple 10').id }]);
    assert.equal(ask('cafe exemple 1 ?').actions[0]!.type, 'focus_place');
    assert.deepEqual(ask('cafe exemple 1 ?').actions[0], { type: 'focus_place', establishment_id: byName('Café Exemple 1').id });
  });

  it('moves the map to a city named alone', () => {
    const [action] = ask('Sousse').actions;
    assert.equal(action?.type, 'move_map');
    assert.ok(action?.type === 'move_map' && action.label === 'Sousse' && action.zoom === 12);
  });

  it('clears the map', () => {
    assert.deepEqual(ask('efface').actions, [{ type: 'clear' }]);
    assert.deepEqual(ask('reset please').actions, [{ type: 'clear' }]);
  });

  it('says it does not know, and does nothing, when nothing matches', () => {
    for (const text of ['Quel temps fera-t-il demain ?', 'Une pharmacie calme à Sfax']) {
      const reply = ask(text);
      assert.deepEqual(reply.actions, []);
      assert.deepEqual(reply.places, []);
      assert.match(reply.message.text, /ne sais pas|aucun lieu/);
    }
  });

  it('uses a shared position only for this question, as the nearest sample city', () => {
    const reply = ask('Je cherche un café', { position: { longitude: 10.63, latitude: 35.83 } });
    assert.ok(reply.places.every((p) => p.establishment.city === 'Sousse'));
    assert.match(reply.message.text, /près de votre position/);
  });
});

describe('the fake assistant routes', () => {
  const api = createMockApi({ places, labels });

  it(`refuses a history longer than ${HISTORY_MAX} messages, like the contract`, async () => {
    const history = Array.from({ length: HISTORY_MAX + 1 }, (_, i) => ({ author: 'user' as const, text: `m${i}` }));
    await assert.rejects(api.askAssistant({ text: 'Sousse', history }), (e: unknown) => e instanceof ApiError && e.status === 422);
    await api.askAssistant({ text: 'Sousse', history: history.slice(1) });
  });

  it('answers 503 ai_unavailable, 413 file_too_large and 429 too_many_requests with the ErrorResponse shape', async () => {
    await assert.rejects(api.askAssistant({ text: 'test-panne', history: [] }),
      (e: unknown) => e instanceof ApiError && e.status === 503 && e.code === 'ai_unavailable' && Array.isArray(e.fields) && e.message.length > 0);
    await assert.rejects(api.transcribe(new Blob([new Uint8Array(5 * 1024 * 1024 + 1)])),
      (e: unknown) => e instanceof ApiError && e.status === 413 && e.code === 'file_too_large');
    const busy = createMockApi({ places, labels });
    for (let i = 0; i < 20; i++) await busy.askAssistant({ text: 'Sousse', history: [] });
    await assert.rejects(busy.askAssistant({ text: 'Sousse', history: [] }),
      (e: unknown) => e instanceof ApiError && e.status === 429 && e.code === 'too_many_requests');
  });

  it('transcribes into the language asked for, or the interface language, for the person to correct', async () => {
    assert.deepEqual(await api.transcribe(new Blob(['x'])), { text: 'Je cherche un café calme à Tunis', language: 'fr' });
    assert.equal((await api.transcribe(new Blob(['x']), 'aeb-Latn')).text, 'n7eb 9ahwa hedya fi tounes');
  });
});
