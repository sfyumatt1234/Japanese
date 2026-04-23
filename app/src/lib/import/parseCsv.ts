import type { ImportRow, ParsedImportData } from './types';

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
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
      values.push(current.trim());
      current = '';
      continue;
    }

    current += ch;
  }

  values.push(current.trim());
  return values;
}

function coerceTags(value: string): string[] | undefined {
  if (!value) return undefined;
  return value
    .split('|')
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function coerceListColumn(key: string, value: string): string[] | undefined {
  if (key !== 'tags' && key !== 'relatedTerms') return undefined;
  return coerceTags(value);
}

export function parseCsvImport(text: string, sourceName: string): ParsedImportData {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { format: 'csv', sourceName, defaults: {}, rows: [] };
  }

  const headers = parseCsvLine(lines[0]);
  const rows: ImportRow[] = lines.slice(1).map((line) => {
    const cells = parseCsvLine(line);
    const row: Record<string, unknown> = {};

    headers.forEach((header, index) => {
      const key = header.trim();
      const value = cells[index]?.trim() ?? '';
      if (!key || !value) return;
      row[key] = coerceListColumn(key, value) ?? value;
    });

    return row as ImportRow;
  });

  return {
    format: 'csv',
    sourceName,
    defaults: {},
    rows,
  };
}
