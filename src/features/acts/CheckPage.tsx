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
} from '@/components/CheckResults';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';
import { checkItems, countStatuses, type CheckRowView } from '@/lib/check-rows';
import type { Article } from '@/lib/article-index';
import { exportActProtocolToXlsx } from '@/lib/export-xlsx';
import { exportActProtocolToPdf } from '@/lib/export-pdf';
import type { CheckStatus } from '@/lib/check-engine';

export default function ActCheckPage() {
  const { id } = useParams();
  usePageTitle('Проверка акта');

  const [rows, setRows] = useState<CheckRowView[]>([]);
  const [filter, setFilter] = useState<CheckStatus | 'all'>('all');
  const [selectedKey, setSelectedKey] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [listId, setListId] = useState('');

  const act = useLiveQuery(async () => {
    try {
      if (!id) return undefined;
      return await db.acts.get(id);
    } catch {
      return undefined;
    }
  }, [id]);

  const items = useLiveQuery(async () => {
    try {
      if (!id) return [];
      return await db.act_items.where('act_id').equals(id).toArray();
    } catch {
      return [];
    }
  }, [id]);

  const lists = useLiveQuery(async () => {
    try {
      return await db.lists.orderBy('title').toArray();
    } catch {
      return [];
    }
  }, []);

  const list = useLiveQuery(async () => {
    try {
      const code = act?.listCode;
      if (code) {
        const found = await db.lists.where('code').equals(code).first();
        if (found) return found;
      }
      return undefined;
    } catch {
      return undefined;
    }
  }, [act?.listCode]);

  const articles = useLiveQuery(async () => {
    try {
      if (!list?.id) return [] as Article[];
      return (await db.articles.where('list_id').equals(list.id).toArray()) as Article[];
    } catch {
      return [] as Article[];
    }
  }, [list?.id]);

  const effectiveListId = listId || list?.id || '';

  const counts = useMemo(() => countStatuses(rows), [rows]);
  const visibleRows = useMemo(
    () => (filter === 'all' ? rows : rows.filter((row) => row.status === filter)),
    [rows, filter]
  );
  const selected = rows.find((row) => row.key === selectedKey);

  const runCheck = async () => {
    if (!items?.length) return;
    setBusy(true);
    const actYear = new Date().getFullYear();
    const result = checkItems(
      items.map((item) => ({
        index: item.index,
        title: item.title,
        retention: item.retention,
        year: item.year,
        articleIndex: item.articleIndex,
        quantity: item.quantity,
        notes: item.notes,
      })),
      articles ?? [],
      actYear
    );

    setRows(result);
    setSelectedKey(result[0]?.key);
    setBusy(false);

    try {
      await db.act_results.add({
        act_id: id ?? '',
        timestamp: Date.now(),
        snapshot: { title: act?.title, number: act?.number, date: act?.date, listCode: act?.listCode },
        results: result.map((row) => ({
          index: row.index,
          title: row.title,
          retention: row.retention,
          articleIndex: row.articleIndex,
          articleTitle: row.articleTitle,
          status: row.status,
          comment: row.comment,
          storeUntil: row.storeUntil,
        })),
      });
    } catch {
      /* результаты остаются в памяти */
    }
  };

  const handleExportXlsx = async () => {
    await exportActProtocolToXlsx(
      rows.map((row) => ({
        index: row.index,
        title: row.title,
        retention: row.retention,
        articleIndex: row.articleIndex,
        articleTitle: row.articleTitle,
        status: row.status,
        comment: row.comment,
        storeUntil: row.storeUntil,
      })),
      'протокол-акта.xlsx'
    );
  };

  const handleExportPdf = async () => {
    await exportActProtocolToPdf(
      rows.map((row) => ({
        index: row.index,
        title: row.title,
        retention: row.retention,
        articleIndex: row.articleIndex,
        articleTitle: row.articleTitle,
        status: row.status,
        comment: row.comment,
        storeUntil: row.storeUntil,
      })),
      'протокол-акта.pdf',
      'Протокол акта № ' + (act?.number ?? '')
    );
  };

  const forbidden = counts.forbidden ?? 0;
  const conditional = counts.conditional ?? 0;

  return (
    <div>
      <PageHeader
        title={'Проверка акта' + (act?.number ? ' № ' + act.number : '')}
        subtitle={
          [
            act?.title,
            act?.date ? 'от ' + act.date : '',
            list ? 'перечень: ' + list.title : '',
            items ? 'позиций: ' + items.length : '',
          ]
            .filter(Boolean)
            .join(' · ')
        }
        actions={
          <>
            <button
              type="button"
              className="button button--secondary"
              onClick={() => void runCheck()}
              disabled={busy || !items?.length}
            >
              {busy ? 'Проверяем…' : 'Проверить все'}
            </button>
            <Link className="button button--primary" to={'/acts/' + id + '/protocol'}>
              Протокол
            </Link>
          </>
        }
      />

      {rows.length > 0 && (
        <>
          {forbidden > 0 && (
            <CheckBanner variant="error">
              Акт содержит {forbidden} позици(и), уничтожение которых недопустимо. Такие позиции должны
              быть исключены из акта.
            </CheckBanner>
          )}
          {conditional > 0 && (
            <CheckBanner variant="warning">
              Позиций со сроком «ЭПК»: {conditional}. После истечения срока требуется экспертиза ценности с
              участием ЭПК — перед уничтожением необходима справка ЭПК.
            </CheckBanner>
          )}
          <div className="row mt mb">
            <span className="muted small">Проверено: {rows.length} из {items?.length ?? rows.length}</span>
            <CheckSummary counts={counts} />
          </div>
          <StatusFilters active={filter} onChange={setFilter} counts={counts} />
        </>
      )}

      <div className="columns columns--wide">
        <div>
          <Card className="panel panel--tight">
            <label className="field field--inline">
              <span>Перечень для проверки</span>
              <select
                value={effectiveListId}
                onChange={async (event) => {
                  const value = event.target.value;
                  setListId(value);
                  const chosen = lists?.find((entry) => entry.id === value);
                  if (id && chosen) await db.acts.update(id, { listCode: chosen.code, updatedAt: Date.now() });
                }}
              >
                <option value="">— не выбран —</option>
                {lists?.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.title}
                  </option>
                ))}
              </select>
            </label>
          </Card>

          {rows.length ? (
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
                    ? 'Загружаем позиции акта…'
                    : items.length
                      ? 'Нажмите «Проверить все», чтобы сопоставить позиции акта со статьями перечня.'
                      : 'В акте нет позиций.'
                }
              />
            </Card>
          )}

          {rows.length > 0 && (
            <div className="row mt">
              <button type="button" className="button button--secondary" onClick={() => void handleExportXlsx()}>
                Выгрузить XLSX
              </button>
              <button type="button" className="button button--secondary" onClick={() => void handleExportPdf()}>
                Выгрузить PDF
              </button>
            </div>
          )}
        </div>
        <PositionDetails row={selected} listTitle={list?.title} />
      </div>
    </div>
  );
}
