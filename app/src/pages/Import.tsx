import { useState } from 'react';
import type { VocabEntry } from '../data/vocabulary';
import { normalizeVocabularyImport } from '../lib/import/normalize';
import { parseCsvImport } from '../lib/import/parseCsv';
import { parseMarkdownImport } from '../lib/import/parseMarkdown';
import { toVocabularyMarkdown } from '../lib/import/serialize';
import {
  clearImportedVocabulary,
  loadImportedVocabulary,
  saveImportedVocabulary,
} from '../lib/import/storage';
import type {
  ImportIssue,
  ParsedImportData,
  VocabularyImportRow,
} from '../lib/import/types';
import { validateDuplicateVocabulary } from '../lib/import/validate';

type ImportSession = {
  sourceName: string;
  format: ParsedImportData['format'];
  rowCount: number;
  entries: VocabEntry[];
  issues: ImportIssue[];
  skippedRows: number;
};

const EXPECTED_COLUMNS = [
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

function parseJsonImport(text: string, sourceName: string): ParsedImportData {
  const parsed = JSON.parse(text) as
    | VocabularyImportRow[]
    | { rows?: VocabularyImportRow[]; defaults?: Partial<VocabularyImportRow> };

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

export default function ImportPage() {
  const [session, setSession] = useState<ImportSession | null>(null);
  const [status, setStatus] = useState('');
  const [storedCount, setStoredCount] = useState(loadImportedVocabulary().length);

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

    const normalized = normalizeVocabularyImport(parsed);
    const issues = [...normalized.issues, ...validateDuplicateVocabulary(normalized.entries)].sort(
      (a, b) => {
        if (a.severity === b.severity) return a.rowNumber - b.rowNumber;
        return a.severity === 'error' ? -1 : 1;
      }
    );

    setSession({
      sourceName: file.name.replace(/\.[^.]+$/, ''),
      format,
      rowCount: parsed.rows.length,
      entries: normalized.entries,
      issues,
      skippedRows: normalized.skippedRows,
    });
    setStatus(`Loaded ${normalized.entries.length} entries from ${file.name}.`);
  };

  const handleImportToBrowser = () => {
    if (!session) return;
    saveImportedVocabulary(session.entries);
    setStoredCount(session.entries.length);
    setStatus(`Imported ${session.entries.length} entries into browser storage.`);
  };

  const handleClearBrowser = () => {
    clearImportedVocabulary();
    setStoredCount(0);
    setStatus('Cleared imported browser vocabulary.');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="jp-serif text-3xl sm:text-4xl font-black text-slate-900">
            匯入工作台 · Import Workspace
          </h1>
          <p className="mt-1 max-w-3xl text-slate-600">
            v1 supports vocabulary imports from standardized Markdown, CSV, and
            JSON. Upload a file, review warnings, preview normalized rows, then
            either save them into browser storage or export project-ready files.
          </p>
        </div>
        <div className="rounded-2xl bg-white/80 px-4 py-3 ring-1 ring-slate-200">
          <div className="text-xs uppercase tracking-widest text-slate-500">
            Browser imports
          </div>
          <div className="jp-serif text-2xl font-bold text-slate-900">
            {storedCount}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[20rem_1fr]">
        <aside className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
            <div className="text-sm font-semibold text-slate-900">Upload file</div>
            <p className="mt-1 text-sm text-slate-500">
              Preferred flow: Word to Markdown first, then upload the cleaned
              vocabulary file here.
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
                disabled={!session?.entries.length}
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

          <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
            <div className="text-sm font-semibold text-slate-900">
              JSON / CSV columns
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {EXPECTED_COLUMNS.map((column) => (
                <span
                  key={column}
                  className="pill bg-slate-100 text-slate-700 ring-slate-200"
                >
                  {column}
                </span>
              ))}
            </div>
          </section>
        </aside>

        <section className="space-y-6">
          {session ? (
            <>
              <div className="grid gap-4 sm:grid-cols-4">
                <SummaryCard label="Format" value={session.format.toUpperCase()} />
                <SummaryCard label="Raw rows" value={String(session.rowCount)} />
                <SummaryCard
                  label="Normalized"
                  value={String(session.entries.length)}
                />
                <SummaryCard label="Skipped" value={String(session.skippedRows)} />
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      `${session.sourceName}.normalized.json`,
                      JSON.stringify(session.entries, null, 2),
                      'application/json'
                    )
                  }
                  className="rounded-lg bg-sky-500 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-600"
                >
                  Download normalized JSON
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      `${session.sourceName}.template.md`,
                      toVocabularyMarkdown(session.sourceName, session.entries),
                      'text/markdown'
                    )
                  }
                  className="rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-600"
                >
                  Download Markdown template
                </button>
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

              <section className="rounded-2xl border border-slate-200 bg-white/80 p-4">
                <div className="text-sm font-semibold text-slate-900">
                  Preview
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
                      {session.entries.slice(0, 40).map((entry) => (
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

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-4">
      <div className="text-xs uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-1 jp-serif text-2xl font-bold text-slate-900">{value}</div>
    </div>
  );
}
