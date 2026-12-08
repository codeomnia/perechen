import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { Card, EmptyState } from '@/components/ui';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';

interface ListSummary {
  id: string;
  code: string;
  title: string;
  articleCount: number;
}

export default function DashboardPage() {
  usePageTitle('Дашборд');

  const overview = useLiveQuery(async () => {
    try {
      const [listCount, articleCount, nomenclatureCount, actCount] = await Promise.all([
        db.lists.count(),
        db.articles.count(),
        db.nomenclatures.count(),
        db.acts.count(),
      ]);
      return { listCount, articleCount, nomenclatureCount, actCount };
    } catch {
      return { listCount: 0, articleCount: 0, nomenclatureCount: 0, actCount: 0 };
    }
  }, []);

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
          articleCount: await db.articles.where('list_id').equals(record.id).count(),
        });
      }
      return summaries;
    } catch {
      return [] as ListSummary[];
    }
  }, []);

  const total = overview?.articleCount ?? 0;

  return (
    <div>
      <p className="lead muted">
        Проверка номенклатурных дел и актов об уничтожении по перечням типовых архивных документов
      </p>

      <div className="stat-grid">
        <Card className="stat-card">
          <span className="stat-card__label">Перечней</span>
          <strong className="stat-card__value">{overview?.listCount ?? '—'}</strong>
        </Card>
        <Card className="stat-card">
          <span className="stat-card__label">Статей в перечнях</span>
          <strong className="stat-card__value">{overview ? total.toLocaleString('ru-RU') : '—'}</strong>
        </Card>
        <Card className="stat-card">
          <span className="stat-card__label">Номенклатур</span>
          <strong className="stat-card__value">{overview?.nomenclatureCount ?? '—'}</strong>
        </Card>
        <Card className="stat-card">
          <span className="stat-card__label">Актов</span>
          <strong className="stat-card__value">{overview?.actCount ?? '—'}</strong>
        </Card>
      </div>

      <div className="columns">
        <Card className="panel">
          <div className="panel-heading">
            <h2>Перечни документов</h2>
            <Link className="link" to="/schedules">
              Все перечни
            </Link>
          </div>
          {lists && lists.length ? (
            <ul className="article-list">
              {lists.map((list) => (
                <li className="article-card" key={list.id}>
                  <div>
                    <span className="article-index">{list.code}</span>
                    <p className="article-title">{list.title}</p>
                  </div>
                  <span className="count-badge">{list.articleCount}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState message={lists ? 'Перечни ещё не загружены.' : 'Загружаем перечни…'} />
          )}
        </Card>

        <Card className="panel">
          <div className="panel-heading">
            <h2>Быстрые действия</h2>
          </div>
          <div className="quick-actions">
            <Link className="button button--primary" to="/nomenclature/import">
              Импорт номенклатуры
            </Link>
            <Link className="button button--secondary" to="/acts/import">
              Импорт акта
            </Link>
            <Link className="button button--secondary" to="/photo-import">
              Распознать фото
            </Link>
            <Link className="button button--secondary" to="/schedules">
              Поиск по перечню
            </Link>
          </div>
          <p className="legal-disclaimer">
            Все данные хранятся локально в браузере (IndexedDB) и не покидают устройство, пока не
            подключена синхронизация Dexie Cloud.
          </p>
        </Card>
      </div>
    </div>
  );
}
