import * as XLSX from 'xlsx';
import { saveFile } from './fs-helper';

export async function exportNomenclatureCheckToXlsx(results: any[], fileName: string) {
  const ws = XLSX.utils.json_to_sheet(results);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Проверка');
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  await saveFile(fileName, new Uint8Array(wbout));
}