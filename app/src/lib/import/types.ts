import type { VocabEntry } from '../../data/vocabulary';

export type StudyLevel =
  | 'beginner'
  | 'elementary'
  | 'intermediate'
  | 'upper-intermediate'
  | 'advanced';

export type ImportSourceType = 'vocab' | 'kana' | 'grammar';

export interface ImportRow {
  sourceType?: ImportSourceType;
  title?: string;
  slug?: string;
  group?: string;
  rowLabel?: string;
  kanji?: string;
  hiragana?: string;
  katakana?: string;
  romaji?: string;
  meaningEn?: string;
  meaningZh?: string;
  summary?: string;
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
  relatedTerms?: string[] | string;
  tags?: string[] | string;
}

export type VocabularyImportRow = ImportRow;

export interface ParsedImportData {
  format: 'markdown' | 'csv' | 'json';
  sourceName: string;
  defaults: Partial<ImportRow>;
  rows: ImportRow[];
}

export interface ImportIssue {
  severity: 'warning' | 'error';
  rowNumber: number;
  field?: keyof ImportRow | 'entry';
  message: string;
}

export interface NormalizedKanaEntry {
  id: string;
  group: string;
  rowLabel?: string;
  hiragana: string;
  katakana: string;
  romaji: string;
  notes?: string;
  level?: string;
  studyLevel?: StudyLevel;
}

export interface NormalizedGrammarEntry {
  id: string;
  title: string;
  slug: string;
  group: string;
  summary?: string;
  bodyMd: string;
  tags: string[];
  relatedTerms: string[];
  level?: string;
  studyLevel?: StudyLevel;
}

export interface NormalizedImportResult {
  vocabularyEntries: VocabEntry[];
  kanaEntries: NormalizedKanaEntry[];
  grammarEntries: NormalizedGrammarEntry[];
  issues: ImportIssue[];
  skippedRows: number;
}
