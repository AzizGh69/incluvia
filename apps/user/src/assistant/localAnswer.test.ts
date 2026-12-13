import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Place, PlaceDetails } from '../data/places.ts';
import { answerLocally, answerQuestion, readQuestion, understood } from './localAnswer.ts';

const place = (id: string, category: string, city: string, mobility: number | null, ramps = 'met') => ({
  id, name: `Lieu ${id}`, category, city, position: { longitude: 10, latitude: id === 'b' ? 34.7 : 36.8 }, verified: mobility !== null,
  scores: mobility === null ? null : { overall: 5, sensory: 5, mobility, vision: 5, hearing: 5 }, criteria: [{ criterion: 'wheelchair_ramps', result: ramps }],
}) as unknown as Place & PlaceDetails;
const places = [place('a', 'restaurant', 'Tunis', 9, 'not_met'), place('b', 'restaurant', 'Sfax', 8), place('c', 'restaurant', 'Tunis', 6), place('d', 'cafe', 'Tunis', 9), place('e', 'restaurant', 'Tunis', null)];
const around = {
  places, preferences: { needs: [], categories: [], governorate: null }, selectedId: null, position: null,
  details: async (id: string) => places.find((p) => p.id === id)!,
};
const ask = (text: string, change = {}) => answerLocally(readQuestion(text, places), { ...around, ...change });

test('a feature in the question must have been seen during the visit', async () => {
  for (const text of ['Restaurants with step-free access', 'Un restaurant sans marche', 'مطاعم دون درج']) {
    assert.deepEqual((await ask(text)).ids, ['b', 'c'], text);
  }
});

test('the area of the question goes before the one of the preferences', async () => {
  const preferences = { needs: ['mobility' as const], categories: [], governorate: 'Tunis' };
  assert.deepEqual((await ask('un restaurant à Sfax', { preferences })).ids, ['b']);
  assert.deepEqual((await ask('un restaurant', { preferences })).ids, ['a', 'c']);
});

test('with a position, the nearest come first', async () => {
  assert.equal((await ask('restaurant proche, fauteuil roulant', { position: { longitude: 10, latitude: 34.7 } })).ids[0], 'b');
});

test('a comparison keeps the open place first, with others of the same kind', async () => {
  const answer = await ask('Compare this place', { selectedId: 'c' });
  assert.equal(answer.kind, 'compare');
  assert.equal(answer.ids[0], 'c');
  assert.ok(!answer.ids.includes('d'));
});

test('a question without a known word is not answered at random', () => {
  assert.equal(understood(readQuestion('Quelle heure est-il ?', places)), false);
});

const answer = (text: string, change = {}) => answerQuestion(text, { ...around, ...change });

test('everyday questions get an answer, in each language', async () => {
  const expected: Record<string, string[]> = {
    greeting: ['Bonjour', 'salut !', 'Hello', 'aslema', 'السلام عليكم', 'مرحبا'], thanks: ['merci beaucoup', 'Thank you', 'شكرًا', 'يعيشك'],
    help: ['Comment ça marche ?', 'Que peux-tu faire ?', 'What can you do?', 'help', 'شنوة تنجم تعمل؟', "C'est quoi Incluvia ?"],
    verified: ['Que veut dire vérifié ?', 'What does verified mean?', 'ماذا يعني موثّق؟'], review: ['Comment écrire un avis ?', 'How do I write a review?', 'كيف أكتب رأي؟'],
    business: ['Je veux ajouter mon restaurant', 'How can I add my business?'], account: ['Comment créer un compte ?', 'How do I log in?'],
    levels: ['Que veulent dire les symboles ?'], privacy: ['Que faites-vous de mes données ?'],
    unknown: ['Quelle est la capitale du Pérou ?', 'asdf'], openPlace: ['Quels sont les horaires ?'],
  };
  for (const [said, questions] of Object.entries(expected)) for (const text of questions) assert.equal((await answer(text)).said, said, text);
});

test('a question about the open place, or a named one, is answered from its profile', async () => {
  const open = { selectedId: 'c' };
  assert.deepEqual([(await answer('Où est-ce ?', open)).said, (await answer('Où est-ce ?', open)).ids], ['address', ['c']]);
  assert.equal((await answer('What are the opening hours?', open)).said, 'hours');
  assert.equal((await answer('Est-ce que Lieu a est cher ?')).said, 'price');
  const toilets = await answer('Il y a des toilettes accessibles ?', open);
  assert.deepEqual([toilets.kind, toilets.topic, toilets.ids], ['profile', 'mobility', ['c']]);
  assert.equal((await answer('Que disent les avis ?', open)).topic, 'visitors');
  // Another kind of place is a new search, even with a place open.
  assert.equal((await answer('un café à Tunis', open)).kind, 'places');
});

test('a search still finds places, counts them, and looks further when the area has none', async () => {
  assert.equal((await answer('Bonjour, je cherche un resto à Tunis')).kind, 'places');
  const count = await answer('Combien de restaurants à Tunis ?');
  assert.deepEqual([count.said, count.total], ['count', 3]);
  const far = await answer('un café à Sfax');
  assert.deepEqual([far.elsewhere, far.ids], [true, ['d']]);
  assert.deepEqual((await answer('9ahwa fi Tunis')).ids, ['d']);
});
