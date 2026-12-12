import type { NeedKey } from '@dauphine-ey/ui';

/**
 * Every text of the user app, in French. They move to react-i18next (packages/i18n) at the languages
 * step of issue #2, so keep new texts here rather than in the components.
 */
export const TEXTS = {
  app: {
    title: 'Dauphine-Ey',
    subtitle: 'Carte interactive de la Tunisie',
    loading: 'Chargement de la carte de la Tunisie…',
  },
  map: {
    label: 'Carte interactive de la Tunisie',
    modes: { group: 'Mode d’affichage', plan: 'Plan', '3d': '3D' },
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
    fullscreen: 'Plein écran',
    exitFullscreen: 'Quitter le plein écran',
    labels: 'Noms des lieux',
    reset: 'Voir toute la Tunisie',
  },
  legend: {
    button: 'Légende',
    border: 'Frontière de la Tunisie',
    outside: 'Hors de la Tunisie',
    marker: 'Lieu audité, avec le score choisi dans « Mon besoin »',
  },
  chat: {
    title: 'Assistant',
    notConnected: 'Le chat n’est pas encore connecté.',
  },
  /** Names shared with the packages/ui components, so markers, badges and the selector say the same. */
  scores: {
    overall: 'Score global',
    needs: {
      mobility: 'Mobilité',
      sensory: 'Autisme / sensoriel',
      vision: 'Vision',
      hearing: 'Audition',
    } satisfies Record<NeedKey, string>,
  },
  myNeed: {
    label: 'Mon besoin',
    help: 'Le score affiché sur la carte. Ce choix reste sur cet appareil.',
    overall: 'Global',
  },
  view: {
    list: 'Liste',
  },
  list: {
    title: (count: number) =>
      count === 0 ? 'Aucun lieu dans la zone affichée' : count === 1 ? '1 lieu dans la zone affichée' : `${count} lieux dans la zone affichée`,
    empty: 'Déplacez la carte ou dézoomez pour voir d’autres lieux.',
    open: (name: string) => `Ouvrir ${name}`,
  },
  place: {
    close: 'Fermer',
    sample: 'Lieu fictif : donnée d’exemple',
    nextStep: 'La page complète du lieu arrive à la prochaine étape.',
    /** Accessible name of a marker or list row, before the score sentence. */
    label: (name: string, category: string) => `${name}, ${category}`,
  },
} as const;
