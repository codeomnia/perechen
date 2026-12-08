import type { ParsedCase } from './import-table';

/** Строка документа: массив ячеек (№, наименование, срок, примечание). */
export type ImportRow = string[];

/** Признак того, что ячейка содержит номер статьи. */
const ARTICLE_CELL = /^\d{1,4}$/;

export function isArticleCell(value: string): boolean {
  return ARTICLE_CELL.test(value.trim());
}

/**
 * Склеивает многострочные позиции: строка с номером статьи начинает
 * новую позицию, последующие строки дописываются к ней.
 */
export function mergeArticleRows(rows: ImportRow[]): ImportRow[] {
  const merged: ImportRow[] = [];
  let current: ImportRow | null = null;

  for (const row of rows) {
    const cells = row.map((cell) => cell.trim());
    const first = cells[0] ?? '';

    if (isArticleCell(first) && cells.slice(1).some(Boolean)) {
      if (current) merged.push(current);
      current = cells;
      continue;
    }

    if (!current) {
      if (cells.some(Boolean)) merged.push(cells);
      continue;
    }

    for (let index = 0; index < cells.length; index += 1) {
      const value = cells[index];
      if (!value) continue;
      const previous = current[index] ?? '';
      current[index] = previous ? previous + ' ' + value : value;
    }
  }

  if (current) merged.push(current);
  return merged;
}

/** Ищет строку заголовков среди первых строк документа. */
export function findHeaderRow(rows: ImportRow[]): number {
  const limit = Math.min(rows.length, 8);
  for (let index = 0; index < limit; index += 1) {
    const text = rows[index].join(' ').toLowerCase();
    const hasTitle = /наименование|название|заголовок|документ|дело|вид/.test(text);
    const hasExtra = /срок|хранен|примеч|статья|количеств|год/.test(text);
    if (hasTitle && hasExtra) return index;
  }
  return -1;
}

/**
 * Преобразует строки документа в позиции номенклатуры.
 * Колонки определяются по строке заголовков, а при её отсутствии
 * используется порядок «№, наименование, срок хранения, примечание».
 */
export function rowsToCases(rows: ImportRow[]): ParsedCase[] {
  if (!rows.length) return [];

  const headerIndex = findHeaderRow(rows);
  const header = headerIndex >= 0 ? rows[headerIndex] : null;
  const body = headerIndex >= 0 ? rows.slice(headerIndex + 1) : rows;

  const columns = resolveColumns(header);

  const cases: ParsedCase[] = [];
  for (const row of body) {
    const cells = columns.map((column) => (column === undefined ? '' : (row[column] ?? '').trim()));
    const [index, title, retention, note, extra] = cells;

    if (!title && !index && !retention) continue;
    if (/^(?:№|номер|индекс|статья)$/i.test(index)) continue;

    const yearMatch = note.match(/\b(19|20)\d{2}\b/) ?? retention.match(/\b(19|20)\d{2}\b/);
    const quantityMatch =
      note.match(/(\d+)\s*(?:шт|экз|дел)/i) ?? note.match(/кол-?во\s*:?\s*(\d+)/i);

    cases.push({
      code: index,
      title,
      retention,
      note: note.replace(/\b(?:кол-во|количество)\s*:?\s*\d+\s*(?:шт|экз|дел)?\s*/iu, '').trim(),
      articleIndex: extra,
      quantity: quantityMatch ? parseInt(quantityMatch[1], 10) : undefined,
      year: yearMatch ? parseInt(yearMatch[0], 10) : undefined,
    });
  }

  return cases;
}

/** Номера колонок: №, наименование, срок, примечание, статья перечня. */
function resolveColumns(header: ImportRow | null): (number | undefined)[] {
  if (!header) return [0, 1, 2, 3, undefined];

  const find = (patterns: RegExp[]): number | undefined => {
    const index = header.findIndex((cell) => patterns.some((pattern) => pattern.test(cell.toLowerCase())));
    return index >= 0 ? index : undefined;
  };

  const index = find([/^(?:№|n|no|номер|индекс)/]);
  const title = find([/наименование|название|заголовок|вид документа|^документ|^дело/]);
  const retention = find([/срок|хранен/]);
  const note = find([/примеч|примечание/]);
  const article = find([/статья|статьи|перечень|основание/]);

  return [index ?? 0, title ?? 1, retention ?? 2, note ?? 3, article];
}
