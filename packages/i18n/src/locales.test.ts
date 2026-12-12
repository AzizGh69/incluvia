import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

// Checks every app's texts against French, the source language.
const root = new URL('../locales/', import.meta.url);
const languages = readdirSync(root);
const apps = readdirSync(new URL('fr/', root)).map((file) => file.replace(/\.json$/, ''));
const PLURAL = /_(zero|one|two|few|many|other)$/;

type Texts = { [key: string]: string | Texts };

function read(language: string, app: string): Texts {
  return JSON.parse(readFileSync(new URL(`${language}/${app}.json`, root), 'utf8')) as Texts;
}

/** Every text as "a.b.c", with its value. */
function flatten(texts: Texts, prefix = ''): Map<string, string> {
  const out = new Map<string, string>();
  for (const [key, value] of Object.entries(texts)) {
    if (typeof value === 'string') out.set(prefix + key, value);
    else for (const [k, v] of flatten(value, `${prefix}${key}.`)) out.set(k, v);
  }
  return out;
}

const baseKeys = (texts: Map<string, string>) => new Set([...texts.keys()].map((key) => key.replace(PLURAL, '')));
const placeholders = (text: string) => [...text.matchAll(/\{\{(\w+)\}\}/g)].map((m) => m[1]).sort();

for (const app of apps) {
  const source = flatten(read('fr', app));
  for (const language of languages) {
    const texts = flatten(read(language, app));

    test(`${language}/${app}.json has the same texts as French`, () => {
      assert.deepEqual([...baseKeys(texts)].sort(), [...baseKeys(source)].sort());
    });

    test(`${language}/${app}.json has every plural form of its language`, () => {
      // i18next picks the form with Intl.PluralRules, and uses "_zero" for 0 in every language.
      const forms = new Intl.PluralRules(language).resolvedOptions().pluralCategories;
      const plurals = new Set([...texts.keys()].filter((key) => PLURAL.test(key)).map((key) => key.replace(PLURAL, '')));
      for (const base of plurals) {
        for (const form of forms) assert.ok(texts.has(`${base}_${form}`), `${base}_${form} is missing`);
      }
    });

    test(`${language}/${app}.json keeps the placeholders of French`, () => {
      for (const [key, text] of texts) {
        const sourceKey = source.has(key) ? key : `${key.replace(PLURAL, '')}_other`;
        const sourceText = source.get(sourceKey);
        if (sourceText === undefined) continue;
        // A form such as "مكان واحد" may leave the number out, never add one French does not have.
        for (const name of placeholders(text)) assert.ok(placeholders(sourceText).includes(name), `${key}: {{${name}}}`);
      }
    });
  }
}
