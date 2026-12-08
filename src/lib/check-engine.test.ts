import { describe, expect, it } from 'vitest';
import { checkPosition } from './check-engine';
import type { Article } from './article-index';

const articles: Article[] = [
  {
    index: '1',
    title: 'Конституция Приднестровской Молдавской Республики',
    retentionPeriod: 'Постоянно',
    notes: '',
  },
  {
    index: '64',
    title: 'Договоры, заявки, доказательные материалы',
    retentionPeriod: '5 лет',
    notes: '',
  },
  {
    index: '16',
    title: 'Поручения руководства организации',
    retentionPeriod: '5 лет ЭПК',
    notes: 'ЭПК',
  },
];

describe('проверка позиции акта', () => {
  it('запрещает уничтожение документов с постоянным хранением', () => {
    const result = checkPosition(
      { index: '01-01', title: 'Конституция ПМР', year: 2010, articleIndex: '1' },
      articles,
      { actYear: 2026 }
    );
    expect(result.status).toBe('forbidden');
    expect(result.comment).toContain('постоянное хранение');
  });

  it('запрещает уничтожение, пока срок не истёк', () => {
    const result = checkPosition(
      { index: '01-03', title: 'Договоры', year: 2023, articleIndex: '64' },
      articles,
      { actYear: 2026 }
    );
    expect(result.status).toBe('forbidden');
    expect(result.storeUntil).toBe('31.12.2028');
  });

  it('разрешает уничтожение по истечении срока', () => {
    const result = checkPosition(
      { index: '01-03', title: 'Договоры', year: 2010, articleIndex: '64' },
      articles,
      { actYear: 2026 }
    );
    expect(result.status).toBe('allowed');
    expect(result.storeUntil).toBe('31.12.2015');
  });

  it('требует заключения ЭПК, если срок отмечен в перечне', () => {
    const result = checkPosition(
      { index: '01-06', title: 'Поручения руководства', year: 2010, articleIndex: '16' },
      articles,
      { actYear: 2026 }
    );
    expect(result.status).toBe('conditional');
    expect(result.comment).toContain('ЭПК');
  });

  it('не допускает уничтожение, если в перечне есть вариант с постоянным хранением', () => {
    const withAlternatives: Article[] = [
      {
        index: '874',
        title: 'Коллективный договор',
        retentionPeriod:
          'В центральном аппарате: Постоянно; В подведомственных учреждениях: 10 лет',
        notes: '',
      },
    ];

    const result = checkPosition(
      { index: '01-20', title: 'Коллективный договор', year: 2010, articleIndex: '874' },
      withAlternatives,
      { actYear: 2026 }
    );

    expect(result.status).toBe('forbidden');
    expect(result.comment).toContain('вариант');
  });

  it('просит сопоставить статью, если подобрать её не удалось', () => {
    const result = checkPosition(
      { index: '01-99', title: 'Совершенно неизвестный документ про шансы коллеги', year: 2010 },
      articles,
      { actYear: 2026 }
    );
    expect(['needs_match', 'manual']).toContain(result.status);
  });
});
