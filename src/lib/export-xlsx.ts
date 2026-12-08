import { saveFile } from './fs-helper';

export interface ExportRow {
  index: string;
  title: string;
  retention: string;
  articleIndex: string;
  articleTitle: string;
  status: string;
  comment: string;
  storeUntil?: string;
}

const STATUS_LABELS: Record<string, string> = {
  allowed: 'Уничтожение допустимо',
  conditional: 'Допустимо при условии',
  forbidden: 'Запрещено',
  needs_match: 'Сопоставить',
  manual: 'Ручная проверка',
  match: 'Соответствует',
  ok: 'Соответствует',
  warning: 'Требует внимания',
  error: 'Расхождение',
};

const HEADERS = [
  '№ п/п',
  'Наименование дела',
  'Срок в деле',
  'Статья перечня',
  'Наименование статьи',
  'Хранить до',
  'Статус',
  'Комментарий',
];

async function buildWorkbook(rows: ExportRow[]) {
  const XLSX = await import('xlsx');

  const table: (string | number)[][] = [HEADERS];
  rows.forEach((row, index) => {
    table.push([
      row.index || index + 1,
      row.title,
      row.retention,
      row.articleIndex,
      row.articleTitle,
      row.storeUntil ?? '',
      STATUS_LABELS[row.status] ?? row.status,
      row.comment,
    ]);
  });

  const worksheet = XLSX.utils.aoa_to_sheet(table);
  worksheet['!cols'] = [
    { wch: 10 },
    { wch: 55 },
    { wch: 18 },
    { wch: 12 },
    { wch: 55 },
    { wch: 14 },
    { wch: 22 },
    { wch: 60 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Проверка');
  return workbook;
}

/** Выгружает результаты проверки номенклатуры в .xlsx. */
export async function exportNomenclatureCheckToXlsx(results: ExportRow[], fileName: string): Promise<void> {
  const workbook = await buildWorkbook(results);
  const XLSX = await import('xlsx');
  const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  await saveFile(fileName, new Uint8Array(out));
}

/** Выгружает протокол проверки акта в .xlsx. */
export async function exportActProtocolToXlsx(results: ExportRow[], fileName: string): Promise<void> {
  const workbook = await buildWorkbook(results);
  const XLSX = await import('xlsx');
  const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  await saveFile(fileName, new Uint8Array(out));
}
