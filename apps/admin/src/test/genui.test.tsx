import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { componentRegistry } from '../genui/cards';
import { GeneratedCard } from '../genui/GeneratedCard';
import { parseInstruction, uiInstructionSchema } from '../genui/schema';
import { answer, readObservations } from '../mocks/scriptedAi';

const ramp = { type: 'mobility_assessment', criterionId: 'wheelchair_ramps', props: { suggestedResult: 'met' } };

describe('AI interface instructions', () => {
  it('accepts a known card and completes its optional data', () => {
    expect(parseInstruction(ramp)).toEqual({ ...ramp, props: { suggestedResult: 'met', note: null, details: {} } });
  });

  it.each([
    [{ type: 'iframe', props: { src: 'https://example.com' } }, 'unsupported'],
    [{ type: '__proto__', props: {} }, 'unsupported'],
    [{ ...ramp, criterionId: 'lift' }, 'malformed'],
    [{ ...ramp, props: { suggestedResult: 'perfect' } }, 'malformed'],
    ['<script>alert(1)</script>', 'malformed'],
    [null, 'malformed'],
  ])('refuses %j', (raw, reason) => expect(parseInstruction(raw)).toMatchObject({ type: 'unusable', reason }));

  it('has one component for each card type, and no other', () => {
    const types = uiInstructionSchema.options.map((option) => option.shape.type.value);
    expect(Object.keys(componentRegistry).sort()).toEqual([...types].sort());
  });

  it('shows the text of an unsupported card, never its HTML', () => {
    const log = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const { container } = render(
      <GeneratedCard instruction={parseInstruction({ type: 'video', props: { text: '<img src=x onerror="alert(1)">' } })} />,
    );
    expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText(/ne connaît pas/)).toBeInTheDocument();
    expect(log).not.toHaveBeenCalled();
  });
});

describe('scripted assistant of the demo', () => {
  const demo = 'L’entrée a une rampe, mais une partie est bloquée. Le café est calme ce matin, et un employé accepte les commandes écrites.';

  it('finds the three observations of the demo sentence', () => {
    const found = Object.fromEntries(readObservations(demo).map((item) => [item.criterion, item]));
    expect(Object.keys(found).sort()).toEqual(['ambiance', 'wheelchair_ramps', 'written_communication']);
    expect(found.wheelchair_ramps).toMatchObject({ result: 'partly_met', details: { ramp_present: true, ramp_blocked: true } });
  });

  it('also understands it in English', () => {
    const text = 'The entrance has a ramp, but part of it is blocked. The café is calm this morning, and one employee accepts written orders.';
    expect(readObservations(text)).toHaveLength(3);
  });

  it('only sends instructions that the app accepts', () => {
    for (const text of [demo, 'Bonjour', 'Pas de menu en braille, mais l’équipe aide à le lire.']) {
      for (const raw of answer(text, [], []).ui) expect(parseInstruction(raw).type).not.toBe('unusable');
    }
  });
});
