// Convert hiragana → katakana and vice-versa.
// Hiragana range: U+3041–U+3096, Katakana range: U+30A1–U+30F6.

const HIRA_MIN = 0x3041;
const HIRA_MAX = 0x3096;
const DIFF = 0x30a1 - 0x3041;

export function toKatakana(s: string): string {
  let out = '';
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= HIRA_MIN && code <= HIRA_MAX) {
      out += String.fromCodePoint(code + DIFF);
    } else {
      out += ch;
    }
  }
  return out;
}

const KATA_MIN = 0x30a1;
const KATA_MAX = 0x30f6;

export function toHiragana(s: string): string {
  let out = '';
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= KATA_MIN && code <= KATA_MAX) {
      out += String.fromCodePoint(code - DIFF);
    } else {
      out += ch;
    }
  }
  return out;
}

export function hasKanji(s: string): boolean {
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x4e00 && code <= 0x9fff) return true;
  }
  return false;
}
