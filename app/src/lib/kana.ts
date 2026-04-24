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

const ROMAJI_DIGRAPHS: Record<string, string> = {
  きゃ: 'kya',
  きゅ: 'kyu',
  きょ: 'kyo',
  ぎゃ: 'gya',
  ぎゅ: 'gyu',
  ぎょ: 'gyo',
  しゃ: 'sha',
  しゅ: 'shu',
  しょ: 'sho',
  じゃ: 'ja',
  じゅ: 'ju',
  じょ: 'jo',
  ちゃ: 'cha',
  ちゅ: 'chu',
  ちょ: 'cho',
  にゃ: 'nya',
  にゅ: 'nyu',
  にょ: 'nyo',
  ひゃ: 'hya',
  ひゅ: 'hyu',
  ひょ: 'hyo',
  びゃ: 'bya',
  びゅ: 'byu',
  びょ: 'byo',
  ぴゃ: 'pya',
  ぴゅ: 'pyu',
  ぴょ: 'pyo',
  みゃ: 'mya',
  みゅ: 'myu',
  みょ: 'myo',
  りゃ: 'rya',
  りゅ: 'ryu',
  りょ: 'ryo',
  ふぁ: 'fa',
  ふぃ: 'fi',
  ふぇ: 'fe',
  ふぉ: 'fo',
  てぃ: 'ti',
  でぃ: 'di',
  でゅ: 'dyu',
  うぃ: 'wi',
  うぇ: 'we',
  うぉ: 'wo',
  しぇ: 'she',
  じぇ: 'je',
  ちぇ: 'che',
  つぁ: 'tsa',
  つぃ: 'tsi',
  つぇ: 'tse',
  つぉ: 'tso',
};

const ROMAJI_MONOGRAPHS: Record<string, string> = {
  あ: 'a',
  い: 'i',
  う: 'u',
  え: 'e',
  お: 'o',
  か: 'ka',
  き: 'ki',
  く: 'ku',
  け: 'ke',
  こ: 'ko',
  が: 'ga',
  ぎ: 'gi',
  ぐ: 'gu',
  げ: 'ge',
  ご: 'go',
  さ: 'sa',
  し: 'shi',
  す: 'su',
  せ: 'se',
  そ: 'so',
  ざ: 'za',
  じ: 'ji',
  ず: 'zu',
  ぜ: 'ze',
  ぞ: 'zo',
  た: 'ta',
  ち: 'chi',
  つ: 'tsu',
  て: 'te',
  と: 'to',
  だ: 'da',
  ぢ: 'ji',
  づ: 'zu',
  で: 'de',
  ど: 'do',
  な: 'na',
  に: 'ni',
  ぬ: 'nu',
  ね: 'ne',
  の: 'no',
  は: 'ha',
  ひ: 'hi',
  ふ: 'fu',
  へ: 'he',
  ほ: 'ho',
  ば: 'ba',
  び: 'bi',
  ぶ: 'bu',
  べ: 'be',
  ぼ: 'bo',
  ぱ: 'pa',
  ぴ: 'pi',
  ぷ: 'pu',
  ぺ: 'pe',
  ぽ: 'po',
  ま: 'ma',
  み: 'mi',
  む: 'mu',
  め: 'me',
  も: 'mo',
  や: 'ya',
  ゆ: 'yu',
  よ: 'yo',
  ら: 'ra',
  り: 'ri',
  る: 'ru',
  れ: 're',
  ろ: 'ro',
  わ: 'wa',
  を: 'o',
  ん: 'n',
  ゔ: 'vu',
  ぁ: 'a',
  ぃ: 'i',
  ぅ: 'u',
  ぇ: 'e',
  ぉ: 'o',
  ゃ: 'ya',
  ゅ: 'yu',
  ょ: 'yo',
};

function getLastConsonantChunk(s: string): string {
  const match = s.match(/([bcdfghjklmnpqrstvwxyz]+)[aeiou]?$/);
  return match?.[1]?.[0] ?? '';
}

export function toRomaji(input: string): string {
  const s = toHiragana(input);
  let out = '';

  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    const next = s[i + 1] ?? '';
    const pair = ch + next;

    if (ch === 'っ') {
      const nextPair = s.slice(i + 1, i + 3);
      const digraph = ROMAJI_DIGRAPHS[nextPair];
      const mono = ROMAJI_MONOGRAPHS[next];
      out += getLastConsonantChunk(digraph ?? mono ?? '');
      continue;
    }

    if (pair in ROMAJI_DIGRAPHS) {
      out += ROMAJI_DIGRAPHS[pair];
      i += 1;
      continue;
    }

    if (ch === 'ー') {
      const lastVowel = out.match(/[aeiou](?=[^aeiou]*$)/)?.[0] ?? '';
      out += lastVowel;
      continue;
    }

    if (ch === 'ん') {
      const nextRomaji =
        ROMAJI_DIGRAPHS[s.slice(i + 1, i + 3)] ?? ROMAJI_MONOGRAPHS[next] ?? '';
      if (/^[bmp]/.test(nextRomaji)) out += 'm';
      else if (/^[aeiouy]/.test(nextRomaji)) out += "n'";
      else out += 'n';
      continue;
    }

    out += ROMAJI_MONOGRAPHS[ch] ?? ch;
  }

  return out.replace(/\s+/g, ' ').trim();
}
