import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';
import { normalizeQuery } from '@/lib/article-index';

interface ListSummary {
  id: string;
  code: string;
  title: string;
  source: string;
  sourceStatus: string;
  articleCount: number;
}

export default function SchedulesPage() {
  usePageTitle('Перечни');
  const [query, setQuery] = useState('');

  const lists = useLiveQuery(async () => {
    try {
      const records = await db.lists.orderBy('title').toArray();
      const summaries: ListSummary[] = [];
      for (const record of records) {
        if (!record.id) continue;
        summaries.push({
          id: record.id,
          code: record.code,
          title: record.title,
          source: record.source,
          sourceStatus: record.sourceStatus,
          articleCount: await db.articles.where('list_id').equals(record.id).count(),
        });
      }
      return summaries;
    } catch {
      return [] as ListSummary[];
    }
  }, []);

  const filtered = useMemo(() => {
    if (!lists) return undefined;
    const cleaned = normalizeQuery(query);
    if (!cleaned) return lists;
    return lists.filter(
      (list) =>
        normalizeQuery(list.title).includes(cleaned) ||
        normalizeQuery(list.code).includes(cleaned) ||
        normalizeQuery(list.source).includes(cleaned)
    );
  }, [lists, query]);

  return (
    <div>
      <PageHeader
        title="Перечни"
        subtitle="Типовые перечни архивных документов ПМР с указанием сроков хранения"
        actions={
          <Link className="button button--primary" to="/schedules">
            Поиск по статьям
          </Link>
        }
      />

      <div className="toolbar">
        <input
          type="search"
          className="field-input"
          placeholder="Поиск перечня по названию или реквизитам"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Поиск перечня"
        />
      </div>

      {filtered && filtered.length ? (
        <div className="card-grid">
          {filtered.map((list) => (
            <Card className="list-card" key={list.id}>
              <span className="article-index">{list.code}</span>
              <h2 className="list-card__title">{list.title}</h2>
              <p className="muted small">{list.source}</p>
              <div className="list-card__footer">
                <span className="count-badge">{list.articleCount}</span>
                <span className="muted small">статей</span>
                <Link className="link" to={'/schedules/' + list.id + '/articles'}>
                  Открыть перечень
                </Link>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            message={filtered ? 'Перечни не найдены. Измените запрос.' : 'Загружаем перечни…'}
          />
        </Card>
      )}
    </div>
  );
}
