import * as XLSX from 'xlsx';

export interface ParsedCase {
  code: string;
  title: string;
  retention: string;
  note: string;
  year?: number;
}

export async function parseNomenclatureFile(file: File): Promise<ParsedCase[]> {
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: 'array' });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  
  // Преобразуем в JSON (массив массивов)
  const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as any[][];
  
  if (jsonData.length < 2) throw new Error('Файл пуст или не содержит данных');

  // Пытаемся определить заголовки
  const headers = jsonData[0].map((h: any) => String(h).toLowerCase());
  
  const findColIndex = (keywords: string[]) => {
    return headers.findIndex((h: any) => keywords.some(k => h.includes(k)));
  };

  const idxCode = findColIndex(['код', '№', 'индекс', 'позиция']);
  const idxTitle = findColIndex(['название', 'заголовок', 'дело', 'наименование']);
  const idxRetention = findColIndex(['срок', 'хранить', 'лет']);
  const idxNote = findColIndex(['примечание', 'статья', 'основание']);
  const idxYear = findColIndex(['год', 'дата', 'за']);

  const cases: ParsedCase[] = [];

  for (let i = 1; i < jsonData.length; i++) {
    const row = jsonData[i];
    if (!row || row.length === 0) continue;

    const getCode = () => (idxCode >= 0 ? String(row[idxCode] || '') : '');
    const getTitle = () => (idxTitle >= 0 ? String(row[idxTitle] || '') : '');
    const getRet = () => (idxRetention >= 0 ? String(row[idxRetention] || '') : '');
    const getNote = () => (idxNote >= 0 ? String(row[idxNote] || '') : '');
    
    let yearVal: number | undefined;
    if (idxYear >= 0) {
      const yearStr = String(row[idxYear] || '');
      const match = yearStr.match(/\d{4}/);
      if (match) yearVal = parseInt(match[0], 10);
    }

    // Пропускаем полностью пустые строки
    if (!getCode() && !getTitle()) continue;

    cases.push({
      code: getCode(),
      title: getTitle(),
      retention: getRet(),
      note: getNote(),
      year: yearVal,
    });
  }

  return cases;
}

export async function parseActFile(file: File): Promise<any[]> {
  // Для актов структура похожая, но могут быть другие названия колонок
  // Возвращаем сырые данные, маппинг делается в UI
  return parseNomenclatureFile(file); 
}