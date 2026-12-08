import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';
import { searchArticles, type Article } from '@/lib/article-index';

export default function ScheduleArticlesPage() {
  const { listId } = useParams();
  usePageTitle('Статьи перечня');

  const [query, setQuery] = useState('');

  const list = useLiveQuery(async () => {
    try {
      if (!listId) return undefined;
      return await db.lists.get(listId);
    } catch {
      return undefined;
    }
  }, [listId]);

  const articles = useLiveQuery(async () => {
    try {
      if (!listId) return [] as Article[];
      const records = await db.articles.where('list_id').equals(listId).toArray();
      return records as Article[];
    } catch {
      return [] as Article[];
    }
  }, [listId]);

  const hits = useMemo(() => {
    if (!articles) return undefined;
    if (!query.trim()) return articles.slice(0, 200).map((article) => ({ article, score: 0 }));
    return searchArticles(query, articles, { limit: 200 });
  }, [articles, query]);

  return (
    <div>
      <PageHeader
        title={list?.title ?? 'Статьи перечня'}
        subtitle={
          list
            ? list.source + ' · статей: ' + (articles?.length ?? 0)
            : 'Нечёткий поиск по заголовкам статей перечня (Fuse.js)'
        }
        actions={
          <Link className="button button--secondary" to="/schedules">
            К перечням
          </Link>
        }
      />

      <div className="toolbar">
        <input
          type="search"
          className="field-input field-input--wide"
          placeholder="Поиск по названию документа, номеру статьи или разделу"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Поиск по статьям перечня"
        />
        {hits && <span className="muted small">Найдено: {hits.length}</span>}
      </div>

      {hits && hits.length ? (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>№ статьи</th>
                <th>Наименование документа</th>
                <th>Срок хранения</th>
                <th>Раздел</th>
                <th>Примечание</th>
              </tr>
            </thead>
            <tbody>
              {hits.map(({ article }) => (
                <tr key={article.id ?? article.index}>
                  <td className="nowrap">{article.index}</td>
                  <td>{article.title}</td>
                  <td>{article.retentionPeriod || '—'}</td>
                  <td>{(article.section ?? []).join(' / ')}</td>
                  <td>{article.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Card>
          <EmptyState message={hits ? 'Статьи не найдены. Измените запрос.' : 'Загружаем перечень…'} />
        </Card>
      )}
    </div>
  );
}
