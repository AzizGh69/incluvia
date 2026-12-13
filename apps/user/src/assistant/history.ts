import { HISTORY_MAX, HISTORY_TEXT_MAX } from '../api/contract.ts';
import type { HistoryMessage } from '../api/types.ts';

/**
 * The history sent with a question: the last 20 messages of the conversation at most, as the contract
 * allows (AssistantQuestion.history). The server keeps none of it; the app keeps it on the device (savedChat.ts).
 */
export function historyToSend(messages: readonly { author: 'user' | 'assistant'; text: string }[]): HistoryMessage[] {
  return messages.slice(-HISTORY_MAX).map(({ author, text }) => ({ author, text: text.slice(0, HISTORY_TEXT_MAX) }));
}
