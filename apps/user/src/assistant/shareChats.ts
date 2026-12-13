import { useState } from 'react';

/*
 * Messages are kept on the server, without the account, so that the team learns what people need. The person can refuse: it
 * is kept on this device, and nothing is then saved (the API saves a message only when it comes with a conversation id).
 */
const KEY = 'dauphine-ey.share-chats';
let conversation = crypto.randomUUID();

const allowed = () => { try { return localStorage.getItem(KEY) !== 'no'; } catch { return false; } };

/** A random id for this conversation, linked to nothing else. Undefined when the person refused. */
export const sharedConversation = () => (allowed() ? conversation : undefined);
export const newConversation = () => { conversation = crypto.randomUUID(); };

export function useShareChats(): [boolean, (next: boolean) => void] {
  const [share, setShare] = useState(allowed);
  return [share, (next) => {
    try { if (next) localStorage.removeItem(KEY); else localStorage.setItem(KEY, 'no'); } catch { /* Refused by the browser: nothing is shared. */ }
    setShare(next);
  }];
}
