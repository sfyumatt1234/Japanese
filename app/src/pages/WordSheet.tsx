import { useEffect, useMemo, useState } from 'react';
import {
  ALL_CATEGORIES,
  ALL_LEVELS,
  ALL_POS,
  CATEGORY_LABELS,
  PART_OF_SPEECH_LABELS,
  type Category,
  type JLPTLevel,
  type PartOfSpeech,
  type VocabEntry,
} from '../data/vocabulary';
import { normalizeImportData } from '../lib/import/normalize';
import {
  loadImportedVocabulary,
  saveImportedVocabulary,
} from '../lib/import/storage';
import type { ImportIssue, ImportRow } from '../lib/import/types';
import { validateDuplicateVocabulary } from '../lib/import/validate';
import { toHiragana, toKatakana, toRomaji } from '../lib/kana';

type EditableVocabRow = {
  id: string;
  kanji: string;
  hiragana: string;
  katakana: string;
  romaji: string;
  meaningEn: string;
  meaningZh: string;
  pos: PartOfSpeech;
  category: Category;
  level: JLPTLevel;
  example_jp: string;
  example_reading: string;
  example_en: string;
  example_zh: string;
  notes: string;
};

type DraftField = Exclude<keyof EditableVocabRow, 'id'>;

const TABLE_COLUMNS = [
  { key: 'kanji', label: 'Kanji' },
  { key: 'hiragana', label: 'Hiragana' },
  { key: 'meaningEn', label: 'Meaning EN' },
  { key: 'meaningZh', label: 'Meaning ZH' },
  { key: 'pos', label: 'POS' },
  { key: 'category', label: 'Category' },
  { key: 'level', label: 'Level' },
] as const;

const WORD_SHEET_DRAFT_STORAGE_KEY = 'japanese-study-hub.word-sheet-draft.v1';
const EXPORT_COLUMNS: DraftField[] = [
  'kanji',
  'hiragana',
  'katakana',
  'romaji',
  'meaningEn',
  'meaningZh',
  'pos',
  'category',
  'level',
  'example_jp',
  'example_reading',
  'example_en',
  'example_zh',
  'notes',
];

const ROW_FORM_FIELDS: Array<{
  key: DraftField;
  label: string;
  type?: 'text' | 'textarea' | 'select';
  options?: readonly string[];
}> = [
  { key: 'kanji', label: 'Kanji / Surface' },
  { key: 'hiragana', label: 'Hiragana' },
  { key: 'katakana', label: 'Katakana' },
  { key: 'romaji', label: 'Romaji' },
  { key: 'meaningEn', label: 'Meaning EN' },
  { key: 'meaningZh', label: 'Meaning ZH' },
  { key: 'pos', label: 'Part of speech', type: 'select', options: ALL_POS },
  { key: 'category', label: 'Category', type: 'select', options: ALL_CATEGORIES },
  { key: 'level', label: 'JLPT level', type: 'select', options: ALL_LEVELS },
  { key: 'example_jp', label: 'Example JP', type: 'textarea' },
  { key: 'example_reading', label: 'Example reading' },
  { key: 'example_en', label: 'Example EN' },
  { key: 'example_zh', label: 'Example ZH' },
  { key: 'notes', label: 'Notes', type: 'textarea' },
];

let rowSequence = 0;

function nextRowId(): string {
  rowSequence += 1;
  return `draft-row-${rowSequence}`;
}

function syncRowSequence(rows: EditableVocabRow[]) {
  const maxSeen = rows.reduce((max, row) => {
    const match = row.id.match(/draft-row-(\d+)/);
    const value = match ? Number(match[1]) : 0;
    return Math.max(max, value);
  }, 0);

  rowSequence = Math.max(rowSequence, maxSeen);
}

function createEmptyRow(): EditableVocabRow {
  return {
    id: nextRowId(),
    kanji: '',
    hiragana: '',
    katakana: '',
    romaji: '',
    meaningEn: '',
    meaningZh: '',
    pos: 'noun',
    category: 'daily-life',
    level: 'N5',
    example_jp: '',
    example_reading: '',
    example_en: '',
    example_zh: '',
    notes: '',
  };
}

function createEmptyRows(count: number): EditableVocabRow[] {
  return Array.from({ length: count }, () => createEmptyRow());
}

function hasContent(row: EditableVocabRow): boolean {
  return Object.entries(row).some(([key, value]) => key !== 'id' && String(value).trim());
}

function applyDerivedFields(row: EditableVocabRow): EditableVocabRow {
  const hiragana = row.hiragana.trim() || (row.katakana.trim() ? toHiragana(row.katakana) : '');
  const katakana = row.katakana.trim() || (hiragana ? toKatakana(hiragana) : '');
  const romaji = row.romaji.trim() || (hiragana ? toRomaji(hiragana) : '');

  return {
    ...row,
    hiragana,
    katakana,
    romaji,
  };
}

function toImportRow(row: EditableVocabRow): ImportRow {
  return {
    sourceType: 'vocab',
    kanji: row.kanji,
    hiragana: row.hiragana,
    katakana: row.katakana,
    romaji: row.romaji,
    meaningEn: row.meaningEn,
    meaningZh: row.meaningZh,
    pos: row.pos,
    category: row.category,
    level: row.level,
    example_jp: row.example_jp,
    example_reading: row.example_reading,
    example_en: row.example_en,
    example_zh: row.example_zh,
    notes: row.notes,
  };
}

function dedupeVocabulary(entries: VocabEntry[]): VocabEntry[] {
  const seen = new Set<string>();
  return entries.filter((entry) => {
    const key = [
      entry.kanji,
      entry.hiragana,
      entry.meaningEn.toLowerCase(),
      entry.level,
      entry.pos,
    ].join('|');

    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function isKanaOnly(value: string): boolean {
  return /^[\u3040-\u30ffー]+$/.test(value);
}

function splitQuickPasteItems(input: string): string[] {
  const trimmed = input.trim();
  if (!trimmed) return [];

  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length > 1) return lines;

  return trimmed
    .split(/[\s,，、;；/｜|]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseQuickWordRows(input: string): EditableVocabRow[] {
  return splitQuickPasteItems(input).map((item) => {
    const parts = item.split(/\s+/).filter(Boolean);

    if (parts.length >= 2 && isKanaOnly(parts[1])) {
      return applyDerivedFields({
        ...createEmptyRow(),
        kanji: parts[0],
        hiragana: toHiragana(parts[1]),
      });
    }

    if (isKanaOnly(item)) {
      return applyDerivedFields({
        ...createEmptyRow(),
        hiragana: toHiragana(item),
      });
    }

    return applyDerivedFields({
      ...createEmptyRow(),
      kanji: item,
    });
  });
}

function parseBatchRows(input: string): EditableVocabRow[] {
  const lines = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const looksLikeHeader = /^kanji\t/i.test(lines[0]) || /^word\t/i.test(lines[0]);
  const contentLines = looksLikeHeader ? lines.slice(1) : lines;

  return contentLines.map((line) => {
    const [
      kanji = '',
      hiragana = '',
      meaningEn = '',
      meaningZh = '',
      pos = 'noun',
      category = 'daily-life',
      level = 'N5',
      example_jp = '',
      example_reading = '',
      example_en = '',
      example_zh = '',
    ] = line.split('\t');

    return applyDerivedFields({
      ...createEmptyRow(),
      kanji: kanji.trim(),
      hiragana: hiragana.trim(),
      meaningEn: meaningEn.trim(),
      meaningZh: meaningZh.trim(),
      pos: (ALL_POS.includes(pos.trim() as PartOfSpeech)
        ? pos.trim()
        : 'noun') as PartOfSpeech,
      category: (ALL_CATEGORIES.includes(category.trim() as Category)
        ? category.trim()
        : 'daily-life') as Category,
      level: (ALL_LEVELS.includes(level.trim() as JLPTLevel)
        ? level.trim()
        : 'N5') as JLPTLevel,
      example_jp: example_jp.trim(),
      example_reading: example_reading.trim(),
      example_en: example_en.trim(),
      example_zh: example_zh.trim(),
    });
  });
}

function parsePastedRows(input: string): {
  rows: EditableVocabRow[];
  mode: 'table' | 'word-list' | 'empty';
} {
  const trimmed = input.trim();
  if (!trimmed) return { rows: [], mode: 'empty' };

  if (trimmed.includes('\t')) {
    return { rows: parseBatchRows(trimmed), mode: 'table' };
  }

  return { rows: parseQuickWordRows(trimmed), mode: 'word-list' };
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function toDraftCsv(rows: EditableVocabRow[]): string {
  const header = EXPORT_COLUMNS.join(',');
  const body = rows
    .map((row) =>
      EXPORT_COLUMNS.map((column) => escapeCsvCell(String(row[column] ?? ''))).join(',')
    )
    .join('\r\n');

  return [header, body].filter(Boolean).join('\r\n');
}

function downloadFile(filename: string, body: string, mimeType: string) {
  const blob = new Blob([body], { type: mimeType });
  const href = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(href);
}

function loadDraftRows(): EditableVocabRow[] {
  if (typeof window === 'undefined') return createEmptyRows(6);

  try {
    const raw = window.localStorage.getItem(WORD_SHEET_DRAFT_STORAGE_KEY);
    if (!raw) return createEmptyRows(6);

    const parsed = JSON.parse(raw) as {
      rows?: Partial<EditableVocabRow>[];
      pasteText?: string;
    };

    const restoredRows = Array.isArray(parsed.rows)
      ? parsed.rows.map((row) =>
          applyDerivedFields({
            ...createEmptyRow(),
            ...row,
            id: typeof row.id === 'string' ? row.id : nextRowId(),
            pos: ALL_POS.includes(row.pos as PartOfSpeech)
              ? (row.pos as PartOfSpeech)
              : 'noun',
            category: ALL_CATEGORIES.includes(row.category as Category)
              ? (row.category as Category)
              : 'daily-life',
            level: ALL_LEVELS.includes(row.level as JLPTLevel)
              ? (row.level as JLPTLevel)
              : 'N5',
          })
        )
      : [];

    if (restoredRows.length === 0) return createEmptyRows(6);
    syncRowSequence(restoredRows);
    return restoredRows;
  } catch {
    return createEmptyRows(6);
  }
}

function loadDraftPasteText(): string {
  if (typeof window === 'undefined') return '';

  try {
    const raw = window.localStorage.getItem(WORD_SHEET_DRAFT_STORAGE_KEY);
    if (!raw) return '';
    const parsed = JSON.parse(raw) as { pasteText?: string };
    return typeof parsed.pasteText === 'string' ? parsed.pasteText : '';
  } catch {
    return '';
  }
}

function getRowIssues(
  issues: ImportIssue[],
  rowId: string,
  rowNumbersById: Map<string, number>
): ImportIssue[] {
  const rowNumber = rowNumbersById.get(rowId);
  if (!rowNumber) return [];
  return issues.filter((issue) => issue.rowNumber === rowNumber);
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-4">
      <div className="text-xs uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-1 jp-serif text-2xl font-bold text-slate-900">{value}</div>
    </div>
  );
}

export default function WordSheet() {
  const [rows, setRows] = useState<EditableVocabRow[]>(loadDraftRows);
  const [pasteText, setPasteText] = useState(loadDraftPasteText);
  const [status, setStatus] = useState('');
  const [storedCount, setStoredCount] = useState(() => loadImportedVocabulary().length);

  const filledRows = useMemo(() => rows.filter(hasContent), [rows]);
  const filledRowNumbersById = useMemo(() => {
    const mapping = new Map<string, number>();
    let rowNumber = 0;

    rows.forEach((row) => {
      if (!hasContent(row)) return;
      rowNumber += 1;
      mapping.set(row.id, rowNumber);
    });

    return mapping;
  }, [rows]);

  const normalized = useMemo(() => {
    const parsed = normalizeImportData({
      format: 'json',
      sourceName: 'manual-word-sheet',
      defaults: { sourceType: 'vocab' },
      rows: filledRows.map((row) => toImportRow(applyDerivedFields(row))),
    });

    const issues = [
      ...parsed.issues,
      ...validateDuplicateVocabulary(parsed.vocabularyEntries),
    ].sort((a, b) => {
      if (a.severity === b.severity) return a.rowNumber - b.rowNumber;
      return a.severity === 'error' ? -1 : 1;
    });

    return {
      entries: parsed.vocabularyEntries,
      issues,
      skippedRows: parsed.skippedRows,
    };
  }, [filledRows]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      WORD_SHEET_DRAFT_STORAGE_KEY,
      JSON.stringify({ rows, pasteText })
    );
  }, [rows, pasteText]);

  const handleRowChange = (rowId: string, field: DraftField, value: string) => {
    setRows((current) =>
      current.map((row) => {
        if (row.id !== rowId) return row;
        return applyDerivedFields({ ...row, [field]: value });
      })
    );
  };

  const handleAddRows = (count: number) => {
    setRows((current) => [...current, ...createEmptyRows(count)]);
  };

  const handleDuplicateRow = (rowId: string) => {
    setRows((current) => {
      const row = current.find((item) => item.id === rowId);
      if (!row) return current;
      const clone = { ...row, id: nextRowId() };
      const index = current.findIndex((item) => item.id === rowId);
      return [...current.slice(0, index + 1), clone, ...current.slice(index + 1)];
    });
  };

  const handleRemoveRow = (rowId: string) => {
    setRows((current) => {
      if (current.length === 1) return current.map(() => createEmptyRow());
      return current.filter((row) => row.id !== rowId);
    });
  };

  const handleBatchAppend = () => {
    const parsed = parsePastedRows(pasteText);
    const parsedRows = parsed.rows;
    if (parsedRows.length === 0) {
      setStatus('No rows or words were found in the paste box.');
      return;
    }

    setRows((current) => [...current, ...parsedRows]);
    setPasteText('');
    setStatus(
      parsed.mode === 'table'
        ? `Added ${parsedRows.length} rows from pasted table content.`
        : `Added ${parsedRows.length} rows from quick word list paste. Fill meanings/readings as needed.`
    );
  };

  const handleResetSheet = () => {
    setRows(createEmptyRows(6));
    setPasteText('');
    setStatus('Cleared the word sheet draft.');
  };

  const handleExportDraftCsv = () => {
    const draftRows = (filledRows.length > 0 ? filledRows : rows).map(applyDerivedFields);
    downloadFile('word-sheet-draft.csv', toDraftCsv(draftRows), 'text/csv');
    setStatus(`Exported ${draftRows.length} draft rows to CSV.`);
  };

  const handleExportDraftJson = () => {
    const draftRows = (filledRows.length > 0 ? filledRows : rows).map(applyDerivedFields);
    downloadFile(
      'word-sheet-draft.json',
      JSON.stringify(
        {
          rows: draftRows.map(({ id, ...row }) => row),
        },
        null,
        2
      ),
      'application/json'
    );
    setStatus(`Exported ${draftRows.length} draft rows to JSON.`);
  };

  const handleSave = () => {
    if (normalized.entries.length === 0) {
      setStatus('There are no valid vocabulary rows to save yet.');
      return;
    }

    const merged = dedupeVocabulary([
      ...loadImportedVocabulary(),
      ...normalized.entries,
    ]);
    saveImportedVocabulary(merged);
    setStoredCount(merged.length);
    setStatus(
      `Saved ${normalized.entries.length} rows to browser storage. Imported vocabulary now has ${merged.length} entries.`
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="jp-serif text-3xl font-black text-slate-900 sm:text-4xl">
            単語シート · Word Sheet
          </h1>
          <p className="mt-1 max-w-3xl text-slate-600">
            Enter vocabulary in a spreadsheet-like editor, let the app auto-fill
            kana helpers, validate rows live, and save directly into your browser
            vocabulary bank. On mobile, the same rows switch to stacked cards.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <SummaryCard label="Draft rows" value={String(rows.length)} />
          <SummaryCard label="Filled rows" value={String(filledRows.length)} />
          <SummaryCard label="Valid vocab" value={String(normalized.entries.length)} />
          <SummaryCard label="Stored vocab" value={String(storedCount)} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[20rem_1fr]">
        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
            <div className="text-sm font-semibold text-slate-900">Quick actions</div>
            <div className="mt-1 text-xs text-slate-500">
              Draft changes are auto-saved on this device while you type.
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleAddRows(1)}
                className="rounded-lg bg-sakura-500 px-3 py-2 text-sm font-semibold text-white hover:bg-sakura-600"
              >
                Add row
              </button>
              <button
                type="button"
                onClick={() => handleAddRows(5)}
                className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                Add 5 rows
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={normalized.entries.length === 0}
                className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Save to browser
              </button>
              <button
                type="button"
                onClick={handleResetSheet}
                className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                Reset sheet
              </button>
              <button
                type="button"
                onClick={handleExportDraftCsv}
                className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                Export CSV
              </button>
              <button
                type="button"
                onClick={handleExportDraftJson}
                className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                Export JSON
              </button>
            </div>
            {status && <div className="mt-3 text-sm text-slate-600">{status}</div>}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
            <div className="text-sm font-semibold text-slate-900">
              Fast paste
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Supports either:
              <br />
              `1)` tab-separated rows from Excel / Sheets in this order:
              <br />
              `kanji` `hiragana` `meaningEn` `meaningZh` `pos` `category` `level`
              <br />
              `2)` a quick one-column word list such as `食べる`, `飲む`, or `学生 がくせい`
            </p>
            <textarea
              value={pasteText}
              onChange={(event) => setPasteText(event.target.value)}
              rows={8}
              placeholder={'食べる\tたべる\tto eat\t吃\tverb\tfood\tN5\n学生 がくせい\n飲む'}
              className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sakura-300"
            />
            <button
              type="button"
              onClick={handleBatchAppend}
              className="mt-3 rounded-lg bg-sky-500 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-600"
            >
              Append pasted content
            </button>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
            <div className="text-sm font-semibold text-slate-900">Live validation</div>
            <div className="mt-2 text-xs text-slate-500">
              {normalized.issues.length} warnings / errors · {normalized.skippedRows} skipped
            </div>
            {normalized.issues.length === 0 ? (
              <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                No validation issues in the current filled rows.
              </div>
            ) : (
              <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
                {normalized.issues.map((issue, index) => (
                  <div
                    key={`${issue.rowNumber}-${issue.field ?? 'entry'}-${index}`}
                    className={`rounded-xl px-3 py-2 text-sm ${
                      issue.severity === 'error'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    <span className="font-semibold">
                      Row {issue.rowNumber}
                      {issue.field ? ` · ${issue.field}` : ''}
                    </span>
                    <span className="ml-2">{issue.message}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>

        <section className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-semibold text-slate-900">Editable word table</div>
                <div className="text-xs text-slate-500">
                  Katakana and romaji are auto-filled from hiragana when possible.
                </div>
              </div>
            </div>

            <div className="mt-4 hidden md:block">
              <div className="overflow-x-auto">
                <table className="min-w-[980px] text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                    <tr>
                      {TABLE_COLUMNS.map((column) => (
                        <th key={column.key} className="px-3 py-2">
                          {column.label}
                        </th>
                      ))}
                      <th className="px-3 py-2">Katakana / Romaji</th>
                      <th className="px-3 py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((row) => {
                      const rowIssues = getRowIssues(
                        normalized.issues,
                        row.id,
                        filledRowNumbersById
                      );
                      return (
                        <tr key={row.id} className="align-top">
                          <td className="px-3 py-2">
                            <input
                              value={row.kanji}
                              onChange={(event) =>
                                handleRowChange(row.id, 'kanji', event.target.value)
                              }
                              className="w-32 rounded-lg border border-slate-200 px-2 py-1.5"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              value={row.hiragana}
                              onChange={(event) =>
                                handleRowChange(row.id, 'hiragana', event.target.value)
                              }
                              className="w-32 rounded-lg border border-slate-200 px-2 py-1.5"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              value={row.meaningEn}
                              onChange={(event) =>
                                handleRowChange(row.id, 'meaningEn', event.target.value)
                              }
                              className="w-40 rounded-lg border border-slate-200 px-2 py-1.5"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <input
                              value={row.meaningZh}
                              onChange={(event) =>
                                handleRowChange(row.id, 'meaningZh', event.target.value)
                              }
                              className="w-32 rounded-lg border border-slate-200 px-2 py-1.5"
                            />
                          </td>
                          <td className="px-3 py-2">
                            <select
                              value={row.pos}
                              onChange={(event) =>
                                handleRowChange(row.id, 'pos', event.target.value)
                              }
                              className="w-36 rounded-lg border border-slate-200 px-2 py-1.5"
                            >
                              {ALL_POS.map((option) => (
                                <option key={option} value={option}>
                                  {PART_OF_SPEECH_LABELS[option]}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <select
                              value={row.category}
                              onChange={(event) =>
                                handleRowChange(row.id, 'category', event.target.value)
                              }
                              className="w-36 rounded-lg border border-slate-200 px-2 py-1.5"
                            >
                              {ALL_CATEGORIES.map((option) => (
                                <option key={option} value={option}>
                                  {CATEGORY_LABELS[option]}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <select
                              value={row.level}
                              onChange={(event) =>
                                handleRowChange(row.id, 'level', event.target.value)
                              }
                              className="w-24 rounded-lg border border-slate-200 px-2 py-1.5"
                            >
                              {ALL_LEVELS.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-2 text-xs text-slate-500">
                            <div className="jp-serif text-slate-700">
                              {row.katakana || '-'}
                            </div>
                            <div>{row.romaji || '-'}</div>
                            {rowIssues.length > 0 && (
                              <div className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-amber-800">
                                {rowIssues[0].message}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex flex-col gap-2">
                              <button
                                type="button"
                                onClick={() => handleDuplicateRow(row.id)}
                                className="rounded-lg bg-white px-2 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                              >
                                Duplicate
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(row.id)}
                                className="rounded-lg bg-white px-2 py-1.5 text-xs text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50"
                              >
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-4 space-y-4 md:hidden">
              {rows.map((row, index) => {
                const rowIssues = getRowIssues(
                  normalized.issues,
                  row.id,
                  filledRowNumbersById
                );
                return (
                  <article
                    key={row.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-slate-900">
                        Row {index + 1}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleDuplicateRow(row.id)}
                          className="rounded-lg bg-white px-2 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200"
                        >
                          Duplicate
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(row.id)}
                          className="rounded-lg bg-white px-2 py-1.5 text-xs text-rose-600 ring-1 ring-rose-200"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {ROW_FORM_FIELDS.map((field) => (
                        <label key={field.key} className="block">
                          <div className="mb-1 text-xs font-medium uppercase tracking-wider text-slate-500">
                            {field.label}
                          </div>
                          {field.type === 'textarea' ? (
                            <textarea
                              value={String(row[field.key])}
                              onChange={(event) =>
                                handleRowChange(row.id, field.key, event.target.value)
                              }
                              rows={3}
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                            />
                          ) : field.type === 'select' ? (
                            <select
                              value={String(row[field.key])}
                              onChange={(event) =>
                                handleRowChange(row.id, field.key, event.target.value)
                              }
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                            >
                              {field.options?.map((option) => (
                                <option key={option} value={option}>
                                  {field.key === 'pos'
                                    ? PART_OF_SPEECH_LABELS[option as PartOfSpeech]
                                    : field.key === 'category'
                                      ? CATEGORY_LABELS[option as Category]
                                      : option}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              value={String(row[field.key])}
                              onChange={(event) =>
                                handleRowChange(row.id, field.key, event.target.value)
                              }
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                            />
                          )}
                        </label>
                      ))}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                      <span className="pill bg-white text-slate-600 ring-slate-200">
                        Katakana: {row.katakana || '-'}
                      </span>
                      <span className="pill bg-white text-slate-600 ring-slate-200">
                        Romaji: {row.romaji || '-'}
                      </span>
                    </div>

                    {rowIssues.length > 0 && (
                      <div className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
                        {rowIssues[0].message}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </section>
      </div>
    </div>
  );
}
