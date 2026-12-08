import type { ReactNode } from 'react';
import Badge from '@/components/ui/Badge';
import { STATUS_LABELS, type CheckStatus } from '@/lib/check-engine';
import type { CheckRowView } from '@/lib/check-rows';

export type { CheckRowView } from '@/lib/check-rows';

const VARIANTS: Record<CheckStatus, 'success' | 'warning' | 'error' | 'default'> = {
  allowed: 'success',
  conditional: 'warning',
  forbidden: 'error',
  needs_match: 'default',
  manual: 'default',
};

const FILTERS: { key: CheckStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'Все' },
  { key: 'allowed', label: 'Допустимо' },
  { key: 'conditional', label: 'С условиями' },
  { key: 'forbidden', label: 'Запрещено' },
  { key: 'needs_match', label: 'Сопоставить' },
  { key: 'manual', label: 'Ручная проверка' },
];

/** Плашка со статусом позиции. */
export function StatusBadge({ status }: { status: CheckStatus }) {
  return <Badge variant={VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>;
}

/** Счётчики по статусам. */
export function CheckSummary({ counts }: { counts: Record<string, number> }) {
  const items: { key: string; label: string; variant: 'success' | 'warning' | 'error' | 'default' }[] = [
    { key: 'allowed', label: 'Допустимо', variant: 'success' },
    { key: 'conditional', label: 'С условиями', variant: 'warning' },
    { key: 'forbidden', label: 'Запрещено', variant: 'error' },
    { key: 'needs_match', label: 'Сопоставить', variant: 'default' },
    { key: 'manual', label: 'Ручная проверка', variant: 'default' },
  ];

  return (
    <div className="chip-row">
      {items.map((item) => (
        <span className="chip" key={item.key}>
          {item.label}: <strong>{counts[item.key] ?? 0}</strong>
        </span>
      ))}
    </div>
  );
}

/** Переключатели фильтра по статусам. */
export function StatusFilters({
  active,
  onChange,
  counts,
}: {
  active: CheckStatus | 'all';
  onChange: (value: CheckStatus | 'all') => void;
  counts: Record<string, number>;
}) {
  return (
    <div className="chip-row">
      {FILTERS.map((filter) => {
        const count =
          filter.key === 'all'
            ? Object.values(counts).reduce((sum, value) => sum + value, 0)
            : counts[filter.key] ?? 0;
        return (
          <button
            type="button"
            key={filter.key}
            className={active === filter.key ? 'filter-chip filter-chip--active' : 'filter-chip'}
            onClick={() => onChange(filter.key)}
          >
            {filter.label} · {count}
          </button>
        );
      })}
    </div>
  );
}

/** Таблица позиций с подсветкой выбранной строки. */
export function CheckResultsTable({
  rows,
  selectedKey,
  onSelect,
  showArticle = true,
  showComment = false,
}: {
  rows: CheckRowView[];
  selectedKey?: string;
  onSelect?: (row: CheckRowView) => void;
  showArticle?: boolean;
  showComment?: boolean;
}) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>№</th>
            <th>Позиция</th>
            {showArticle && <th>Статья перечня</th>}
            <th>Хранить до</th>
            <th>Статус</th>
            {showComment && <th>Комментарий</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row.key}
              className={row.key === selectedKey ? 'data-table__row--selected' : undefined}
              onClick={onSelect ? () => onSelect(row) : undefined}
            >
              <td className="nowrap">{row.index}</td>
              <td>
                <span className="position-title">{row.title}</span>
                {row.year ? <span className="muted small"> · за {row.year} г.</span> : null}
                {row.quantity ? <span className="muted small"> · кол-во: {row.quantity}</span> : null}
              </td>
              {showArticle && (
                <td>
                  {row.articleIndex ? (
                    <>
                      <strong>{row.articleIndex}</strong>
                      {row.articleTitle ? <div className="muted small">{row.articleTitle}</div> : null}
                    </>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
              )}
              <td className="nowrap">{row.storeUntil ?? '—'}</td>
              <td>
                <StatusBadge status={row.status} />
              </td>
              {showComment && <td className="comment-cell">{row.comment}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Панель с подробностями выбранной позиции. */
export function PositionDetails({ row, listTitle }: { row?: CheckRowView; listTitle?: string }) {
  if (!row) {
    return (
      <aside className="detail-panel detail-panel--empty">
        <h2>Выберите позицию</h2>
        <p className="muted">Слева — позиции акта. Справа появятся статус перечня, срок и рекомендация.</p>
      </aside>
    );
  }

  return (
    <aside className="detail-panel">
      <h2>{row.title}</h2>
      <dl className="detail-list">
        <div>
          <dt>Номер</dt>
          <dd>{row.index || '—'}</dd>
        </div>
        <div>
          <dt>Статья перечня</dt>
          <dd>
            {row.articleIndex ? row.articleIndex + ' — ' + row.articleTitle : 'не сопоставлена'}
          </dd>
        </div>
        <div>
          <dt>Срок в деле</dt>
          <dd>{row.retention || '—'}</dd>
        </div>
        <div>
          <dt>Хранить до</dt>
          <dd>{row.storeUntil ?? '—'}</dd>
        </div>
        <div>
          <dt>Перечень</dt>
          <dd>{listTitle ?? '—'}</dd>
        </div>
        <div>
          <dt>Статус</dt>
          <dd>
            <StatusBadge status={row.status} />
          </dd>
        </div>
      </dl>
      <p className="detail-comment">{row.comment}</p>
      {row.candidates.length > 0 && (
        <div className="detail-candidates">
          <h3>Кандидаты для сопоставления</h3>
          <ul>
            {row.candidates.map((candidate) => (
              <li key={candidate.article.id ?? candidate.article.index}>
                <span className="article-index">{candidate.article.index}</span>{' '}
                {candidate.article.title}
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

/** Баннер с итогом проверки. */
export function CheckBanner({ children, variant }: { children: ReactNode; variant: 'error' | 'warning' }) {
  return (
    <div className={'banner banner--' + variant} role="alert">
      {children}
    </div>
  );
}
