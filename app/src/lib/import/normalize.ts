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
  ImportRow,
  ImportIssue,
  NormalizedGrammarEntry,
  NormalizedKanaEntry,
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

function normalizeStringList(value: string[] | string | undefined): string[] {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => clean(item)).filter(Boolean);
  return value
    .split(/[|,]/)
    .map((item) => item.trim())
    .filter(Boolean);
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
  row: ImportRow,
  defaults: Partial<ImportRow>
): ImportRow {
  return { ...defaults, ...row };
}

function normalizeVocabularyRow(
  merged: VocabularyImportRow,
  sourceSlug: string,
  rowNumber: number,
  nextIndex: number,
  issues: ImportIssue[]
): VocabEntry | null {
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
    return null;
  }

  const meaningEn = clean(merged.meaningEn) || clean(merged.meaningZh);
  if (!meaningEn) {
    issues.push({
      severity: 'error',
      rowNumber,
      field: 'meaningEn',
      message: 'Missing meaningEn/meaningZh. Row was skipped.',
    });
    return null;
  }

  const pos = normalizePos(clean(merged.pos), issues, rowNumber);
  const category = normalizeCategory(clean(merged.category), issues, rowNumber);
  const level = normalizeLevel(clean(merged.level), issues, rowNumber);
  const romaji =
    clean(merged.romaji) || toRomaji(hiragana || clean(merged.kanji) || katakana);

  return {
    id: `${sourceSlug}-${String(nextIndex).padStart(3, '0')}`,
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
  };
}

function normalizeKanaRow(
  merged: ImportRow,
  sourceSlug: string,
  rowNumber: number,
  nextIndex: number,
  issues: ImportIssue[]
): NormalizedKanaEntry | null {
  const rawHiragana = clean(merged.hiragana);
  const rawKatakana = clean(merged.katakana);
  const hiragana = rawHiragana || (rawKatakana ? toHiragana(rawKatakana) : '');
  const katakana = rawKatakana || (hiragana ? toKatakana(hiragana) : '');

  if (!hiragana && !katakana) {
    issues.push({
      severity: 'error',
      rowNumber,
      field: 'hiragana',
      message: 'Kana rows need hiragana or katakana. Row was skipped.',
    });
    return null;
  }

  return {
    id: `${sourceSlug}-kana-${String(nextIndex).padStart(3, '0')}`,
    group: clean(merged.group) || 'general',
    ...(clean(merged.rowLabel) ? { rowLabel: clean(merged.rowLabel) } : {}),
    hiragana,
    katakana,
    romaji: clean(merged.romaji) || toRomaji(hiragana || toHiragana(katakana)),
    ...(clean(merged.notes) ? { notes: clean(merged.notes) } : {}),
    ...(clean(merged.level) ? { level: clean(merged.level) } : {}),
    ...(clean(merged.studyLevel) ? { studyLevel: merged.studyLevel } : {}),
  };
}

function normalizeGrammarRow(
  merged: ImportRow,
  sourceSlug: string,
  rowNumber: number,
  nextIndex: number,
  issues: ImportIssue[]
): NormalizedGrammarEntry | null {
  const title = clean(merged.title);
  const bodyMd = clean(merged.bodyMd);
  const summary = clean(merged.summary) || clean(merged.notes);

  if (!title) {
    issues.push({
      severity: 'error',
      rowNumber,
      field: 'title',
      message: 'Grammar rows need a title. Row was skipped.',
    });
    return null;
  }

  if (!bodyMd && !summary) {
    issues.push({
      severity: 'error',
      rowNumber,
      field: 'bodyMd',
      message: 'Grammar rows need bodyMd or summary. Row was skipped.',
    });
    return null;
  }

  const slug = clean(merged.slug) || slugify(title);

  return {
    id: `${sourceSlug}-grammar-${String(nextIndex).padStart(3, '0')}`,
    title,
    slug,
    group: clean(merged.group) || 'general',
    ...(summary ? { summary } : {}),
    bodyMd: bodyMd || summary,
    tags: normalizeStringList(merged.tags),
    relatedTerms: normalizeStringList(merged.relatedTerms),
    ...(clean(merged.level) ? { level: clean(merged.level) } : {}),
    ...(clean(merged.studyLevel) ? { studyLevel: merged.studyLevel } : {}),
  };
}

export function normalizeImportData(
  parsed: ParsedImportData
): NormalizedImportResult {
  const issues: ImportIssue[] = [];
  const vocabularyEntries: VocabEntry[] = [];
  const kanaEntries: NormalizedKanaEntry[] = [];
  const grammarEntries: NormalizedGrammarEntry[] = [];
  let skippedRows = 0;
  const sourceSlug = slugify(parsed.sourceName || 'import');

  parsed.rows.forEach((row, index) => {
    const rowNumber = index + 1;
    const merged = coerceRow(row, parsed.defaults);
    const sourceType = clean(merged.sourceType || 'vocab');

    if (sourceType === 'kana') {
      const normalized = normalizeKanaRow(
        merged,
        sourceSlug,
        rowNumber,
        kanaEntries.length + 1,
        issues
      );
      if (!normalized) {
        skippedRows += 1;
        return;
      }
      kanaEntries.push(normalized);
      return;
    }

    if (sourceType === 'grammar') {
      const normalized = normalizeGrammarRow(
        merged,
        sourceSlug,
        rowNumber,
        grammarEntries.length + 1,
        issues
      );
      if (!normalized) {
        skippedRows += 1;
        return;
      }
      grammarEntries.push(normalized);
      return;
    }

    const normalized = normalizeVocabularyRow(
      merged,
      sourceSlug,
      rowNumber,
      vocabularyEntries.length + 1,
      issues
    );
    if (!normalized) {
      skippedRows += 1;
      return;
    }
    vocabularyEntries.push(normalized);
  });

  return { vocabularyEntries, kanaEntries, grammarEntries, issues, skippedRows };
}

export function normalizeVocabularyImport(
  parsed: ParsedImportData
): { entries: VocabEntry[]; issues: ImportIssue[]; skippedRows: number } {
  const normalized = normalizeImportData(parsed);
  return {
    entries: normalized.vocabularyEntries,
    issues: normalized.issues,
    skippedRows: normalized.skippedRows,
  };
}
