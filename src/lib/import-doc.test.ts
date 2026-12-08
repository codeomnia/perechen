import { describe, expect, it } from 'vitest';
import { extractDocText } from './import-doc';

describe('разбор документа Word 97-2003', () => {
  it('находит читаемые строки в двоичном файле', () => {
    const text = 'Журнал регистрации документов\r\nДоговор аренды';
    const bytes = new Uint8Array(text.length * 2);
    for (let index = 0; index < text.length; index += 1) {
      const code = text.charCodeAt(index);
      bytes[index * 2] = code & 0xff;
      bytes[index * 2 + 1] = code >> 8;
    }

    const lines = extractDocText(bytes);

    expect(lines).toContain('Журнал регистрации документов');
    expect(lines).toContain('Договор аренды');
  });
});
