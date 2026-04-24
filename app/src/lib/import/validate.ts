import type { VocabEntry } from '../../data/vocabulary';
import type { ImportIssue } from './types';

export function validateDuplicateVocabulary(entries: VocabEntry[]): ImportIssue[] {
  const seen = new Map<string, number>();
  const issues: ImportIssue[] = [];

  entries.forEach((entry, index) => {
    const key = [
      entry.kanji,
      entry.hiragana,
      entry.meaningEn.toLowerCase(),
      entry.level,
      entry.pos,
    ].join('|');

    if (seen.has(key)) {
      issues.push({
        severity: 'warning',
        rowNumber: index + 1,
        field: 'entry',
        message: `Potential duplicate of row ${seen.get(key)}: ${entry.kanji || entry.hiragana}`,
      });
      return;
    }

    seen.set(key, index + 1);
  });

  return issues;
}
