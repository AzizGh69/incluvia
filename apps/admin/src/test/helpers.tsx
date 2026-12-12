import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { App } from '../app/App';
import { routes } from '../app/routes';
import { setToken } from '../api/client';
import { DEMO } from '../mocks/ids';
import { readState } from '../mocks/store';

export const API = '*/api';

export function logInAs(who: keyof typeof DEMO) {
  const account = readState().accounts.find((item) => item.id === DEMO[who])!;
  const { id, email, display_name, role, language } = account;
  const session = { access_token: `demo.${id}`, token_type: 'bearer', account: { id, email, display_name, role, language } };
  sessionStorage.setItem('dauphine-admin:session', JSON.stringify(session));
  setToken(session.access_token);
}

/** The whole app, at one address. */
export function open(path: string, who?: keyof typeof DEMO) {
  if (who) logInAs(who);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const view = render(<App router={router} />);
  return { router, user: userEvent.setup(), ...view };
}
