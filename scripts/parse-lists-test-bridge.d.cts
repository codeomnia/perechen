import type { ListMetadata, ParsedArticle, ParseReport } from './parse-lists.mjs';

export function parseListDocument(
  sourceText: string,
  metadata: ListMetadata,
): Promise<{ list: ListMetadata; articles: ParsedArticle[]; report: ParseReport }>;
