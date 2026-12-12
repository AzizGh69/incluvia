/*
  SAMPLE DATA, used until the backend routes are built.
  Everything here is an example (CONTEXT.md section 1): names end with "(exemple)".
  The shapes and IDs follow the examples of the API contract (backend/openapi.json).

  This object acts as a small fake server kept in memory: sending a request or
  creating a promo code changes it until the page is reloaded.
*/
import type { BusinessEstablishment, BusinessReport, BusinessRequest, CurrentAccount, PromoCode, Review } from './types';

const CAFE_ID = '20000000-0000-4000-8000-000000000001';

const cafe: BusinessEstablishment = {
  id: CAFE_ID,
  name: 'Café du Jasmin (exemple)',
  category: 'cafe',
  city: 'Tunis',
  address: '12 rue de l’Exemple, Tunis',
  phone: null,
  description: 'Café avec terrasse, près de l’avenue Habib-Bourguiba.',
  position: { longitude: 10.1815, latitude: 36.8065 },
  visible_on_map: true,
  scores: { overall: 7, mobility: 8, sensory: 6.5, vision: 5, hearing: 7.5 },
};

const cafeName = { id: cafe.id, name: cafe.name, category: cafe.category, city: cafe.city };

/** The sample business account. The fake login accepts its email with any password of 8 characters or more. */
export const SAMPLE_ACCOUNT: CurrentAccount = {
  id: '10000000-0000-4000-8000-000000000001',
  email: 'cafe@example.com',
  display_name: 'Café du Jasmin (exemple)',
  role: 'business',
  language: 'fr',
};

export const fakeDb = {
  accounts: [SAMPLE_ACCOUNT] as CurrentAccount[],

  establishments: [cafe] as BusinessEstablishment[],

  /** Which account owns each establishment, by establishment ID. The API never sends this. */
  owners: { [CAFE_ID]: SAMPLE_ACCOUNT.id } as Record<string, string>,

  /** Newest first, like the API. */
  requests: [
    {
      id: '30000000-0000-4000-8000-000000000002',
      establishment: cafeName,
      type: 'update',
      // Refused, so the demo shows a refusal reason and the café can send a new update request.
      status: 'rejected',
      message: 'Menu en braille disponible depuis cette semaine.',
      rejection_reason: 'Il manque des détails : précisez ce qui a changé pour le menu en braille (langues, nombre d’exemplaires).',
      sent_on: '2026-12-08',
      published_on: null,
    },
    {
      id: '30000000-0000-4000-8000-000000000001',
      establishment: cafeName,
      type: 'opening',
      status: 'published',
      message: 'Nous avons installé une rampe cette année.',
      rejection_reason: null,
      sent_on: '2026-11-02',
      published_on: '2026-11-20',
    },
  ] as BusinessRequest[],

  /** Latest published report of each establishment, by establishment ID. */
  reports: {
    [CAFE_ID]: {
      request_id: '30000000-0000-4000-8000-000000000001',
      request_type: 'opening',
      establishment: cafeName,
      published_on: '2026-11-20',
      scores: [
        { area: 'overall', value: 7, reason: 'Entrée facile, mais peu d’aide pour les personnes aveugles.' },
        { area: 'mobility', value: 8, reason: 'Rampe et tables adaptées. Passage étroit au comptoir.' },
        { area: 'sensory', value: 6.5, reason: 'Calme le matin, bruyant à midi.' },
        { area: 'vision', value: 5, reason: 'Pas de menu en braille.' },
        { area: 'hearing', value: 7.5, reason: 'Communication écrite possible.' },
      ],
      criteria: [
        { criterion: 'wheelchair_ramps', needs: ['mobility'], result: 'met', note: 'Rampe large à l’entrée principale.', details: {} },
        { criterion: 'table_height', needs: ['mobility'], result: 'met', note: 'Plusieurs tables basses en salle.', details: {} },
        { criterion: 'spacing', needs: ['mobility', 'vision'], result: 'partly_met', note: 'Passage étroit près du comptoir.', details: {} },
        { criterion: 'toilet_passage', needs: ['mobility'], result: 'met', note: null, details: {} },
        { criterion: 'sign_language', needs: ['hearing'], result: 'not_met', note: null, details: {} },
        { criterion: 'written_communication', needs: ['hearing'], result: 'met', note: 'Le personnel répond par écrit sur demande.', details: {} },
        { criterion: 'visual_alerts', needs: ['hearing'], result: 'partly_met', note: 'Les commandes s’affichent sur un écran.', details: {} },
        { criterion: 'braille_menu', needs: ['vision'], result: 'not_met', note: 'Pas de menu en braille.', details: {} },
        { criterion: 'ambiance', needs: ['sensory'], result: 'partly_met', note: 'Calme le matin, bruyant à midi.', details: {} },
        {
          criterion: 'animal_friendly',
          needs: ['sensory', 'vision'],
          result: 'met',
          note: 'Chiens d’assistance acceptés.',
          details: { service_dogs_accepted: true },
        },
      ],
    },
  } as Record<string, BusinessReport>,

  /** Reviews of each establishment, newest first. */
  reviews: {
    [CAFE_ID]: [
      {
        id: '70000000-0000-4000-8000-000000000003',
        author_name: 'Sarra (exemple)',
        stars: 3,
        comment: 'Parfait le matin, mais très bruyant à midi pour mon fils autiste.',
        image_url: null,
        created_at: '2026-12-11T17:05:00Z',
      },
      {
        id: '70000000-0000-4000-8000-000000000001',
        author_name: 'Amal (exemple)',
        stars: 4,
        comment: 'Accueil patient et entrée facile en fauteuil.',
        image_url: null,
        created_at: '2026-12-11T14:30:00Z',
      },
      {
        id: '70000000-0000-4000-8000-000000000002',
        author_name: 'Youssef (exemple)',
        stars: 5,
        comment: 'Le serveur a pris ma commande par écrit sans hésiter.',
        image_url: null,
        created_at: '2026-12-09T10:12:00Z',
      },
    ],
  } as Record<string, Review[]>,

  /** Promo codes of each establishment, expired ones included. */
  promoCodes: {
    [CAFE_ID]: [
      {
        id: '60000000-0000-4000-8000-000000000001',
        code: 'BIENVENUE10',
        description: '10 % sur les boissons chaudes.',
        valid_from: '2026-12-01',
        valid_until: '2027-01-31',
      },
    ],
  } as Record<string, PromoCode[]>,
};
