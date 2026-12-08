import { describe, expect, it } from 'vitest';
import { mergeArticleRows, rowsToCases } from './import-rows';

describe('разбор строк документа', () => {
  it('склеивает продолжения строки с предыдущей статьёй', () => {
    const rows = [
      ['1', 'Договоры об оказании услуг', '5 лет', ''],
      ['', 'за 2010 год', '', ''],
      ['2', 'Журнал регистрации', 'Постоянно', ''],
    ];

    const merged = mergeArticleRows(rows);

    expect(merged).toHaveLength(2);
    expect(merged[0][1]).toContain('за 2010 год');
    expect(merged[1][1]).toBe('Журнал регистрации');
  });

  it('определяет колонки по строке заголовков', () => {
    const rows = [
      ['№ п/п', 'Наименование дела', 'Срок хранения', 'Примечание'],
      ['01-01', 'Журнал регистрации', '5 лет', 'кол-во: 2'],
    ];

    const cases = rowsToCases(rows);

    expect(cases).toHaveLength(1);
    expect(cases[0]).toMatchObject({
      code: '01-01',
      title: 'Журнал регистрации',
      retention: '5 лет',
      quantity: 2,
    });
  });

  it('использует порядок колонок по умолчанию, если заголовков нет', () => {
    const cases = rowsToCases([['01-02', 'Договор', '3 года', 'после закрытия']]);

    expect(cases[0]).toMatchObject({ code: '01-02', title: 'Договор', retention: '3 года' });
  });
});
