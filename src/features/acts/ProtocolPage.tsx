import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { CheckResultsTable, CheckSummary } from '@/components/CheckResults';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';
import { checkItems, countStatuses, type CheckRowView } from '@/lib/check-rows';
import type { Article } from '@/lib/article-index';
import { exportActProtocolToPdf } from '@/lib/export-pdf';
import { exportActProtocolToXlsx } from '@/lib/export-xlsx';

export default function ActProtocolPage() {
  const { id } = useParams();
  usePageTitle('Протокол акта');

  const [rows, setRows] = useState<CheckRowView[]>([]);
  const [busy, setBusy] = useState(false);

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

  const list = useLiveQuery(async () => {
    try {
      if (!act?.listCode) return undefined;
      return await db.lists.where('code').equals(act.listCode).first();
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

  const buildRows = async () => {
    if (!items?.length) return;
    setBusy(true);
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
      new Date().getFullYear()
    );
    setRows(result);
    setBusy(false);
  };

  const counts = useMemo(() => countStatuses(rows), [rows]);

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

  return (
    <div>
      <PageHeader
        title={'Протокол акта' + (act?.number ? ' № ' + act.number : '')}
        subtitle={act?.title}
        actions={
          <>
            <button type="button" className="button button--secondary" onClick={() => void buildRows()} disabled={busy}>
              {busy ? 'Формируем…' : 'Сформировать'}
            </button>
            <button type="button" className="button button--secondary" onClick={() => void handleExportXlsx()} disabled={!rows.length}>
              XLSX
            </button>
            <button type="button" className="button button--secondary" onClick={() => void handleExportPdf()} disabled={!rows.length}>
              PDF
            </button>
            <Link className="button button--primary" to={'/acts/' + id + '/check'}>
              К проверке
            </Link>
          </>
        }
      />

      {rows.length > 0 && (
        <>
          <div className="row mb">
            <span className="muted small">Позиций: {rows.length}</span>
            <CheckSummary counts={counts} />
          </div>
          <CheckResultsTable rows={rows} showComment />
        </>
      )}

      {!rows.length && (
        <Card>
          <EmptyState message="Нажмите «Сформировать», чтобы построить протокол по позициям акта." />
        </Card>
      )}
    </div>
  );
}
