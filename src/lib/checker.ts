import { normalizeTerm, compareTerms } from './term-normalizer';

export interface CheckResult {
  status: 'ok' | 'warning' | 'error' | 'manual';
  message: string;
  articleCode?: string;
  scheduleRetention?: string;
  storeUntil?: string; // Дата окончания хранения
}

export function checkCaseAgainstArticle(
  _caseTitle: string,
  caseRetention: string,
  _caseYear: number, // Год начала дела (или год создания)
  articleCode: string,
  _articleTitle: string,
  articleRetention: string,
  articleNote?: string
): CheckResult {
  const comparison = compareTerms(caseRetention, articleRetention);
  const normCase = normalizeTerm(caseRetention);
  const normArticle = normalizeTerm(articleRetention);

  // 1. Полное несоответствие статьи (код не тот или смысл完全不同)
  // В этой функции предполагаем, что статья уже найдена верно. Проверяем сроки.

  if (comparison === 'manual') {
    return {
      status: 'manual',
      message: 'Срок не удалось автоматически сравнить. Требуется проверка специалистом.',
      articleCode,
      scheduleRetention: articleRetention,
    };
  }

  if (comparison === 'mismatch') {
    // Особый случай: в деле "Постоянно", а в перечне срок, или наоборот
    if (normCase.isPermanent && !normArticle.isPermanent) {
      return {
        status: 'error',
        message: `В деле указан срок "Постоянно", а по перечню "${articleRetention}". Расхождение.`,
        articleCode,
        scheduleRetention: articleRetention,
      };
    }
    if (!normCase.isPermanent && normArticle.isPermanent) {
       return {
        status: 'warning', // Или error, зависит от строгости. Обычно если перечнем положено постоянно, а вы хотите уничтожить - это ошибка.
        message: `По перечню срок "Постоянно", а в деле указан "${caseRetention}". Нельзя уничтожать.`,
        articleCode,
        scheduleRetention: articleRetention,
      };
    }
    
    return {
      status: 'error',
      message: `Расхождение сроков: в деле "${caseRetention}", по перечню "${articleRetention}".`,
      articleCode,
      scheduleRetention: articleRetention,
    };
  }

  // Совпадение типов. Теперь проверяем даты истечения для актов уничтожения
  // Логика: Срок хранения истек, если (Год дела + Срок) < Текущий год
  // Но здесь мы просто возвращаем OK, детали дат считаются в актах
  
  let message = 'Соответствует';
  let status: 'ok' | 'warning' = 'ok';

  if (articleNote && articleNote.toLowerCase().includes('эпк')) {
    status = 'warning';
    message = 'Требуется заключение ЭПК перед уничтожением.';
  } else if (articleNote && articleNote.toLowerCase().includes('условие')) {
    status = 'warning';
    message = 'Уничтожение допустимо при выполнении условия: ' + articleNote;
  }

  return {
    status,
    message,
    articleCode,
    scheduleRetention: articleRetention,
  };
}