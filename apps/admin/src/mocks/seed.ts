import type { AuditMessage, Evidence } from '../api/schemas';
import { CRITERIA, CRITERION_CODES, type Area, type CriterionCode, type ResultCode, type Source } from '../domain/ontology';
import { alertId, accountId, associationId, auditId, conflictId, DEMO, establishmentId, evidenceId, messageId, missionId, requestId, reviewId } from './ids';
import { demoScores } from './scores';
import { makeConflict } from './scriptedAi';
import type { State, StoredAudit, StoredMission, StoredRequest, StoredReview } from './store';

/*
 * FICTIONAL sample data. Every name contains "Exemple", like backend/app/sample, and no real place or
 * association is used. Cities and categories follow D-32. Five sample audits: mobility, hearing, sensory, vision, and contradictory evidence.
 */

const day = (n: number, hour = 9) => `2026-12-${String(n).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00Z`;

type Line = [result: ResultCode, note: string, details?: Evidence['details'], source?: Source];
type Lines = Partial<Record<CriterionCode, Line>>;
const na = (note: string): Line => ['not_applicable', note];

function evidence(audit: number, lines: Lines, at: string): Evidence[] {
  return CRITERION_CODES.flatMap((criterion, index) => {
    const line = lines[criterion];
    if (!line) return [];
    const [result, note, details = {}, source = 'direct_observation'] = line;
    return [{
      id: evidenceId(audit * 100 + index), criterion, needs: [...CRITERIA[criterion].needs], result, note, details,
      source_message_id: null, updated_at: at, source, confirmation: 'confirmed' as const, ai_original: null,
    }];
  });
}

function talk(audit: number, at: string, ...lines: string[]): AuditMessage[] {
  return lines.map((text, index) => ({
    id: messageId(audit * 100 + index), author: index % 2 ? 'chatbot' : 'auditor', text, language: 'fr',
    created_at: new Date(Date.parse(at) + index * 60_000).toISOString(), client_id: null,
  }));
}

const audits: Record<'mobility' | 'hearing' | 'sensory' | 'vision' | 'contradiction', Lines> = {
  mobility: {
    wheelchair_ramps: ['met', 'Rampe large et dégagée à l’entrée.', { ramp_present: true, ramp_blocked: false }],
    table_height: ['met', 'Plusieurs tables à hauteur adaptée au fauteuil roulant.'],
    spacing: ['met', 'Passage libre entre les tables.'],
    toilet_passage: ['partly_met', 'Le couloir des toilettes est étroit.', { measured_value: '72 cm' }, 'measurement'],
    sign_language: ['not_met', 'Personne ne signe.'],
    written_communication: ['partly_met', 'L’équipe écrit sur demande.'],
    visual_alerts: ['met', 'Les commandes s’affichent aussi sur un écran.'],
    braille_menu: ['not_met', 'Pas de menu en braille.'],
    ambiance: ['partly_met', 'Musique modérée, lumière vive.'],
    animal_friendly: ['met', 'Les chiens d’assistance sont acceptés.', { service_dogs_accepted: true }],
  },
  hearing: {
    wheelchair_ramps: ['met', 'Entrée de plain-pied.'],
    table_height: ['partly_met', 'Une seule table à hauteur adaptée.'],
    spacing: ['met', 'Passage libre entre les tables.'],
    toilet_passage: ['not_met', 'Toilettes accessibles seulement par un escalier.'],
    sign_language: ['partly_met', 'Service en langue des signes seulement le samedi.', { limited_hours: true }, 'staff_statement'],
    written_communication: ['met', 'La carte est écrite et l’équipe répond par écrit.'],
    visual_alerts: ['met', 'Les commandes s’affichent sur un écran.'],
    braille_menu: ['not_met', 'Pas de menu en braille.'],
    ambiance: ['partly_met', 'Un peu de bruit, éclairage correct.'],
    animal_friendly: ['met', 'Les chiens d’assistance sont acceptés.', { service_dogs_accepted: true }, 'staff_statement'],
  },
  sensory: {
    wheelchair_ramps: ['met', 'Entrée sans marche.'],
    table_height: ['met', 'Tables basses et tables hautes.'],
    spacing: ['met', 'Salle dégagée.'],
    toilet_passage: ['met', 'Passage large et dégagé.'],
    sign_language: ['not_met', 'Personne ne signe.'],
    written_communication: ['met', 'L’équipe écrit sur demande.'],
    visual_alerts: na('Aucune alerte sonore dans ce lieu.'),
    braille_menu: ['not_met', 'Pas de menu en braille.'],
    animal_friendly: ['partly_met', 'Seuls les chiens d’assistance sont acceptés.', { service_dogs_accepted: true }],
  },
  vision: {
    wheelchair_ramps: ['partly_met', 'Une petite marche, rampe amovible sur demande.', { ramp_present: true, assistance_needed: true }],
    table_height: ['met', 'Tables à hauteur adaptée.'],
    spacing: ['met', 'Allées larges et dégagées.'],
    toilet_passage: ['partly_met', 'Porte lourde.', { assistance_needed: true }],
    sign_language: ['not_met', 'Personne ne signe.'],
    written_communication: ['met', 'L’équipe répond par écrit.'],
    visual_alerts: ['partly_met', 'Un écran affiche une partie des commandes.'],
    braille_menu: ['not_met', 'Pas de menu en braille, mais l’équipe propose de lire la carte.', { reading_help: true }],
    ambiance: ['met', 'Calme, lumière douce.', { quiet: true, soft_light: true }],
    animal_friendly: ['met', 'Les chiens d’assistance sont acceptés.', { service_dogs_accepted: true }],
  },
  contradiction: {
    wheelchair_ramps: ['met', 'Une rampe est présente à l’entrée.', { ramp_present: true }],
    spacing: ['partly_met', 'Passage étroit devant le comptoir.'],
    written_communication: ['met', 'L’équipe répond par écrit.'],
    table_height: na('Pas de table pour les clients.'),
  },
};

interface AuditOptions {
  status: StoredAudit['status'];
  at: string;
  messages?: AuditMessage[];
  unverified?: StoredAudit['unverified'];
  conflicts?: StoredAudit['conflicts'];
  auditor?: string;
}

function makeAudit(n: number, request: number, lines: Lines, options: AuditOptions): StoredAudit {
  const recorded = evidence(n, lines, options.at);
  const finished = options.status === 'awaiting_confirmation' || options.status === 'confirmed';
  const scores = finished ? demoScores(recorded) : [];
  if (options.status === 'confirmed') for (const score of scores) score.confirmed_value = score.suggested_value;
  return {
    id: auditId(n), request_id: requestId(request), auditor_id: options.auditor ?? DEMO.associationTunis, status: options.status,
    planned_for: null, started_at: options.at, finished_at: finished ? options.at : null,
    confirmed_at: options.status === 'confirmed' ? options.at : null,
    evidence: recorded, unverified: options.unverified ?? [], conflicts: options.conflicts ?? [], scores,
    messages: options.messages ?? [],
  };
}

const publishedFrom = (audit: StoredAudit) => ({
  scores: Object.fromEntries(audit.scores.map((score) => [score.area, score.confirmed_value])) as Record<Area, number>,
  criteria: audit.evidence.map(({ criterion, needs, result, note, details }) => ({ criterion, needs, result, note, details })),
});

export function seed(): State {
  const jasmin = makeAudit(1, 6, audits.mobility, { status: 'confirmed', at: day(3) });
  const oliviers = makeAudit(4, 4, audits.vision, { status: 'confirmed', at: day(5) });
  const verger = makeAudit(2, 2, audits.hearing, {
    status: 'awaiting_confirmation', at: day(10), auditor: DEMO.associationAriana,
    messages: talk(2, day(10),
      'La carte est écrite. Un serveur dit que le service en langue des signes existe seulement le samedi.',
      'J’ai noté la communication écrite et la langue des signes, avec sa limite. Le service du samedi est une déclaration de l’équipe, pas une observation.'),
  });
  const calme = makeAudit(3, 3, audits.sensory, {
    status: 'awaiting_confirmation', at: day(9),
    unverified: [{ criterion: 'ambiance', reason: 'Calme le matin, mais rien n’a été observé en soirée.' }],
    messages: talk(3, day(9),
      'Le salon est très calme ce matin. Je ne sais pas comment c’est le soir.',
      'Je note le calme du matin. Sans observation en soirée, l’ambiance reste inconnue pour le reste de la journée.'),
  });
  const boutique = makeAudit(5, 5, audits.contradiction, {
    status: 'in_progress', at: day(11), auditor: DEMO.associationAriana,
    conflicts: [makeConflict(conflictId(1), 'wheelchair_ramps', 'Il y a une rampe à l’entrée.', 'La rampe est bloquée par des cartons.')],
    messages: talk(5, day(11),
      'Il y a une rampe à l’entrée.',
      'C’est noté. La rampe est-elle utilisable sans aide ?',
      'La rampe est bloquée par des cartons.',
      'Une rampe présente n’est pas forcément utilisable. Précisez la situation dans la carte.'),
  });
  boutique.messages[3].ui = [{ type: 'contradiction', criterionId: 'wheelchair_ramps', props: { conflictId: conflictId(1) } }];

  const place = (
    n: number, name: string, category: string, city: string, position: [number, number], published: StoredAudit | null = null,
  ) => ({
    id: establishmentId(n), name, category, city, address: `Rue Exemple ${n}`, phone: null,
    description: 'Lieu fictif pour la démonstration.', position: { longitude: position[0], latitude: position[1] },
    owner_id: accountId(10 + n), visible_on_map: published !== null, published: published && publishedFrom(published),
  });
  const establishments = [
    place(1, 'Café Exemple Médina', 'cafe', 'Tunis', [10.171, 36.799]),
    place(2, 'Restaurant Exemple Verger', 'restaurant', 'Ariana', [10.189, 36.862]),
    place(3, 'Salon de thé Exemple Calme', 'cafe', 'Tunis', [10.183, 36.804]),
    place(4, 'Restaurant Exemple Oliviers', 'restaurant', 'Tunis', [10.186, 36.81], oliviers),
    place(5, 'Boutique Exemple Centrale', 'shop', 'Ariana', [10.195, 36.866]),
    place(6, 'Café Exemple Jasmin', 'cafe', 'Tunis', [10.179, 36.7995], jasmin),
    place(7, 'Boutique Exemple Remparts', 'shop', 'Ariana', [10.192, 36.859]),
    place(8, 'Café Exemple Lac', 'cafe', 'Tunis', [10.235, 36.835]),
  ];

  const ask = (
    n: number, where: number, type: StoredRequest['type'], status: StoredRequest['status'], at: string, message: string,
    rest: Partial<StoredRequest> = {},
  ): StoredRequest => ({
    id: requestId(n), establishment_id: establishmentId(where), type, status, message, rejection_reason: null,
    created_at: at, updated_at: at, published_at: null, ...rest,
  });

  const review = (
    n: number, where: number, author: string, stars: number, at: string, comment: string, rest: Partial<StoredReview> = {},
  ): StoredReview => ({
    id: reviewId(n), establishment_id: establishmentId(where), author_name: author, stars, comment, created_at: at,
    has_image: false, status: 'visible', reports: [], ...rest,
  });

  const step = (at: string, by: string, action: string, reason: string | null = null) => ({ at, by, action, reason });
  const admin = 'Exemple administration';
  const finished = (given: string, sent: string, confirmed: string) => [
    step(given, admin, 'Mission confiée'), step(sent, 'Association Exemple Accès', 'Rapport envoyé'), step(confirmed, admin, 'Confirmé'),
  ];
  const mission = (
    n: number, request: number, association: number, audit: number | null, status: StoredMission['status'], at: string,
    rest: Partial<StoredMission> = {},
  ): StoredMission => ({
    id: missionId(n), request_id: requestId(request), association_id: associationId(association), audit_id: audit === null ? null : auditId(audit),
    status, assigned_at: at, updated_at: at, submitted_at: null, reason: null, history: [step(at, admin, 'Mission confiée')], ...rest,
  });
  const returnReason = 'L’ambiance en soirée n’est pas connue. Pouvez-vous l’observer, ou préciser ce que l’équipe vous a dit ?';

  return {
    accounts: [
      { id: DEMO.admin, email: 'admin@demo.example', display_name: admin, role: 'admin', language: 'fr', created_at: day(1), status: 'active' },
      {
        id: DEMO.associationTunis, email: 'tunis@demo.example', display_name: 'Association Exemple Accès', role: 'association',
        language: 'fr', created_at: day(1), status: 'active', association_id: associationId(1),
      },
      {
        id: DEMO.associationAriana, email: 'ariana@demo.example', display_name: 'Association Exemple Signes', role: 'association',
        language: 'fr', created_at: day(1), status: 'active', association_id: associationId(2),
      },
      ...establishments.map((item, index) => ({
        id: item.owner_id, email: `contact${index + 1}@demo.example`, display_name: item.name, role: 'business' as const, language: 'fr',
        created_at: day(2), status: index === 6 ? ('suspended' as const) : index === 0 ? ('pending' as const) : ('active' as const),
      })),
    ],
    establishments,
    associations: [
      { id: associationId(1), name: 'Association Exemple Accès', email: 'tunis@demo.example', region: 'Tunis', expertise: ['mobility', 'vision', 'sensory'], status: 'active', is_sample: true },
      { id: associationId(2), name: 'Association Exemple Signes', email: 'ariana@demo.example', region: 'Ariana', expertise: ['hearing', 'sensory'], status: 'active', is_sample: true },
      { id: associationId(3), name: 'Association Exemple Horizons', email: 'horizons@demo.example', region: 'Tunis', expertise: ['vision'], status: 'pending', is_sample: true },
    ],
    requests: [
      ask(1, 1, 'opening', 'pending', day(12, 8), 'Nous avons une rampe à l’entrée et une salle calme le matin.'),
      ask(2, 2, 'opening', 'visited', day(8), 'Notre équipe accueille les personnes sourdes.'),
      ask(3, 3, 'opening', 'visited', day(7), 'Salon de thé très calme.'),
      ask(4, 4, 'opening', 'published', day(4), 'Restaurant familial.', { published_at: day(5) }),
      ask(5, 5, 'opening', 'visit_planned', day(10), 'Une rampe a été installée.'),
      ask(6, 6, 'opening', 'published', day(2), 'Café de quartier.', { published_at: day(3) }),
      ask(7, 6, 'update', 'pending', day(11), 'Le couloir des toilettes a été élargi.'),
      ask(8, 7, 'opening', 'rejected', day(6), 'Boutique d’artisanat.', { rejection_reason: 'L’adresse indiquée n’existe pas.' }),
      ask(9, 8, 'opening', 'visit_planned', day(11), 'Café au bord du lac.'),
    ],
    missions: [
      mission(1, 6, 1, 1, 'confirmed', day(2), { submitted_at: day(3), updated_at: day(3, 11), history: finished(day(2), day(3), day(3, 11)) }),
      mission(2, 4, 1, 4, 'confirmed', day(4), { submitted_at: day(5), updated_at: day(5, 11), history: finished(day(4), day(5), day(5, 11)) }),
      mission(3, 2, 2, 2, 'submitted', day(8), {
        submitted_at: day(10), updated_at: day(10),
        history: [step(day(8), admin, 'Mission confiée'), step(day(10), 'Association Exemple Signes', 'Rapport envoyé')],
      }),
      mission(4, 3, 1, 3, 'returned', day(7), {
        submitted_at: day(9), updated_at: day(10), reason: returnReason,
        history: [
          step(day(7), admin, 'Mission confiée'),
          step(day(9), 'Association Exemple Accès', 'Rapport envoyé'),
          step(day(10), admin, 'Précisions demandées', returnReason),
        ],
      }),
      mission(5, 5, 2, 5, 'in_progress', day(10), {
        updated_at: day(11),
        history: [step(day(10), admin, 'Mission confiée'), step(day(11), 'Association Exemple Signes', 'Audit en cours')],
      }),
      mission(6, 9, 1, null, 'assigned', day(11)),
    ],
    audits: [jasmin, verger, calme, oliviers, boutique],
    reviews: [
      review(1, 6, 'Exemple Visiteur A', 5, day(5), 'Entrée de plain-pied et personnel patient.'),
      review(2, 6, 'Exemple Visiteur B', 1, day(9), 'Le serveur, Monsieur Exemple, habite au 3 rue Exemple.', {
        reports: [
          { reason: 'Ce commentaire donne l’adresse d’un employé.', created_at: day(10), handled: false },
          { reason: 'Informations personnelles.', created_at: day(11), handled: false },
        ],
      }),
      review(3, 4, 'Exemple Visiteur C', 2, day(8), 'Rampe trop raide, j’ai eu besoin d’aide.', {
        has_image: true, reports: [{ reason: 'Je ne suis pas d’accord avec cet avis.', created_at: day(9), handled: false }],
      }),
      review(4, 4, 'Exemple Visiteur D', 1, day(6), 'Publicité : achetez sur le site Exemple.', {
        status: 'hidden', reports: [{ reason: 'Publicité.', created_at: day(7), handled: true }],
      }),
    ],
    alerts: [
      {
        id: alertId(1), establishment_id: establishmentId(6), kind: 'recurring_issue', issue: 'toilets', priority: 'high', status: 'new',
        facts: { people: 3, days: 90, contradicts: ['toilet_passage'], recent_average: null, previous_average: null, previous_count: null, chance: null },
        reviews: [
          { id: reviewId(21), author_name: 'Exemple Visiteur E', stars: 2, comment: 'Bon café. Les toilettes étaient fermées à clé.', excerpt: 'Les toilettes étaient fermées à clé', created_at: day(11), status: 'visible' },
          { id: reviewId(22), author_name: 'Exemple Visiteur F', stars: 2, comment: 'المرحاض مغلق', excerpt: 'المرحاض مغلق', created_at: day(10), status: 'visible' },
          { id: reviewId(23), author_name: 'Exemple Visiteur G', stars: 3, comment: 'el twalet msakra', excerpt: 'el twalet msakra', created_at: day(8), status: 'visible' },
        ],
        note: null, created_at: day(11), latest_review_at: day(11), closed_at: null, request_id: null,
      },
      {
        id: alertId(2), establishment_id: establishmentId(4), kind: 'incident', issue: 'injury', priority: 'critical', status: 'new',
        facts: { people: 1, days: 90, contradicts: [], recent_average: null, previous_average: null, previous_count: null, chance: null },
        reviews: [
          { id: reviewId(24), author_name: 'Exemple Visiteur H', stars: 1, comment: 'I fell on the ramp, it was slippery.', excerpt: 'I fell on the ramp', created_at: day(9), status: 'visible' },
        ],
        note: null, created_at: day(9), latest_review_at: day(9), closed_at: null, request_id: null,
      },
    ],
  };
}
