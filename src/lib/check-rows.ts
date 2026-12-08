import type { Article } from './article-index';
import type { ArticleHit } from './article-index';
import { checkPosition, type PositionInput } from './check-engine';

export interface CheckRowView {
  key: string;
  index: string;
  title: string;
  /** Срок, указанный в деле или акте. */
  retention: string;
  /** Номер статьи перечня. */
  articleIndex: string;
  /** Наименование статьи перечня. */
  articleTitle: string;
  status: CheckRowViewStatus;
  comment: string;
  storeUntil?: string;
  year?: number;
  quantity?: number;
  candidates: ArticleHit[];
}

export type CheckRowViewStatus = 'allowed' | 'conditional' | 'forbidden' | 'needs_match' | 'manual';

/** Проверяет список позиций и превращает результат в строки таблицы. */
export function checkItems(
  items: PositionInput[],
  articles: Article[],
  actYear: number
): CheckRowView[] {
  return items.map((item, index) => {
    const result = checkPosition(item, articles, { actYear });
    return {
      key: item.index + '::' + index,
      index: item.index,
      title: item.title,
      retention: item.retention ?? '',
      articleIndex: result.article?.index ?? '',
      articleTitle: result.article?.title ?? '',
      status: result.status,
      comment: result.comment,
      storeUntil: result.storeUntil,
      year: item.year,
      quantity: item.quantity,
      candidates: result.candidates,
    };
  });
}

/** Счётчики по статусам. */
export function countStatuses(rows: CheckRowView[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) counts[row.status] = (counts[row.status] ?? 0) + 1;
  return counts;
}
