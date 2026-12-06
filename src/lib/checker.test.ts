import { describe, expect, it } from 'vitest';
import { findArticleCandidates, checkArticleCandidate } from './checker';

const articles = [
  { index: '101', title: 'Паспорта сделок', retentionPeriod: 'Постоянно' },
  { index: '64', title: 'Договоры об оказании услуг', retentionPeriod: '5 лет' },
];

describe('проверка номенклатуры', () => {
  it('находит статью кандидатом по смыслу', () => {
    expect(findArticleCandidates('Паспорта сделок', articles)[0]?.index).toBe('101');
  });

  it('возвращает ручную проверку без статьи-кандидата', () => {
    expect(checkArticleCandidate('Неизвестная номенклатура', '5 лет', articles).status).toBe('manual');
  });

  it('сравнивает срок с найденной статьёй', () => {
    expect(checkArticleCandidate('Договоры услуг', '5 лет', articles, 0.6).status).toBe('matches');
  });
});
