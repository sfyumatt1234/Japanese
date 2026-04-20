import {
  ALL_CATEGORIES,
  ALL_LEVELS,
  ALL_POS,
  type Category,
  type JLPTLevel,
  type PartOfSpeech,
  type VocabEntry,
} from '../../data/vocabulary';
import { hasKanji, toHiragana, toKatakana, toRomaji } from '../kana';
import type {
  ImportIssue,
  NormalizedImportResult,
  ParsedImportData,
  VocabularyImportRow,
} from './types';

const POS_SET = new Set<string>(ALL_POS);
const CATEGORY_SET = new Set<string>(ALL_CATEGORIES);
const LEVEL_SET = new Set<string>(ALL_LEVELS);

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizePos(value: string, issues: ImportIssue[], rowNumber: number): PartOfSpeech {
  if (POS_SET.has(value)) return value as PartOfSpeech;
  if (value) {
    issues.push({
      severity: 'warning',
      rowNumber,
      field: 'pos',
      message: `Unknown part of speech "${value}", defaulted to noun.`,
    });
  }
  return 'noun';
}

function normalizeCategory(
  value: string,
  issues: ImportIssue[],
  rowNumber: number
): Category {
  if (CATEGORY_SET.has(value)) return value as Category;
  if (value) {
    issues.push({
      severity: 'warning',
      rowNumber,
      field: 'category',
      message: `Unknown category "${value}", defaulted to daily-life.`,
    });
  }
  return 'daily-life';
}

function normalizeLevel(
  value: string,
  issues: ImportIssue[],
  rowNumber: number
): JLPTLevel {
  if (LEVEL_SET.has(value)) return value as JLPTLevel;
  if (value) {
    issues.push({
      severity: 'warning',
      rowNumber,
      field: 'level',
      message: `Unknown level "${value}", defaulted to N5.`,
    });
  }
  return 'N5';
}

function buildExample(row: VocabularyImportRow) {
  const jp = clean(row.example_jp);
  const reading = clean(row.example_reading);
  const en = clean(row.example_en);
  const zh = clean(row.example_zh);

  if (!jp && !reading && !en && !zh) return undefined;

  return {
    jp,
    reading: reading || jp,
    en,
    zh,
  };
}

function coerceRow(
  row: VocabularyImportRow,
  defaults: Partial<VocabularyImportRow>
): VocabularyImportRow {
  return { ...defaults, ...row };
}

export function normalizeVocabularyImport(
  parsed: ParsedImportData
): NormalizedImportResult {
  const issues: ImportIssue[] = [];
  const entries: VocabEntry[] = [];
  let skippedRows = 0;
  const sourceSlug = slugify(parsed.sourceName || 'import');

  parsed.rows.forEach((row, index) => {
    const rowNumber = index + 1;
    const merged = coerceRow(row, parsed.defaults);
    const sourceType = clean(merged.sourceType || 'vocab');

    if (sourceType && sourceType !== 'vocab') {
      issues.push({
        severity: 'warning',
        rowNumber,
        field: 'sourceType',
        message: `Skipped non-vocabulary row with sourceType "${sourceType}".`,
      });
      skippedRows += 1;
      return;
    }

    const kanji = clean(merged.kanji);
    const rawHiragana = clean(merged.hiragana);
    const rawKatakana = clean(merged.katakana);
    const hiragana = rawHiragana || (rawKatakana ? toHiragana(rawKatakana) : '');
    const katakana = rawKatakana || (hiragana ? toKatakana(hiragana) : '');

    if (!hiragana && !(kanji && !hasKanji(kanji))) {
      issues.push({
        severity: 'error',
        rowNumber,
        field: 'hiragana',
        message: 'Missing hiragana/reading. Row was skipped.',
      });
      skippedRows += 1;
      return;
    }

    const meaningEn = clean(merged.meaningEn) || clean(merged.meaningZh);
    if (!meaningEn) {
      issues.push({
        severity: 'error',
        rowNumber,
        field: 'meaningEn',
        message: 'Missing meaningEn/meaningZh. Row was skipped.',
      });
      skippedRows += 1;
      return;
    }

    const pos = normalizePos(clean(merged.pos), issues, rowNumber);
    const category = normalizeCategory(clean(merged.category), issues, rowNumber);
    const level = normalizeLevel(clean(merged.level), issues, rowNumber);
    const romaji =
      clean(merged.romaji) || toRomaji(hiragana || clean(merged.kanji) || katakana);

    entries.push({
      id: `${sourceSlug}-${String(entries.length + 1).padStart(3, '0')}`,
      kanji: kanji && hasKanji(kanji) ? kanji : '',
      hiragana: hiragana || toHiragana(kanji),
      ...(katakana ? { katakana } : {}),
      romaji,
      meaningEn,
      meaningZh: clean(merged.meaningZh),
      pos,
      category,
      level,
      ...(buildExample(merged) ? { example: buildExample(merged) } : {}),
    });
  });

  return { entries, issues, skippedRows };
}
