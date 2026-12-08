import type { ImportRow } from './import-rows';

/** Фрагмент текста PDF с координатами. */
export interface PdfTextItem {
  str: string;
  x: number;
  y: number;
  width: number;
}

interface PdfLine {
  y: number;
  items: PdfTextItem[];
}

const BOX = /[\u2500-\u257F]/;

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Группирует фрагменты в строки по координате Y. */
export function groupIntoLines(items: PdfTextItem[], tolerance = 2): PdfLine[] {
  const lines: PdfLine[] = [];

  for (const item of items) {
    if (!item.str.trim()) continue;
    const line = lines.find((candidate) => Math.abs(candidate.y - item.y) <= tolerance);
    if (line) line.items.push(item);
    else lines.push({ y: item.y, items: [item] });
  }

  return lines.sort((a, b) => b.y - a.y);
}

/**
 * Границы колонок таблицы: по вертикальным линиям рамки, если они
 * есть, иначе — по заметным горизонтальным промежуткам между словами.
 */
export function detectColumnBounds(lines: PdfLine[]): number[] {
  const separators = new Set<number>();
  for (const line of lines) {
    for (const item of line.items) {
      if (BOX.test(item.str) && item.str.trim().length === 1) separators.add(Math.round(item.x));
    }
  }

  if (separators.size >= 2) {
    return [...separators].sort((a, b) => a - b);
  }

  const widths = lines
    .flatMap((line) => line.items)
    .filter((item) => item.str.trim().length > 1 && !BOX.test(item.str))
    .map((item) => item.width / item.str.length);
  const charWidth = median(widths) || 6;

  const gaps: { boundary: number; size: number }[] = [];
  for (const line of lines) {
    const items = [...line.items].sort((a, b) => a.x - b.x);
    for (let index = 1; index < items.length; index += 1) {
      const previous = items[index - 1];
      const current = items[index];
      const gap = current.x - (previous.x + previous.width);
      if (gap > charWidth * 2.5) gaps.push({ boundary: (previous.x + previous.width + current.x) / 2, size: gap });
    }
  }

  const boundaries = new Set<number>();
  for (const gap of gaps) {
    if (gap.size >= charWidth * 3) boundaries.add(Math.round(gap.boundary));
  }

  return [...boundaries].sort((a, b) => a - b);
}

/** Превращает строки PDF в строки документа с ячейками. */
export function linesToRows(lines: PdfLine[], bounds: number[]): ImportRow[] {
  const rows: ImportRow[] = [];

  for (const line of lines) {
    const items = [...line.items]
      .filter((item) => !BOX.test(item.str) || item.str.trim().length > 1)
      .sort((a, b) => a.x - b.x);

    if (!items.length) continue;

    const cells: string[] = [];
    for (const item of items) {
      // Разделители рамки задают границы: ячейка = промежуток между ними.
      let separatorsBefore = 0;
      for (const bound of bounds) {
        if (item.x >= bound) separatorsBefore += 1;
      }
      const target = Math.max(0, separatorsBefore - 1);
      cells[target] = cells[target] ? cells[target] + ' ' + item.str.trim() : item.str.trim();
    }
    rows.push(cells);
  }

  return rows;
}

/** Разбирает PDF в строки документа. */
export async function extractPdfRows(file: File): Promise<ImportRow[]> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const data = new Uint8Array(await file.arrayBuffer());
  const document = await pdfjs.getDocument({ data }).promise;

  const allItems: PdfTextItem[] = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();

    for (const item of content.items) {
      if (!('str' in item) || !item.str) continue;
      allItems.push({
        str: item.str,
        x: item.transform[4],
        y: item.transform[5],
        width: item.width ?? 0,
      });
    }
  }

  const lines = groupIntoLines(allItems);
  const bounds = detectColumnBounds(lines);
  return linesToRows(lines, bounds);
}
