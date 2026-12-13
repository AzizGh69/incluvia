import { useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@dauphine-ey/ui';
import { queries } from '../../api/queries';
import { VISITOR_NEEDS, type ChatRecord, type ChatTopic, type Count, type VisitorNeed } from '../../api/schemas';
import { Empty, formatDate, Loaded, PageTitle, Select } from '../../components/common';

const PERIODS = [7, 30, 90, 365];
const NEEDS: Record<VisitorNeed, string> = { mobility: 'Mobilité', vision: 'Vue', hearing: 'Audition' };
const TOPICS: Record<ChatTopic, string> = {
  search: 'Chercher un lieu', compare: 'Comparer des lieux', practical: 'Adresse, horaires, prix', review: 'Avis', app: 'Aide sur l’application',
  greeting: 'Salutations', other: 'Autre',
};
const CATEGORIES: Record<string, string> = { restaurant: 'Restaurant', cafe: 'Café', hotel: 'Hôtel', shop: 'Boutique', museum: 'Musée', pharmacy: 'Pharmacie' };
const LANGUAGES: Record<string, string> = { fr: 'Français', ar: 'Arabe', en: 'Anglais', 'aeb-Arab': 'Tunisien (lettres arabes)', 'aeb-Latn': 'Tunisien (lettres latines)' };

/** What people ask the assistant: totals first, then the messages, which never say who wrote them. */
export function Chats() {
  const [params, setParams] = useSearchParams();
  const days = PERIODS.find((item) => String(item) === params.get('days')) ?? 30;
  const need = VISITOR_NEEDS.find((item) => item === params.get('need'));
  const insights = useQuery(queries.chatInsights(days));
  const chats = useQuery(queries.chats(days, need));
  const change = (name: string, value: string) => setParams((old) => { const next = new URLSearchParams(old); if (value) next.set(name, value); else next.delete(name); return next; }, { replace: true });
  return (
    <>
      <PageTitle title="Besoins exprimés">
        Ce que les visiteurs écrivent à l’assistant. Les messages sont gardés un an, sans nom ni compte. Les personnes qui ont refusé et les questions toutes prêtes ne sont pas comptées.
      </PageTitle>
      <div className="mb-4 w-fit">
        <Select label="Période" value={String(days)} options={PERIODS.map((item) => ({ value: String(item), label: item === 365 ? '1 an' : `${item} jours` }))} onChange={(value) => change('days', value ?? '')} />
      </div>
      <Loaded query={insights}>
        {(data) => (data.messages === 0 ? <Empty>Aucun message sur cette période.</Empty> : (
          <>
            <ul className="mb-4 grid gap-3 sm:grid-cols-3">
              {([['Messages', data.messages], ['Conversations', data.conversations], ['Sans réponse de l’IA', data.unanswered]] as const).map(([label, value]) => (
                <li key={label}><Card><p>{label}</p><p className="text-3xl font-bold text-brand-700">{value}</p></Card></li>
              ))}
            </ul>
            <div className="mb-6 grid gap-4 lg:grid-cols-2">
              <Ranking title="Besoins d’accessibilité" counts={data.needs} names={NEEDS} of={data.messages} />
              <Ranking title="Sujets" counts={data.topics} names={TOPICS} of={data.messages} />
              <Ranking title="Types de lieux" counts={data.categories} names={CATEGORIES} of={data.messages} />
              <Ranking title="Régions" counts={data.cities} names={{}} of={data.messages} />
              <Ranking title="Langues" counts={data.languages} names={LANGUAGES} of={data.messages} />
            </div>
          </>
        ))}
      </Loaded>
      <h2 className="mb-3 text-xl font-bold">Derniers messages</h2>
      <div className="mb-4 w-fit">
        <Select label="Besoin" value={need ?? ''} options={[{ value: '', label: 'Tous' }, ...VISITOR_NEEDS.map((item) => ({ value: item, label: NEEDS[item] }))]} onChange={(value) => change('need', value ?? '')} />
      </div>
      <Loaded query={chats}>
        {({ items, total }) => (items.length === 0 ? <Empty>Aucun message.</Empty> : (
          <>
            <ul className="grid max-w-4xl gap-3">{items.map((item) => <li key={item.id}><Message item={item} /></li>)}</ul>
            {total > items.length && <p className="mt-3 text-ink-muted">Les {items.length} plus récents sur {total}.</p>}
          </>
        ))}
      </Loaded>
    </>
  );
}

function Ranking({ title, counts, names, of }: { title: string; counts: Count[]; names: Record<string, string>; of: number }) {
  return (
    <Card>
      <h2 className="mb-3 font-bold">{title}</h2>
      {counts.length === 0 ? <p className="text-ink-muted">Rien de reconnu sur cette période.</p> : (
        <ul className="grid gap-2.5">
          {counts.slice(0, 8).map(({ name, count }) => (
            <li key={name}>
              <p className="flex justify-between gap-3"><span>{names[name] ?? name}</span><span className="font-semibold">{count} <span className="font-normal text-ink-muted">({Math.round((count / of) * 100)} %)</span></span></p>
              <div aria-hidden className="mt-1 h-2 overflow-hidden rounded-full bg-brand-50"><div className="h-full rounded-full bg-brand-500" style={{ width: `${(count / of) * 100}%` }} /></div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Message({ item }: { item: ChatRecord }) {
  const about = [TOPICS[item.topic], ...item.needs.map((code) => NEEDS[code]), item.category && (CATEGORIES[item.category] ?? item.category), item.city].filter(Boolean);
  return (
    <Card>
      <p dir="auto" className="font-semibold break-words">{item.question}</p>
      <p dir="auto" className="mt-1 break-words text-ink-muted">{item.answer ?? 'Pas de réponse de l’IA : l’application a répondu elle-même.'}</p>
      <p className="mt-2 text-sm">{about.join(' · ')} · {formatDate(item.created_at)}</p>
    </Card>
  );
}
