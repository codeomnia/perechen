import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Card, PageHeader } from '@/components/ui';
import { usePageTitle } from '@/lib/page-title';
import { parseRecognizedLine, recognizeImage, type OcrPosition } from '@/lib/ocr';

export default function PhotoImportPage() {
  usePageTitle('Импорт по фото');
  const navigate = useNavigate();

  const [positions, setPositions] = useState<OcrPosition[]>([]);
  const [text, setText] = useState('');
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [error, setError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    setPositions([]);
    try {
      const recognized = await recognizeImage(file, (state) => {
        setStatus(state.status);
        setProgress(Math.round(state.progress * 100));
      });
      setText(recognized);
      const parsed = recognized
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => parseRecognizedLine(line))
        .filter((position): position is OcrPosition => position !== null);
      setPositions(parsed);
      setFileKey((key) => key + 1);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Не удалось распознать изображение. Для OCR нужен доступ в интернет (загрузка языковой модели).',
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSend = () => {
    navigate('/nomenclature/import', {
      state: {
        fromOcr: true,
        rows: positions.map((position) => ({
          index: position.index,
          title: position.title,
          retention: position.retention,
          year: position.year,
        })),
      },
    });
  };

  return (
    <div>
      <PageHeader
        title="Импорт по фото и сканам"
        subtitle="Распознавание текста выполняется в браузере (Tesseract.js, русский язык)"
      />

      <div className="columns columns--wide">
        <Card className="panel">
          <h2>Изображение</h2>
          <div className="stack-form">
            <label className="field">
              <span>Файл (PNG, JPG, TIFF, WebP)</span>
              <input
                key={fileKey}
                type="file"
                accept="image/*"
                onChange={(event) => {
                  void handleFile(event.target.files?.[0]);
                }}
                disabled={busy}
              />
            </label>
          </div>

          {busy && (
            <div className="mt">
              <div className="progress">
                <div style={{ width: progress + '%' }} />
              </div>
              <p className="muted small mt">
                {status || 'Распознаём…'} — {progress}%
              </p>
            </div>
          )}

          {error && (
            <p className="form-message" role="alert">
              {error}
            </p>
          )}

          <div className="row mt">
            <button
              type="button"
              className="button button--primary"
              onClick={handleSend}
              disabled={!positions.length}
            >
              Передать на импорт
            </button>
            <span className="muted small">Распознано позиций: {positions.length}</span>
          </div>
        </Card>

        <Card className="panel">
          <div className="panel-heading">
            <h2>Результат распознавания</h2>
          </div>
          {positions.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>№</th>
                    <th>Наименование</th>
                    <th>Срок</th>
                    <th>Год</th>
                  </tr>
                </thead>
                <tbody>
                  {positions.map((position, index) => (
                    <tr key={index}>
                      <td className="nowrap">{position.index || '—'}</td>
                      <td>{position.title}</td>
                      <td>{position.retention || '—'}</td>
                      <td className="nowrap">{position.year ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-state">
              {text ? 'Распознанный текст:' : 'Выберите изображение — распознанные позиции появятся здесь.'}
            </p>
          )}
          {text && (
            <details className="disclosure">
              <summary>Показать исходный текст</summary>
              <pre className="raw-text">{text}</pre>
            </details>
          )}
        </Card>
      </div>
    </div>
  );
}
