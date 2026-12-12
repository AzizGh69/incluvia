# @dauphine-ey/ui

Theme and shared components for the three interfaces (user, admin, business).

See them all, in French, Arabic and English, by running `npm run ui` at the repo root, then opening http://localhost:5181.

## Use it in an app

1. In the app's `package.json`, add `"@dauphine-ey/ui": "*"` to `dependencies`, then run `npm install` at the repo root.
2. In the app's main CSS file:
   ```css
   @import "tailwindcss";
   @import "@dauphine-ey/ui/theme.css";
   ```
3. Put `UiProvider` around the app, and keep `lang` and `dir` on `<html>` in step with the language:
   ```tsx
   import { UiProvider, LOCALE_TAGS, directionOf } from '@dauphine-ey/ui';

   document.documentElement.lang = LOCALE_TAGS[locale];
   document.documentElement.dir = directionOf(locale);

   <UiProvider locale={locale}>{/* app */}</UiProvider>
   ```

## Components

| Component | For |
| --- | --- |
| `Button` | Actions. Variants `primary`, `secondary`, `ghost`, `danger`. Use `onPress`, not `onClick` |
| `TextField` | Labelled field, one line or `multiline`, with `description` and `errorMessage` (for example the bad-word filter) |
| `Card` | A block with an optional title and actions |
| `ScoreBadge` | A score out of 10: icon, number and level, with a full sentence for screen readers |
| `ScoreSummary` | The overall score with the four need scores, as CONTEXT.md 5.3 requires |
| `ScoreMarker` | Map marker for an establishment, visible on satellite imagery |
| `StarRating`, `StarRatingInput` | Review stars, to display and to choose |
| `StatusLabel` | Status of an opening or update request |
| `ChatThread`, `ChatMessage` | Chat screens (user chat and audit chat) |
| `NeedIcon` | Icon of a need: mobility, autism / sensory, vision, hearing |
| `ComfortPanel` | Display settings each person chooses: calm mode, text size, text spacing |

## Comfort settings

People's needs differ, so each person can adjust the display:

- **Calm mode:** softer colours, off-white surfaces, no animation and no growing markers. For people sensitive to visual stimulation.
- **Text size:** normal, large (112.5%) or extra large (125%). Everything sized in `rem` grows with it.
- **Wider spacing:** more space between lines, words and letters, which helps many dyslexic readers. Arabic only gets more line height, because spacing letters apart breaks the joins of Arabic script.

Put the panel in each interface's settings or menu:

```tsx
import { ComfortPanel, useComfortSettings } from '@dauphine-ey/ui';

const [comfort, setComfort] = useComfortSettings();
<ComfortPanel value={comfort} onChange={setComfort} />
```

`useComfortSettings` applies the choice to `<html>` and remembers it on the device only. It is never sent to the server, because a display preference can hint at a disability.

For long texts such as the business report, keep lines short with Tailwind's `max-w-prose` (about 65 characters per line).

## Colour blindness

Colour blindness needs no setting: the design works for it by default.

- The score colours (blue, yellow, red) avoid the red-green pair. They were checked with simulations of protanopia, deuteranopia and tritanopia, in the normal and calm palettes, and stay clearly different.
- "Very accessible" and "hard to access" also differ in lightness, for people who see no colour at all.
- Every state has a second cue besides colour: the number and an icon on scores, a dashed edge on "not rated", a check mark on the chosen text size, the knob position on switches.

The preview page has a "Simuler un daltonisme" menu that shows the whole page as each type of colour blindness sees it. Use it when you add a component.

## Rules

- Change colours and the font only in `src/theme.css`. Contrast was checked against WCAG 2.2 AA: check again after a change, for example with the "Vérifier l'accessibilité" button of the preview page.
- Never show a score or a status by colour alone: the components already add an icon and words.
- Use the theme colours (`bg-surface`, `text-ink`, `bg-score-high`…) rather than fixed ones such as `bg-white`, so calm mode can soften them.
- Use logical classes (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) instead of left and right, so layouts flip in Arabic.
- Components show a few texts of their own (score levels, need names, statuses). They come from `uiStrings` in `src/i18n.tsx`, and can be replaced through the `strings` prop of `UiProvider`.

## Waiting for decisions

- Score levels start at 8 and 5 out of 10 (`SCORE_THRESHOLDS` in `src/score.ts`): placeholders until Q-05.
- Request statuses follow CONTEXT.md section 6 (Q-06).
- Derja is not in the interface texts yet (Q-07).
- Logo: waits for the product name (Q-16).
