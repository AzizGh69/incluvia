import { Card } from '@dauphine-ey/ui';

const COMING_PAGES = [
  'Inscription et demande d’ouverture',
  'Tableau de bord des demandes',
  'Rapport de visite',
  'Avis des clients',
  'Demande de mise à jour',
  'Codes promo',
];

/** Temporary home page: shows that the app runs with the charte graphique. */
export function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-5 py-10">
      <header className="flex flex-col gap-2">
        <p className="font-medium text-brand-700">Dauphine-Ey</p>
        <h1 className="text-3xl font-bold text-ink">Espace établissement</h1>
        <p className="text-ink-muted">
          Faites auditer votre établissement, suivez vos demandes et lisez votre rapport.
        </p>
      </header>

      <Card title="Pages à venir" headingLevel={2}>
        <ul className="list-disc ps-5 text-ink">
          {COMING_PAGES.map((page) => (
            <li key={page}>{page}</li>
          ))}
        </ul>
      </Card>
    </main>
  );
}
