import { describe, expect, it } from 'vitest';
import { compareTerms, normalizeTerm, normalizeTermVariants, storageUntilYear } from './term-normalizer';

describe('нормализация сроков хранения', () => {
  it('распознаёт постоянное хранение и срок «до минования надобности»', () => {
    expect(normalizeTerm('Постоянно').isPermanent).toBe(true);
    expect(normalizeTerm('пост.').isPermanent).toBe(true);
    expect(normalizeTerm('До минования надобности').isUntilNeeded).toBe(true);
    expect(normalizeTerm('до востребования').isUntilNeeded).toBe(true);
  });

  it('переводит годы и месяцы в числовой срок', () => {
    expect(normalizeTerm('5 лет').years).toBe(5);
    expect(normalizeTerm('3 года').years).toBe(3);
    expect(normalizeTerm('6 месяцев').years).toBe(0.5);
  });

  it('отмечает требование ЭПК и ЭК', () => {
    expect(normalizeTerm('5 лет ЭПК').hasEpk).toBe(true);
    expect(normalizeTerm('5 лет ЭК').hasEpk).toBe(true);
    expect(normalizeTerm('5 лет').hasEpk).toBe(false);
  });

  it('разбирает составной срок перечня на варианты', () => {
    const variants = normalizeTermVariants('Постоянно До минования надобности (1)');
    expect(variants).toHaveLength(2);
    expect(variants.some((variant) => variant.isPermanent)).toBe(true);
    expect(variants.some((variant) => variant.isUntilNeeded)).toBe(true);
  });

  it('сравнивает сроки и выявляет расхождения', () => {
    expect(compareTerms('5 лет', '5 лет')).toBe('match');
    expect(compareTerms('5 лет', '10 лет')).toBe('mismatch');
    expect(compareTerms('Постоянно', '5 лет')).toBe('mismatch');
    expect(compareTerms('Постоянно', 'Постоянно')).toBe('match');
    expect(compareTerms('5 лет ЭПК', '5 лет')).toBe('mismatch');
    expect(compareTerms('', '5 лет')).toBe('manual');
  });

  it('считает год окончания хранения', () => {
    expect(storageUntilYear(2010, '5 лет')).toBe(2015);
    expect(storageUntilYear(2010, 'Постоянно')).toBeUndefined();
  });
});
