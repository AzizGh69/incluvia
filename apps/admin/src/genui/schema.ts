import { z } from 'zod';
import type { AuditMessage, Evidence } from '../api/schemas';
import { CRITERIA, CRITERION_CODES, RESULT_CODES, SOURCES, type CriterionCode, type NeedCode } from '../domain/ontology';

/*
 * Schema-driven Generative UI. The AI never writes interface code: it names one of the cards below, with data
 * that is checked here. Anything else becomes plain text. PROPOSED contract, in `chatbot_message.ui`.
 */

const criterionId = z.enum(CRITERION_CODES);

const assessmentProps = z.object({
  suggestedResult: z.enum(RESULT_CODES).nullable().default(null),
  note: z.string().max(2000).nullable().default(null),
  details: z.record(z.string(), z.union([z.boolean(), z.number(), z.string()])).default({}),
  source: z.enum(SOURCES).optional(),
});

const assessment = <T extends string>(type: T) => z.object({ type: z.literal(type), criterionId, props: assessmentProps });

export const uiInstructionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), props: z.object({ text: z.string().min(1).max(2000) }) }),
  assessment('confirmation'),
  assessment('mobility_assessment'),
  assessment('ambiance_assessment'),
  assessment('communication_assessment'),
  assessment('vision_assessment'),
  z.object({
    type: z.literal('measurement'),
    criterionId,
    props: z.object({ label: z.string().min(1).max(200), unit: z.enum(['cm', '%', 'dB']) }),
  }),
  z.object({ type: z.literal('contradiction'), criterionId, props: z.object({ conflictId: z.uuid() }) }),
  z.object({ type: z.literal('missing_information'), criterionId, props: z.object({ question: z.string().min(1).max(500) }) }),
  z.object({ type: z.literal('audit_summary'), props: z.object({}).default({}) }),
]);
export type UiInstruction = z.infer<typeof uiInstructionSchema>;
export type UiType = UiInstruction['type'];
export type AssessmentInstruction = Extract<UiInstruction, { props: { suggestedResult: unknown } }>;

/** An instruction that cannot be used: unknown card, or wrong data. `text` is shown if the AI sent any. */
export interface UnusableInstruction {
  type: 'unusable';
  reason: 'unsupported' | 'malformed';
  text: string | null;
}

const knownTypes = new Set<string>(uiInstructionSchema.options.map((option) => option.shape.type.value));
const readable = z.object({ type: z.string() });
const fallbackText = z.object({ props: z.object({ text: z.string().max(2000) }) });

export function parseInstruction(raw: unknown): UiInstruction | UnusableInstruction {
  const parsed = uiInstructionSchema.safeParse(raw);
  if (parsed.success) return parsed.data;
  const type = readable.safeParse(raw);
  const text = fallbackText.safeParse(raw);
  return {
    type: 'unusable',
    reason: type.success && !knownTypes.has(type.data.type) ? 'unsupported' : 'malformed',
    text: text.success ? text.data.props.text : null,
  };
}

const cardOf: Record<NeedCode, AssessmentInstruction['type']> = {
  mobility: 'mobility_assessment',
  vision: 'vision_assessment',
  hearing: 'communication_assessment',
};

/** The card for a criterion, from the first need it counts towards. Only the ambiance counts towards none (D-52). */
export const cardFor = (criterion: CriterionCode): AssessmentInstruction['type'] => {
  const [need] = CRITERIA[criterion].needs;
  return need ? cardOf[need] : 'ambiance_assessment';
};

/**
 * Cards to show under an answer of the assistant. If the AI sent instructions they are used. Otherwise they are
 * worked out from the evidence it recorded, which is what the current backend returns: so the cards work with it too.
 */
export function cardsFor(
  answer: AuditMessage,
  question: AuditMessage | undefined,
  evidence: Evidence[],
): (UiInstruction | UnusableInstruction)[] {
  if (answer.ui) return answer.ui.map(parseInstruction);
  if (!question) return [];
  return evidence
    .filter((item) => item.source_message_id === question.id)
    .map((item) => ({
      type: cardFor(item.criterion),
      criterionId: item.criterion,
      props: { suggestedResult: item.result, note: item.note, details: item.details, source: item.source },
    }));
}

/** The last card that the assistant chose for each criterion: the form shows this one. */
export function latestCards(messages: AuditMessage[], evidence: Evidence[]): Partial<Record<CriterionCode, UiInstruction>> {
  const latest: Partial<Record<CriterionCode, UiInstruction>> = {};
  messages.forEach((message, index) => {
    if (message.author !== 'chatbot') return;
    for (const card of cardsFor(message, messages[index - 1], evidence)) if ('criterionId' in card) latest[card.criterionId] = card;
  });
  return latest;
}
