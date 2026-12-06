export interface NormalizedTerm {
  years: number | null; // null для "Постоянно" или нераспознанного
  isPermanent: boolean;
  hasEpk: boolean; // Экспертно-проверочная комиссия
  isUntilNeeded: boolean; // До минования надобности
  raw: string;
  isValid: boolean;
}

export function normalizeTerm(term: string): NormalizedTerm {
  if (!term || typeof term !== 'string') {
    return { years: null, isPermanent: false, hasEpk: false, isUntilNeeded: false, raw: '', isValid: false };
  }

  const clean = term.trim().toLowerCase();
  const result: NormalizedTerm = {
    years: null,
    isPermanent: false,
    hasEpk: false,
    isUntilNeeded: false,
    raw: term,
    isValid: true,
  };

  // Проверка на "Постоянно"
  if (clean.includes('постоянн') || clean === 'пост.') {
    result.isPermanent = true;
    return result;
  }

  // Проверка на "До минования надобности"
  if (clean.includes('минования надобности') || clean.includes('до востребования')) {
    result.isUntilNeeded = true;
    return result;
  }

  // Парсинг лет
  // Ищем паттерны: "5 лет", "5 л.", "75 лет", "1 год", "6 месяцев"
  const yearsMatch = clean.match(/(\d+(?:[.,]\d+)?)\s*(лет|л\.|года|год)/);
  const monthsMatch = clean.match(/(\d+)\s*(месяц|мес\.|месяцев)/);

  let totalYears = 0;

  if (yearsMatch) {
    totalYears += parseFloat(yearsMatch[1].replace(',', '.'));
  }

  if (monthsMatch) {
    totalYears += parseInt(monthsMatch[1], 10) / 12;
  }

  if (totalYears > 0) {
    result.years = totalYears;
  } else {
    // Если не нашли ни лет, ни постоянно, ни до минования — считаем невалидным для авто-сравнения
    result.isValid = false;
  }

  // Проверка флага ЭПК
  if (clean.includes('эпк')) {
    result.hasEpk = true;
  }

  return result;
}

export function compareTerms(termA: string, termB: string): 'match' | 'mismatch' | 'manual' {
  const normA = normalizeTerm(termA);
  const normB = normalizeTerm(termB);

  // Если хотя бы один не распознан — ручная проверка
  if (!normA.isValid || !normB.isValid) {
    return 'manual';
  }

  // Разные типы постоянства
  if (normA.isPermanent !== normB.isPermanent) {
    return 'mismatch';
  }

  // Разные статусы "До минования"
  if (normA.isUntilNeeded !== normB.isUntilNeeded) {
    return 'mismatch';
  }

  // Если оба постоянные или оба до минования — совпадение
  if (normA.isPermanent || normA.isUntilNeeded) {
    return 'match';
  }

  // Сравнение лет (с небольшим допуском для дробей, если нужно, но обычно точно)
  // Важно: ЭПК считается отличием, даже если годы совпадают
  if (normA.hasEpk !== normB.hasEpk) {
    return 'mismatch';
  }

  if (Math.abs((normA.years || 0) - (normB.years || 0)) < 0.01) {
    return 'match';
  }

  return 'mismatch';
}