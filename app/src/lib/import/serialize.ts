import type { VocabEntry } from '../../data/vocabulary';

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
