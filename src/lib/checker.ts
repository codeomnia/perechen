import Fuse from 'fuse.js';
import { compareTerms, type NormalizedTerm } from './term-normalizer';

export interface CheckArticle {
  index: string;
  title: string;
  retentionPeriod?: string;
}

export interface CheckResult {
  status: 'matches' | 'attention' | 'mismatch' | 'manual';
  article: CheckArticle | null;
  term: NormalizedTerm | null;
}

export function findArticleCandidates(
  title: string,
  articles: CheckArticle[],
  threshold = 0.35,
): CheckArticle[] {
  const fuse = new Fuse(articles, {
    includeScore: true,
    threshold,
    keys: ['title', 'index'],
  });
  return fuse.search(title).map((result) => result.item);
}

export function checkRetention(caseTerm: string, article: CheckArticle | null): CheckResult {
  if (!article) {
    return { status: 'manual', article: null, term: null };
  }
  const status = compareTerms(caseTerm, article.retentionPeriod ?? '');
  return {
    status: status === 'matches' ? 'matches' : status,
    article,
    term: null,
  };
}

export function checkArticleCandidate(
  title: string,
  caseTerm: string,
  articles: CheckArticle[],
  threshold = 0.35,
): CheckResult {
  const candidate = findArticleCandidates(title, articles, threshold)[0] ?? null;
  return checkRetention(caseTerm, candidate);
}
