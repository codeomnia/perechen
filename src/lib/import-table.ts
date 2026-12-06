export interface ImportedRow {
  rowNumber: number;
  values: Record<string, string>;
}

export interface ImportedTable {
  headers: string[];
  rows: ImportedRow[];
}

function stringValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  return String(value).trim();
}

export async function parseTableFile(file: File): Promise<ImportedTable> {
  const lowerName = file.name.toLowerCase();
  let rows: unknown[][];

  if (lowerName.endsWith('.csv')) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      text = new TextDecoder('windows-1251').decode(bytes);
    }
    rows = parseCsv(text);
  } else {
    const { default: readXlsxFile } = await import('read-excel-file/browser');
    const sheets = await readXlsxFile(file);
    rows = sheets[0]?.data ?? [];
  }

  if (rows.length === 0) return { headers: [], rows: [] };
  const headers = rows[0].map((value, index) => stringValue(value) || `Колонка ${index + 1}`);
  const importedRows = rows.slice(1).filter((row) => row.some((value) => stringValue(value))).map((row, offset) => ({
    rowNumber: offset + 2,
    values: Object.fromEntries(headers.map((header, index) => [header, stringValue(row[index])])),
  }));

  return { headers, rows: importedRows };
}

export function parseImportedTable(file: File): Promise<ImportedTable> {
  return parseTableFile(file);
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        value += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === ',' && !quoted) {
      row.push(value);
      value = '';
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && text[index + 1] === '\n') index += 1;
      row.push(value);
      if (row.some((cell) => cell.length > 0)) rows.push(row);
      row = [];
      value = '';
    } else {
      value += character;
    }
  }

  if (value || row.length > 0) {
    row.push(value);
    if (row.some((cell) => cell.length > 0)) rows.push(row);
  }
  return rows;
}
