#!/usr/bin/env node
/**
 * Восстанавливает таблицу перечня из PDF-файла в виде TSV:
 * номер статьи, вид документа, срок хранения, примечания.
 *
 * pdfjs-dist отдаёт фрагменты текста с координатами; символы моноширинные,
 * поэтому каждый фрагмент можно отнести к колонке по X-координате.
 *
 * У выгрузок КонсультантПлюс рамка шапки не совпадает с фактическими
 * колонками данных, а длинные значения срока хранения выходят за границы
 * рамки. Поэтому колонки определяются по началу фрагментов, а строки
 * склеиваются в статьи до появления следующего номера статьи.
 *
 * Использование:
 *   node scripts/extract-pdf-table.mjs --input файл.pdf --output файл.tsv
 */
import { readFile, writeFile } from 'node:fs/promises';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

const BOX = /[\u2500-\u257F]/;
const CYRILLIC = /[\u0400-\u04FF]/;
const ARTICLE_COLUMN = 5;
const TITLE_COLUMN = 43;
const RETENTION_COLUMN = 55;

const CP1251_BYTES = (() => {
  const decoder = new TextDecoder('windows-1251');
  const table = new Map();
  const bytes = new Uint8Array(256);
  for (let index = 0; index < 256; index += 1) bytes[index] = index;
  const characters = decoder.decode(bytes);
  for (let index = 0; index < 256; index += 1) table.set(characters[index], index);
  return table;
})();

/** Возвращает исходный текст, если строки пришли с испорченной кодировкой. */
export function decodeLegacyText(value) {
  if (!value || !CYRILLIC.test(value)) return value;
  const bytes = [];
  for (const character of value) {
    const byte = CP1251_BYTES.get(character);
    bytes.push(byte === undefined ? 0x3f : byte);
  }
  const decoded = Buffer.from(bytes).toString('utf8');
  const text = decoded.includes('\uFFFD') ? value : decoded;
  // В шрифте выгрузки цифра «3» иногда отображается кириллической «З» («З г.»).
  return text.replace(/(?<![\p{L}])З(?=\s|\.|$)/gu, '3');
}

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function parseArguments(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 2) {
    options[args[index].replace(/^--/, '')] = args[index + 1];
  }
  if (!options.input || !options.output) {
    throw new Error('Использование: node scripts/extract-pdf-table.mjs --input файл.pdf --output файл.tsv');
  }
  return options;
}

function joinCell(previous, text, hyphenated) {
  if (!previous) return text;

  // Дефис переноса сохраняем: в исходных перечнях он тоже остаётся в тексте
  // статьи («финансово-хозяйственной», «пожаротени-ческого»).
  if (hyphenated || previous.endsWith('-')) return previous + text;
  return `${previous} ${text}`;
}

const NUMBERED_HEADING = /^(?:\d+(?:[.-]\d+)*\.\s*\S|[IVXLCDM]+\.\s*\S|(?:раздел|глава|часть)\b)/iu;

// Служебные подписи сайта-источника, которые попадают в текстовый слой выгрузки.
const SOURCE_NOISE = /^(?:Поиск|Предложения)$|^Поиск(?:\s|$)|^Внимание!|^Последнее обновление|^Всего документов|^Скачать документ/u;

/** Заголовок, который начинается с номера раздела (а не просто набран заглавными). */
function startsHeading(text) {
  return NUMBERED_HEADING.test(text.trim().replace(/^@\s*/u, ''));
}

/**
 * @returns {{ article: string, cells: string[], text: string }}
 */
function lineCells(lineItems, origin, charWidth) {
  const sorted = [...lineItems].sort((a, b) => a.x - b.x);
  const cells = ['', '', '', ''];
  const lastEnd = [null, null, null, null];

  for (const item of sorted) {
    const text = item.text.trim();
    if (!text) continue;
    const column = Math.round((item.x - origin) / charWidth);
    let target = 3;
    if (column < ARTICLE_COLUMN) target = 0;
    else if (column < TITLE_COLUMN) target = 1;
    else if (column < RETENTION_COLUMN) target = 2;

    const gap = lastEnd[target] === null ? Infinity : item.x - lastEnd[target];
    const contiguous = gap < charWidth * 0.75;
    cells[target] = joinCell(cells[target], text, contiguous);
    lastEnd[target] = item.x + item.width;
  }

  return {
    article: cells[0],
    cells: cells.slice(1),
    text: cells.filter(Boolean).join(' ').trim(),
  };
}

export async function extractPdfTable(pdfBytes) {
  const document = await getDocument({
    data: new Uint8Array(pdfBytes),
    useSystemFonts: true,
    disableFontFace: true,
  }).promise;

  const pages = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();
    pages.push(content.items
      .filter((item) => item.str)
      .map((item) => ({
        x: item.transform[4],
        y: Math.round(item.transform[5] * 2) / 2,
        text: decodeLegacyText(item.str),
        width: item.width ?? 0,
      })));
  }

  const allItems = pages.flat();
  const textWidths = allItems
    .filter((item) => item.width && item.text.trim().length > 1 && !BOX.test(item.text))
    .map((item) => item.width / item.text.length);
  const charWidth = median(textWidths) || 6;

  // Сетка символов общая для всех страниц: начало берём по рамке шапки,
  // которая есть только на первой странице.
  const boxItems = allItems.filter((item) => BOX.test(item.text));
  const origin = boxItems.length ? Math.min(...boxItems.map((item) => item.x)) : 0;

  const frameTops = allItems.filter((item) => item.text.includes('\u250c')).map((item) => item.y);
  const frameBottoms = allItems.filter((item) => item.text.includes('\u2514')).map((item) => item.y);
  // В PDF координата Y растёт вверх: верхняя граница рамки имеет больший Y.
  const frameTop = frameTops.length ? Math.max(...frameTops) : undefined;
  const frameBottom = frameBottoms.length ? Math.min(...frameBottoms) : undefined;
  const headerPage = frameTop === undefined ? -1 : pages.findIndex((items) =>
    items.some((item) => item.text.includes('\u250c')),
  );

  const rows = [];
  let current = null;
  let pendingHeading = null;

  const flush = () => {
    if (!current) return;
    rows.push([current.article, ...current.cells].join('\t'));
    current = null;
  };

  const pushHeading = (value) => {
    flush();
    const text = value
      .replace(/^@\s*/u, '')
      .replace(/^(\d+(?:\.\d+)*\.)\s*/u, '$1 ')
      .replace(/^([IVXLCDM]+\.)\s*/u, '$1 ')
      .replace(/(\p{L})\s+-(\p{L})/gu, '$1-$2');
    // Ведущая табуляция оставляет у заголовка единственную заполненную
    // ячейку во второй колонке, чтобы parse-lists не принял «1.1. Название»
    // за статью с индексом 1.1.
    rows.push(`\t${text}`);
    pendingHeading = rows.length - 1;
  };

  pages.forEach((items, index) => {
    const skipAboveY = index === headerPage && frameTop !== undefined && frameBottom !== undefined
      ? frameBottom
      : undefined;

    const lines = new Map();
    for (const item of items) {
      if (BOX.test(item.text)) continue;
      if (skipAboveY !== undefined && item.y > skipAboveY) continue;
      const text = item.text.replace(/\s+$/u, '');
      if (!text.trim()) continue;
      const key = String(item.y);
      if (!lines.has(key)) lines.set(key, []);
      lines.get(key).push(item);
    }

    // Подпись сайта-источника идёт в самом низу последней страницы после таблицы.
    let footer = false;

    for (const [, lineItems] of [...lines.entries()].sort((a, b) => Number(b[0]) - Number(a[0]))) {
      const sorted = [...lineItems].sort((a, b) => a.x - b.x);
      const first = sorted[0];
      const firstColumn = Math.round((first.x - origin) / charWidth);
      const firstText = first.text.trim();
      const { article, cells, text } = lineCells(sorted, origin, charWidth);

      if (/^Поиск(?:\s|$)/u.test(text)) footer = true;
      if (footer) continue;

      // Служебные подписи сайта-источника.
      if (SOURCE_NOISE.test(text)) continue;

      // Сноски, подписи и служебные строки выгрузки начинаются левее колонки статьи.
      // Исключение — статьи и заголовки разделов, которые тоже могут начинаться рано.
      if (
        firstColumn < ARTICLE_COLUMN
        && !/^\d{1,4}$/u.test(firstText)
        && !startsHeading(text)
      ) continue;

      if (article && /^\d{1,4}$/u.test(article) && (cells[0] || cells[1] || cells[2])) {
        flush();
        pendingHeading = null;
        current = {
          article,
          cells: cells.map((cell) => cell.trim()),
        };
        continue;
      }

      // Нумерованный заголовок всегда начинает новый раздел. Заголовок без номера
      // (продолжение набранного заглавными) приклеиваем к предыдущему заголовку.
      if (startsHeading(text)) {
        pushHeading(text);
        continue;
      }

      if (pendingHeading !== null) {
        rows[pendingHeading] = joinCell(rows[pendingHeading], text, false);
        continue;
      }

      if (!current) continue;
      for (let cellIndex = 0; cellIndex < cells.length; cellIndex += 1) {
        const value = cells[cellIndex].trim();
        if (!value) continue;
        current.cells[cellIndex] = joinCell(current.cells[cellIndex], value, false);
      }
    }
  });

  flush();
  return rows.join('\n');
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'))) {
  const options = parseArguments(process.argv.slice(2));
  const bytes = await readFile(options.input);
  const text = await extractPdfTable(bytes);
  await writeFile(options.output, text + '\n', 'utf8');
  console.log(JSON.stringify({ output: options.output, rows: text.split('\n').length }));
}
