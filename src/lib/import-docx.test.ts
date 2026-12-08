import { describe, expect, it } from 'vitest';
import { docxXmlToRows } from './import-docx';

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:tbl>
      <w:tr><w:tc><w:p><w:r><w:t>№ п/п</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Наименование дела</w:t></w:r></w:p></w:tc></w:tr>
      <w:tr><w:tc><w:p><w:r><w:t>01-01</w:t></w:r></w:p></w:tc><w:tc><w:p><w:r><w:t>Журнал регистрации</w:t></w:r></w:p></w:tc></w:tr>
    </w:tbl>
  </w:body>
</w:document>`;

describe('разбор документа Word', () => {
  it('извлекает строки таблицы', () => {
    const rows = docxXmlToRows(xml);

    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual(['01-01', 'Журнал регистрации']);
  });
});
