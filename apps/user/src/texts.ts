import type { NeedKey } from '@dauphine-ey/ui';
import type { CriterionCode, ResultCode } from './api/types';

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
  },
  place: {
    close: 'Fermer',
    sample: 'Lieu fictif : donnée d’exemple',
    openPage: 'Voir la page du lieu',
    /** Accessible name of a marker or list row, before the score sentence. */
    label: (name: string, category: string) => `${name}, ${category}`,
  },
  /** The establishment page (/place/:id). */
  page: {
    back: 'Retour à la carte',
    documentTitle: (name: string) => `${name} · Dauphine-Ey`,
    loading: 'Chargement du lieu…',
    notFound: {
      title: 'Lieu introuvable',
      text: 'Ce lieu n’existe pas ou n’est plus sur la carte. Le lien est peut-être incomplet.',
    },
    error: {
      title: 'Impossible d’afficher ce lieu',
      text: 'La connexion a peut-être été coupée.',
      retry: 'Réessayer',
    },
    sampleBadge: 'Donnée d’exemple',
    sampleNote: 'Ce lieu est fictif : il sert à la démonstration.',
  },
  scoresSection: {
    title: 'Scores d’accessibilité',
    intro: 'Sur 10, après une visite d’audit. Le score global est toujours montré avec les quatre besoins.',
    myNeed: (need: string) => `Votre besoin : ${need}`,
    myNeedHelp: 'Le besoin choisi dans « Mon besoin » sur la carte.',
    /** Shown when one need scores low, which the overall score can hide (CONTEXT.md 5.3). */
    weakPoints: (list: string) => `Point faible : ${list}.`,
    hiddenByOverall: 'Le score global ne le montre pas.',
    weakPoint: (need: string, score: string) => `${need} (${score} sur 10)`,
  },
  criteriaSection: {
    title: 'Ce qui explique ces scores',
    intro: 'Les points vérifiés pendant l’audit, pour chaque besoin.',
    note: 'Observation :',
    empty: 'Aucun point vérifié pour ce besoin.',
    /** French names from the backend ontology (backend/app/ontology/content.py). */
    criteria: {
      wheelchair_ramps: 'Rampes pour fauteuil roulant',
      table_height: 'Hauteur des tables',
      spacing: 'Espace de circulation',
      toilet_passage: 'Accès aux toilettes',
      sign_language: 'Langue des signes',
      written_communication: 'Communication écrite',
      visual_alerts: 'Alertes visuelles',
      braille_menu: 'Menu en braille',
      ambiance: 'Ambiance',
      animal_friendly: 'Animaux acceptés',
    } satisfies Record<CriterionCode, string>,
    results: {
      met: 'Adapté',
      partly_met: 'Partiellement adapté',
      not_met: 'Non adapté',
      not_applicable: 'Non applicable',
    } satisfies Record<ResultCode, string>,
    /** Known extra facts of a finding. Others are not shown until they get a text. */
    details: {
      service_dogs_accepted: (yes: boolean) => (yes ? 'Chiens d’assistance acceptés.' : 'Chiens d’assistance refusés.'),
    },
  },
  infoSection: {
    title: 'Infos pratiques',
    address: 'Adresse',
    phone: 'Téléphone',
    noPhone: 'Pas de numéro renseigné.',
    call: (phone: string) => `Appeler le ${phone}`,
  },
  reviewsSection: {
    title: 'Avis des visiteurs',
    starsNote: 'Les étoiles viennent des avis des visiteurs. Elles ne font pas partie des scores d’accessibilité.',
    count: (n: number) => (n === 0 ? 'Aucun avis pour l’instant.' : n === 1 ? '1 avis' : `${n} avis`),
    average: 'Moyenne des avis',
    posted: (date: string) => `Publié le ${date}`,
    more: 'Voir plus d’avis',
    loadingMore: 'Chargement des avis…',
    error: 'Les avis n’ont pas pu être chargés.',
  },
  promoSection: {
    title: 'Codes promo',
    until: (date: string) => `Valable jusqu’au ${date}`,
    noEnd: 'Sans date de fin',
  },
} as const;
