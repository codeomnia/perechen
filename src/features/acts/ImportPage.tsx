import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { Card, PageHeader } from '@/components/ui';
import { db } from '@/data/db';
import { usePageTitle } from '@/lib/page-title';
import { parseImportFile, type ParsedCase } from '@/lib/import-table';

export default function ActImportPage() {
  usePageTitle('Импорт акта');
  const navigate = useNavigate();

  const [rows, setRows] = useState<ParsedCase[]>([]);
  const [title, setTitle] = useState('Акт об уничтожении');
  const [number, setNumber] = useState('');
  const [date, setDate] = useState('');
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

  const selectedList = useMemo(() => lists?.find((list) => list.id === listId), [lists, listId]);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const parsed = await parseImportFile(file);
      if (!parsed.length) throw new Error('В файле не найдено ни одной позиции.');
      setRows(parsed);
      setFileKey((key) => key + 1);
      if (!number) setTitle('Акт об уничтожении · ' + file.name.replace(/\.[^.]+$/, ''));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось прочитать файл.');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    if (!rows.length) {
      setError('Нет позиций для сохранения.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const now = Date.now();
      const actId = await db.acts.add({
        title: title || 'Акт об уничтожении',
        createdAt: now,
        updatedAt: now,
        number: number || undefined,
        date: date || undefined,
        listCode: selectedList?.code,
      });

      await db.act_items.bulkAdd(
        rows.map((row) => ({
          act_id: actId,
          index: row.code,
          title: row.title,
          notes: row.note,
          retention: row.retention,
          year: row.year,
          articleIndex: row.articleIndex,
          quantity: row.quantity,
        }))
      );

      navigate('/acts/' + actId + '/check');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Не удалось сохранить акт.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Импорт акта"
        subtitle="Загрузите позиции акта об уничтожении — приложение сопоставит их со статьями перечня"
      />

      <div className="columns columns--wide">
        <Card className="panel">
          <h2>Данные акта</h2>
          <div className="stack-form">
            <label className="field">
              <span>Файл с позициями акта (.xlsx, .csv, .pdf, .doc, .docx)</span>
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
              <span>Название</span>
              <input type="text" value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
            <label className="field">
              <span>Номер акта</span>
              <input type="text" value={number} onChange={(event) => setNumber(event.target.value)} placeholder="15" />
            </label>
            <label className="field">
              <span>Дата акта</span>
              <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
            <label className="field">
              <span>Перечень</span>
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
                    <th>Позиция</th>
                    <th>Срок</th>
                    <th>Год</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 50).map((row, index) => (
                    <tr key={index}>
                      <td className="nowrap">{row.code}</td>
                      <td>{row.title}</td>
                      <td>{row.retention || '—'}</td>
                      <td className="nowrap">{row.year ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 50 && <p className="muted small">Показаны первые 50 из {rows.length} позиций.</p>}
            </div>
          ) : (
            <p className="empty-state">Выберите файл — позиции акта появятся здесь.</p>
          )}
        </Card>
      </div>
    </div>
  );
}
