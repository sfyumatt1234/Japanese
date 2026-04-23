import type { VocabEntry } from '../../data/vocabulary';
import type {
  NormalizedGrammarEntry,
  NormalizedKanaEntry,
} from './types';

export const IMPORTED_VOCAB_STORAGE_KEY =
  'japanese-study-hub.imported-vocabulary.v1';
export const IMPORTED_KANA_STORAGE_KEY = 'japanese-study-hub.imported-kana.v1';
export const IMPORTED_GRAMMAR_STORAGE_KEY =
  'japanese-study-hub.imported-grammar.v1';

function loadArrayFromStorage<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function loadImportedVocabulary(): VocabEntry[] {
  return loadArrayFromStorage<VocabEntry>(IMPORTED_VOCAB_STORAGE_KEY);
}

export function saveImportedVocabulary(entries: VocabEntry[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(IMPORTED_VOCAB_STORAGE_KEY, JSON.stringify(entries));
}

export function clearImportedVocabulary(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(IMPORTED_VOCAB_STORAGE_KEY);
}

export function loadImportedKana(): NormalizedKanaEntry[] {
  return loadArrayFromStorage<NormalizedKanaEntry>(IMPORTED_KANA_STORAGE_KEY);
}

export function saveImportedKana(entries: NormalizedKanaEntry[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(IMPORTED_KANA_STORAGE_KEY, JSON.stringify(entries));
}

export function clearImportedKana(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(IMPORTED_KANA_STORAGE_KEY);
}

export function loadImportedGrammar(): NormalizedGrammarEntry[] {
  return loadArrayFromStorage<NormalizedGrammarEntry>(IMPORTED_GRAMMAR_STORAGE_KEY);
}

export function saveImportedGrammar(entries: NormalizedGrammarEntry[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(
    IMPORTED_GRAMMAR_STORAGE_KEY,
    JSON.stringify(entries)
  );
}

export function clearImportedGrammar(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(IMPORTED_GRAMMAR_STORAGE_KEY);
}
