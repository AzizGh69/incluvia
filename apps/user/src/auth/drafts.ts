/*
 * What a person has typed, kept while they log in again after an expired session. In memory only: it never
 * reaches the device's storage, and logging out forgets it.
 */
const drafts = new Map<string, unknown>();

export const keepDraft = (key: string, value: unknown) => { drafts.set(key, value); };
/** The draft, if there is one. Call dropDraft once the form shows it. */
export const readDraft = <T>(key: string) => drafts.get(key) as T | undefined;
export const dropDraft = (key: string) => { drafts.delete(key); };
export const forgetDrafts = () => drafts.clear();
