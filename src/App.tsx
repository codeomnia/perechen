import { useEffect, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type AppSettings, type ArticleRecord } from './data/db';
import { seedLists } from './data/seed';
import { defaultAppSettings, saveAppSettings } from './data/settings';
import { saveSyncConfiguration } from './data/sync';
import { Button } from './components/ui/Button';
import { SyncPanel } from './components/ui/SyncPanel';
import { SyncStatus } from './components/ui/SyncStatus';
import { TextField } from './components/ui/TextField';
import './styles/tokens.css';
import './styles/app.css';

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось сохранить данные.';
}

export default function App() {
  const lists = useLiveQuery(() => db.lists.orderBy('title').toArray(), []) ?? [];
  const settingsFromDatabase = useLiveQuery(() => db.app_settings.get('app'), []);
  const [settings, setSettings] = useState<AppSettings>(defaultAppSettings);
  const [selectedListId, setSelectedListId] = useState('');
  const [listTitle, setListTitle] = useState('');
  const [listCode, setListCode] = useState('');
  const [articleIndex, setArticleIndex] = useState('');
  const [articleTitle, setArticleTitle] = useState('');
  const [articleNotes, setArticleNotes] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [reloadNeeded, setReloadNeeded] = useState(false);

  const articles = useLiveQuery(
    () => selectedListId
      ? db.articles.where('list_id').equals(selectedListId).sortBy('index')
      : Promise.resolve([] as ArticleRecord[]),
    [selectedListId],
  ) ?? [];

  useEffect(() => {
    let active = true;
    seedLists().catch((seedError: unknown) => {
      if (active) setError(errorText(seedError));
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (settingsFromDatabase) setSettings(settingsFromDatabase);
  }, [settingsFromDatabase]);

  useEffect(() => {
    if (!selectedListId && lists[0]?.id) setSelectedListId(lists[0].id);
  }, [lists, selectedListId]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  async function addList(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      const id = await db.lists.add({
        code: listCode.trim(),
        title: listTitle.trim(),
        source: 'Добавлено пользователем',
        sourceStatus: 'confirmed',
      });
      setSelectedListId(id);
      setListTitle('');
      setListCode('');
      setNotice('Перечень добавлен.');
    } catch (saveError) {
      setError(errorText(saveError));
    }
  }

  async function addArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedListId) return;
    setError('');
    setNotice('');
    try {
      await db.articles.add({
        list_id: selectedListId,
        index: articleIndex.trim(),
        title: articleTitle.trim(),
        notes: articleNotes.trim(),
      });
      setArticleIndex('');
      setArticleTitle('');
      setArticleNotes('');
      setNotice('Статья добавлена.');
    } catch (saveError) {
      setError(errorText(saveError));
    }
  }

  async function deleteArticle(id: string) {
    setError('');
    setNotice('');
    try {
      await db.articles.delete(id);
      setNotice('Статья удалена.');
    } catch (saveError) {
      setError(errorText(saveError));
    }
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      await saveAppSettings(db, settings);
      if (settings.sync.databaseUrl || settings.sync.inviteUrl) {
        await saveSyncConfiguration(settings.sync);
        setReloadNeeded(true);
        setNotice('Настройки синхронизации сохранены. Перезагрузите страницу, чтобы применить адрес Dexie Cloud.');
      } else {
        setReloadNeeded(false);
        setNotice('Настройки сохранены.');
      }
    } catch (saveError) {
      setError(errorText(saveError));
    }
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Работа с архивными документами</p>
          <h1>Перечень</h1>
        </div>
        <SyncStatus />
      </header>

      <div className="content-grid">
        <section className="panel list-panel" aria-labelledby="lists-heading">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Локальная библиотека</p>
              <h2 id="lists-heading">Перечни</h2>
            </div>
            <span className="count-badge">{lists.length}</span>
          </div>

          {lists.length > 0 ? (
            <label className="field">
              <span>Выберите перечень</span>
              <select value={selectedListId} onChange={(event) => setSelectedListId(event.target.value)}>
                {lists.map((list) => (
                  <option key={list.id} value={list.id}>{list.title}</option>
                ))}
              </select>
            </label>
          ) : (
            <p className="empty-state">Добавьте перечень, чтобы начать работу.</p>
          )}

          {lists.find((list) => list.id === selectedListId)?.sourceStatus === 'confirmation_required' && (
            <p className="source-warning" role="note">
              Источник: {lists.find((list) => list.id === selectedListId)?.source}. Название и полный текст требуют подтверждения.
            </p>
          )}

          <details className="disclosure">
            <summary>Добавить перечень</summary>
            <form className="stack-form" onSubmit={addList}>
              <TextField label="Название" name="list-title" value={listTitle} onChange={(event) => setListTitle(event.target.value)} required />
              <TextField label="Код" name="list-code" value={listCode} onChange={(event) => setListCode(event.target.value)} required />
              <Button type="submit">Добавить перечень</Button>
            </form>
          </details>
        </section>

        <section className="panel articles-panel" aria-labelledby="articles-heading">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Карточки документов</p>
              <h2 id="articles-heading">Статьи</h2>
            </div>
            <span className="count-badge">{articles.length}</span>
          </div>
          {articles.length > 0 ? (
            <ul className="article-list">
              {articles.map((article) => (
                <li className="article-card" key={article.id}>
                  <div>
                    <span className="article-index">{article.index}</span>
                    <h3>{article.title}</h3>
                    {article.notes && <p>{article.notes}</p>}
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    aria-label={`Удалить статью ${article.index}`}
                    disabled={!article.id}
                    onClick={() => {
                      if (article.id) void deleteArticle(article.id);
                    }}
                  >
                    Удалить
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="empty-state">В этом перечне пока нет загруженных статей.</p>
          )}

          {selectedListId && (
            <details className="disclosure">
              <summary>Добавить статью</summary>
              <form className="stack-form" onSubmit={addArticle}>
                <TextField label="Индекс" name="article-index" value={articleIndex} onChange={(event) => setArticleIndex(event.target.value)} required />
                <TextField label="Заголовок" name="article-title" value={articleTitle} onChange={(event) => setArticleTitle(event.target.value)} required />
                <label className="field" htmlFor="article-notes">
                  <span>Примечания</span>
                  <textarea id="article-notes" name="article-notes" rows={3} value={articleNotes} onChange={(event) => setArticleNotes(event.target.value)} />
                </label>
                <Button type="submit">Добавить статью</Button>
              </form>
            </details>
          )}
        </section>
      </div>

      <details className="panel settings-panel">
        <summary className="settings-summary">
          <span>
            <span className="eyebrow">Параметры приложения</span>
            <strong>Настройки и синхронизация</strong>
          </span>
          <span aria-hidden="true">⌄</span>
        </summary>
        <div className="settings-grid">
          <form className="stack-form" onSubmit={saveSettings}>
            <label className="field" htmlFor="theme">
              <span>Тема</span>
              <select
                id="theme"
                value={settings.theme}
                onChange={(event) => setSettings({ ...settings, theme: event.target.value as AppSettings['theme'] })}
              >
                <option value="system">Как в системе</option>
                <option value="light">Светлая</option>
                <option value="dark">Тёмная</option>
              </select>
            </label>
            <TextField
              label="Порог OCR (от 0 до 1)"
              name="ocr-threshold"
              type="number"
              min="0"
              max="1"
              step="0.01"
              value={settings.ocrThreshold}
              onChange={(event) => setSettings({ ...settings, ocrThreshold: Number(event.target.value) })}
            />
            <TextField
              label="Адрес базы Dexie Cloud"
              name="database-url"
              type="url"
              placeholder="https://….dexie.cloud"
              value={settings.sync.databaseUrl}
              onChange={(event) => setSettings({
                ...settings,
                sync: { ...settings.sync, databaseUrl: event.target.value },
              })}
            />
            <TextField
              label="Ссылка приглашения"
              name="invite-url"
              type="url"
              placeholder="https://…"
              value={settings.sync.inviteUrl}
              onChange={(event) => setSettings({
                ...settings,
                sync: { ...settings.sync, inviteUrl: event.target.value },
              })}
            />
            <label className="field">
              <span>Роль</span>
              <select
                value={settings.sync.role}
                onChange={(event) => setSettings({
                  ...settings,
                  sync: { ...settings.sync, role: event.target.value as AppSettings['sync']['role'] },
                })}
              >
                <option value="owner">Владелец</option>
                <option value="member">Участник</option>
              </select>
            </label>
            <p className="field-hint">Роль доступа назначается Dexie Cloud при подключении; приглашения появятся ниже после входа.</p>
            <Button type="submit">Сохранить настройки</Button>
          </form>
          <div className="sync-settings">
            <h3>Состояние и доступ</h3>
            <SyncPanel />
          </div>
        </div>
      </details>

      {(notice || error) && (
        <div className={`feedback ${error ? 'feedback--error' : ''}`} role={error ? 'alert' : 'status'}>
          {error || notice}
          {reloadNeeded && !error && (
            <Button className="feedback__action" type="button" variant="secondary" onClick={() => window.location.reload()}>
              Перезагрузить
            </Button>
          )}
        </div>
      )}
      <footer className="legal-disclaimer">
        Приложение — вспомогательный инструмент. Юридическую значимость имеют официальные тексты перечней;
        разработчик не несёт ответственности за пропуски и ошибки.
      </footer>
    </main>
  );
}
