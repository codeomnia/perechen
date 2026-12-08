import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import {
  CheckBanner,
  CheckResultsTable,
  CheckSummary,
  PositionDetails,
  StatusFilters,
  type CheckRowView,
} from '@/components/CheckResults';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';
import { checkPosition, type CheckStatus } from '@/lib/check-engine';
import { exportNomenclatureCheckToXlsx } from '@/lib/export-xlsx';
import type { Article } from '@/lib/article-index';

export default function NomenclatureCheckPage() {
  const { id } = useParams();
  usePageTitle('Проверка номенклатуры');

  const [results, setResults] = useState<CheckRowView[]>([]);
  const [filter, setFilter] = useState<CheckStatus | 'all'>('all');
  const [selectedKey, setSelectedKey] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  const nomenclature = useLiveQuery(async () => {
    try {
      if (!id) return undefined;
      return await db.nomenclatures.get(id);
    } catch {
      return undefined;
    }
  }, [id]);

  const items = useLiveQuery(async () => {
    try {
      if (!id) return [];
      return await db.nomenclature_items.where('nomenclature_id').equals(id).toArray();
    } catch {
      return [];
    }
  }, [id]);

  const list = useLiveQuery(async () => {
    try {
      if (!nomenclature?.listCode) return undefined;
      return await db.lists.where('code').equals(nomenclature.listCode).first();
    } catch {
      return undefined;
    }
  }, [nomenclature?.listCode]);

  const articles = useLiveQuery(async () => {
    try {
      if (!list?.id) return [] as Article[];
      return (await db.articles.where('list_id').equals(list.id).toArray()) as Article[];
    } catch {
      return [] as Article[];
    }
  }, [list?.id]);

  const counts = useMemo(() => {
    const result: Record<string, number> = {};
    for (const row of results) result[row.status] = (result[row.status] ?? 0) + 1;
    return result;
  }, [results]);

  const visibleRows = useMemo(
    () => (filter === 'all' ? results : results.filter((row) => row.status === filter)),
    [results, filter]
  );

  const selected = results.find((row) => row.key === selectedKey);

  const runCheck = async () => {
    if (!items?.length) return;
    setBusy(true);
    const actYear = new Date().getFullYear();
    const rows: CheckRowView[] = [];

    for (const item of items) {
      const result = checkPosition(
        {
          index: item.index,
          title: item.title,
          retention: item.retention,
          year: item.year,
          articleIndex: item.articleIndex,
          quantity: item.quantity,
          notes: item.notes,
        },
        articles ?? [],
        { actYear }
      );

      rows.push({
        key: item.id ?? item.index + item.title,
        index: item.index,
        title: item.title,
        retention: item.retention ?? '',
        articleIndex: result.article?.index ?? '',
        articleTitle: result.article?.title ?? '',
        status: result.status,
        comment: result.comment,
        storeUntil: result.storeUntil,
        year: item.year,
        quantity: item.quantity,
        candidates: result.candidates,
      });
    }

    setResults(rows);
    setSelectedKey(rows[0]?.key);
    setBusy(false);

    try {
      await db.check_results.add({
        nomenclature_id: id ?? '',
        timestamp: Date.now(),
        snapshot: { title: nomenclature?.title, listCode: nomenclature?.listCode },
        results: rows.map((row) => ({
          index: row.index,
          title: row.title,
          retention: row.retention,
          articleIndex: row.articleIndex,
          status: row.status,
          comment: row.comment,
          storeUntil: row.storeUntil,
        })),
      });
    } catch {
      /* результаты остаются в памяти */
    }
  };

  const handleExport = async () => {
    await exportNomenclatureCheckToXlsx(
      results.map((row) => ({
        index: row.index,
        title: row.title,
        retention: row.retention,
        articleIndex: row.articleIndex,
        articleTitle: row.articleTitle,
        status: row.status,
        comment: row.comment,
        storeUntil: row.storeUntil,
      })),
      'проверка-номенклатуры.xlsx'
    );
  };

  return (
    <div>
      <PageHeader
        title={nomenclature?.title ?? 'Проверка номенклатуры'}
        subtitle={
          list
            ? list.title + ' · позиций: ' + (items?.length ?? 0)
            : 'Выберите перечень при импорте номенклатуры'
        }
        actions={
          <>
            <button type="button" className="button button--primary" onClick={() => void runCheck()} disabled={busy}>
              {busy ? 'Проверяем…' : 'Проверить все'}
            </button>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => void handleExport()}
              disabled={!results.length}
            >
              Выгрузить XLSX
            </button>
          </>
        }
      />

      {results.length > 0 && (
        <>
          <CheckBanner variant="error">
            {counts.forbidden
              ? 'Найдены позиции, уничтожение которых недопустимо. Такие позиции должны быть исключены из акта.'
              : 'Запрещённых позиций не найдено.'}
          </CheckBanner>
          <div className="row mt mb">
            <span className="muted small">Проверено: {results.length}</span>
            <CheckSummary counts={counts} />
          </div>
          <StatusFilters active={filter} onChange={setFilter} counts={counts} />
        </>
      )}

      <div className="columns columns--wide">
        <div>
          {results.length ? (
            <CheckResultsTable
              rows={visibleRows}
              selectedKey={selectedKey}
              onSelect={(row) => setSelectedKey(row.key)}
            />
          ) : (
            <Card>
              <EmptyState
                message={
                  items === undefined
                    ? 'Загружаем номенклатуру…'
                    : items.length
                      ? 'Нажмите «Проверить все», чтобы сопоставить позиции со статьями перечня.'
                      : 'В номенклатуре нет позиций.'
                }
              />
            </Card>
          )}
        </div>
        <PositionDetails row={selected} listTitle={list?.title} />
      </div>

      <p className="legal-disclaimer">
        <Link to="/nomenclature">К списку номенклатур</Link>
      </p>
    </div>
  );
}
