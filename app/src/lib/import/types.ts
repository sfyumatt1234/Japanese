import type { VocabEntry } from '../../data/vocabulary';

export type StudyLevel =
  | 'beginner'
  | 'elementary'
  | 'intermediate'
  | 'upper-intermediate'
  | 'advanced';

export type ImportSourceType = 'vocab' | 'kana' | 'grammar';

export interface VocabularyImportRow {
  sourceType?: ImportSourceType;
  title?: string;
  kanji?: string;
  hiragana?: string;
  katakana?: string;
  romaji?: string;
  meaningEn?: string;
  meaningZh?: string;
  pos?: string;
  category?: string;
  subcategory?: string;
  level?: string;
  studyLevel?: StudyLevel;
  example_jp?: string;
  example_reading?: string;
  example_en?: string;
  example_zh?: string;
  notes?: string;
  bodyMd?: string;
  tags?: string[] | string;
}

export interface ParsedImportData {
  format: 'markdown' | 'csv' | 'json';
  sourceName: string;
  defaults: Partial<VocabularyImportRow>;
  rows: VocabularyImportRow[];
}

export interface ImportIssue {
  severity: 'warning' | 'error';
  rowNumber: number;
  field?: keyof VocabularyImportRow | 'entry';
  message: string;
}

export interface NormalizedImportResult {
  entries: VocabEntry[];
  issues: ImportIssue[];
  skippedRows: number;
}
