import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';

interface ActSummary {
  id: string;
  title: string;
  number?: string;
  date?: string;
  listCode?: string;
  createdAt: number;
  itemCount: number;
}

export default function ActsPage() {
  usePageTitle('Акты об уничтожении');

  const acts = useLiveQuery(async () => {
    try {
      const records = await db.acts.orderBy('createdAt').reverse().toArray();
      const summaries: ActSummary[] = [];
      for (const record of records) {
        if (!record.id) continue;
        summaries.push({
          id: record.id,
          title: record.title,
          number: record.number,
          date: record.date,
          listCode: record.listCode,
          createdAt: record.createdAt,
          itemCount: await db.act_items.where('act_id').equals(record.id).count(),
        });
      }
      return summaries;
    } catch {
      return [] as ActSummary[];
    }
  }, []);

  return (
    <div>
      <PageHeader
        title="Акты об уничтожении"
        subtitle="Проверка позиций актов на соответствие перечням и срокам хранения"
        actions={
          <Link className="button button--primary" to="/acts/import">
            Новый акт
          </Link>
        }
      />

      {acts && acts.length ? (
        <div className="card-grid">
          {acts.map((act) => (
            <Card className="list-card" key={act.id}>
              <h2 className="list-card__title">{act.title}</h2>
              <p className="muted small">
                {act.number ? '№ ' + act.number : ''} {act.date ? '· от ' + act.date : ''}
              </p>
              <div className="list-card__footer">
                <span className="count-badge">{act.itemCount}</span>
                <span className="muted small">позиций</span>
                <Link className="link" to={'/acts/' + act.id + '/check'}>
                  Проверить
                </Link>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            message={acts ? 'Список актов пуст. Загрузите файл с позициями акта.' : 'Загружаем данные…'}
          />
        </Card>
      )}
    </div>
  );
}
