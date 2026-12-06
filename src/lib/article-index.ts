import { normalizeIndex } from '../utils/normalizeIndex';

export { normalizeIndex };

export function normalizeArticleIndex(value: string): string | null {
  return normalizeIndex(value);
}
