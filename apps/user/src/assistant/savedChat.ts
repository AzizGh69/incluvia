import type { ChatEntry } from './useAssistantChat';

/*
 * The conversation of the person logged in, kept on this device so that it is still there on the next visit. It is never
 * sent to be kept on the server: a conversation can mention a disability. Without an account nothing is kept.
 */
const KEPT = 60;
const key = (account: string) => `dauphine-ey.chat.${account}`;

export function readChat(account: string): ChatEntry[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key(account)) ?? '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function saveChat(account: string, entries: ChatEntry[]) {
  try {
    if (entries.length === 0) localStorage.removeItem(key(account));
    else localStorage.setItem(key(account), JSON.stringify(entries.slice(-KEPT)));
  } catch { /* Storage full or refused: the conversation still works, it is only not kept. */ }
}
