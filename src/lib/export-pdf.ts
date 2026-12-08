import type { ExportRow } from './export-xlsx';

const STATUS_LABELS: Record<string, string> = {
  allowed: 'Уничтожение допустимо',
  conditional: 'Допустимо при условии',
  forbidden: 'Запрещено',
  needs_match: 'Сопоставить',
  manual: 'Ручная проверка',
};

/** Формирует PDF-протокол проверки акта. */
export async function exportActProtocolToPdf(
  results: ExportRow[],
  fileName: string,
  title = 'Протокол проверки акта'
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  doc.setFontSize(14);
  doc.text(title, 14, 12);

  doc.setFontSize(9);
  doc.text(
    'Приложение «Перечень» даёт рекомендации. Решение и ответственность за ЭПК остаётся за специалистом.',
    14,
    18,
  );

  autoTable(doc, {
    startY: 24,
    head: [['№', 'Позиция', 'Статья перечня', 'Срок по перечню', 'Хранить до', 'Статус', 'Комментарий']],
    body: results.map((row, index) => [
      row.index || index + 1,
      row.title,
      row.articleIndex ? row.articleIndex + ' ' + row.articleTitle : '—',
      row.retention,
      row.storeUntil ?? '—',
      STATUS_LABELS[row.status] ?? row.status,
      row.comment,
    ]),
    styles: { fontSize: 8, cellPadding: 1.5 },
    headStyles: { fillColor: [22, 78, 138] },
  });

  doc.save(fileName);
}
