import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textDirection } from './textDirection.ts';

test('Tunisian in Arabic letters reads right to left', () => {
  assert.equal(textDirection('عسلامة، نحب نلقى قهوة فيها بلاصة للكرسي المتحرك في تونس'), 'rtl');
});

test('Tunisian in Arabizi, with digits for some sounds, reads left to right', () => {
  assert.equal(textDirection('3aslema, n7eb nal9a 9ahwa fiha blasa lel korsi'), 'ltr');
  assert.equal(textDirection('3aslema'), 'ltr');
});

test('French reads left to right', () => {
  assert.equal(textDirection('Bonjour, je cherche un café accessible en fauteuil roulant.'), 'ltr');
});

test('a message mostly in Arabic stays right to left even when it starts with a Latin name', () => {
  assert.equal(textDirection('Café Zitouna وين موجود بالضبط في المدينة؟'), 'rtl');
});

test('digits, punctuation and emoji do not count', () => {
  assert.equal(textDirection('مرحبا 123 !!! 👍'), 'rtl');
  assert.equal(textDirection('2026 ?'), 'ltr');
  assert.equal(textDirection('', 'rtl'), 'rtl');
});
