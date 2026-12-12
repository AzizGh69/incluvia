import type { ComponentType } from 'react';
import { Notice } from '../components/common';
import { componentRegistry } from './cards';
import type { UiInstruction, UnusableInstruction } from './schema';

/** Shows the card that the AI chose, or a safe text when its instruction cannot be used. */
export function GeneratedCard({ instruction }: { instruction: UiInstruction | UnusableInstruction }) {
  if (instruction.type === 'unusable') {
    return (
      <Notice tone="warning">
        {instruction.text && <p>{instruction.text}</p>}
        <p className={instruction.text ? 'text-sm text-ink-muted' : undefined}>
          {instruction.reason === 'unsupported'
            ? 'L’assistant a proposé une carte que cette version ne connaît pas.'
            : 'L’assistant a proposé une carte illisible.'}{' '}
          Vous pouvez remplir le critère à la main, dans « Avancement ».
        </p>
      </Notice>
    );
  }
  const Selected = componentRegistry[instruction.type] as ComponentType<{ instruction: UiInstruction }>;
  return <Selected instruction={instruction} />;
}
