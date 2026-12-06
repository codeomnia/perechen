export type NormalizedTerm =
  | { kind: 'permanent'; epk: false }
  | { kind: 'years'; years: number; epk: boolean };

export function normalizeTerm(value: string): NormalizedTerm | null {
  const normalized = value.trim().replace(/\s+/g, ' ').toLowerCase();
  if (!normalized) return null;

  if (/(постоянно|пост\.?|вечно)/u.test(normalized)) {
    return { kind: 'permanent', epk: false };
  }

  const yearsMatch = normalized.match(/(\d+(?:[.,]\d+)?)\s*(лет|год(?:а|ов)?)/u);
  if (yearsMatch) {
    const years = Number(yearsMatch[1].replace(',', '.'));
    if (Number.isFinite(years)) {
      return {
        kind: 'years',
        years,
        epk: /эпк|экспертиз/u.test(normalized),
      };
    }
  }

  return null;
}

export function termNormalizer(value: string): NormalizedTerm | null {
  return normalizeTerm(value);
}

export function compareTerms(caseTerm: string, articleTerm: string): 'matches' | 'mismatch' | 'manual' {
  const left = normalizeTerm(caseTerm);
  const right = normalizeTerm(articleTerm);
  if (!left || !right) return 'manual';
  if (left.kind !== right.kind) return 'mismatch';
  if (left.kind === 'permanent' && right.kind === 'permanent') return 'matches';
  if (left.kind === 'years' && right.kind === 'years') {
    return left.years === right.years && left.epk === right.epk ? 'matches' : 'mismatch';
  }
  return 'manual';
}
