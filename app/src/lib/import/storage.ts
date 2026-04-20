import type { VocabEntry } from '../../data/vocabulary';

export const IMPORTED_VOCAB_STORAGE_KEY =
  'japanese-study-hub.imported-vocabulary.v1';

export function loadImportedVocabulary(): VocabEntry[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(IMPORTED_VOCAB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as VocabEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveImportedVocabulary(entries: VocabEntry[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(IMPORTED_VOCAB_STORAGE_KEY, JSON.stringify(entries));
}

export function clearImportedVocabulary(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(IMPORTED_VOCAB_STORAGE_KEY);
}
