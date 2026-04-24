import fs from 'node:fs/promises';
import path from 'node:path';

const workspaceRoot = process.cwd();
const inputFileName = process.argv[2] ?? 'vocab2.csv';
const sourceCsvPath = path.join(workspaceRoot, inputFileName);
const outputTsPath = path.join(
  workspaceRoot,
  'app',
  'src',
  'data',
  'imported',
  'vocabulary.ts'
);
const existingImportedPath = outputTsPath;

function parseCsvLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    const next = line[i + 1];

    if (ch === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
      continue;
    }

    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (ch === ',' && !inQuotes) {
      values.push(current);
      current = '';
      continue;
    }

    current += ch;
  }

  values.push(current);
  return values;
}

function clean(value) {
  return String(value ?? '').trim();
}

function toTsModule(entries) {
  return `import type { VocabEntry } from '../vocabulary';\n\nexport const importedVocabulary: VocabEntry[] = ${JSON.stringify(entries, null, 2)};\n`;
}

function parseExistingImportedVocabulary(sourceText) {
  const marker = 'export const importedVocabulary: VocabEntry[] = ';
  const start = sourceText.indexOf(marker);
  const end = sourceText.lastIndexOf('];');
  if (start === -1 || end === -1) return [];
  return JSON.parse(sourceText.slice(start + marker.length, end + 1));
}

function mergeEntries(existingEntries, newEntries, idPrefix) {
  const merged = new Map();

  for (const entry of [...existingEntries, ...newEntries]) {
    const key = [
      entry.kanji,
      entry.hiragana,
      entry.meaningEn,
      entry.level,
      entry.pos,
    ].join('|');

    merged.set(key, entry);
  }

  return [...merged.values()].map((entry, index) => ({
    ...entry,
    id: `${idPrefix}-${String(index + 1).padStart(3, '0')}`,
  }));
}

const csvText = await fs.readFile(sourceCsvPath, 'utf8');
const existingImportedSource = await fs.readFile(existingImportedPath, 'utf8');
const lines = csvText.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
const headers = parseCsvLine(lines[0]);
const inputBaseName = path.basename(inputFileName, '.csv');

const entries = lines.slice(1).map((line, index) => {
  const cells = parseCsvLine(line);
  const row = Object.fromEntries(headers.map((header, cellIndex) => [header, cells[cellIndex] ?? '']));

  const entry = {
    id: `${inputBaseName}-${String(index + 1).padStart(3, '0')}`,
    kanji: clean(row.kanji),
    hiragana: clean(row.hiragana),
    ...(clean(row.katakana) ? { katakana: clean(row.katakana) } : {}),
    romaji: clean(row.romaji),
    meaningEn: clean(row.meaningEn),
    meaningZh: clean(row.meaningZh),
    pos: clean(row.pos),
    category: clean(row.category),
    level: clean(row.level),
  };

  return entry;
});

const invalidRows = entries.filter(
  (entry) =>
    !entry.hiragana ||
    !entry.meaningEn ||
    !entry.meaningZh ||
    !entry.pos ||
    !entry.category ||
    !entry.level
);

if (invalidRows.length > 0) {
  throw new Error(`vocab2.csv still has ${invalidRows.length} invalid rows; aborting import.`);
}

const existingEntries = parseExistingImportedVocabulary(existingImportedSource);
const mergedEntries = mergeEntries(existingEntries, entries, 'word-import');

await fs.writeFile(outputTsPath, toTsModule(mergedEntries), 'utf8');

console.log(
  JSON.stringify(
    {
      sourceCsvPath,
      outputTsPath,
      importedRows: entries.length,
      mergedRows: mergedEntries.length,
    },
    null,
    2
  )
);
