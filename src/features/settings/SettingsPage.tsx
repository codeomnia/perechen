import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { Card, PageHeader } from '@/components/ui';
import { SyncPanel } from '@/components/ui/SyncPanel';
import { db } from '@/data/db';
import { getAppSettings, saveAppSettings } from '@/data/settings';
import { usePageTitle } from '@/lib/page-title';

export default function SettingsPage() {
  usePageTitle('Настройки');

  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system');
  const [ocrThreshold, setOcrThreshold] = useState(0.75);
  const [matchThreshold, setMatchThreshold] = useState(0.35);
  const [message, setMessage] = useState('');
  const [updateMessage, setUpdateMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getAppSettings(db).then((settings) => {
      setTheme(settings.theme);
      setOcrThreshold(settings.ocrThreshold);
      setMatchThreshold(settings.matchThreshold);
    });
  }, []);

  const counts = useLiveQuery(async () => {
    try {
      const [lists, articles, nomenclatures, acts] = await Promise.all([
        db.lists.count(),
        db.articles.count(),
        db.nomenclatures.count(),
        db.acts.count(),
      ]);
      return { lists, articles, nomenclatures, acts };
    } catch {
      return { lists: 0, articles: 0, nomenclatures: 0, acts: 0 };
    }
  }, []);

  const handleSave = async () => {
    setBusy(true);
    setMessage('');
    try {
      const current = await getAppSettings(db);
      await saveAppSettings(db, { theme, ocrThreshold, matchThreshold, sync: current.sync });
      document.documentElement.setAttribute('data-theme', theme);
      setMessage('Настройки сохранены.');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Не удалось сохранить настройки.');
    } finally {
      setBusy(false);
    }
  };

  async function handleUpdateCheck() {
    setUpdateMessage('');
    try {
      const { registerSW } = await import('virtual:pwa-register');
      await registerSW({ immediate: true })(true);
      setUpdateMessage('Обновление запрошено — страница будет перезагружена.');
    } catch {
      setUpdateMessage('Не удалось проверить обновления.');
    }
  }

  const handleClear = async () => {
    if (!window.confirm('Удалить номенклатуры, акты и результаты проверок?')) return;
    setBusy(true);
    try {
      await Promise.all([
        db.nomenclature_items.clear(),
        db.nomenclatures.clear(),
        db.act_items.clear(),
        db.acts.clear(),
        db.check_results.clear(),
        db.act_results.clear(),
      ]);
      setMessage('Пользовательские данные удалены. Перечни документов сохранены.');
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Не удалось удалить данные.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Настройки" subtitle="Пороги подбора статей, распознавание текста и хранение данных" />

      <div className="columns">
        <Card className="panel">
          <h2>Общие настройки</h2>
          <div className="stack-form">
            <label className="field">
              <span>Тема оформления</span>
              <select value={theme} onChange={(event) => setTheme(event.target.value as typeof theme)}>
                <option value="system">Как в системе</option>
                <option value="light">Светлая</option>
                <option value="dark">Тёмная</option>
              </select>
            </label>

            <label className="field">
              <span>Порог подбора статьи перечня: {matchThreshold.toFixed(2)}</span>
              <input
                type="range"
                min="0.1"
                max="0.8"
                step="0.05"
                value={matchThreshold}
                onChange={(event) => setMatchThreshold(Number(event.target.value))}
              />
              <span className="field-hint">
                Меньшее значение — строже подбор статьи по заголовку дела. Значения выше 0.5 дают слишком
                много ложных совпадений.
              </span>
            </label>

            <label className="field">
              <span>Порог распознавания текста (OCR): {ocrThreshold.toFixed(2)}</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={ocrThreshold}
                onChange={(event) => setOcrThreshold(Number(event.target.value))}
              />
              <span className="field-hint">Применяется к результатам распознавания изображений.</span>
            </label>

            <button type="button" className="button button--primary" onClick={() => void handleSave()} disabled={busy}>
              {busy ? 'Сохраняем…' : 'Сохранить настройки'}
            </button>
            {message && <p className="form-message">{message}</p>}
          </div>
        </Card>

        <Card className="panel">
          <h2>Данные</h2>
          <p className="muted small">
            Перечней: {counts?.lists ?? 0} · статей: {counts?.articles ?? 0} · номенклатур:{' '}
            {counts?.nomenclatures ?? 0} · актов: {counts?.acts ?? 0}
          </p>
          <p className="muted small">
            Перечни загружаются из приложения и обновляются автоматически. Пользовательские данные
            (номенклатуры, акты, результаты) хранятся только в этом браузере.
          </p>
          <button type="button" className="button button--secondary" onClick={() => void handleClear()} disabled={busy}>
            Очистить пользовательские данные
          </button>

          <div className="disclosure">
            <h3>Синхронизация</h3>
            <SyncPanel />
          </div>

          <div className="disclosure">
            <h3>Обновление приложения</h3>
            <p className="muted small">
              Приложение работает офлайн и кэширует сборку. После публикации новой версии нажмите
              кнопку — она загрузит свежую сборку и перезагрузит страницу.
            </p>
            <button type="button" className="button button--secondary" onClick={() => void handleUpdateCheck()}>
              Проверить обновления
            </button>
            {updateMessage && <p className="form-message">{updateMessage}</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}
