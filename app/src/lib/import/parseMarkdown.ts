import type { ParsedImportData, VocabularyImportRow } from './types';

function parseFrontmatterValue(raw: string): string | string[] {
  const value = raw.trim();
  if (value.includes(',')) {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return value;
}

function parseFrontmatter(text: string) {
  const match = text.match(/^---\s*\r?\n([\s\S]*?)\r?\n---\s*\r?\n?/);
  if (!match) return { defaults: {}, body: text };

  const defaults: Record<string, unknown> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const separator = line.indexOf(':');
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1);
    if (!key || !value.trim()) continue;
    defaults[key] = parseFrontmatterValue(value);
  }

  return {
    defaults: defaults as Partial<VocabularyImportRow>,
    body: text.slice(match[0].length),
  };
}

function parseTableBlock(block: string): VocabularyImportRow[] {
  const lines = block
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 3) return [];

  const headerCells = lines[0]
    .split('|')
    .map((cell) => cell.trim())
    .filter(Boolean);

  const rows: VocabularyImportRow[] = [];
  for (const line of lines.slice(2)) {
    const values = line
      .split('|')
      .map((cell) => cell.trim())
      .filter((_, index, arr) => !(index === 0 && arr.length === 0));

    if (!values.length || values.every((value) => !value)) continue;

    const row: Record<string, unknown> = {};
    headerCells.forEach((header, index) => {
      const value = values[index]?.trim() ?? '';
      if (!value) return;
      row[header] =
        header === 'tags'
          ? value
              .split('|')
              .map((tag) => tag.trim())
              .filter(Boolean)
          : value;
    });
    rows.push(row as VocabularyImportRow);
  }

  return rows;
}

export function parseMarkdownImport(
  text: string,
  sourceName: string
): ParsedImportData {
  const { defaults, body } = parseFrontmatter(text.replace(/^\uFEFF/, ''));
  const tableBlocks = body.match(/(?:^\|.*\|\s*$\r?\n?)+/gm) ?? [];
  const rows = tableBlocks.flatMap((block) => parseTableBlock(block));

  return {
    format: 'markdown',
    sourceName,
    defaults,
    rows,
  };
}
