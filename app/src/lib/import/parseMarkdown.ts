import type { ImportRow, ParsedImportData } from './types';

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
    defaults: defaults as Partial<ImportRow>,
    body: text.slice(match[0].length),
  };
}

function parseTableBlock(block: string): ImportRow[] {
  const lines = block
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 3) return [];

  const headerCells = lines[0]
    .split('|')
    .map((cell) => cell.trim())
    .filter(Boolean);

  const rows: ImportRow[] = [];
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
    rows.push(row as ImportRow);
  }

  return rows;
}

function extractFirstHeading(body: string): string {
  return body.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? '';
}

function extractSectionBody(body: string, sectionName: string): string {
  const pattern = new RegExp(
    `^##\\s+${sectionName}\\s*$([\\s\\S]*?)(?=^##\\s+|\\Z)`,
    'm'
  );
  return body.match(pattern)?.[1]?.trim() ?? '';
}

export function parseMarkdownImport(
  text: string,
  sourceName: string
): ParsedImportData {
  const { defaults, body } = parseFrontmatter(text.replace(/^\uFEFF/, ''));
  const sourceType = typeof defaults.sourceType === 'string' ? defaults.sourceType : 'vocab';

  if (sourceType === 'grammar') {
    const row: ImportRow = {
      sourceType: 'grammar',
      title:
        (typeof defaults.title === 'string' && defaults.title) ||
        extractFirstHeading(body) ||
        sourceName.replace(/\.[^.]+$/, ''),
      summary:
        (typeof defaults.summary === 'string' && defaults.summary) ||
        extractSectionBody(body, 'Summary') ||
        extractSectionBody(body, 'Notes'),
      bodyMd: body.trim(),
      group: typeof defaults.group === 'string' ? defaults.group : 'general',
      slug: typeof defaults.slug === 'string' ? defaults.slug : undefined,
      tags: Array.isArray(defaults.tags) ? defaults.tags : defaults.tags,
      relatedTerms: Array.isArray(defaults.relatedTerms)
        ? defaults.relatedTerms
        : defaults.relatedTerms,
      level: typeof defaults.level === 'string' ? defaults.level : undefined,
      studyLevel:
        typeof defaults.studyLevel === 'string' ? defaults.studyLevel : undefined,
    };

    return {
      format: 'markdown',
      sourceName,
      defaults,
      rows: [row],
    };
  }

  const tableBlocks = body.match(/(?:^\|.*\|\s*$\r?\n?)+/gm) ?? [];
  const rows = tableBlocks.flatMap((block) => parseTableBlock(block));

  return {
    format: 'markdown',
    sourceName,
    defaults,
    rows,
  };
}
