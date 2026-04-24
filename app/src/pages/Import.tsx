import { useState } from 'react';
import type { VocabEntry } from '../data/vocabulary';
import { normalizeImportData } from '../lib/import/normalize';
import { parseCsvImport } from '../lib/import/parseCsv';
import { parseMarkdownImport } from '../lib/import/parseMarkdown';
import {
  toGrammarMarkdown,
  toKanaMarkdown,
  toVocabularyMarkdown,
} from '../lib/import/serialize';
import {
  clearImportedGrammar,
  clearImportedKana,
  clearImportedVocabulary,
  loadImportedGrammar,
  loadImportedKana,
  loadImportedVocabulary,
  saveImportedGrammar,
  saveImportedKana,
  saveImportedVocabulary,
} from '../lib/import/storage';
import type {
  ImportRow,
  ImportIssue,
  NormalizedGrammarEntry,
  NormalizedKanaEntry,
  ParsedImportData,
} from '../lib/import/types';
import { validateDuplicateVocabulary } from '../lib/import/validate';

type ImportSession = {
  sourceName: string;
  format: ParsedImportData['format'];
  rowCount: number;
  vocabularyEntries: VocabEntry[];
  kanaEntries: NormalizedKanaEntry[];
  grammarEntries: NormalizedGrammarEntry[];
  issues: ImportIssue[];
  skippedRows: number;
};

const VOCAB_COLUMNS = [
  'sourceType',
  'kanji',
  'hiragana',
  'katakana',
  'romaji',
  'meaningEn',
  'meaningZh',
  'pos',
  'category',
  'subcategory',
  'level',
  'studyLevel',
  'example_jp',
  'example_reading',
  'example_en',
  'example_zh',
  'notes',
  'tags',
] as const;

const KANA_COLUMNS = [
  'sourceType',
  'group',
  'rowLabel',
  'hiragana',
  'katakana',
  'romaji',
  'level',
  'studyLevel',
  'notes',
] as const;

const GRAMMAR_COLUMNS = [
  'sourceType',
  'title',
  'slug',
  'group',
  'summary',
  'bodyMd',
  'level',
  'studyLevel',
  'tags',
  'relatedTerms',
] as const;

type StoredCounts = {
  vocabulary: number;
  kana: number;
  grammar: number;
};

function parseJsonImport(text: string, sourceName: string): ParsedImportData {
  const parsed = JSON.parse(text) as
    | ImportRow[]
    | { rows?: ImportRow[]; defaults?: Partial<ImportRow> };

  if (Array.isArray(parsed)) {
    return {
      format: 'json',
      sourceName,
      defaults: {},
      rows: parsed,
    };
  }

  return {
    format: 'json',
    sourceName,
    defaults: parsed.defaults ?? {},
    rows: Array.isArray(parsed.rows) ? parsed.rows : [],
  };
}

function inferFormat(fileName: string): ParsedImportData['format'] {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.csv')) return 'csv';
  if (lower.endsWith('.json')) return 'json';
  return 'markdown';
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

function getStoredCounts(): StoredCounts {
  return {
    vocabulary: loadImportedVocabulary().length,
    kana: loadImportedKana().length,
    grammar: loadImportedGrammar().length,
  };
}

function getTotalImportedItems(session: ImportSession | null): number {
  if (!session) return 0;
  return (
    session.vocabularyEntries.length +
    session.kanaEntries.length +
    session.grammarEntries.length
  );
}

function getMarkdownExport(session: ImportSession): { filename: string; body: string } | null {
  if (
    session.vocabularyEntries.length > 0 &&
    session.kanaEntries.length === 0 &&
    session.grammarEntries.length === 0
  ) {
    return {
      filename: `${session.sourceName}.template.md`,
      body: toVocabularyMarkdown(session.sourceName, session.vocabularyEntries),
    };
  }

  if (
    session.kanaEntries.length > 0 &&
    session.vocabularyEntries.length === 0 &&
    session.grammarEntries.length === 0
  ) {
    return {
      filename: `${session.sourceName}.template.md`,
      body: toKanaMarkdown(session.sourceName, session.kanaEntries),
    };
  }

  if (
    session.grammarEntries.length === 1 &&
    session.vocabularyEntries.length === 0 &&
    session.kanaEntries.length === 0
  ) {
    return {
      filename: `${session.sourceName}.template.md`,
      body: toGrammarMarkdown(session.grammarEntries[0]),
    };
  }

  return null;
}

export default function ImportPage() {
  const [session, setSession] = useState<ImportSession | null>(null);
  const [status, setStatus] = useState('');
  const [storedCounts, setStoredCounts] = useState<StoredCounts>(getStoredCounts);

  const handleFile = async (file: File) => {
    setStatus(`Parsing ${file.name}...`);
    const text = await file.text();
    const format = inferFormat(file.name);

    let parsed: ParsedImportData;
    try {
      if (format === 'csv') parsed = parseCsvImport(text, file.name);
      else if (format === 'json') parsed = parseJsonImport(text, file.name);
      else parsed = parseMarkdownImport(text, file.name);
    } catch (error) {
      setStatus(
        error instanceof Error ? `Could not parse file: ${error.message}` : 'Could not parse file.'
      );
      setSession(null);
      return;
    }

    const normalized = normalizeImportData(parsed);
    const issues = [
      ...normalized.issues,
      ...validateDuplicateVocabulary(normalized.vocabularyEntries),
    ].sort((a, b) => {
      if (a.severity === b.severity) return a.rowNumber - b.rowNumber;
      return a.severity === 'error' ? -1 : 1;
    });

    setSession({
      sourceName: file.name.replace(/\.[^.]+$/, ''),
      format,
      rowCount: parsed.rows.length,
      vocabularyEntries: normalized.vocabularyEntries,
      kanaEntries: normalized.kanaEntries,
      grammarEntries: normalized.grammarEntries,
      issues,
      skippedRows: normalized.skippedRows,
    });
    setStatus(
      `Loaded ${normalized.vocabularyEntries.length} vocab, ${normalized.kanaEntries.length} kana, and ${normalized.grammarEntries.length} grammar entries from ${file.name}.`
    );
  };

  const handleImportToBrowser = () => {
    if (!session) return;
    saveImportedVocabulary(session.vocabularyEntries);
    saveImportedKana(session.kanaEntries);
    saveImportedGrammar(session.grammarEntries);
    setStoredCounts(getStoredCounts());
    setStatus(
      `Imported ${getTotalImportedItems(session)} total items into browser storage.`
    );
  };

  const handleClearBrowser = () => {
    clearImportedVocabulary();
    clearImportedKana();
    clearImportedGrammar();
    setStoredCounts(getStoredCounts());
    setStatus('Cleared imported browser vocabulary, kana, and grammar data.');
  };

  const markdownExport = session ? getMarkdownExport(session) : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="jp-serif text-3xl sm:text-4xl font-black text-slate-900">
            匯入工作台 · Import Workspace
          </h1>
          <p className="mt-1 max-w-3xl text-slate-600">
            v2 supports vocabulary, kana, and grammar imports from standardized
            Markdown, CSV, and JSON. Upload a file, review warnings, preview
            normalized rows, then save them into browser storage or export
            project-ready files.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <SummaryCard
            label="Stored vocab"
            value={String(storedCounts.vocabulary)}
          />
          <SummaryCard label="Stored kana" value={String(storedCounts.kana)} />
          <SummaryCard
            label="Stored grammar"
            value={String(storedCounts.grammar)}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[20rem_1fr]">
        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
            <div className="text-sm font-semibold text-slate-900">Upload file</div>
            <p className="mt-1 text-sm text-slate-500">
              Preferred flow: Word to Markdown first, then upload the cleaned
              `vocab`, `kana`, or `grammar` file here.
            </p>
            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center hover:border-sakura-400 hover:bg-sakura-50/60">
              <span className="text-sm font-medium text-slate-700">
                Choose `.md`, `.csv`, or `.json`
              </span>
              <span className="mt-1 text-xs text-slate-500">
                File is parsed in the browser only.
              </span>
              <input
                type="file"
                accept=".md,.markdown,.csv,.json"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
            </label>
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleImportToBrowser}
                disabled={getTotalImportedItems(session) === 0}
                className="rounded-lg bg-sakura-500 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Import to browser
              </button>
              <button
                type="button"
                onClick={handleClearBrowser}
                className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                Clear browser data
              </button>
            </div>
            {status && <div className="mt-3 text-sm text-slate-600">{status}</div>}
          </section>

          <ColumnSection title="Vocabulary columns" columns={VOCAB_COLUMNS} />
          <ColumnSection title="Kana columns" columns={KANA_COLUMNS} />
          <ColumnSection title="Grammar columns" columns={GRAMMAR_COLUMNS} />
        </aside>

        <section className="space-y-6">
          {session ? (
            <>
              <div className="grid gap-4 sm:grid-cols-5">
                <SummaryCard label="Format" value={session.format.toUpperCase()} />
                <SummaryCard label="Raw rows" value={String(session.rowCount)} />
                <SummaryCard label="Vocab" value={String(session.vocabularyEntries.length)} />
                <SummaryCard label="Kana" value={String(session.kanaEntries.length)} />
                <SummaryCard
                  label="Grammar"
                  value={String(session.grammarEntries.length)}
                />
                <SummaryCard label="Skipped" value={String(session.skippedRows)} />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      `${session.sourceName}.normalized.json`,
                      JSON.stringify(
                        {
                          vocabularyEntries: session.vocabularyEntries,
                          kanaEntries: session.kanaEntries,
                          grammarEntries: session.grammarEntries,
                        },
                        null,
                        2
                      ),
                      'application/json'
                    )
                  }
                  className="rounded-lg bg-sky-500 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-600"
                >
                  Download normalized JSON
                </button>
                {markdownExport && (
                  <button
                    type="button"
                    onClick={() =>
                      downloadFile(markdownExport.filename, markdownExport.body, 'text/markdown')
                    }
                    className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
                  >
                    Download Markdown template
                  </button>
                )}
              </div>

              <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-slate-900">
                    Validation issues
                  </div>
                  <div className="text-xs text-slate-500">
                    {session.issues.length} warnings / errors
                  </div>
                </div>
                {session.issues.length === 0 ? (
                  <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                    No issues found in the normalized rows.
                  </div>
                ) : (
                  <div className="mt-3 max-h-72 space-y-2 overflow-y-auto">
                    {session.issues.map((issue, index) => (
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

              {session.vocabularyEntries.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
                  <div className="text-sm font-semibold text-slate-900">
                    Vocabulary preview
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Word</th>
                          <th className="px-3 py-2">Reading</th>
                          <th className="px-3 py-2">Meaning</th>
                          <th className="px-3 py-2">POS</th>
                          <th className="px-3 py-2">Category</th>
                          <th className="px-3 py-2">Level</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {session.vocabularyEntries.slice(0, 40).map((entry) => (
                          <tr key={entry.id}>
                            <td className="px-3 py-2 jp-serif text-slate-900">
                              {entry.kanji || entry.hiragana}
                            </td>
                            <td className="px-3 py-2 text-slate-600">
                              <div>{entry.hiragana}</div>
                              <div className="text-xs text-slate-400">
                                {entry.romaji}
                              </div>
                            </td>
                            <td className="px-3 py-2 text-slate-700">
                              <div>{entry.meaningEn}</div>
                              {entry.meaningZh && (
                                <div className="text-xs text-slate-500">
                                  {entry.meaningZh}
                                </div>
                              )}
                            </td>
                            <td className="px-3 py-2 text-slate-600">{entry.pos}</td>
                            <td className="px-3 py-2 text-slate-600">
                              {entry.category}
                            </td>
                            <td className="px-3 py-2 text-slate-600">{entry.level}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {session.kanaEntries.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
                  <div className="text-sm font-semibold text-slate-900">
                    Kana preview
                  </div>
                  <div className="mt-3 overflow-x-auto">
                    <table className="min-w-full text-sm">
                      <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
                        <tr>
                          <th className="px-3 py-2">Group</th>
                          <th className="px-3 py-2">Row</th>
                          <th className="px-3 py-2">Hiragana</th>
                          <th className="px-3 py-2">Katakana</th>
                          <th className="px-3 py-2">Romaji</th>
                          <th className="px-3 py-2">Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {session.kanaEntries.slice(0, 40).map((entry) => (
                          <tr key={entry.id}>
                            <td className="px-3 py-2 text-slate-600">{entry.group}</td>
                            <td className="px-3 py-2 text-slate-600">
                              {entry.rowLabel ?? '-'}
                            </td>
                            <td className="px-3 py-2 jp-serif text-slate-900">
                              {entry.hiragana}
                            </td>
                            <td className="px-3 py-2 jp-serif text-slate-700">
                              {entry.katakana}
                            </td>
                            <td className="px-3 py-2 text-slate-500">{entry.romaji}</td>
                            <td className="px-3 py-2 text-slate-600">
                              {entry.notes ?? '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {session.grammarEntries.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
                  <div className="text-sm font-semibold text-slate-900">
                    Grammar preview
                  </div>
                  <div className="mt-3 grid gap-3">
                    {session.grammarEntries.map((entry) => (
                      <article
                        key={entry.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                      >
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="pill bg-slate-100 text-slate-700 ring-slate-200">
                            {entry.group}
                          </span>
                          <span>{entry.slug}</span>
                          {entry.level && <span>{entry.level}</span>}
                        </div>
                        <h3 className="mt-2 text-lg font-semibold text-slate-900">
                          {entry.title}
                        </h3>
                        {entry.summary && (
                          <p className="mt-2 text-sm text-slate-600">{entry.summary}</p>
                        )}
                        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-xl bg-white p-3 text-sm text-slate-700 ring-1 ring-slate-200">
                          {entry.bodyMd}
                        </pre>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 p-10 text-center text-slate-500">
              Upload a standardized Markdown, CSV, or JSON file to preview the
              import result.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function ColumnSection({
  title,
  columns,
}: {
  title: string;
  columns: readonly string[];
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
      <div className="text-sm font-semibold text-slate-900">{title}</div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {columns.map((column) => (
          <span
            key={column}
            className="pill bg-slate-100 text-slate-700 ring-slate-200"
          >
            {column}
          </span>
        ))}
      </div>
    </section>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-4">
      <div className="text-xs uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-1 jp-serif text-2xl font-bold text-slate-900">{value}</div>
    </div>
  );
}
