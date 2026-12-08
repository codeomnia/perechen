import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';

interface NomenclatureSummary {
  id: string;
  title: string;
  year?: number;
  listCode?: string;
  createdAt: number;
  itemCount: number;
}

export default function NomenclaturesPage() {
  usePageTitle('Номенклатура');

  const nomenclatures = useLiveQuery(async () => {
    try {
      const records = await db.nomenclatures.orderBy('createdAt').reverse().toArray();
      const summaries: NomenclatureSummary[] = [];
      for (const record of records) {
        if (!record.id) continue;
        summaries.push({
          id: record.id,
          title: record.title,
          year: record.year,
          listCode: record.listCode,
          createdAt: record.createdAt,
          itemCount: await db.nomenclature_items.where('nomenclature_id').equals(record.id).count(),
        });
      }
      return summaries;
    } catch {
      return [] as NomenclatureSummary[];
    }
  }, []);

  return (
    <div>
      <PageHeader
        title="Номенклатуры дел"
        subtitle="Загруженные номенклатуры и результаты их проверки"
        actions={
          <Link className="button button--primary" to="/nomenclature/import">
            Импорт номенклатуры
          </Link>
        }
      />

      {nomenclatures && nomenclatures.length ? (
        <div className="card-grid">
          {nomenclatures.map((nomenclature) => (
            <Card className="list-card" key={nomenclature.id}>
              <h2 className="list-card__title">{nomenclature.title}</h2>
              <p className="muted small">
                {nomenclature.year ? 'Год: ' + nomenclature.year + ' · ' : ''}
                {nomenclature.listCode ? 'перечень: ' + nomenclature.listCode : 'перечень не выбран'}
              </p>
              <div className="list-card__footer">
                <span className="count-badge">{nomenclature.itemCount}</span>
                <span className="muted small">позиций</span>
                <Link className="link" to={'/nomenclature/' + nomenclature.id + '/check'}>
                  Проверить
                </Link>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            message={nomenclatures ? 'Список номенклатур пуст. Загрузите файл Excel или CSV.' : 'Загружаем данные…'}
          />
        </Card>
      )}
    </div>
  );
}
