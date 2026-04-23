import type { VocabEntry } from '../../data/vocabulary';
import type {
  NormalizedGrammarEntry,
  NormalizedKanaEntry,
} from './types';

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function toVocabularyMarkdown(title: string, entries: VocabEntry[]): string {
  const lines = [
    '---',
    'sourceType: vocab',
    `title: ${title}`,
    'category: daily-life',
    'studyLevel: beginner',
    'jlptLevel: N5',
    'language: ja',
    '---',
    '',
    `# ${title}`,
    '',
    '## Entries',
    '',
    '| kanji | hiragana | katakana | romaji | meaningEn | meaningZh | pos | category | level | example_jp | example_reading | example_en | example_zh |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ];

  for (const entry of entries) {
    lines.push(
      [
        entry.kanji,
        entry.hiragana,
        entry.katakana ?? '',
        entry.romaji,
        entry.meaningEn,
        entry.meaningZh,
        entry.pos,
        entry.category,
        entry.level,
        entry.example?.jp ?? '',
        entry.example?.reading ?? '',
        entry.example?.en ?? '',
        entry.example?.zh ?? '',
      ]
        .map((value) => escapeCell(value))
        .join(' | ')
        .replace(/^/, '| ')
        .replace(/$/, ' |')
    );
  }

  return lines.join('\n');
}

export function toKanaMarkdown(title: string, entries: NormalizedKanaEntry[]): string {
  const lines = [
    '---',
    'sourceType: kana',
    `title: ${title}`,
    'group: general',
    'studyLevel: beginner',
    'language: ja',
    '---',
    '',
    `# ${title}`,
    '',
    '## Entries',
    '',
    '| group | rowLabel | hiragana | katakana | romaji | level | studyLevel | notes |',
    '|---|---|---|---|---|---|---|---|',
  ];

  for (const entry of entries) {
    lines.push(
      [
        entry.group,
        entry.rowLabel ?? '',
        entry.hiragana,
        entry.katakana,
        entry.romaji,
        entry.level ?? '',
        entry.studyLevel ?? '',
        entry.notes ?? '',
      ]
        .map((value) => escapeCell(value))
        .join(' | ')
        .replace(/^/, '| ')
        .replace(/$/, ' |')
    );
  }

  return lines.join('\n');
}

export function toGrammarMarkdown(entry: NormalizedGrammarEntry): string {
  return [
    '---',
    'sourceType: grammar',
    `title: ${entry.title}`,
    `slug: ${entry.slug}`,
    `group: ${entry.group}`,
    ...(entry.level ? [`level: ${entry.level}`] : []),
    ...(entry.studyLevel ? [`studyLevel: ${entry.studyLevel}`] : []),
    ...(entry.tags.length ? [`tags: ${entry.tags.join(', ')}`] : []),
    ...(entry.relatedTerms.length
      ? [`relatedTerms: ${entry.relatedTerms.join(', ')}`]
      : []),
    '---',
    '',
    `# ${entry.title}`,
    '',
    ...(entry.summary ? ['## Summary', entry.summary, ''] : []),
    '## Body',
    entry.bodyMd,
    '',
  ].join('\n');
}
