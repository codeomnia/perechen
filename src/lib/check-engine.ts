import { findBestMatch, findByIndex, type Article, type ArticleHit } from './article-index';
import {
  normalizeTerm,
  normalizeTermVariants,
  requiresEpk,
  storageUntilYear,
} from './term-normalizer';

export type CheckStatus =
  | 'allowed'
  | 'conditional'
  | 'forbidden'
  | 'needs_match'
  | 'manual';

export interface PositionInput {
  /** Номер позиции в номенклатуре или акте, например «01-03». */
  index: string;
  /** Заголовок дела. */
  title: string;
  /** Срок хранения, указанный в деле или акте. */
  retention?: string;
  /** Год создания (сдачи) дела. */
  year?: number;
  /** Номер статьи перечня, если он указан в файле. */
  articleIndex?: string;
  /** Количество дел. */
  quantity?: number;
  /** Примечание из файла. */
  notes?: string;
}

export interface PositionResult {
  status: CheckStatus;
  /** Короткая подпись статуса для интерфейса. */
  label: string;
  /** Развёрнутый комментарий специалисту. */
  comment: string;
  /** Сопоставленная статья перечня. */
  article?: Article;
  /** Срок хранения по перечню. */
  scheduleRetention?: string;
  /** Год окончания хранения. */
  storeUntilYear?: number;
  /** Дата окончания хранения в формате ДД.ММ.ГГГГ. */
  storeUntil?: string;
  /** Кандидаты для ручного сопоставления. */
  candidates: ArticleHit[];
}

export interface CheckOptions {
  /** Год, на который проверяется акт (по умолчанию текущий). */
  actYear?: number;
  /** Порог нечёткого поиска. */
  threshold?: number;
  /** Сколько кандидатов показывать. */
  candidateLimit?: number;
}

export const STATUS_LABELS: Record<CheckStatus, string> = {
  allowed: 'Уничтожение допустимо',
  conditional: 'Допустимо при условии',
  forbidden: 'Запрещено',
  needs_match: 'Сопоставить',
  manual: 'Ручная проверка',
};

export const STATUS_VARIANTS: Record<CheckStatus, 'success' | 'warning' | 'error' | 'default'> = {
  allowed: 'success',
  conditional: 'warning',
  forbidden: 'error',
  needs_match: 'default',
  manual: 'default',
};

function formatDate(year: number): string {
  return '31.12.' + year;
}

/**
 * Проверяет позицию номенклатуры или акта по статьям перечня.
 *
 * Логика:
 *  1. подбор статьи (по указанному номеру либо нечётким поиском по заголовку);
 *  2. проверка срока хранения;
 *  3. проверка истечения срока на момент составления акта;
 *  4. учёт требований ЭПК и особых условий.
 */
export function checkPosition(
  position: PositionInput,
  articles: Article[],
  options: CheckOptions = {}
): PositionResult {
  const actYear = options.actYear ?? new Date().getFullYear();
  const candidateLimit = options.candidateLimit ?? 5;

  let matched: Article | undefined;
  let candidates: ArticleHit[] = [];

  if (position.articleIndex) {
    matched = findByIndex(position.articleIndex, articles);
    if (!matched) {
      const found = findBestMatch(position.title, articles, {
        threshold: options.threshold,
        limit: candidateLimit,
      });
      candidates = found.alternatives;
    }
  } else {
    const found = findBestMatch(position.title, articles, {
      threshold: options.threshold,
      limit: candidateLimit,
    });
    if (found.best && found.best.score <= (options.threshold ?? 0.35)) {
      matched = found.best.article;
      candidates = found.alternatives;
    } else {
      candidates = found.best ? [found.best, ...found.alternatives] : found.alternatives;
    }
  }

  if (!matched) {
    return {
      status: 'needs_match',
      label: STATUS_LABELS.needs_match,
      comment: candidates.length
        ? 'Статья перечня не сопоставлена автоматически. Требуется ручное сопоставление (' +
          candidates.length +
          ' кандидат(ов)).'
        : 'Статья перечня не найдена. Требуется ручной подбор.',
      candidates: candidates.slice(0, candidateLimit),
    };
  }

  const scheduleRetention = matched.retentionPeriod ?? '';
  const scheduleVariants = normalizeTermVariants(scheduleRetention);
  const permanent = scheduleVariants.some((variant) => variant.isPermanent);
  const untilNeeded = scheduleVariants.some((variant) => variant.isUntilNeeded);
  const hasEpk = requiresEpk(scheduleRetention) || (matched.qualifiers ?? []).some((q) => /эпк|эк/i.test(q));
  const conditions = (matched.qualifiers ?? []).filter((q) => q && !/^эпк$/i.test(q.trim()));

  const base = {
    article: matched,
    scheduleRetention,
    candidates: candidates.slice(0, candidateLimit),
  };

  if (permanent) {
    const hasAlternatives = scheduleVariants.length > 1;
    return {
      ...base,
      status: 'forbidden',
      label: STATUS_LABELS.forbidden,
      comment: hasAlternatives
        ? 'Нельзя: в перечне указан постоянный срок хранения (один из вариантов: ' +
          scheduleRetention +
          '). Требуется уточнить применимый вариант по организации.'
        : 'Нельзя: постоянное хранение. По перечню документ хранится постоянно.',
    };
  }

  const retentionForCalculation = position.retention || scheduleRetention;
  const normalized = normalizeTerm(retentionForCalculation);

  if (!normalized.isValid) {
    return {
      ...base,
      status: 'manual',
      label: STATUS_LABELS.manual,
      comment:
        'Срок хранения «' +
        (retentionForCalculation || 'не указан') +
        '» не распознан. Требуется ручная проверка специалистом.',
    };
  }

  if (untilNeeded && !normalized.isUntilNeeded) {
    return {
      ...base,
      status: 'conditional',
      label: STATUS_LABELS.conditional,
      comment:
        'По перечню срок «до минования надобности», в деле указан «' +
        retentionForCalculation +
        '». Требуется подтверждение специалиста.',
    };
  }

  if (normalized.isUntilNeeded) {
    return {
      ...base,
      status: 'conditional',
      label: STATUS_LABELS.conditional,
      comment:
        'Срок «до минования надобности» — уничтожение возможно после подтверждения, что надобность миновала.',
    };
  }

  const years = normalized.years ?? 0;
  const startYear = position.year;
  const storeUntilYear = storageUntilYear(startYear, retentionForCalculation);

  if (storeUntilYear === undefined) {
    return {
      ...base,
      status: 'manual',
      label: STATUS_LABELS.manual,
      comment: 'Не удалось рассчитать дату окончания хранения: не указан год создания дела.',
    };
  }

  const result: PositionResult = {
    ...base,
    status: 'manual',
    label: STATUS_LABELS.manual,
    comment: '',
    storeUntilYear,
    storeUntil: formatDate(storeUntilYear),
  };

  if (actYear <= storeUntilYear) {
    result.status = 'forbidden';
    result.label = STATUS_LABELS.forbidden;
    result.comment =
      'Нельзя: срок не истёк. Документ подлежит хранению до ' +
      formatDate(storeUntilYear) +
      ' (срок ' +
      years +
      ' ' +
      (years === 1 ? 'год' : 'лет') +
      ').';
    return result;
  }

  const hasCondition = hasEpk || conditions.length > 0 || /услов|при наличии|после/i.test(matched.notes ?? '');

  if (hasCondition) {
    result.status = 'conditional';
    result.label = STATUS_LABELS.conditional;
    result.comment = hasEpk
      ? 'Срок хранения истёк, но требуется заключение ЭПК — перед уничтожением необходима справка ЭПК.'
      : 'Срок хранения истёк, но уничтожение допустимо при выполнении условия: ' +
        (conditions.join(', ') || matched.notes || 'условие указано в перечне');
    return result;
  }

  result.status = 'allowed';
  result.label = STATUS_LABELS.allowed;
  result.comment = 'Срок хранения истёк, уничтожение допустимо.';
  return result;
}

/** Сводка по результатам проверки. */
export function summarizeResults(results: PositionResult[]) {
  return {
    total: results.length,
    allowed: results.filter((result) => result.status === 'allowed').length,
    conditional: results.filter((result) => result.status === 'conditional').length,
    forbidden: results.filter((result) => result.status === 'forbidden').length,
    needsMatch: results.filter((result) => result.status === 'needs_match').length,
    manual: results.filter((result) => result.status === 'manual').length,
  };
}
