#!/usr/bin/env node
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { normalizeIndex } from '../src/utils/normalizeIndex.mjs';

const QUALIFIER_PATTERN =
  /(?<!\p{L})ЭПК(?!\p{L})|(?<!\p{L})после\s+[^;,]+|(?<!\p{L})в\s+организациях?\s+[^;,]+/giu;

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    );
}

function cellText(html) {
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<\/(?:p|div|li)>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' '),
  ).trim();
}

function htmlRows(source) {
  return [...source.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((match) => ({
    cells: [...match[1].matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)]
      .map((cell) => cellText(cell[1])),
    line: source.slice(0, match.index).split(/\r?\n/).length,
  }));
}

function textRows(source) {
  return source
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line, index) => {
      const articleLine = line.match(/^(\d+(?:[.-]\d+)*[.)]?)\s+(.+)$/);
      const cells = line.includes('\t') || line.includes('|')
        ? line.split(line.includes('\t') ? '\t' : '|').map((cell) => cell.trim())
        : articleLine
          ? [articleLine[1].replace(/[.)]$/, ''), articleLine[2].trim()]
          : [line.trim()];
      return { cells, line: index + 1 };
    })
    .filter(({ cells }) => cells.some(Boolean));
}

function fixedWidthRows(source) {
  const lines = source.split(/\r?\n/);
  const border = lines.find((line) => /┌[^┐]*┬[^┐]*┐/.test(line));
  if (!border) return null;

  const positions = [0, ...[...border.matchAll(/┬/g)].map(({ index }) => index - 1)];
  const rightEdge = border.indexOf('┐');
  if (rightEdge - 1 > positions.at(-1)) positions.push(rightEdge - 1);

  const firstContentLine = lines.findIndex((line) => line.includes('└'));
  const rows = [];
  let current = null;

  const flush = () => {
    if (current) rows.push(current);
    current = null;
  };

  const cellsFor = (line) => positions.slice(0, -1).map((start, index) =>
    line.slice(start, positions[index + 1]).replace(/[\x07\x0c]/g, '').trim(),
  );

  for (let index = Math.max(0, firstContentLine + 1); index < lines.length; index += 1) {
    const rawLine = lines[index].replace(/[\x07\x0c]/g, '');
    const heading = rawLine.match(/^\s*@\s*(.+?)\s*$/);
    if (heading) {
      flush();
      rows.push({ cells: [heading[1].trim()], line: index + 1 });
      continue;
    }

    if (!rawLine.trim() || /[┌┐└┘├┤┬┴─│]/.test(rawLine)) continue;
    const cells = cellsFor(rawLine);
    if (/^\d{1,4}$/.test(cells[0])) {
      flush();
      current = { cells, line: index + 1 };
      continue;
    }

    if (!current) continue;
    for (let cellIndex = 0; cellIndex < cells.length; cellIndex += 1) {
      const continuation = cells[cellIndex];
      if (!continuation) continue;
      const previous = current.cells[cellIndex] ?? '';
      current.cells[cellIndex] = previous
        ? `${previous}${/-$/.test(previous) ? '' : ' '}${continuation}`
        : continuation;
    }
  }

  flush();
  const articleRows = rows.filter(({ cells }) => /^\d{1,4}$/.test(cells[0] ?? ''));
  const plausiblePeriods = articleRows.filter(({ cells }) =>
    /^(?:постоянно|пост\.?\b|дмн\b|до минования|неогранич|\d+\s*(?:л\.?|г\.?|мес\.?|дн\.?|лет|год|месяц|день))/iu
      .test(cells[2] ?? ''),
  );
  if (articleRows.length >= 3 && plausiblePeriods.length / articleRows.length < 0.8) {
    throw new Error('Текстовая таблица не содержит надёжно разделённых колонок; проверьте исходный документ вручную.');
  }
  return rows;
}

function isSectionRow(cells) {
  const populatedCells = cells.filter(Boolean);
  if (populatedCells.length !== 1) return false;
  const text = populatedCells[0];
  return /^(?:раздел|глава|часть)(?:\s|$)/i.test(text) ||
    /^\d+(?:[.-]\d+)*\.\s*\S/u.test(text) ||
    /^[IVXLCDM]+[.)]\s+\S/i.test(text) ||
    (!isIndexCandidate(text) && !isHeader(text));
}

function isIndexCandidate(value) {
  return /^\d[\dA-Za-zА-Яа-яЁё.-]*[.)]?$/u.test(value.trim());
}

function isHeader(value) {
  return /^(?:№|номер|индекс|статья)(?:\s|$)/i.test(value.trim());
}

function isColumnNumberRow(cells) {
  const populatedCells = cells.filter(Boolean);
  return populatedCells.length >= 3 && populatedCells.every((value) => /^\d+$/.test(value));
}

function qualifiersFor(text) {
  return [...new Set([...text.matchAll(QUALIFIER_PATTERN)].map(([value]) => value.trim()))];
}

function articleFields(cells, labels = {}) {
  const periodEnd = cells.length >= 4 ? cells.length - 1 : cells.length;
  const retentionPeriod = retentionFromCells(cells, 2, periodEnd, 0, labels);
  const notes = cells.length >= 4 ? (cells.at(-1) ?? '') : '';
  return {
    retentionPeriod,
    notes,
    qualifiers: qualifiersFor(`${retentionPeriod}; ${notes}`),
  };
}

function retentionLabelsFor(rows) {
  for (const { cells } of rows.slice(0, 20)) {
    const categoryColumns = cells
      .map((value, index) => ({ value: value.trim(), index }))
      .filter(({ value }) =>
        /организац|мвд|подразделени|центральном аппарате|лечебно-профилактичес|санитарно/i.test(value),
      );
    if (categoryColumns.length === 0) continue;

    const labels = {};
    for (const { value, index } of categoryColumns) {
      if (index >= 2) labels[index] = value;
    }
    if (Object.keys(labels).length === 0 && categoryColumns.length >= 2) {
      labels[2] = categoryColumns[0].value;
      labels[3] = categoryColumns[1].value;
    }
    return labels;
  }
  return {};
}

function retentionFromCells(cells, start, end, labelOffset, labels) {
  return cells.slice(start, end)
    .map((value, offset) => {
      if (!value) return '';
      const label = labels[start + offset + labelOffset];
      return label ? `${label}: ${value}` : value;
    })
    .filter(Boolean)
    .join('; ');
}

function appendContinuation(article, label, retentionPeriod, notes = '') {
  const joinsHyphenatedWord = article.title.endsWith('-') &&
    !/^[А-ЯЁA-Zа-яёa-z]\)/u.test(label.trim());
  const lastTitleSeparator = article.title.lastIndexOf('; ');
  const previousTitlePart = article.title.slice(lastTitleSeparator < 0 ? 0 : lastTitleSeparator + 2);
  const retentionLabel = (joinsHyphenatedWord
    ? `${previousTitlePart}${label}`
    : label
  ).replace(/[;,]\s*$/u, '');

  article.title = joinsHyphenatedWord
    ? `${article.title}${label}`
    : [article.title.replace(/;\s*$/u, ''), label].filter(Boolean).join('; ');
  if (retentionPeriod) {
    article.retentionPeriod = [article.retentionPeriod, `${retentionLabel}: ${retentionPeriod}`]
      .filter(Boolean)
      .join('; ');
  }
  if (notes) {
    article.notes = [article.notes, `${label}: ${notes}`].filter(Boolean).join('; ');
  }
  article.qualifiers = [...new Set([
    ...(article.qualifiers ?? []),
    ...qualifiersFor(`${retentionPeriod}; ${notes}`),
  ])];
  article.needsReview = !article.title || !article.retentionPeriod;
}

function sectionDepth(heading) {
  if (/^(?:раздел|часть)(?:\s|$)/i.test(heading)) return 0;
  const numericHeading = heading.match(/^(\d+(?:[.-]\d+)*)\.\s*\S/u);
  return numericHeading ? numericHeading[1].split(/[.-]/).length : 1;
}

function splitIndex(index) {
  return index.split('.').map(Number);
}

function findNumberingGaps(articles) {
  const gaps = [];
  const numbered = articles.filter((article) => normalizeIndex(article.index));

  for (let position = 1; position < numbered.length; position += 1) {
    const previous = numbered[position - 1].index;
    const current = numbered[position].index;
    const left = splitIndex(previous);
    const right = splitIndex(current);

    if (left.length !== right.length || left.slice(0, -1).some((part, index) => part !== right[index])) {
      continue;
    }

    const difference = right.at(-1) - left.at(-1);
    if (difference < 2) continue;

    gaps.push({
      from: previous,
      to: current,
      missing: Array.from({ length: difference - 1 }, (_, index) =>
        [...left.slice(0, -1), left.at(-1) + index + 1].join('.'),
      ),
    });
  }

  return gaps;
}

export function parseListDocument(sourceText, metadata) {
  const rows = /<tr\b/i.test(sourceText)
    ? htmlRows(sourceText)
    : fixedWidthRows(sourceText) ?? textRows(sourceText);
  const retentionLabels = retentionLabelsFor(rows);
  const articles = [];
  const unrecognizedIndexes = [];
  let section = [];
  let lastArticle = null;

  for (const { cells, line } of rows) {
    const populatedCells = cells.filter(Boolean);
    if (populatedCells.length === 0) continue;
    if (isColumnNumberRow(cells)) continue;

    const rawIndexCell = cells[0]?.trim() ?? '';
    const continuationTitle = cells[1]?.trim() ?? '';
    const isUnindexedContinuation = Boolean(
      lastArticle &&
      !rawIndexCell &&
      continuationTitle &&
      (/^[а-яёa-z]/u.test(continuationTitle) || /^[А-ЯЁA-Z]\)/u.test(continuationTitle)),
    );

    if (!isUnindexedContinuation && isSectionRow(populatedCells)) {
      const heading = populatedCells[0];
      const depth = sectionDepth(heading);
      section = [...section.slice(0, depth), heading];
      lastArticle = null;
      continue;
    }

    const rawIndex = rawIndexCell.replace(/[.)]$/, '');
    if (isHeader(rawIndex)) continue;
    const index = normalizeIndex(rawIndex);
    const fields = articleFields(cells, retentionLabels);

    if (!index) {
      if (isIndexCandidate(rawIndex)) {
        unrecognizedIndexes.push({ value: rawIndex, line });
        articles.push({
          index: rawIndex,
          title: cells[1] ?? '',
          ...fields,
          section: [...section],
          needsReview: true,
        });
        lastArticle = articles.at(-1);
      } else if (lastArticle && /^[А-Яа-яA-Za-z]\)/u.test(rawIndexCell)) {
        const periodEnd = cells.length >= 4 ? cells.length - 1 : cells.length;
        appendContinuation(
          lastArticle,
          rawIndexCell,
          retentionFromCells(cells, 1, periodEnd, 1, retentionLabels),
          cells.length >= 4 ? (cells.at(-1) ?? '') : '',
        );
      } else if (!rawIndex && cells[1]?.trim()) {
        if (lastArticle) {
          const detail = cells[1].trim();
          appendContinuation(lastArticle, detail, fields.retentionPeriod, fields.notes);
          continue;
        }

        unrecognizedIndexes.push({ value: '(пустой индекс)', line });
        articles.push({
          index: '',
          title: cells[1].trim(),
          ...fields,
          section: [...section],
          needsReview: true,
        });
        lastArticle = articles.at(-1);
      }
      continue;
    }

    const title = cells[1] ?? '';
    articles.push({
      index,
      title,
      ...fields,
      section: [...section],
      needsReview: !title || !fields.retentionPeriod,
    });
    lastArticle = articles.at(-1);
  }

  const numberingGaps = findNumberingGaps(articles);
  return {
    list: metadata,
    articles,
    report: {
      articleCount: articles.length,
      articlesWithoutRetentionPeriod: articles.filter((article) => !article.retentionPeriod).length,
      unrecognizedIndexes,
      numberingGaps,
    },
  };
}

function parseArguments(args) {
  const options = {};
  for (let index = 0; index < args.length; index += 2) {
    const key = args[index];
    if (!key?.startsWith('--') || !args[index + 1]) {
      throw new Error('Использование: node scripts/parse-lists.mjs --input файл --output файл --code код --title название --source реквизиты');
    }
    options[key.slice(2)] = args[index + 1];
  }

  for (const key of ['input', 'output', 'code', 'title', 'source']) {
    if (!options[key]) throw new Error(`Не задан обязательный параметр --${key}.`);
  }
  if (options['source-status'] && !['confirmed', 'confirmation_required'].includes(options['source-status'])) {
    throw new Error('Параметр --source-status должен быть confirmed или confirmation_required.');
  }

  return options;
}

async function runCli(args) {
  const options = parseArguments(args);
  const source = await readFile(resolve(options.input), 'utf8');
  const document = parseListDocument(source, {
    code: options.code,
    title: options.title,
    source: options.source,
    sourceStatus: options['source-status'] ?? 'confirmation_required',
  });
  const outputPath = resolve(options.output);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify({ list: document.list, articles: document.articles }, null, 2)}\n`, 'utf8');

  console.log(JSON.stringify({ output: outputPath, ...document.report }, null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runCli(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
