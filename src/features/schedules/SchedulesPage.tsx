import { useLiveQuery } from 'dexie-react-hooks';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { db } from '@/data/db';

export default function SchedulesPage() {
  const lists = useLiveQuery(async () => {
    const records = await db.lists.orderBy('title').toArray();
    return Promise.all(records.map(async (list) => ({
      ...list,
      articleCount: list.id ? await db.articles.where('list_id').equals(list.id).count() : 0,
    })));
  }, []);

  return (
    <div>
      <PageHeader title="Перечни" />
      {lists?.length ? (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {lists.map((list) => (
            <Card key={list.code}>
              <h2>{list.title}</h2>
              <p>{list.source}</p>
              <p>Статей: {list.articleCount}</p>
              {list.sourceStatus === 'confirmation_required' && (
                <p role="note">Реквизиты источника требуют подтверждения.</p>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState message={lists ? 'Перечни пока не загружены.' : 'Загружаем перечни…'} />
        </Card>
      )}
    </div>
  );
}
