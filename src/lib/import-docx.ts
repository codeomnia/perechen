import type { ImportRow } from './import-rows';

const ZIP_END = 0x06054b50;
const ZIP_CENTRAL = 0x02014b50;

function readUint16(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function readUint32(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

/** Находит и распаковывает один файл из ZIP-архива (docx — это zip). */
export async function readZipEntry(bytes: Uint8Array, entryName: string): Promise<Uint8Array | null> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  let endOffset = -1;
  for (let offset = bytes.length - 22; offset >= 0; offset -= 1) {
    if (readUint32(view, offset) === ZIP_END) {
      endOffset = offset;
      break;
    }
  }
  if (endOffset < 0) throw new Error('Файл не похож на ZIP-архив (повреждён или не поддерживается).');

  const entryCount = readUint16(view, endOffset + 10);
  let offset = readUint32(view, endOffset + 16);

  for (let index = 0; index < entryCount; index += 1) {
    if (readUint32(view, offset) !== ZIP_CENTRAL) break;

    const method = readUint16(view, offset + 10);
    const compressedSize = readUint32(view, offset + 20);
    const nameLength = readUint16(view, offset + 28);
    const extraLength = readUint16(view, offset + 30);
    const commentLength = readUint16(view, offset + 32);
    const localOffset = readUint32(view, offset + 42);
    const name = new TextDecoder('utf-8').decode(bytes.subarray(offset + 46, offset + 46 + nameLength));

    if (name === entryName) {
      const localNameLength = readUint16(view, localOffset + 26);
      const localExtraLength = readUint16(view, localOffset + 28);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const data = bytes.subarray(dataStart, dataStart + compressedSize);

      if (method === 0) return data.slice();
      if (method !== 8) throw new Error('Неподдерживаемый метод сжатия в документе Word.');

      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Браузер не поддерживает распаковку документов DOCX. Сохраните документ как XLSX или PDF.');
      }

      const stream = new Blob([data as BlobPart]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }

    offset += 46 + nameLength + extraLength + commentLength;
  }

  return null;
}

/**
 * Разбирает XML документа Word в строки таблиц и абзацев.
 * Табуляция и перевод строки внутри ячейки превращаются в разделители.
 */
export function docxXmlToRows(xml: string): ImportRow[] {
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.querySelector('parsererror')) throw new Error('Не удалось прочитать разметку документа Word.');

  const rows: ImportRow[] = [];

  const textOf = (node: Node): string => {
    let text = '';
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 3) {
        text += child.textContent ?? '';
      } else if (child.nodeType === 1) {
        const element = child as Element;
        const tag = element.nodeName;
        if (tag === 'w:tab') text += '\t';
        else if (tag === 'w:br' || tag === 'w:cr') text += ' ';
        else text += textOf(child);
      }
    }
    return text.replace(/\s+/g, ' ').trim();
  };

  for (const table of Array.from(document.getElementsByTagName('w:tbl'))) {
    for (const row of Array.from(table.getElementsByTagName('w:tr'))) {
      const cells: string[] = [];
      for (const cell of Array.from(row.getElementsByTagName('w:tc'))) {
        cells.push(textOf(cell));
      }
      if (cells.some(Boolean)) rows.push(cells);
    }
  }

  if (!rows.length) {
    for (const paragraph of Array.from(document.getElementsByTagName('w:p'))) {
      const text = textOf(paragraph);
      if (text) rows.push([text]);
    }
  }

  return rows;
}

/** Разбирает DOCX в строки документа. */
export async function extractDocxRows(file: File): Promise<ImportRow[]> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const xmlBytes = await readZipEntry(bytes, 'word/document.xml');
  if (!xmlBytes) throw new Error('В документе не найден основной текст (word/document.xml).');
  const xml = new TextDecoder('utf-8').decode(xmlBytes);
  return docxXmlToRows(xml);
}
