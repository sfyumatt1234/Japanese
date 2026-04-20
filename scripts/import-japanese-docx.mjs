import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';

const workspaceRoot = process.cwd();
const inputPath =
  process.argv[2] ?? 'C:\\Users\\Matthew\\Downloads\\Japanese (1).docx';
const pandocPath =
  process.env.PANDOC_PATH ?? 'C:\\Users\\Matthew\\AppData\\Local\\Pandoc\\pandoc.exe';

const rawOutputPath = path.join(workspaceRoot, 'content', 'raw', 'japanese-1.raw.md');
const markdownOutputPath = path.join(
  workspaceRoot,
  'content',
  'vocab',
  'japanese-1.generated.md'
);
const tsOutputPath = path.join(
  workspaceRoot,
  'app',
  'src',
  'data',
  'imported',
  'vocabulary.ts'
);

const CATEGORY_MAP = [
  [/食|飲|料理|茶|咖啡/, 'food'],
  [/自然|花|山|海/, 'nature'],
  [/時間|曜日|日期|月|週|時|量詞|數字/, 'time'],
  [/地點|地名|交通|駅|空港|旅|店|町|都市/, 'travel'],
  [/服|衣|帽|靴|時計/, 'daily-life'],
  [/娛樂|娱乐|映画|音楽|本|雑誌|ゲーム|ドラマ|コンサート|スポーツ/, 'culture'],
];

const RAW_TERM_OVERRIDES = {
  おちや茶: { word: '茶', reading: 'おちゃ' },
  ばんごはん晩ごはん晩御飯: { word: '晩御飯', reading: 'ばんごはん' },
  ひるごはん昼ご飯: { word: '昼ご飯', reading: 'ひるごはん' },
  こうちゃ紅茶: { word: '紅茶', reading: 'こうちゃ' },
  てんぷら天麩羅: { word: '天麩羅', reading: 'てんぷら' },
  ていしゃく定借定食: { word: '定食', reading: 'ていしょく' },
  まぅちゃ抹茶: { word: '抹茶', reading: 'まっちゃ' },
  かっぷケーキ: { word: '', reading: 'かっぷけーき' },
  かささん傘: { word: '傘', reading: 'かさ' },
  おねがい財布: { word: '財布', reading: 'さいふ' },
  どようび土曜日: { word: '土曜日', reading: 'どようび' },
  いぅかい一階: { word: '一階', reading: 'いっかい' },
  ざっし雑誌雑紙: { word: '雑誌', reading: 'ざっし' },
  コメヂィ: { word: '', reading: 'こめでぃ' },
  あくシユン: { word: '', reading: 'あくしょん' },
  でんしレンジ電子レンジ: { word: '電子レンジ', reading: 'でんしれんじ' },
  ちょうきょう東京: { word: '東京', reading: 'とうきょう' },
  おみやげお土産: { word: '土産', reading: 'おみやげ' },
};

const WORD_OVERRIDES = {
  晩晩御飯: '晩御飯',
  定借定食: '定食',
  雑誌雑紙: '雑誌',
};

const READING_OVERRIDES = {
  弁当: 'べんとう',
  茶: 'おちゃ',
  晩御飯: 'ばんごはん',
  昼ご飯: 'ひるごはん',
  天麩羅: 'てんぷら',
  定食: 'ていしょく',
  抹茶: 'まっちゃ',
  財布: 'さいふ',
  東京: 'とうきょう',
  一階: 'いっかい',
  土曜日: 'どようび',
  土産: 'おみやげ',
  雑誌: 'ざっし',
  コメディ: 'こめでぃ',
  アクション: 'あくしょん',
  電子レンジ: 'でんしれんじ',
  泳ぎ: 'およぎ',
};

function ensureDir(targetPath) {
  return fs.mkdir(path.dirname(targetPath), { recursive: true });
}

function stripMarkup(value) {
  return value
    .replace(/<img[\s\S]*?>/g, ' ')
    .replace(/<\/?(?:p|span|strong|em|mark|u|a|th|td|tr|tbody|thead|table)[^>]*>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\\-/g, '-')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeKey(value) {
  return stripMarkup(value)
    .replace(/[（）()／/　\s]/g, '')
    .replace(/\*\*/g, '')
    .trim();
}

function toHiragana(input) {
  let out = '';
  for (const ch of input) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x30a1 && code <= 0x30f6) out += String.fromCodePoint(code - 0x60);
    else out += ch;
  }
  return out;
}

function toKatakana(input) {
  let out = '';
  for (const ch of input) {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x3041 && code <= 0x3096) out += String.fromCodePoint(code + 0x60);
    else out += ch;
  }
  return out;
}

function normalizeKanaText(input) {
  return toHiragana(input)
    .replace(/\s+/g, '')
    .replace(/([しじちぢ])や/g, '$1ゃ')
    .replace(/([しじちぢ])ゆ/g, '$1ゅ')
    .replace(/([しじちぢ])よ/g, '$1ょ')
    .replace(/しぇ/g, 'しぇ')
    .replace(/ぢぃ/g, 'でぃ');
}

const DIGRAPHS = {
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
};

const MONOGRAPHS = {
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
  ぁ: 'a',
  ぃ: 'i',
  ぅ: 'u',
  ぇ: 'e',
  ぉ: 'o',
  ゃ: 'ya',
  ゅ: 'yu',
  ょ: 'yo',
};

function toRomaji(input) {
  const s = toHiragana(input);
  let out = '';
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    const next = s[i + 1] ?? '';
    const pair = ch + next;

    if (ch === 'っ') {
      const nextRomaji = DIGRAPHS[s.slice(i + 1, i + 3)] ?? MONOGRAPHS[next] ?? '';
      out += nextRomaji[0] ?? '';
      continue;
    }

    if (pair in DIGRAPHS) {
      out += DIGRAPHS[pair];
      i += 1;
      continue;
    }

    if (ch === 'ー') {
      out += out.match(/[aeiou](?=[^aeiou]*$)/)?.[0] ?? '';
      continue;
    }

    out += MONOGRAPHS[ch] ?? ch;
  }
  return out.trim();
}

function inferCategory(context) {
  for (const [pattern, category] of CATEGORY_MAP) {
    if (pattern.test(context)) return category;
  }
  return 'daily-life';
}

function parseTermCell(rawCell) {
  const value = stripMarkup(rawCell)
    .replace(/[（）()]/g, ' ')
    .replace(/[／/]/g, ' ')
    .replace(/　/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (
    !value ||
    /^(X|XX|0|[0-9]+)$/i.test(value) ||
    /^(?:X|XX|數字)/.test(value) ||
    /[XxＸｘ]{2,}/.test(value)
  ) {
    return null;
  }

  const rawKey = normalizeKey(value);
  const override = RAW_TERM_OVERRIDES[rawKey];
  const tokens = value.split(/\s+/).filter(Boolean);

  let reading = '';
  const firstKanjiIndex = tokens.findIndex((token) => /[一-龯々ヶ]/u.test(token));
  const leadingPureKanaTokens =
    firstKanjiIndex === -1
      ? tokens.filter((token) => /[ぁ-ゖァ-ヺー]/u.test(token))
      : tokens
          .slice(0, firstKanjiIndex)
          .filter((token) => /[ぁ-ゖァ-ヺー]/u.test(token) && !/[一-龯々ヶ]/u.test(token));
  const pureKanaTokens = tokens.filter(
    (token) => /[ぁ-ゖァ-ヺー]/u.test(token) && !/[一-龯々ヶ]/u.test(token)
  );

  if (leadingPureKanaTokens.length > 0) {
    reading = normalizeKanaText(leadingPureKanaTokens.join(''));
  } else if (pureKanaTokens.length > 0) {
    reading = normalizeKanaText(pureKanaTokens[0]);
  } else {
    const mixedKanaToken = tokens.find((token) => /[ぁ-ゖァ-ヺー]/u.test(token));
    const kanaFromToken = mixedKanaToken?.match(/[ぁ-ゖァ-ヺー]+/gu)?.join('') ?? '';
    reading = normalizeKanaText(kanaFromToken);
  }

  let word = '';
  const kanjiToken = [...tokens].reverse().find((token) => /[一-龯々ヶ]/u.test(token));
  if (kanjiToken) {
    word = kanjiToken;
    if (/^[ぁ-ゖァ-ヺー]+[一-龯々ヶ]+$/u.test(word)) {
      word = word.replace(/^[ぁ-ゖァ-ヺー]+/u, '');
    }
  }

  word = override?.word ?? WORD_OVERRIDES[word] ?? word;
  reading = override?.reading ?? READING_OVERRIDES[word] ?? reading;
  reading = normalizeKanaText(reading);

  if (!reading) return null;

  return {
    kanji: word,
    hiragana: reading,
    katakana: toKatakana(reading),
    romaji: toRomaji(reading),
  };
}

function makeEntry(term, meaning, context, pos = 'noun') {
  const parsed = parseTermCell(term);
  const cleanMeaning = stripMarkup(meaning).replace(/^[：:]/, '').trim();
  if (!parsed || !cleanMeaning) return null;

  return {
    kanji: parsed.kanji,
    hiragana: parsed.hiragana,
    katakana: parsed.katakana,
    romaji: parsed.romaji,
    meaningEn: cleanMeaning,
    meaningZh: cleanMeaning,
    pos,
    category: inferCategory(context),
    level: 'N5',
  };
}

function parseMarkdownTable(lines, startIndex, context, entries, pos = 'noun') {
  const block = [];
  let index = startIndex;
  while (index < lines.length && lines[index].trim().startsWith('|')) {
    block.push(lines[index]);
    index += 1;
  }

  const rows = block.slice(2);
  for (const row of rows) {
    const cells = row
      .split('|')
      .slice(1, -1)
      .map((cell) => stripMarkup(cell));

    if (cells.length >= 4) {
      const first = makeEntry(cells[0], cells[1], context, pos);
      const second = makeEntry(cells[2], cells[3], context, pos);
      if (first) entries.push(first);
      if (second) entries.push(second);
      continue;
    }

    if (cells.length >= 2) {
      const entry = makeEntry(cells[0], cells[1], context, pos);
      if (entry) entries.push(entry);
    }
  }

  return index - 1;
}

function parseHtmlTable(lines, startIndex, context, entries, pos = 'noun') {
  const block = [];
  let index = startIndex;
  while (index < lines.length) {
    block.push(lines[index]);
    if (lines[index].includes('</table>')) break;
    index += 1;
  }

  const html = block.join('\n');
  const rowMatches = html.match(/<tr>[\s\S]*?<\/tr>/g) ?? [];
  for (const rowHtml of rowMatches) {
    const cellMatches = [...rowHtml.matchAll(/<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/g)].map(
      (match) => stripMarkup(match[1])
    );

    if (cellMatches.length >= 4) {
      const first = makeEntry(cellMatches[0], cellMatches[1], context, pos);
      const second = makeEntry(cellMatches[2], cellMatches[3], context, pos);
      if (first) entries.push(first);
      if (second) entries.push(second);
    } else if (cellMatches.length >= 2) {
      const entry = makeEntry(cellMatches[0], cellMatches[1], context, pos);
      if (entry) entries.push(entry);
    }
  }

  return index;
}

function parsePronounBullet(line, entries) {
  const match = stripMarkup(line).match(/^\d+\.\s+([^（(：:]+)[（(]([^）)]+)[）)]：(.+)$/);
  if (!match) return;

  const [, kanji, reading, meaning] = match;
  entries.push({
    kanji: /[一-龯]/u.test(kanji) ? kanji.trim() : '',
    hiragana: reading.trim(),
    katakana: toKatakana(reading.trim()),
    romaji: toRomaji(reading.trim()),
    meaningEn: meaning.split(/[，。]/)[0].trim(),
    meaningZh: meaning.trim(),
    pos: 'pronoun',
    category: 'daily-life',
    level: 'N5',
  });
}

function dedupeEntries(entries) {
  const seen = new Set();
  return entries.filter((entry) => {
    const key = [
      entry.kanji,
      entry.hiragana,
      entry.meaningEn,
      entry.category,
      entry.pos,
    ].join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function toTemplateMarkdown(entries) {
  const header = [
    '---',
    'sourceType: vocab',
    'title: Japanese 1 imported vocabulary',
    'category: daily-life',
    'studyLevel: beginner',
    'jlptLevel: N5',
    'language: ja',
    '---',
    '',
    '# Japanese 1 imported vocabulary',
    '',
    '## Notes',
    'Generated from `Japanese (1).docx` via `scripts/import-japanese-docx.mjs`.',
    '',
    '## Entries',
    '',
    '| kanji | hiragana | katakana | romaji | meaningEn | meaningZh | pos | category | level | example_jp | example_reading | example_en | example_zh | notes |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|',
  ];

  const rows = entries.map((entry) =>
    [
      entry.kanji,
      entry.hiragana,
      entry.katakana,
      entry.romaji,
      entry.meaningEn,
      entry.meaningZh,
      entry.pos,
      entry.category,
      entry.level,
      '',
      '',
      '',
      '',
      '',
    ]
      .map((value) => String(value ?? '').replace(/\|/g, '\\|'))
      .join(' | ')
      .replace(/^/, '| ')
      .replace(/$/, ' |')
  );

  return [...header, ...rows, ''].join('\n');
}

function toTsModule(entries) {
  return `import type { VocabEntry } from '../vocabulary';\n\nexport const importedVocabulary: VocabEntry[] = ${JSON.stringify(entries, null, 2)};\n`;
}

async function main() {
  await ensureDir(rawOutputPath);
  await ensureDir(markdownOutputPath);
  await ensureDir(tsOutputPath);

  execFileSync(
    pandocPath,
    [inputPath, '-t', 'gfm', '--wrap=none', '-o', rawOutputPath],
    { stdio: 'inherit' }
  );

  const raw = await fs.readFile(rawOutputPath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const entries = [];
  let importMode = false;
  let currentContext = 'starter vocabulary';
  let currentPos = 'noun';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const cleanLine = stripMarkup(line);

    if (/^A1\.\s*單詞\/名詞/.test(cleanLine)) {
      importMode = true;
      currentContext = '單詞 名詞';
      currentPos = 'noun';
      continue;
    }

    if (/^A2\.\s*代名詞/.test(cleanLine)) {
      currentContext = '代名詞';
      currentPos = 'pronoun';
      continue;
    }

    if (/^A3\.\s*數字\/量詞/.test(cleanLine)) {
      currentContext = '數字 量詞';
      currentPos = 'noun';
      continue;
    }

    if (/^B\.\s*動詞/.test(cleanLine)) break;
    if (!importMode) continue;

    if (cleanLine && !line.startsWith('|') && !line.startsWith('<') && cleanLine.length < 40) {
      currentContext = cleanLine;
      if (/代名詞/.test(cleanLine)) currentPos = 'pronoun';
      else if (/助詞/.test(cleanLine)) currentPos = 'particle';
      else currentPos = 'noun';
    }

    if (/^\d+\.\s+\*\*/.test(cleanLine) && currentPos === 'pronoun') {
      parsePronounBullet(cleanLine, entries);
      continue;
    }

    if (line.startsWith('|')) {
      i = parseMarkdownTable(lines, i, currentContext, entries, currentPos);
      continue;
    }

    if (line.startsWith('<table')) {
      i = parseHtmlTable(lines, i, currentContext, entries, currentPos);
    }
  }

  const deduped = dedupeEntries(entries).map((entry, index) => ({
    id: `word-import-${String(index + 1).padStart(3, '0')}`,
    ...entry,
  }));

  await fs.writeFile(markdownOutputPath, toTemplateMarkdown(deduped), 'utf8');
  await fs.writeFile(tsOutputPath, toTsModule(deduped), 'utf8');

  console.log(
    `Generated ${deduped.length} entries.\n- Raw markdown: ${rawOutputPath}\n- Template markdown: ${markdownOutputPath}\n- Imported TS: ${tsOutputPath}`
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
