import { useEffect, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type AppSettings, type ArticleRecord, type ListRecord } from './data/db';
import { seedLists } from './data/seed';
import { defaultAppSettings, saveAppSettings } from './data/settings';
import { saveSyncConfiguration } from './data/sync';
import { Button } from './components/ui/Button';
import { SyncPanel } from './components/ui/SyncPanel';
import { TextField } from './components/ui/TextField';
import './styles/tokens.css';
import './styles/app.css';

const APP_NAME = 'Проверка номенклатуры';
const GENERAL_LIST_ISSUE_URL = 'https://github.com/codeomnia/perechen/issues/2';

export type Screen = 'dashboard' | 'lists' | 'nomenclature' | 'acts' | 'photo' | 'settings';
type ResultStatus = 'matches' | 'attention' | 'mismatch' | 'manual';
type ResultFilter = 'all' | ResultStatus;

interface DemoCase {
  id: string;
  index: string;
  title: string;
  term: string;
  articleIndex: string;
  articleTitle: string;
  articleTerm: string;
  status: ResultStatus;
}

const demoCases: DemoCase[] = [
  {
    id: 'case-01',
    index: '01-01',
    title: 'Паспорта сделок',
    term: 'Постоянно',
    articleIndex: '101',
    articleTitle: 'Паспорта сделок',
    articleTerm: 'Постоянно',
    status: 'matches',
  },
  {
    id: 'case-02',
    index: '01-02',
    title: 'Паспорта сделок за 2023 год',
    term: '5 лет',
    articleIndex: '101',
    articleTitle: 'Паспорта сделок',
    articleTerm: 'Постоянно',
    status: 'mismatch',
  },
  {
    id: 'case-03',
    index: '01-03',
    title: 'Договоры об оказании услуг',
    term: '5 лет',
    articleIndex: '64',
    articleTitle: 'Договоры, заявки, доказательные материалы, декларации',
    articleTerm: '5 лет',
    status: 'attention',
  },
  {
    id: 'case-04',
    index: '01-04',
    title: 'Должностные регламенты работников за 2023 год',
    term: 'Постоянно',
    articleIndex: '',
    articleTitle: '',
    articleTerm: '',
    status: 'manual',
  },
  {
    id: 'case-05',
    index: '01-05',
    title: 'Должностные регламенты работников за 2024 год',
    term: 'Постоянно',
    articleIndex: '',
    articleTitle: '',
    articleTerm: '',
    status: 'manual',
  },
  {
    id: 'case-06',
    index: '01-06',
    title: 'Поручения руководства организации',
    term: '5 лет',
    articleIndex: '16',
    articleTitle: 'Поручения руководителя организации',
    articleTerm: 'Постоянно',
    status: 'mismatch',
  },
  {
    id: 'case-07',
    index: '01-07',
    title: 'Годовые отчёты подразделений',
    term: 'Постоянно',
    articleIndex: '27',
    articleTitle: 'Годовые отчёты о деятельности организации',
    articleTerm: 'Постоянно',
    status: 'manual',
  },
  {
    id: 'case-08',
    index: '01-08',
    title: 'Переписка по основным вопросам деятельности',
    term: '5 лет ЭПК',
    articleIndex: '42',
    articleTitle: 'Переписка по основным вопросам деятельности',
    articleTerm: '5 лет ЭПК',
    status: 'manual',
  },
  {
    id: 'case-09',
    index: '01-09',
    title: 'Приказы по основной деятельности',
    term: 'Постоянно',
    articleIndex: '4',
    articleTitle: 'Приказы руководителя организации по основной деятельности',
    articleTerm: 'Постоянно',
    status: 'manual',
  },
  {
    id: 'case-10',
    index: '01-10',
    title: 'Личные карточки работников',
    term: '50 лет',
    articleIndex: '82',
    articleTitle: 'Личные карточки работников',
    articleTerm: '50 лет',
    status: 'manual',
  },
];

const statusInfo: Record<ResultStatus, { label: string; icon: string }> = {
  matches: { label: 'Соответствует', icon: '✅' },
  attention: { label: 'Требует внимания', icon: '⚠️' },
  mismatch: { label: 'Расхождение срока', icon: '❌' },
  manual: { label: 'Проверить вручную', icon: '❓' },
};

const navItems: { id: Screen; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Дашборд', icon: '▦' },
  { id: 'lists', label: 'Перечни', icon: '▤' },
  { id: 'nomenclature', label: 'Номенклатура', icon: '☷' },
  { id: 'acts', label: 'Акты об уничтожении', icon: '▧' },
  { id: 'photo', label: 'Импорт по фото', icon: '⌗' },
  { id: 'settings', label: 'Настройки', icon: '⚙' },
];

function errorText(error: unknown) {
  return error instanceof Error ? error.message : 'Не удалось сохранить данные.';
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
          <span className="list-choice__meta">{articleCounts.get(list.id ?? '') ?? 0} статей</span>
        </button>
      ))}
      <FutureListLink />
    </nav>
  );
}

function StatusChip({
  filter,
  selected,
  count,
  label,
  icon,
  onClick,
}: {
  filter: ResultFilter;
  selected: boolean;
  count: number;
  label: string;
  icon?: string;
  onClick: (filter: ResultFilter) => void;
}) {
  return (
    <button
      className={`status-chip${selected ? ' status-chip--selected' : ''}${filter === 'all' ? ' status-chip--all' : ` status-chip--${filter}`}`}
      type="button"
      aria-pressed={selected}
      onClick={() => onClick(filter)}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      {label} · {count}
    </button>
  );
}

function CaseStatus({ status }: { status: ResultStatus }) {
  const { label, icon } = statusInfo[status];
  return (
    <span className={`result-status result-status--${status}`}>
      <span aria-hidden="true">{icon}</span>
      {label}
    </span>
  );
}

function DemoCheckScreen({
  activeTab,
  setActiveTab,
  filter,
  setFilter,
  selectedCase,
  setSelectedCase,
  notice,
  onCheckAll,
}: {
  activeTab: 'cases' | 'protocol';
  setActiveTab: (tab: 'cases' | 'protocol') => void;
  filter: ResultFilter;
  setFilter: (filter: ResultFilter) => void;
  selectedCase: DemoCase | undefined;
  setSelectedCase: (item: DemoCase | undefined) => void;
  notice: string;
  onCheckAll: () => void;
}) {
  const counts = demoCases.reduce<Record<ResultStatus, number>>((acc, item) => {
    acc[item.status] += 1;
    return acc;
  }, { matches: 0, attention: 0, mismatch: 0, manual: 0 });
  const checkedCount = demoCases.length - counts.manual;
  const visibleCases = filter === 'all' ? demoCases : demoCases.filter((item) => item.status === filter);
  const linkedCases = visibleCases.filter((item) => item.articleIndex);

  return (
    <section className="check-page" aria-labelledby="check-title">
      <div className="check-heading">
        <div>
          <p className="demo-label">Демонстрационные данные · не сохранены</p>
          <h1 id="check-title">Проверка: Тест 2024</h1>
          <p className="check-subtitle">Перечень: Типовой перечень управленческих документов — редакция 2021</p>
          <span className="source-tag">срок по: Типовой перечень управленческих документов, 2021</span>
        </div>
        <Button type="button" variant="secondary" onClick={onCheckAll}>
          <span aria-hidden="true">⟳</span> Проверить все
        </Button>
      </div>

      {notice && <p className="notice-banner" role="status">{notice}</p>}

      <section className="progress-card" aria-label="Ход проверки">
        <div className="progress-card__labels">
          <strong>Проверено {checkedCount} из {demoCases.length}</strong>
          <span>Соответствует: {Math.round((counts.matches / demoCases.length) * 100)}%</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-label="Проверено дел"
          aria-valuemin={0}
          aria-valuemax={demoCases.length}
          aria-valuenow={checkedCount}
        >
          <span style={{ width: `${(checkedCount / demoCases.length) * 100}%` }} />
        </div>
      </section>

      <div className="check-tabs" role="tablist" aria-label="Результаты проверки">
        <button
          id="cases-tab"
          role="tab"
          aria-selected={activeTab === 'cases'}
          aria-controls="check-results"
          type="button"
          onClick={() => setActiveTab('cases')}
        >
          Дела
        </button>
        <button
          id="protocol-tab"
          role="tab"
          aria-selected={activeTab === 'protocol'}
          aria-controls="check-results"
          type="button"
          onClick={() => setActiveTab('protocol')}
        >
          Протокол
        </button>
      </div>

      <div className={`results-layout${selectedCase ? ' results-layout--selected' : ''}`}>
        <section className="results-table-wrap" id="check-results" role="tabpanel" aria-labelledby={`${activeTab}-tab`}>
          <div className="status-filters" aria-label="Фильтр по статусу">
            <StatusChip filter="all" selected={filter === 'all'} count={demoCases.length} label={activeTab === 'cases' ? 'Все' : 'Всего дел'} onClick={setFilter} />
            <StatusChip filter="matches" selected={filter === 'matches'} count={counts.matches} label="Соответствует" icon="✅" onClick={setFilter} />
            <StatusChip filter="attention" selected={filter === 'attention'} count={counts.attention} label="Требует внимания" icon="⚠️" onClick={setFilter} />
            <StatusChip filter="mismatch" selected={filter === 'mismatch'} count={counts.mismatch} label="Расхождение срока" icon="❌" onClick={setFilter} />
            <StatusChip filter="manual" selected={filter === 'manual'} count={counts.manual} label="Проверить вручную" icon="❓" onClick={setFilter} />
          </div>

          {activeTab === 'cases' ? (
            <div className="table-scroll">
              <table className="case-table">
                <thead>
                  <tr>
                    <th scope="col">Индекс</th>
                    <th scope="col">Заголовок дела</th>
                    <th scope="col">Срок в деле</th>
                    <th scope="col">Статья</th>
                    <th scope="col">Статус</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleCases.map((item) => (
                    <tr
                      className={selectedCase?.id === item.id ? 'case-row case-row--selected' : 'case-row'}
                      key={item.id}
                    >
                      <td data-label="Индекс">
                        <button className="case-row__select" type="button" onClick={() => setSelectedCase(item)}>
                          {item.index}
                        </button>
                      </td>
                      <td data-label="Заголовок дела">{item.title}</td>
                      <td data-label="Срок в деле">{item.term}</td>
                      <td data-label="Статья">{item.articleIndex || '—'}</td>
                      <td data-label="Статус">
                        <CaseStatus status={item.status} />
                        {item.articleIndex && <span className="source-tag source-tag--row">срок по: Типовой перечень</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="protocol-list">
              {linkedCases.map((item) => (
                <button
                  className="protocol-row"
                  type="button"
                  key={item.id}
                  onClick={() => setSelectedCase(item)}
                >
                  <span className="protocol-row__case"><strong>{item.index}</strong>{item.title}</span>
                  <span className="protocol-row__article"><strong>{item.articleIndex}</strong>{item.articleTitle}</span>
                  <CaseStatus status={item.status} />
                </button>
              ))}
              {linkedCases.length === 0 && <p className="empty-state">Для выбранного фильтра нет сопоставленных статей.</p>}
            </div>
          )}
        </section>

        <aside className="case-insight" aria-label="Сведения о выбранном деле">
          {selectedCase ? (
            <>
              <div className="case-insight__heading">
                <div>
                  <span className="eyebrow">Дело {selectedCase.index}</span>
                  <h2>{selectedCase.title}</h2>
                </div>
                <button className="icon-button" type="button" aria-label="Закрыть сведения" onClick={() => setSelectedCase(undefined)}>×</button>
              </div>
              <CaseStatus status={selectedCase.status} />
              <div className="comparison-card">
                <span>Срок в деле</span>
                <strong>{selectedCase.term}</strong>
                <span>Срок по перечню</span>
                <strong>{selectedCase.articleTerm || 'Не определён'}</strong>
                <span>Статья перечня</span>
                <strong>{selectedCase.articleIndex || 'Требуется подбор'}</strong>
              </div>
              <p className="case-insight__article">{selectedCase.articleTitle || 'Подходящая статья не выбрана.'}</p>
              <p className="insight-disclaimer">Рекомендация требует проверки специалистом и не заменяет экспертизу ценности документов.</p>
            </>
          ) : (
            <div className="case-insight__empty">
              <strong>Выберите дело</strong>
              <p>Слева — таблица дел. Справа появятся кандидаты статей и сравнение сроков.</p>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}

export default function App({ initialScreen = 'nomenclature' }: { initialScreen?: Screen } = {}) {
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
  const nomenclatureCount = useLiveQuery(() => db.nomenclatures.count(), []) ?? 0;
  const actCount = useLiveQuery(() => db.acts.count(), []) ?? 0;
  const checkCount = useLiveQuery(() => db.check_results.count(), []) ?? 0;
  const actsFromDatabase = useLiveQuery(
    () => db.acts.toArray().then((acts) => acts.sort((left, right) => right.createdAt - left.createdAt)),
    [],
  ) ?? [];
  const [settings, setSettings] = useState<AppSettings>(defaultAppSettings);
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [selectedListId, setSelectedListId] = useState('');
  const [selectedCaseId, setSelectedCaseId] = useState<string>();
  const [activeTab, setActiveTab] = useState<'cases' | 'protocol'>('cases');
  const [filter, setFilter] = useState<ResultFilter>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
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
  const selectedCase = demoCases.find((item) => item.id === selectedCaseId);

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
    const updateOnlineStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
  }, [settings.theme]);

  function navigate(nextScreen: Screen) {
    setScreen(nextScreen);
    setMobileMenuOpen(false);
    setNotice('');
  }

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

  async function toggleTheme() {
    const nextTheme: AppSettings['theme'] = settings.theme === 'dark' ? 'light' : 'dark';
    const nextSettings = { ...settings, theme: nextTheme };
    setSettings(nextSettings);
    try {
      await saveAppSettings(db, nextSettings);
    } catch (saveError) {
      setError(errorText(saveError));
    }
  }

  const settingsPanel = (
    <section className="settings-view" aria-labelledby="settings-heading">
      <div className="page-title">
        <div><p className="eyebrow">Параметры приложения</p><h1 id="settings-heading">Настройки</h1></div>
      </div>
      <div className="settings-grid">
        <form className="panel settings-form" onSubmit={saveSettings}>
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
        <section className="panel sync-settings">
          <h2>Состояние и доступ</h2>
          <SyncPanel />
        </section>
      </div>
    </section>
  );

  function renderListsScreen() {
    return (
      <section className="lists-view" aria-labelledby="lists-heading">
        <div className="page-title">
          <div><p className="eyebrow">Локальная библиотека</p><h1 id="lists-heading">Перечни документов</h1></div>
          <span className="count-badge">{lists.length}</span>
        </div>
        {lists.length > 0 ? (
          <div className="lists-view__grid">
            <div className="panel list-panel">
              <ListChoices
                lists={lists}
                articleCounts={articleCounts}
                selectedListId={selectedListId}
                onSelect={(id) => {
                  setSelectedListId(id);
                  setNotice('');
                }}
              />
              <details className="disclosure">
                <summary>Добавить перечень</summary>
                <form className="stack-form" onSubmit={addList}>
                  <TextField label="Название" name="list-title" value={listTitle} onChange={(event) => setListTitle(event.target.value)} required />
                  <TextField label="Код" name="list-code" value={listCode} onChange={(event) => setListCode(event.target.value)} required />
                  <Button type="submit">Добавить перечень</Button>
                </form>
              </details>
            </div>
            <section className="panel articles-panel" aria-labelledby="articles-heading">
              {selectedList ? (
                <>
                  <div className="page-title">
                    <div><p className="eyebrow">{selectedList.title}</p><h2 id="articles-heading">Статьи</h2></div>
                    <span className="count-badge">{articles.length}</span>
                  </div>
                  {selectedList.sourceStatus === 'confirmation_required' && (
                    <p className="source-warning" role="note">Источник: {selectedList.source}. Название и полный текст требуют подтверждения.</p>
                  )}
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
                                {article.needsReview && <span className="review-warning" role="note">Требует проверки исходного текста</span>}
                              </div>
                              {isMvdContinuation && <p className="article-subtitle article-subtitle--continuation">Продолжение статьи 361</p>}
                              <h3>{article.title}</h3>
                              <p className={`retention-period${article.retentionPeriod ? '' : ' retention-period--unknown'}`}>
                                <span>Срок хранения</span><strong>{article.retentionPeriod || 'Не указан'}</strong>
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
                  ) : <p className="empty-state">В этом перечне пока нет загруженных статей.</p>}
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
                </>
              ) : (
                <p className="empty-state empty-state--large">Выберите перечень, чтобы просмотреть его статьи.</p>
              )}
            </section>
          </div>
        ) : (
          <p className="empty-state" role="status">{seedReady ? 'Перечни пока недоступны.' : 'Загружаем перечни…'}</p>
        )}
      </section>
    );
  }

  function renderDashboardScreen() {
    return (
      <section className="summary-view" aria-labelledby="dashboard-heading">
        <div className="page-title">
          <div>
            <p className="eyebrow">Сводка</p>
            <h1 id="dashboard-heading">Дашборд</h1>
          </div>
        </div>
        <div className="summary-grid">
          <article className="summary-card">
            <span>Перечни</span>
            <strong>{lists.length}</strong>
          </article>
          <article className="summary-card">
            <span>Номенклатуры</span>
            <strong>{nomenclatureCount}</strong>
          </article>
          <article className="summary-card">
            <span>Проверки</span>
            <strong>{checkCount}</strong>
          </article>
          <article className="summary-card">
            <span>Акты</span>
            <strong>{actCount}</strong>
          </article>
        </div>
        {checkCount === 0 && (
          <p className="empty-state empty-state--large">
            Сохранённых проверок пока нет. Откройте раздел «Номенклатура», чтобы начать работу.
          </p>
        )}
      </section>
    );
  }

  function renderActsScreen() {
    return (
      <section className="acts-view" aria-labelledby="acts-heading">
        <div className="page-title">
          <div>
            <p className="eyebrow">Уничтожение документов</p>
            <h1 id="acts-heading">Акты об уничтожении</h1>
          </div>
          <span className="count-badge">{actCount}</span>
        </div>
        {actsFromDatabase.length > 0 ? (
          <ul className="saved-record-list">
            {actsFromDatabase.map((act) => (
              <li className="saved-record" key={act.id}>
                <strong>{act.title}</strong>
                <span>{new Date(act.createdAt).toLocaleDateString('ru-RU')}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-state empty-state--large">Сохранённых актов пока нет.</p>
        )}
      </section>
    );
  }

  function renderPhotoScreen() {
    return (
      <section className="photo-view" aria-labelledby="photo-heading">
        <div className="page-title">
          <div>
            <p className="eyebrow">Импорт документов</p>
            <h1 id="photo-heading">Импорт по фото</h1>
          </div>
        </div>
        <div className="panel limitation-card">
          <h2>OCR ещё не подключён</h2>
          <p>
            Загрузка фото и сканов в этой сборке не распознаёт текст. Файлы не отправляются и не сохраняются автоматически.
          </p>
          <h2>Экспорт PDF недоступен</h2>
          <p>Формирование PDF-документов и актов в этой версии не реализовано.</p>
        </div>
      </section>
    );
  }

  return (
    <div className="app-layout">
      <aside className={`app-sidebar${mobileMenuOpen ? ' app-sidebar--open' : ''}`} aria-label="Главная навигация">
        <div className="sidebar-brand">
          <span className="sidebar-brand__mark" aria-hidden="true">✓</span>
          <strong>Перечень</strong>
        </div>
        <nav className="main-nav" aria-label="Разделы приложения">
          {navItems.map((item) => (
            <button
              className={`main-nav__item${screen === item.id ? ' main-nav__item--active' : ''}`}
              type="button"
              key={item.id}
              aria-current={screen === item.id ? 'page' : undefined}
              onClick={() => navigate(item.id)}
            >
              <span className="main-nav__icon" aria-hidden="true">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </nav>
        <p className="sidebar-disclaimer">
          Приложение даёт рекомендации. Решение и ответственность за экспертизу ценности остаются за специалистом и ЭПК.
        </p>
      </aside>

      <div className="app-main">
        <header className="app-header">
          <button
            className="icon-button menu-button"
            type="button"
            aria-label={mobileMenuOpen ? 'Закрыть меню' : 'Открыть меню'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? '×' : '☰'}
          </button>
          <span className="app-header__title">{APP_NAME}</span>
          <div className="app-header__actions">
            <p className="sync-status" role="status" aria-live="polite">
              <span className={`status-dot ${isOnline ? 'status-dot--online' : 'status-dot--offline'}`} aria-hidden="true" />
              {isOnline ? 'Онлайн' : 'Нет подключения'}
            </p>
            <button
              className="icon-button theme-button"
              type="button"
              aria-label={settings.theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему'}
              onClick={() => void toggleTheme()}
            >
              <span aria-hidden="true">{settings.theme === 'dark' ? '☼' : '☾'}</span>
            </button>
          </div>
        </header>

        <main className="app-content">
          {screen === 'nomenclature' && (
            <DemoCheckScreen
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              filter={filter}
              setFilter={setFilter}
              selectedCase={selectedCase}
              setSelectedCase={(item) => setSelectedCaseId(item?.id)}
              notice={notice}
              onCheckAll={() => setNotice('Показаны примерные результаты интерфейса; проверка и сохранение данных не выполняются.')}
            />
          )}
          {screen === 'lists' && renderListsScreen()}
          {screen === 'settings' && settingsPanel}
          {screen === 'dashboard' && renderDashboardScreen()}
          {screen === 'acts' && renderActsScreen()}
          {screen === 'photo' && renderPhotoScreen()}
          {(notice || error) && screen !== 'nomenclature' && (
            <div className={`feedback${error ? ' feedback--error' : ''}`} role={error ? 'alert' : 'status'}>
              {error || notice}
              {reloadNeeded && !error && (
                <Button className="feedback__action" type="button" variant="secondary" onClick={() => window.location.reload()}>
                  Перезагрузить
                </Button>
              )}
            </div>
          )}
          {error && screen === 'nomenclature' && <p className="feedback feedback--error" role="alert">{error}</p>}
        </main>
      </div>
    </div>
  );
}
