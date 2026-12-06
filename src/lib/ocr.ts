import { createWorker } from 'tesseract.js';

export async function recognizeImage(file: File) {
  const worker = await createWorker('rus');
  const ret = await worker.recognize(file);
  await worker.terminate();
  return ret.data.text;
}