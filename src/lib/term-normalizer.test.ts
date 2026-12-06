import { describe, expect, it } from 'vitest';
import { compareTerms, normalizeTerm } from './term-normalizer';

describe('нормализация сроков хранения', () => {
  it('распознаёт постоянный срок и сроки в годах', () => {
    expect(normalizeTerm('Постоянно')).toEqual({ kind: 'permanent', epk: false });
    expect(normalizeTerm('5 лет ЭПК')).toEqual({ kind: 'years', years: 5, epk: true });
  });

  it('сравнивает сроки и учитывает отсутствие распознавания', () => {
    expect(compareTerms('5 лет', '5 лет')).toBe('matches');
    expect(compareTerms('5 лет', 'Постоянно')).toBe('mismatch');
    expect(compareTerms('До инвентаризации', 'Постоянно')).toBe('manual');
  });
});
