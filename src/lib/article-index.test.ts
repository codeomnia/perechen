import { describe, expect, it } from 'vitest';
import { findByIndex, searchArticles } from './article-index';
import type { Article } from './article-index';

const articles: Article[] = [
  { index: '1', title: 'Конституция Приднестровской Молдавской Республики', retentionPeriod: 'Постоянно' },
  { index: '64', title: 'Договоры, заявки, доказательные материалы', retentionPeriod: '5 лет' },
  { index: '16', title: 'Поручения руководства организации', retentionPeriod: '5 лет ЭПК' },
];

describe('нечёткий поиск статей перечня', () => {
  it('находит статью по точному номеру', () => {
    expect(findByIndex('64', articles)?.title).toContain('Договоры');
    expect(findByIndex('64.0', articles)).toBeUndefined();
  });

  it('находит статью по похожему заголовку', () => {
    const hits = searchArticles('Договоры и заявки', articles);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].article.index).toBe('64');
  });

  it('учитывает порог чувствительности', () => {
    expect(searchArticles('договоры', articles, { threshold: 0.1 }).length).toBeGreaterThan(0);
    expect(searchArticles('договоры', articles, { threshold: 0.9 }).length).toBeGreaterThan(0);
  });
});
