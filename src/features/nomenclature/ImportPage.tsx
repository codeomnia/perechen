import { useLiveQuery } from 'dexie-react-hooks';
import { useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Card, PageHeader } from '@/components/ui';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';
import { parseImportFile, type ParsedCase } from '@/lib/import-table';

interface OcrRow {
  index?: string;
  title?: string;
  retention?: string;
  year?: number;
}

export default function NomenclatureImportPage() {
  usePageTitle('Импорт номенклатуры');
  const navigate = useNavigate();
  const location = useLocation();

  const [rows, setRows] = useState<ParsedCase[]>([]);
  const [title, setTitle] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [listId, setListId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [fileKey, setFileKey] = useState(0);

  const lists = useLiveQuery(async () => {
    try {
      return await db.lists.orderBy('title').toArray();
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    if (listId || !lists || !lists.length) return;
    const preferred =
      lists.find((list) => list.code === 'pmr-general-2021') ??
      lists.find((list) => list.code === 'pmr-general-2020') ??
      lists[0];
    if (preferred?.id) setListId(preferred.id);
  }, [lists, listId]);

  const ocrRows = (location.state as { fromOcr?: boolean; rows?: OcrRow[] } | null)?.rows;

  useEffect(() => {
    if (!ocrRows || !ocrRows.length) return;
    setRows(
      ocrRows.map((row) => ({
        code: row.index ?? '',
        title: row.title ?? '',
        retention: row.retention ?? '',
        note: '',
        articleIndex: '',
        year: row.year,
      }))
    );
    setTitle('Номенклатура (распознано из фото)');
  }, [ocrRows]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const parsed = await parseImportFile(file);
      if (!parsed.length) throw new Error('В файле не найдено ни одной позиции.');
      setRows(parsed);
      setFileKey((key) => key + 1);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось прочитать файл.');
    } finally {
      setBusy(false);
    }
  };

  const selectedList = useMemo(
    () => lists?.find((list) => list.id === listId),
    [lists, listId]
  );

  const handleSave = async () => {
    if (!rows.length) {
      setError('Нет позиций для сохранения.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const now = Date.now();
      const nomenclatureId = await db.nomenclatures.add({
        title: title || 'Номенклатура',
        createdAt: now,
        updatedAt: now,
        listCode: selectedList?.code,
        year: Number(year) || undefined,
      });

      await db.nomenclature_items.bulkAdd(
        rows.map((row) => ({
          nomenclature_id: nomenclatureId,
          index: row.code,
          title: row.title,
          notes: row.note,
          retention: row.retention,
          year: row.year,
          articleIndex: row.articleIndex,
          quantity: row.quantity,
        }))
      );

      navigate('/nomenclature/' + nomenclatureId + '/check');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось сохранить номенклатуру.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Импорт номенклатуры"
        subtitle="Загрузите номенклатуру дел из Excel или CSV — приложение определит колонки автоматически"
      />

      <div className="columns columns--wide">
        <Card className="panel">
          <h2>Источник данных</h2>
          <div className="stack-form">
            <label className="field">
              <span>Файл номенклатуры (.xlsx, .csv)</span>
              <input
                key={fileKey}
                type="file"
                accept=".xlsx,.xls,.csv,.pdf,.doc,.docx"
                onChange={(event) => {
                  void handleFile(event.target.files?.[0]);
                }}
                disabled={busy}
              />
            </label>

            <label className="field">
              <span>Название номенклатуры</span>
              <input
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Номенклатура дел за 2026 год"
              />
            </label>

            <label className="field">
              <span>Год</span>
              <input
                type="number"
                value={year}
                onChange={(event) => setYear(event.target.value)}
                min="1900"
                max="2100"
              />
            </label>

            <label className="field">
              <span>Перечень для проверки</span>
              <select value={listId} onChange={(event) => setListId(event.target.value)}>
                <option value="">— не выбран —</option>
                {lists?.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && (
            <p className="form-message" role="alert">
              {error}
            </p>
          )}

          <div className="row mt">
            <button
              type="button"
              className="button button--primary"
              onClick={() => void handleSave()}
              disabled={busy || !rows.length}
            >
              {busy ? 'Сохраняем…' : 'Сохранить и проверить'}
            </button>
            <span className="muted small">Позиций: {rows.length}</span>
          </div>
        </Card>

        <Card className="panel">
          <div className="panel-heading">
            <h2>Предпросмотр</h2>
          </div>
          {rows.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>№</th>
                    <th>Наименование дела</th>
                    <th>Срок</th>
                    <th>Статья</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 50).map((row, index) => (
                    <tr key={index}>
                      <td className="nowrap">{row.code}</td>
                      <td>{row.title}</td>
                      <td>{row.retention || '—'}</td>
                      <td className="nowrap">{row.articleIndex || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 50 && <p className="muted small">Показаны первые 50 из {rows.length} позиций.</p>}
            </div>
          ) : (
            <p className="empty-state">Выберите файл — позиции появятся здесь для проверки перед сохранением.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
