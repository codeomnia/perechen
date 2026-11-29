import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseListDocument } from '../../scripts/parse-lists.mjs';

const fixturePath = fileURLToPath(new URL('./fixtures/list-parser.html', import.meta.url));

describe('парсер перечней', () => {
  it('сохраняет разделы, сроки и примечания, а также сообщает об аномалиях', async () => {
    const source = await readFile(fixturePath, 'utf8');
    const result = parseListDocument(source, {
      code: 'fixture-list',
      title: 'Проверочный перечень',
      source: 'Тестовый фрагмент',
      sourceStatus: 'confirmation_required',
    });

    expect(result.articles).toHaveLength(3);
    expect(result.articles[0]).toMatchObject({
      index: '1.1',
      title: 'Приказы по личному составу',
      retentionPeriod: '75 лет',
      notes: 'ЭПК; после увольнения',
      section: ['Раздел I. Документы управления'],
      qualifiers: ['ЭПК', 'после увольнения'],
      needsReview: false,
    });
    expect(result.articles[1]).toMatchObject({
      index: '1.3',
      retentionPeriod: '',
      notes: 'В организациях ведомства',
      needsReview: true,
    });
    expect(result.report).toMatchObject({
      articleCount: 3,
      articlesWithoutRetentionPeriod: 1,
      unrecognizedIndexes: [{ value: '01-X', line: 5 }],
      numberingGaps: [{ from: '1.1', to: '1.3', missing: ['1.2'] }],
    });
  });

  it('разбирает табличный текст без HTML-разметки', () => {
    const result = parseListDocument(
      'Раздел I. Документы управления\n01-02\tЖурнал регистрации\t5 лет\tПосле закрытия',
      {
        code: 'text-list',
        title: 'Текстовый перечень',
        source: 'Тестовый фрагмент',
        sourceStatus: 'confirmation_required',
      },
    );

    expect(result.articles).toMatchObject([
      {
        index: '1.2',
        title: 'Журнал регистрации',
        retentionPeriod: '5 лет',
        notes: 'После закрытия',
        section: ['Раздел I. Документы управления'],
      },
    ]);
  });

  it('сохраняет строки с пустым индексом и несколько сроков хранения', () => {
    const result = parseListDocument(
      [
        'Номер статьи\tВид документа\tСрок хранения\tСрок хранения\tПримечание',
        '1\t2\t3\t4\t5',
        '\tРаздел 1. Документы управления\t\t\t',
        '\t\tВ организациях с передачей в архив\tВ остальных организациях\t',
        '\tПротоколы заседаний\tПостоянно\t10 лет\tЭПК',
        '1\tПриказы по личному составу\t75 лет\t\tЭПК',
        '\tа) по основной деятельности\tПостоянно\t10 лет\t',
        'б) в остальных организациях\tДо минования надобности\tДо минования надобности',
      ].join('\n'),
      {
        code: 'multi-period-list',
        title: 'Перечень с несколькими сроками',
        source: 'Тестовый фрагмент',
        sourceStatus: 'confirmation_required',
      },
    );

    expect(result.articles).toMatchObject([
      {
        index: '',
        title: 'Протоколы заседаний',
        retentionPeriod: 'В организациях с передачей в архив: Постоянно; В остальных организациях: 10 лет',
        notes: 'ЭПК',
        section: ['Раздел 1. Документы управления'],
        needsReview: true,
      },
      {
        index: '1',
        title: 'Приказы по личному составу; а) по основной деятельности; б) в остальных организациях',
        retentionPeriod: 'В организациях с передачей в архив: 75 лет; а) по основной деятельности: В организациях с передачей в архив: Постоянно; В остальных организациях: 10 лет; б) в остальных организациях: В организациях с передачей в архив: До минования надобности; В остальных организациях: До минования надобности',
        notes: 'ЭПК',
        needsReview: false,
      },
    ]);
    expect(result.report.unrecognizedIndexes).toEqual([
      { value: '(пустой индекс)', line: 5 },
    ]);
  });

  it('отказывается строить данные из таблицы с ненадёжными колонками', () => {
    const source = [
      '┌──────┬──────────────┬───────────────┬───────────┐',
      '└──────┴──────────────┴───────────────┴───────────┘',
      '  1   Законодательные документы иные правовые',
      '  2   Проекты нормативных актов исполнительных',
      '  3   Инициативные предложения органов власти',
    ].join('\n');

    expect(() => parseListDocument(source, {
      code: 'unstructured-list',
      title: 'Неструктурированная таблица',
      source: 'Тестовый фрагмент',
      sourceStatus: 'confirmation_required',
    })).toThrow('не содержит надёжно разделённых колонок');
  });
});
