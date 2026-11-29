import { describe, expect, it } from 'vitest';
import { normalizeIndex } from './normalizeIndex';

describe('нормализация индекса статьи', () => {
  it('приводит дефисы и точки к каноническому формату без ведущих нулей', () => {
    expect(normalizeIndex('01-02')).toBe('1.2');
    expect(normalizeIndex('1.2')).toBe('1.2');
  });

  it('отклоняет индексы с нераспознанными символами', () => {
    expect(normalizeIndex('01-02а')).toBeNull();
    expect(normalizeIndex('')).toBeNull();
  });
});
