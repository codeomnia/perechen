/**
 * Нормализация сроков хранения документов.
 *
 * В перечнях ПМР срок может быть записан составно, например:
 *  «Постоянно До минования надобности (1)» — два варианта хранения,
 *  «В организациях ведомства: Постоянно; В остальных организациях: 10 лет»,
 *  «5 лет (1) Срок хранения», «10 лет ЭПК».
 * Поэтому срок разбирается на набор вариантов, а сравнение ищет совпадение
 * хотя бы по одному из них.
 */

export interface NormalizedTerm {
  /** Срок в годах; null для постоянного хранения и нераспознанных значений. */
  years: number | null;
  /** Постоянное хранение. */
  isPermanent: boolean;
  /** Требуется заключение ЭПК/ЭК. */
  hasEpk: boolean;
  /** Хранение «до минования надобности» и аналогичные формулировки. */
  isUntilNeeded: boolean;
  /** Исходная строка. */
  raw: string;
  /** Удалось ли распознать срок. */
  isValid: boolean;
}

// Границы слов заданы явно: \b в JavaScript работает только с ASCII-символами.
const PERMANENT_PATTERN = /постоянн|пост\.?(?![а-яёa-z0-9])|бессрочно/i;
const UNTIL_PATTERN = /минования надобности|до востребования|до замены|до ликвидации|до отмены/i;
const EPK_PATTERN = /эпк|(^|[^а-яёa-z])эк([^а-яёa-z]|$)/i;

function hasEpkMarker(text: string): boolean {
  return EPK_PATTERN.test(text);
}

/** Разбирает один вариант срока. */
function parseVariant(text: string, raw: string): NormalizedTerm | null {
  const clean = text.trim();
  if (!clean) return null;

  const lower = clean.toLowerCase();
  const hasEpk = hasEpkMarker(clean);
  const isPermanent = PERMANENT_PATTERN.test(lower);
  const isUntilNeeded = UNTIL_PATTERN.test(lower);

  const yearsMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*(лет|года|год|г\.)/i);
  const monthsMatch = clean.match(/(\d+)\s*(месяц|мес\.|месяцев)/i);

  let years: number | null = null;
  if (yearsMatch) {
    years = parseFloat(yearsMatch[1].replace(',', '.'));
  } else if (monthsMatch) {
    years = parseInt(monthsMatch[1], 10) / 12;
  }

  const isValid = isPermanent || isUntilNeeded || years !== null;

  return {
    years,
    isPermanent,
    hasEpk,
    isUntilNeeded,
    raw,
    isValid,
  };
}

/** Делит составной срок на отдельные варианты. */
export function splitRetentionVariants(term: string): string[] {
  const raw = (term ?? '').toString().trim();
  if (!raw) return [];

  const parts = raw
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);

  const variants: string[] = [];

  for (const part of parts) {
    const lower = part.toLowerCase();
    const hasPermanent = PERMANENT_PATTERN.test(lower);
    const hasUntil = UNTIL_PATTERN.test(lower);

    if (hasPermanent && hasUntil) {
      // «Постоянно До минования надобности» — два самостоятельных варианта.
      variants.push('Постоянно');
      variants.push(part.replace(/постоянно\s*/i, '').trim());
      continue;
    }

    // «В организациях ведомства: Постоянно» — оставляем только сам срок.
    const prefixMatch = part.match(/^[^:]{3,80}:\s*(.+)$/);
    const candidate = prefixMatch ? prefixMatch[1].trim() : part;
    if (candidate) variants.push(candidate);
  }

  return variants.length ? variants : [raw];
}

/** Все варианты срока для строки из перечня или из дела. */
export function normalizeTermVariants(term: string): NormalizedTerm[] {
  const raw = (term ?? '').toString().trim();
  if (!raw) return [];

  const result: NormalizedTerm[] = [];
  for (const variant of splitRetentionVariants(raw)) {
    const parsed = parseVariant(variant, raw);
    if (parsed) result.push(parsed);
  }
  return result;
}

/**
 * Основное представление срока. Для составных значений возвращается
 * вариант с наибольшим сроком хранения.
 */
export function normalizeTerm(term: string): NormalizedTerm {
  const raw = (term ?? '').toString().trim();
  if (!raw) {
    return { years: null, isPermanent: false, hasEpk: false, isUntilNeeded: false, raw: '', isValid: false };
  }

  const variants = normalizeTermVariants(raw);
  if (!variants.length) {
    return { years: null, isPermanent: false, hasEpk: false, isUntilNeeded: false, raw, isValid: false };
  }

  const permanent = variants.find((variant) => variant.isPermanent);
  if (permanent) return permanent;

  const until = variants.find((variant) => variant.isUntilNeeded);
  if (until) return until;

  return variants.reduce((longest, variant) =>
    (variant.years ?? 0) > (longest.years ?? 0) ? variant : longest
  );
}

/** Есть ли в перечне/деле требование о заключении ЭПК. */
export function requiresEpk(term: string): boolean {
  return normalizeTermVariants(term).some((variant) => variant.hasEpk);
}

/** Сравнение двух сроков с учётом составных формулировок. */
export function compareTerms(termA: string, termB: string): 'match' | 'mismatch' | 'manual' {
  const variantsA = normalizeTermVariants(termA);
  const variantsB = normalizeTermVariants(termB);

  if (!variantsA.length || !variantsB.length) return 'manual';

  const pairs: ('match' | 'mismatch' | 'manual')[] = [];
  for (const a of variantsA) {
    for (const b of variantsB) {
      pairs.push(compareSingleTerm(a, b));
    }
  }

  if (pairs.includes('match')) return 'match';
  if (pairs.includes('mismatch')) return 'mismatch';
  return 'manual';
}

function compareSingleTerm(a: NormalizedTerm, b: NormalizedTerm): 'match' | 'mismatch' | 'manual' {
  if (!a.isValid || !b.isValid) return 'manual';
  if (a.isPermanent !== b.isPermanent) return 'mismatch';
  if (a.isUntilNeeded !== b.isUntilNeeded) return 'mismatch';
  if (a.hasEpk !== b.hasEpk) return 'mismatch';
  if (a.isPermanent || a.isUntilNeeded) return 'match';
  if (a.years === null || b.years === null) return 'manual';
  if (Math.abs(a.years - b.years) < 0.01) return 'match';
  return 'mismatch';
}

/** Год, до которого нужно хранить документ (создан в startYear). */
export function storageUntilYear(startYear: number | undefined, term: string): number | undefined {
  if (!startYear) return undefined;
  const normalized = normalizeTerm(term);
  if (!normalized.isValid || normalized.isPermanent || normalized.isUntilNeeded) return undefined;
  if (normalized.years === null) return undefined;
  return startYear + Math.ceil(normalized.years);
}

/** Человекочитаемое описание срока. */
export function describeTerm(term: string): string {
  const normalized = normalizeTerm(term);
  if (!normalized.isValid) return 'Срок не распознан';
  if (normalized.isPermanent) return 'Постоянно';
  if (normalized.isUntilNeeded) return 'До минования надобности';
  const years = normalized.years ?? 0;
  const suffix = normalized.hasEpk ? ' (с заключением ЭПК)' : '';
  return years + ' ' + yearsWord(years) + suffix;
}

function yearsWord(years: number): string {
  const mod100 = years % 100;
  const mod10 = years % 10;
  if (mod100 >= 11 && mod100 <= 14) return 'лет';
  if (mod10 === 1) return 'год';
  if (mod10 >= 2 && mod10 <= 4) return 'года';
  return 'лет';
}
