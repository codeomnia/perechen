export function normalizeIndex(value) {
  if (typeof value !== 'string') return null;

  const normalized = value
    .normalize('NFKC')
    .trim()
    .replace(/[–—−]/g, '-')
    .replace(/\s+/g, '')
    .replace(/-/g, '.');

  if (!/^\d+(?:\.\d+)*$/.test(normalized)) return null;

  return normalized
    .split('.')
    .map((part) => BigInt(part).toString())
    .join('.');
}
