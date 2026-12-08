import Fuse, { type IFuseOptions } from 'fuse.js';
import { normalizeIndex } from '@/utils/normalizeIndex';

/** Статья перечня в том виде, в каком она лежит в базе. */
export interface Article {
  id?: string;
  list_id?: string;
  index: string;
  title: string;
  retentionPeriod?: string;
  notes?: string;
  section?: string[];
  qualifiers?: string[];
  needsReview?: boolean;
}

export interface ArticleHit {
  article: Article;
  /** 0 — точное совпадение, больше — хуже. */
  score: number;
}

export interface ArticleIndexOptions {
  /** Порог нечёткого совпадения: меньше — строже подбор. */
  threshold?: number;
  /** Сколько кандидатов возвращать. */
  limit?: number;
}

export const DEFAULT_THRESHOLD = 0.35;

/** Нормализация запроса: регистр, «ё», пунктуация. */
export function normalizeQuery(query: string): string {
  return query
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'.,;:!?()\[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Создаёт нечёткий индекс статей перечня (Fuse.js). */
export function createArticleIndex(articles: Article[], options: ArticleIndexOptions = {}): Fuse<Article> {
  const fuseOptions: IFuseOptions<Article> = {
    keys: [
      { name: 'title', weight: 0.55 },
      { name: 'index', weight: 0.25 },
      { name: 'section', weight: 0.12 },
      { name: 'notes', weight: 0.08 },
    ],
    threshold: options.threshold ?? DEFAULT_THRESHOLD,
    ignoreLocation: true,
    minMatchCharLength: 2,
    includeScore: true,
  };
  return new Fuse(articles, fuseOptions);
}

/** Точный поиск статьи по номеру (индексу). */
export function findByIndex(index: string, articles: Article[]): Article | undefined {
  const target = normalizeIndex(index);
  if (!target) return undefined;
  return articles.find((article) => normalizeIndex(article.index) === target);
}

/** Нечёткий поиск статей перечня по запросу. */
export function searchArticles(
  query: string,
  articles: Article[],
  options: ArticleIndexOptions = {}
): ArticleHit[] {
  const cleaned = normalizeQuery(query);
  if (!cleaned) return [];

  const limit = options.limit ?? 20;
  const results = createArticleIndex(articles, options).search(cleaned);
  const hits: ArticleHit[] = results.slice(0, limit).map((result) => ({
    article: result.item,
    score: result.score ?? 1,
  }));

  const exact = findByIndex(cleaned, articles);
  if (exact) {
    const existing = hits.findIndex((hit) => hit.article.id === exact.id);
    if (existing > 0) {
      const [hit] = hits.splice(existing, 1);
      hits.unshift({ ...hit, score: 0 });
    } else if (existing < 0) {
      hits.unshift({ article: exact, score: 0 });
    }
  }

  return hits;
}

/**
 * Простой поиск по подстроке (совместимость с прежним API):
 * возвращает не более 10 совпадений.
 */
export function findArticles(query: string, articles: Article[]): Article[] {
  return searchArticles(query, articles, { limit: 10 }).map((hit) => hit.article);
}

/**
 * Подбор статьи перечня к заголовку дела.
 * Возвращает лучшего кандидата и альтернативы для ручного сопоставления.
 */
export function findBestMatch(
  title: string,
  articles: Article[],
  options: ArticleIndexOptions = {}
): { best?: ArticleHit; alternatives: ArticleHit[] } {
  const hits = searchArticles(title, articles, { ...options, limit: (options.limit ?? 5) + 1 });
  if (!hits.length) return { alternatives: [] };
  const [best, ...alternatives] = hits;
  return { best, alternatives };
}
