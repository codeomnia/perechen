import { describe, expect, it } from 'vitest';
import { detectColumnBounds, groupIntoLines, linesToRows, type PdfTextItem } from './import-pdf';

describe('разбор PDF', () => {
  it('группирует фрагменты в строки и восстанавливает колонки по рамке', () => {
    const items: PdfTextItem[] = [
      { str: '│', x: 100, y: 700, width: 6 },
      { str: '│', x: 140, y: 700, width: 6 },
      { str: '│', x: 400, y: 700, width: 6 },
      { str: '1', x: 106, y: 680, width: 6 },
      { str: 'Договоры', x: 150, y: 680, width: 48 },
      { str: '5 лет', x: 402, y: 680, width: 36 },
    ];

    const lines = groupIntoLines(items);
    const bounds = detectColumnBounds(lines);
    const rows = linesToRows(lines, bounds);

    expect(bounds).toEqual([100, 140, 400]);
    expect(rows[0]).toEqual(['1', 'Договоры', '5 лет']);
  });
});
