/** The product name is not final (Q-16). Change it here, and in index.html. */
export const SITE_NAME = 'Incluvia';

const address = (value: string | undefined, local: string) => (value?.trim() || local).replace(/\/$/, '');

/** The three apps. `online.py publish` gives their public addresses; without them, the ports of `python run.py`. */
export const MAP_URL = address(import.meta.env.VITE_MAP_URL, 'http://localhost:5180');
export const BUSINESS_URL = address(import.meta.env.VITE_BUSINESS_URL, 'http://localhost:5182');
export const ADMIN_URL = address(import.meta.env.VITE_ADMIN_URL, 'http://localhost:5174');

export const SIGN_UP_URL = `${BUSINESS_URL}/inscription`;
export const LOG_IN_URL = `${BUSINESS_URL}/connexion`;
