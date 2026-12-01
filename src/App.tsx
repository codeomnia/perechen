import { useEffect, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type AppSettings, type ArticleRecord, type ListRecord } from './data/db';
import { seedLists } from './data/seed';
import { defaultAppSettings, saveAppSettings } from './data/settings';
import { saveSyncConfiguration } from './data/sync';
import { Button } from './components/ui/Button';
import { SyncPanel } from './components/ui/SyncPanel';
import { SyncStatus } from './components/ui/SyncStatus';
import { TextField } from './components/ui/TextField';
import './styles/tokens.css';
import './styles/app.css';

const APP_NAME = 'Проверка номенклатуры';
const GENERAL_LIST_ISSUE_URL = 'https://github.com/codeomnia/perechen/issues/2';

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось сохранить данные.';
}

function BrandLogo({ size }: { size: 'large' | 'compact' }) {
  return (
    <img
      className={`brand-logo brand-logo--${size}`}
      src="/logo.png"
      alt={APP_NAME}
    />
  );
}

function FutureListLink() {
  return (
    <a className="list-choice list-choice--future" href={GENERAL_LIST_ISSUE_URL}>
      <span>Общий перечень 2002 — в подготовке</span>
      <span className="list-choice__meta">Подробнее о подготовке</span>
    </a>
  );
}

function ListChoices({
  lists,
  articleCounts,
  selectedListId,
  onSelect,
}: {
  lists: ListRecord[];
  articleCounts: Map<string, number>;
  selectedListId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <nav className="list-choices" aria-label="Перечни документов">
      {lists.map((list) => (
        <button
          className={`list-choice${list.id === selectedListId ? ' list-choice--active' : ''}`}
          key={list.id}
          type="button"
          aria-current={list.id === selectedListId ? 'page' : undefined}
          onClick={() => list.id && onSelect(list.id)}
        >
          <span>{list.title}</span>
          <span className="list-choice__meta">
            {articleCounts.get(list.id ?? '') ?? 0} статей
          </span>
        </button>
      ))}
      <FutureListLink />
    </nav>
  );
}

export default function App() {
  const lists = useLiveQuery(() => db.lists.orderBy('title').toArray(), []) ?? [];
  const settingsFromDatabase = useLiveQuery(() => db.app_settings.get('app'), []);
  const listIdsKey = lists.map((list) => list.id ?? '').join(',');
  const articleCountEntries = useLiveQuery(
    () => Promise.all(lists.map(async (list) => [
      list.id ?? '',
      await db.articles.where('list_id').equals(list.id ?? '').count(),
    ] as const)),
    [listIdsKey],
  ) ?? [];
  const articleCounts = new Map(articleCountEntries);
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
  const [seedReady, setSeedReady] = useState(false);

  const selectedList = lists.find((list) => list.id === selectedListId);
  const articlesFromDatabase = useLiveQuery(
    () => selectedListId
      ? db.articles.where('list_id').equals(selectedListId).sortBy('index')
      : Promise.resolve([] as ArticleRecord[]),
    [selectedListId],
  );
  const articles = articlesFromDatabase ?? [];

  useEffect(() => {
    let active = true;
    seedLists()
      .catch((seedError: unknown) => {
        if (active) setError(errorText(seedError));
      })
      .finally(() => {
        if (active) setSeedReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (settingsFromDatabase) setSettings(settingsFromDatabase);
  }, [settingsFromDatabase]);

  useEffect(() => {
    document.title = APP_NAME;
  }, []);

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

  const settingsPanel = (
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
  );

  return (
    <main className={`app-shell${selectedList ? ' app-shell--selected' : ''}`}>
      {selectedList ? (
        <header className="app-header">
          <div className="brand-lockup">
            <BrandLogo size="compact" />
            <h1>{APP_NAME}</h1>
          </div>
          <SyncStatus />
        </header>
      ) : (
        <section className="landing" aria-labelledby="landing-title">
          <div className="landing__brand">
            <BrandLogo size="large" />
            <p className="eyebrow">Работа с архивными документами</p>
            <h1 id="landing-title">{APP_NAME}</h1>
            <p className="landing__prompt">Выберите перечень</p>
          </div>
          <svg className="landing__wave" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 70L60 79C120 88 240 106 360 102C480 98 600 72 720 63C840 54 960 62 1080 70C1200 78 1320 86 1380 90L1440 94V150H0Z" />
          </svg>
          <div className="landing__content">
            {lists.length > 0 ? (
              <ListChoices
                lists={lists}
                articleCounts={articleCounts}
                selectedListId=""
                onSelect={setSelectedListId}
              />
            ) : (
              <p className="empty-state" role="status">
                {seedReady ? 'Перечни пока недоступны.' : 'Загружаем перечни…'}
              </p>
            )}
            <details className="disclosure landing__add-list">
              <summary>Добавить перечень</summary>
              <form className="stack-form" onSubmit={addList}>
                <TextField label="Название" name="list-title" value={listTitle} onChange={(event) => setListTitle(event.target.value)} required />
                <TextField label="Код" name="list-code" value={listCode} onChange={(event) => setListCode(event.target.value)} required />
                <Button type="submit">Добавить перечень</Button>
              </form>
            </details>
          </div>
        </section>
      )}

      {selectedList ? (
        <>
          <div className="content-grid">
            <aside className="panel list-panel" aria-labelledby="lists-heading">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">Локальная библиотека</p>
                  <h2 id="lists-heading">Перечни</h2>
                </div>
                <span className="count-badge">{lists.length}</span>
              </div>
              <ListChoices
                lists={lists}
                articleCounts={articleCounts}
                selectedListId={selectedListId}
                onSelect={setSelectedListId}
              />
              {selectedList.sourceStatus === 'confirmation_required' && (
                <p className="source-warning" role="note">
                  Источник: {selectedList.source}. Название и полный текст требуют подтверждения.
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
            </aside>

            <section className="panel articles-panel" aria-labelledby="articles-heading">
              <button className="mobile-back" type="button" onClick={() => setSelectedListId('')}>
                ← К перечням
              </button>
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">{selectedList.title}</p>
                  <h2 id="articles-heading">Статьи</h2>
                </div>
                <span className="count-badge">{articles.length}</span>
              </div>
              {articlesFromDatabase === undefined ? (
                <p className="empty-state" role="status">Загружаем статьи…</p>
              ) : articles.length > 0 ? (
                <ul className="article-list">
                  {articles.map((article) => {
                    const isMvdContinuation = selectedList.code === 'pmr-mvd-2015' && article.index === '361';
                    return (
                      <li className="article-card" key={article.id}>
                        <div className="article-card__content">
                          <div className="article-card__meta">
                            <span className="article-index">{article.index}</span>
                            {article.needsReview && (
                              <span className="review-warning" role="note">Требует проверки исходного текста</span>
                            )}
                          </div>
                          {isMvdContinuation && (
                            <p className="article-subtitle article-subtitle--continuation">Продолжение статьи 361</p>
                          )}
                          <h3>{article.title}</h3>
                          <p className={`retention-period${article.retentionPeriod ? '' : ' retention-period--unknown'}`}>
                            <span>Срок хранения</span>
                            <strong>{article.retentionPeriod || 'Не указан'}</strong>
                          </p>
                          {article.notes && <p className="article-notes">{article.notes}</p>}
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
                    );
                  })}
                </ul>
              ) : (
                <p className="empty-state">В этом перечне пока нет загруженных статей.</p>
              )}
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
            </section>
          </div>
          {settingsPanel}
        </>
      ) : (
        settingsPanel
      )}

      {(notice || error) && (
        <div className={`feedback${error ? ' feedback--error' : ''}`} role={error ? 'alert' : 'status'}>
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
