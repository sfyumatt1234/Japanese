import type {
  NormalizedGrammarEntry,
  NormalizedKanaEntry,
} from '../lib/import/types';
import { loadImportedGrammar, loadImportedKana } from '../lib/import/storage';
import { importedGrammar } from './imported/grammar';
import { importedKana } from './imported/kana';

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

export function getKanaStudyContent(): NormalizedKanaEntry[] {
  return dedupeById([...importedKana, ...loadImportedKana()]);
}

export function getGrammarStudyContent(): NormalizedGrammarEntry[] {
  return dedupeById([...importedGrammar, ...loadImportedGrammar()]);
}
