import type { ImportRow } from './import-rows';

/**
 * Извлечение текста из старого формата Word 97-2003 (.doc).
 *
 * Формат двоичный, поэтому используется эвристика: файл читается как
 * UTF-16LE и из него выбираются читаемые фрагменты. Для точной разборки
 * таблиц сохраните документ в формате DOCX, XLSX или PDF.
 */
export function extractDocText(bytes: Uint8Array): string[] {
  const decoded = new TextDecoder('utf-16le').decode(bytes);
  const lines: string[] = [];

  for (const rawLine of decoded.split(/[\r\n\u0000\u0007]+/)) {
    const line = rawLine.replace(/[^\p{L}\p{N} ,.;:()\[\]«»-–—№%]/gu, ' ').replace(/\s+/g, ' ').trim();
    if (line.length < 3) continue;
    const letters = (line.match(/\p{L}/gu) ?? []).length;
    if (letters / line.length < 0.6) continue;
    lines.push(line);
  }

  return lines;
}

/** Разбирает DOC в строки документа. */
export async function extractDocRows(file: File): Promise<ImportRow[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return extractDocText(bytes).map((line) => [line]);
}
