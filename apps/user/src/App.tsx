/**
 * Placeholder home page: proves React and Tailwind work until the map moves here.
 * Spacing and borders use logical classes (ps, pe, ms, border-s) so the layout mirrors in Arabic (RTL).
 */
export function App() {
  return (
    <main className="min-h-dvh bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-2xl ps-6 pe-6 pt-16 pb-16">
        <p className="text-sm font-semibold tracking-wide text-teal-800 uppercase">Application utilisateur</p>
        <h1 className="mt-2 text-4xl font-bold text-slate-900">Dauphine-Ey</h1>
        <p className="mt-6 border-s-4 border-teal-700 ps-4 text-lg leading-relaxed">
          Trouvez des lieux adaptés à vos besoins, avec des scores d’accessibilité fondés sur de vraies visites.
        </p>
        <p className="mt-8 ms-5 text-sm text-slate-600">La carte arrivera à la prochaine étape.</p>
      </div>
    </main>
  );
}
