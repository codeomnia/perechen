import type * as XLSXTypes from 'xlsx';

export interface ParsedCase {
  /** Номер позиции (например «01-03» или «1.2»). */
  code: string;
  /** Заголовок дела. */
  title: string;
  /** Срок хранения, как он указан в файле. */
  retention: string;
  /** Примечание из файла. */
  note: string;
  /** Номер статьи перечня, если указан отдельной колонкой. */
  articleIndex: string;
  /** Количество дел. */
  quantity?: number;
  /** Год создания дела. */
  year?: number;
}

export interface ColumnMapping {
  index?: number;
  title?: number;
  retention?: number;
  articleIndex?: number;
  note?: number;
  year?: number;
  quantity?: number;
}

export interface ParsedTable {
  rows: ParsedCase[];
  headers: string[];
  mapping: ColumnMapping;
}

interface FieldRule {
  field: keyof ColumnMapping;
  keywords: string[];
  required: boolean;
}

const RULES: FieldRule[] = [
  {
    field: 'title',
    required: true,
    keywords: [
      'наименование дела',
      'название дела',
      'заголовок дела',
      'наименование',
      'название',
      'заголовок',
      'дело',
      'документы',
    ],
  },
  {
    field: 'retention',
    required: true,
    keywords: ['срок хранения', 'сроки хранения', 'срок', 'хранить', 'лет'],
  },
  {
    field: 'articleIndex',
    required: false,
    keywords: ['статья перечня', 'номер статьи', 'статья', 'пункт перечня', 'перечень', 'основание'],
  },
  { field: 'note', required: false, keywords: ['примечание', 'примеч', 'заметка', 'комментарий'] },
  { field: 'year', required: false, keywords: ['год создания', 'год', 'дата'] },
  { field: 'quantity', required: false, keywords: ['количество', 'кол-во', 'кол во', 'шт', 'экз'] },
  { field: 'index', required: false, keywords: ['номер дела', 'индекс', '№ дела', 'номер', 'п/п', 'поз', 'код'] },
];

function normalizeHeader(value: unknown): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"']/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Определяет колонки файла по заголовкам. */
export function detectColumns(headers: string[]): ColumnMapping {
  const normalized = headers.map(normalizeHeader);
  const used = new Set<number>();
  const mapping: ColumnMapping = {};

  for (const rule of RULES) {
    let bestIndex = -1;
    let bestScore = 0;

    normalized.forEach((header, index) => {
      if (used.has(index) || !header) return;
      let score = 0;
      for (const keyword of rule.keywords) {
        if (header === keyword) score = Math.max(score, 100);
        else if (header.includes(keyword)) score = Math.max(score, 50 + keyword.length);
      }
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    });

    if (bestIndex >= 0 && (bestScore >= 50 || rule.required)) {
      mapping[rule.field] = bestIndex;
      used.add(bestIndex);
    }
  }

  return mapping;
}

function cellText(value: unknown, header: string): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    if (header.includes('лет')) return value + ' лет';
    if (header.includes('мес')) return value + ' мес.';
    return String(value);
  }
  if (typeof value === 'boolean') return value ? 'да' : 'нет';
  return String(value).trim();
}

async function readWorkbook(file: File): Promise<XLSXTypes.WorkBook> {
  const XLSX = await import('xlsx');
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || name.endsWith('.txt')) {
    const text = await file.text();
    return XLSX.read(text, { type: 'string', raw: false });
  }
  const buffer = await file.arrayBuffer();
  return XLSX.read(buffer, { type: 'array' });
}

/** Разбирает лист Excel/CSV в строки номенклатуры либо акта. */
export async function parseTable(file: File): Promise<ParsedTable> {
  const XLSX = await import('xlsx');
  const workbook = await readWorkbook(file);
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('Файл не содержит ни одного листа');

  const sheet = workbook.Sheets[sheetName];
  const raw = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, blankrows: false, defval: '' });

  if (raw.length < 2) throw new Error('Файл пуст или не содержит данных');

  const headers = (raw[0] ?? []).map((header) => String(header ?? '').trim());
  const mapping = detectColumns(headers);

  if (mapping.title === undefined) {
    throw new Error(
      'Не удалось определить колонку с наименованием дела. Проверьте заголовки: ' + headers.join(', '),
    );
  }

  const rows: ParsedCase[] = [];

  for (let index = 1; index < raw.length; index++) {
    const row = raw[index] ?? [];
    const read = (column: number | undefined): string =>
      column === undefined ? '' : cellText(row[column], normalizeHeader(headers[column] ?? ''));

    const title = read(mapping.title);
    const position = read(mapping.index);
    const retention = read(mapping.retention);
    const note = read(mapping.note);
    const articleIndex = read(mapping.articleIndex);

    if (!title && !position && !retention) continue;

    const yearText = read(mapping.year);
    const yearMatch = yearText.match(/\d{4}/);
    const quantityText = read(mapping.quantity);
    const quantityMatch = quantityText.match(/\d+/);

    rows.push({
      code: position,
      title,
      retention,
      note,
      articleIndex,
      quantity: quantityMatch ? parseInt(quantityMatch[0], 10) : undefined,
      year: yearMatch ? parseInt(yearMatch[0], 10) : undefined,
    });
  }

  return { rows, headers, mapping };
}

/** Разбирает файл номенклатуры дел. */
export async function parseNomenclatureFile(file: File): Promise<ParsedCase[]> {
  const { rows } = await parseTable(file);
  return rows;
}

/** Разбирает файл акта об уничтожении. */
export async function parseActFile(file: File): Promise<ParsedCase[]> {
  const { rows } = await parseTable(file);
  return rows;
}

/**
 * Универсальный разбор файла номенклатуры или акта.
 *
 * Поддерживаются табличные форматы (Excel, CSV), документы Word
 * (DOC, DOCX) и PDF — для последних восстанавливается таблица из
 * текстового слоя.
 */
export async function parseImportFile(file: File): Promise<ParsedCase[]> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.pdf')) {
    const { extractPdfRows } = await import('./import-pdf');
    const { mergeArticleRows, rowsToCases } = await import('./import-rows');
    return rowsToCases(mergeArticleRows(await extractPdfRows(file)));
  }

  if (name.endsWith('.docx')) {
    const { extractDocxRows } = await import('./import-docx');
    const { mergeArticleRows, rowsToCases } = await import('./import-rows');
    return rowsToCases(mergeArticleRows(await extractDocxRows(file)));
  }

  if (name.endsWith('.doc')) {
    const { extractDocRows } = await import('./import-doc');
    const { mergeArticleRows, rowsToCases } = await import('./import-rows');
    return rowsToCases(mergeArticleRows(await extractDocRows(file)));
  }

  return parseNomenclatureFile(file);
}
