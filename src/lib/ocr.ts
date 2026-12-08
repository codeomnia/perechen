export interface OcrProgress {
  status: string;
  /** 0..1 */
  progress: number;
}

export interface OcrPosition {
  index: string;
  title: string;
  retention: string;
  year?: number;
}

/**
 * Распознаёт текст на изображении (Tesseract.js, русский язык).
 * Библиотека загружается динамически, чтобы не утяжелять основной бандл.
 */
export async function recognizeImage(
  file: File,
  onProgress?: (progress: OcrProgress) => void
): Promise<string> {
  const { createWorker } = await import('tesseract.js');

  const worker = await createWorker('rus', undefined, {
    logger: (message) => {
      onProgress?.({ status: message.status, progress: message.progress });
    },
  });

  try {
    const result = await worker.recognize(file);
    return result.data.text ?? '';
  } finally {
    await worker.terminate();
  }
}

/** Разбирает распознанный текст на строки. */
export function splitRecognizedLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Пытается разобрать строку распознанного текста в позицию номенклатуры:
 * «01-03 Договоры об оказании услуг 2010 5 лет».
 */
export function parseRecognizedLine(line: string): OcrPosition | null {
  const indexMatch = line.match(/^(\d{1,3}[-.]\d{1,3})\s*(.*)$/);
  const rest = indexMatch ? indexMatch[2] : line;
  const index = indexMatch ? indexMatch[1] : '';

  const yearMatch = rest.match(/(?:^|\D)((?:19|20)\d{2})(?!\d)/);
  const retentionMatch = rest.match(/(\d+)\s*(лет|года|год)(?![а-яёa-z0-9])/i);
  const permanent = /постоянно/i.test(rest);

  let title = rest;
  if (yearMatch) title = title.replace(yearMatch[0], ' ');
  if (retentionMatch) title = title.replace(retentionMatch[0], ' ');
  title = title.replace(/\s+/g, ' ').trim();

  if (!title && !index) return null;

  return {
    index,
    title,
    retention: permanent ? 'Постоянно' : retentionMatch ? retentionMatch[0] : '',
    year: yearMatch ? parseInt(yearMatch[0], 10) : undefined,
  };
}
