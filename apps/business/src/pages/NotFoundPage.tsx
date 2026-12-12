import { Link } from 'react-router';

/** Shown for any address that matches no page. */
export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-start gap-4 px-5 py-10">
      <h1 className="text-3xl font-bold text-ink">Page introuvable</h1>
      <p className="text-ink-muted">Cette adresse ne correspond à aucune page de l’espace établissement.</p>
      <Link
        to="/"
        className="inline-flex min-h-11 items-center rounded-xl bg-brand-700 px-4 font-medium text-white hover:bg-brand-800 focus-visible:focus-ring"
      >
        Retour à l’accueil
      </Link>
    </main>
  );
}
