import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseListDocument } from '../../scripts/parse-lists-test-bridge.cjs';

const fixturePath = resolve(process.cwd(), 'src', 'data', 'fixtures', 'list-parser.html');

describe('парсер перечней', () => {
  it('сохраняет разделы, сроки и примечания, а также сообщает об аномалиях', async () => {
    const source = await readFile(fixturePath, 'utf8');
    const result = await parseListDocument(source, {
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

  it('разбирает табличный текст без HTML-разметки', async () => {
    const result = await parseListDocument(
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

  it('сохраняет строки с пустым индексом и несколько сроков хранения', async () => {
    const result = await parseListDocument(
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

  it('присоединяет безиндексный хвост к статье и склеивает перенос слова через дефис', async () => {
    const result = await parseListDocument(
      [
        '№\tВид документа\tСрок хранения\tСрок хранения\tПримечание',
        '\t\tМВД ПМР\tПодразделения системы МВД\t',
        '361\tЖурналы учета:\t\t\t',
        '\tв) испытаний средств пожаротени-\t\t\t',
        '\tческого вооружения;\t5 лет\t5 лет\t',
        '362\tСледующая статья\t3 года\t3 года\t',
      ].join('\n'),
      {
        code: 'continuation-list',
        title: 'Проверка продолжений',
        source: 'Тестовый фрагмент',
        sourceStatus: 'confirmation_required',
      },
    );

    expect(result.articles).toHaveLength(2);
    expect(result.articles[0]).toMatchObject({
      index: '361',
      title: 'Журналы учета:; в) испытаний средств пожаротени-ческого вооружения;',
      retentionPeriod: 'в) испытаний средств пожаротени-ческого вооружения: МВД ПМР: 5 лет; Подразделения системы МВД: 5 лет',
      needsReview: false,
    });
    expect(result.report).toMatchObject({
      articleCount: 2,
      unrecognizedIndexes: [],
    });
  });

  it('не присоединяет заголовок раздела к предыдущей статье', async () => {
    const result = await parseListDocument(
      [
        '1\tДокумент\t5 лет',
        '\tРаздел II. Отдельный раздел',
        '2\tДругой документ\t3 года',
      ].join('\n'),
      {
        code: 'section-list',
        title: 'Проверка разделов',
        source: 'Тестовый фрагмент',
        sourceStatus: 'confirmation_required',
      },
    );

    expect(result.articles).toHaveLength(2);
    expect(result.articles[1]).toMatchObject({
      index: '2',
      section: ['Раздел II. Отдельный раздел'],
    });
  });

  it('отказывается строить данные из таблицы с ненадёжными колонками', async () => {
    const source = [
      '┌──────┬──────────────┬───────────────┬───────────┐',
      '└──────┴──────────────┴───────────────┴───────────┘',
      '  1   Законодательные документы иные правовые',
      '  2   Проекты нормативных актов исполнительных',
      '  3   Инициативные предложения органов власти',
    ].join('\n');

    await expect(parseListDocument(source, {
      code: 'unstructured-list',
      title: 'Неструктурированная таблица',
      source: 'Тестовый фрагмент',
      sourceStatus: 'confirmation_required',
    })).rejects.toThrow('не содержит надёжно разделённых колонок');
  });
});
