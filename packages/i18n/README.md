# @dauphine-ey/i18n

Interface languages of the three apps and the landing page: French (the source), Arabic (right to left) and English. Built on react-i18next. Tunisian Derja is not an interface language: only the chatbots use it (D-35).

It reuses the languages of `packages/ui` (`UiLocale`, `LOCALE_TAGS`, `directionOf`), and gives Hiba's components the same language as the app.

## What it does

- Picks the language: the choice saved on the device, otherwise the browser's language, otherwise French.
- Sets `lang` and `dir` on `<html>` at every change, so logical classes (`start-*`, `ms-*`, `pe-*`) mirror the layout in Arabic.
- Falls back to French when a text is missing in another language.
- Keeps the choice in `localStorage` only (`dauphine-ey.language`).

## Use it in an app

The user app is the example (`apps/user/src/i18n.ts` and `main.tsx`). For the admin app:

1. Write `locales/fr/admin.json`, then `ar` and `en` with the same keys.
2. Add `src/admin.ts`, like `src/user.ts`, and `"./admin": "./src/admin.ts"` to `exports` in `package.json`.
3. In the app: `export const i18n = createI18n('admin', adminResources)`, and declare `CustomTypeOptions` for typed keys.
4. Wrap the app in `<LanguageProvider i18n={i18n}>`. It already includes Hiba's `UiProvider`.
5. In components: `const { t } = useTranslation()`, then `t('some.key')`. For plurals pass `count` (keys `_zero`, `_one`, `_other`, plus `_two`, `_few`, `_many` in Arabic).

Helpers: `useLanguage()` (current language, direction, Intl tag, `setLanguage`), `useDateFormat()`, `useListFormat()`, `LANGUAGES` and `LANGUAGE_NAMES` for a language selector.

Numbers and dates go through `Intl` with `LOCALE_TAGS` (Tunisian formats, digits 0-9 in Arabic). Never put a number inside a translated text by hand: pass it already formatted.

## Chat messages

`textDirection(text)` returns `rtl` when a text is mostly in Arabic letters, otherwise `ltr`. The chat uses it on each message, so Tunisian in Arabic letters shows right to left and Arabizi ("3aslema") left to right, whatever the interface language.

## Tests

```
npm test
```

They check `textDirection`, and that every language has the same texts as French, every plural form of its language and the same placeholders.

Translations still to check: [REVIEW.md](REVIEW.md).
