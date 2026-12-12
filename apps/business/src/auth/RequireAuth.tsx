import { Navigate, Outlet, useLocation } from 'react-router';
import { EstablishmentProvider } from '../establishment/EstablishmentContext';
import { useAuth } from './AuthContext';

/**
 * The "door" in front of private pages: without a session, it sends people to the login page,
 * which brings them back to the page they asked for.
 */
export function RequireAuth() {
  const { session } = useAuth();
  const location = useLocation();

  if (!session) {
    const asked = location.pathname + location.search;
    const target = asked === '/' ? '/connexion' : `/connexion?retour=${encodeURIComponent(asked)}`;
    return <Navigate to={target} replace />;
  }

  return (
    <EstablishmentProvider>
      <Outlet />
    </EstablishmentProvider>
  );
}
