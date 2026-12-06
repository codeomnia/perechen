export interface ParsedArticle {
  index: string;
  title: string;
  retentionPeriod: string;
  notes: string;
  section: string[];
  qualifiers: string[];
  needsReview: boolean;
}

export interface ListMetadata {
  code: string;
  title: string;
  source: string;
  sourceStatus: 'confirmed' | 'confirmation_required';
}

export interface ParseReport {
  articleCount: number;
  articlesWithoutRetentionPeriod: number;
  unrecognizedIndexes: Array<{ value: string; line: number }>;
  numberingGaps: Array<{ from: string; to: string; missing: string[] }>;
}

export function parseListDocument(
  sourceText: string,
  metadata: ListMetadata,
): { list: ListMetadata; articles: ParsedArticle[]; report: ParseReport };
