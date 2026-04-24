import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const workspaceRoot = process.cwd();
const inputFileName = process.argv[2] ?? 'vocab.csv';
const outputFileName = process.argv[3] ?? 'vocab2.csv';
const sourceCsvPath = path.join(workspaceRoot, inputFileName);
const outputCsvPath = path.join(workspaceRoot, outputFileName);
const curatedPath = path.join(workspaceRoot, 'app', 'src', 'data', 'vocabulary.ts');
const importedPath = path.join(
  workspaceRoot,
  'app',
  'src',
  'data',
  'imported',
  'vocabulary.ts'
);

const EXPORT_COLUMNS = [
  'kanji',
  'hiragana',
  'katakana',
  'romaji',
  'meaningEn',
  'meaningZh',
  'pos',
  'category',
  'level',
  'example_jp',
  'example_reading',
  'example_en',
  'example_zh',
  'notes',
];

const POS_MAP = {
  名詞: 'noun',
  量詞: 'noun',
  動詞: 'verb',
  形容詞: 'i-adjective',
  形容動詞: 'na-adjective',
  副詞: 'adverb',
  狀態副詞: 'adverb',
  程度副詞: 'adverb',
  代名詞: 'pronoun',
  連體詞: 'expression',
  接續詞: 'conjunction',
  感動詞: 'interjection',
  踊り字: 'expression',
};

const CATEGORY_MAP = {
  food: 'food',
  nature: 'nature',
  clothing: 'daily-life',
  time: 'time',
  work: 'work',
  family: 'family',
  place: 'travel',
  location: 'travel',
  transport: 'travel',
  entertainment: 'culture',
  sport: 'culture',
  house: 'daily-life',
  'dailylife': 'daily-life',
  'daily life': 'daily-life',
  name: 'daily-life',
  other: 'daily-life',
  number: 'numbers',
  weather: 'nature',
  language: 'culture',
  animals: 'nature',
  feeling: 'emotions',
  colour: 'colors',
  colors: 'colors',
  人格: 'emotions',
  程度: 'abstract',
  feleing: 'emotions',
};

const NA_ADJECTIVE_READINGS = new Set([
  'きれい',
  'しずか',
  'にぎやか',
  'ひま',
  'おしゃれ',
  'すてき',
  'ゆうめい',
  'だいじょうぶ',
  'しんせつ',
  'おだやか',
  'きさく',
  'ゆうこう',
  'ぜんい',
  'おもいやり',
  'げんき',
  'すき',
  'だいすき',
]);

const SKIP_SURFACES = [
  /^x/i,
  /^xx/i,
  /^xじ$/i,
  /^xxじん$/i,
  /^数字\+つ$/,
  /^\(n\+が\)\+/i,
  /^々$/,
];

function normalizeSpaces(value) {
  return value
    .replace(/\u00a0/g, ' ')
    .replace(/\u3000/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanCell(value) {
  return normalizeSpaces(String(value ?? '').replace(/^"|"$/g, ''));
}

function toKatakana(input) {
  return Array.from(input, (ch) => {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x3041 && code <= 0x3096) {
      return String.fromCodePoint(code + (0x30a1 - 0x3041));
    }
    return ch;
  }).join('');
}

function toHiragana(input) {
  return Array.from(input, (ch) => {
    const code = ch.codePointAt(0) ?? 0;
    if (code >= 0x30a1 && code <= 0x30f6) {
      return String.fromCodePoint(code - (0x30a1 - 0x3041));
    }
    return ch;
  }).join('');
}

function hasKanji(input) {
  return /[\u4e00-\u9fff々]/u.test(input);
}

function isKanaOnly(input) {
  return /^[\u3040-\u30ffー]+$/u.test(input);
}

const ROMAJI_DIGRAPHS = {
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

const ROMAJI_MONOGRAPHS = {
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

function getLastConsonantChunk(value) {
  const match = value.match(/([bcdfghjklmnpqrstvwxyz]+)[aeiou]?$/);
  return match?.[1]?.[0] ?? '';
}

function toRomaji(input) {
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

function parseCsvLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    const next = line[i + 1];

    if (ch === '"' && inQuotes && next === '"') {
      current += '"';
      i += 1;
      continue;
    }

    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }

    if (ch === ',' && !inQuotes) {
      values.push(current);
      current = '';
      continue;
    }

    current += ch;
  }

  values.push(current);
  return values;
}

function escapeCsvCell(value) {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function normalizeLookupText(value) {
  return normalizeSpaces(String(value ?? '').normalize('NFKC'))
    .replace(/[（）()[\]【】]/g, ' ')
    .replace(/[／/|｜]/g, ' ')
    .replace(/[・,，、;；]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseJapaneseField(raw) {
  const normalized = normalizeLookupText(raw);
  const expanded = normalized.replace(/[()（）【】\[\]]/g, ' ');
  const tokens = expanded.split(/\s+/).filter(Boolean);
  const kanaCandidates = [];
  const kanjiCandidates = [];

  for (const token of tokens) {
    if (!token) continue;
    if (/^[xXＸ]+/.test(token)) continue;

    const kanaThenKanji = token.match(
      /^([\p{Script=Hiragana}\p{Script=Katakana}ー]+)([\p{Script=Han}々ヶヵ]+)$/u
    );
    if (kanaThenKanji) {
      kanaCandidates.push(toHiragana(kanaThenKanji[1]));
      kanjiCandidates.push(kanaThenKanji[2]);
      continue;
    }

    const kanjiThenKana = token.match(
      /^([\p{Script=Han}々ヶヵ]+)([\p{Script=Hiragana}\p{Script=Katakana}ー]+)$/u
    );
    if (kanjiThenKana) {
      kanjiCandidates.push(kanjiThenKana[1]);
      kanaCandidates.push(toHiragana(kanjiThenKana[2]));
      continue;
    }

    if (hasKanji(token)) {
      kanjiCandidates.push(token);
      continue;
    }

    const kanaFragments = token.match(/[\p{Script=Hiragana}\p{Script=Katakana}ー]+/gu);
    if (kanaFragments?.length) {
      kanaCandidates.push(toHiragana(kanaFragments.join('')));
      continue;
    }

    if (isKanaOnly(token)) {
      kanaCandidates.push(toHiragana(token));
    }
  }

  const hiragana = kanaCandidates[0] ?? '';
  const kanji = (
    [...kanjiCandidates]
      .filter((candidate) => hasKanji(candidate))
      .sort((a, b) => b.length - a.length)
      .at(0) ?? ''
  ).trim();

  return {
    raw: raw,
    normalized,
    kanji,
    hiragana: hiragana || (kanji && !hasKanji(kanji) ? toHiragana(kanji) : ''),
  };
}

function normalizeSourcePos(sourcePos, parsed) {
  const cleaned = cleanCell(sourcePos);
  if (POS_MAP[cleaned]) {
    if (cleaned === '形容詞') {
      if (NA_ADJECTIVE_READINGS.has(parsed.hiragana)) return 'na-adjective';
      return parsed.hiragana.endsWith('い') ? 'i-adjective' : 'na-adjective';
    }
    return POS_MAP[cleaned];
  }
  return 'noun';
}

function normalizeSourceCategory(sourceCategory) {
  const cleaned = cleanCell(sourceCategory).toLowerCase();
  const compact = cleaned.replace(/[\s_-]+/g, '');
  return CATEGORY_MAP[cleaned] ?? CATEGORY_MAP[compact] ?? 'daily-life';
}

function extractCuratedVocabulary(sourceText) {
  const marker = 'export const curatedVocabulary: VocabEntry[] = ';
  const start = sourceText.indexOf(marker);
  const end = sourceText.indexOf('\n];', start);
  const expression = sourceText.slice(start + marker.length, end + 3).trim();
  return vm.runInNewContext(expression);
}

function extractImportedVocabulary(sourceText) {
  const marker = 'export const importedVocabulary: VocabEntry[] = ';
  const start = sourceText.indexOf(marker);
  const end = sourceText.lastIndexOf('];');
  return JSON.parse(sourceText.slice(start + marker.length, end + 1));
}

function dedupeVocabulary(entries) {
  const seen = new Set();
  return entries.filter((entry) => {
    const key = [
      entry.kanji,
      entry.hiragana,
      entry.meaningEn,
      entry.level,
      entry.pos,
    ].join('|');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildDbIndexes(entries) {
  const bySurface = new Map();
  const byHiragana = new Map();
  const byKanji = new Map();
  const byPair = new Map();

  for (const entry of entries) {
    const surface = entry.kanji || entry.hiragana;
    const pair = `${entry.kanji}|${entry.hiragana}`;

    if (!bySurface.has(surface)) bySurface.set(surface, []);
    bySurface.get(surface).push(entry);

    if (!byHiragana.has(entry.hiragana)) byHiragana.set(entry.hiragana, []);
    byHiragana.get(entry.hiragana).push(entry);

    if (entry.kanji) {
      if (!byKanji.has(entry.kanji)) byKanji.set(entry.kanji, []);
      byKanji.get(entry.kanji).push(entry);
    }

    if (!byPair.has(pair)) byPair.set(pair, []);
    byPair.get(pair).push(entry);
  }

  return { bySurface, byHiragana, byKanji, byPair };
}

function chooseBestEntry(entries, context) {
  return [...entries]
    .sort((a, b) => scoreEntry(b, context) - scoreEntry(a, context))
    .at(0);
}

function scoreEntry(entry, context) {
  let score = 0;
  if (context.parsed.kanji && entry.kanji === context.parsed.kanji) score += 6;
  if (context.parsed.hiragana && entry.hiragana === context.parsed.hiragana) score += 5;
  if (entry.pos === context.mappedPos) score += 4;
  if (entry.category === context.mappedCategory) score += 3;
  if (cleanCell(context.meaningZh) && cleanCell(entry.meaningZh) === cleanCell(context.meaningZh)) {
    score += 2;
  }
  if (
    cleanCell(context.meaningZh) &&
    cleanCell(entry.meaningZh).includes(cleanCell(context.meaningZh))
  ) {
    score += 1;
  }
  return score;
}

function shouldSkipRow(parsed, meaningZh) {
  const surface = parsed.kanji || parsed.hiragana || parsed.normalized;
  return SKIP_SURFACES.some((pattern) => pattern.test(surface)) || /疊字用/.test(meaningZh);
}

function buildOutputRow(base, notes) {
  return {
    kanji: base.kanji ?? '',
    hiragana: base.hiragana ?? '',
    katakana: base.katakana ?? (base.hiragana ? toKatakana(base.hiragana) : ''),
    romaji: base.romaji ?? (base.hiragana ? toRomaji(base.hiragana) : ''),
    meaningEn: base.meaningEn ?? '',
    meaningZh: base.meaningZh ?? '',
    pos: base.pos ?? 'noun',
    category: base.category ?? 'daily-life',
    level: base.level ?? 'N5',
    example_jp: '',
    example_reading: '',
    example_en: '',
    example_zh: '',
    notes,
  };
}

async function main() {
  const [sourceCsv, curatedSource, importedSource] = await Promise.all([
    fs.readFile(sourceCsvPath, 'utf8'),
    fs.readFile(curatedPath, 'utf8'),
    fs.readFile(importedPath, 'utf8'),
  ]);

  const curatedVocabulary = extractCuratedVocabulary(curatedSource);
  const importedVocabulary = extractImportedVocabulary(importedSource);
  const dbEntries = dedupeVocabulary([...curatedVocabulary, ...importedVocabulary]);
  const dbIndexes = buildDbIndexes(dbEntries);

  const lines = sourceCsv.replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
  const firstRowCells = lines.length > 0 ? parseCsvLine(lines[0]).map(cleanCell) : [];
  const hasHeader =
    firstRowCells.length >= 2 &&
    /^(日文|kanji|word|vocab|hiragana)$/i.test(firstRowCells[0]) &&
    /^(中文翻譯|meaning|meaningzh|translation|中文)$/i.test(firstRowCells[1]);
  const rows = (hasHeader ? lines.slice(1) : lines).map(parseCsvLine);

  const outputRows = [];
  const stats = {
    sourceRows: rows.length,
    skippedMetaRows: 0,
    exactDbMatches: 0,
    kanjiFilledFromDb: 0,
    normalImportRows: 0,
    ambiguousDbMatches: 0,
    manualReadingNeeded: 0,
  };
  const samples = {
    exactDbMatches: [],
    kanjiFilledFromDb: [],
    normalImportRows: [],
    skippedMetaRows: [],
  };

  for (const row of rows) {
    const [jpRaw = '', zhRaw = '', posRaw = '', categoryRaw = ''] = row;
    const parsed = parseJapaneseField(jpRaw);
    const meaningZh = cleanCell(zhRaw);
    const mappedPos = normalizeSourcePos(posRaw, parsed);
    const mappedCategory = normalizeSourceCategory(categoryRaw);
    const context = { parsed, meaningZh, mappedPos, mappedCategory };

    if (shouldSkipRow(parsed, meaningZh)) {
      stats.skippedMetaRows += 1;
      if (samples.skippedMetaRows.length < 8) {
        samples.skippedMetaRows.push({ source: jpRaw, meaningZh });
      }
      continue;
    }

    const pairKey = `${parsed.kanji}|${parsed.hiragana}`;
    const surfaceKey = parsed.kanji || parsed.hiragana;
    const exactCandidates = [
      ...(dbIndexes.byPair.get(pairKey) ?? []),
      ...(dbIndexes.bySurface.get(surfaceKey) ?? []),
    ];
    const dedupedExactCandidates = [...new Map(exactCandidates.map((entry) => [entry.id, entry])).values()];

    if (dedupedExactCandidates.length > 0) {
      const chosen = chooseBestEntry(dedupedExactCandidates, context);
      if (dedupedExactCandidates.length > 1) stats.ambiguousDbMatches += 1;
      stats.exactDbMatches += 1;
      if (samples.exactDbMatches.length < 8) {
        samples.exactDbMatches.push({
          source: jpRaw,
          matched: `${chosen.kanji || chosen.hiragana} / ${chosen.hiragana}`,
        });
      }

      outputRows.push(
        buildOutputRow(
          {
            ...chosen,
            meaningEn: chosen.meaningEn,
            meaningZh: chosen.meaningZh || meaningZh,
          },
          `db-match; source="${cleanCell(jpRaw)}"; sourceZh="${meaningZh}"`
        )
      );
      continue;
    }

    const kanjiCandidates = (dbIndexes.byHiragana.get(parsed.hiragana) ?? []).filter(
      (entry) => entry.kanji
    );

    if (parsed.hiragana && kanjiCandidates.length === 1) {
      const chosen = kanjiCandidates[0];
      stats.kanjiFilledFromDb += 1;
      if (samples.kanjiFilledFromDb.length < 8) {
        samples.kanjiFilledFromDb.push({
          source: jpRaw,
          kanji: chosen.kanji,
          hiragana: chosen.hiragana,
        });
      }

      outputRows.push(
        buildOutputRow(
          {
            kanji: chosen.kanji,
            hiragana: chosen.hiragana,
            katakana: chosen.katakana || toKatakana(chosen.hiragana),
            romaji: chosen.romaji || toRomaji(chosen.hiragana),
            meaningEn: chosen.meaningEn,
            meaningZh: chosen.meaningZh || meaningZh,
            pos: chosen.pos,
            category: chosen.category,
            level: chosen.level || 'N5',
          },
          `kanji-filled-from-db; source="${cleanCell(jpRaw)}"; sourceZh="${meaningZh}"`
        )
      );
      continue;
    }

    stats.normalImportRows += 1;
    if (samples.normalImportRows.length < 8) {
      samples.normalImportRows.push({
        source: jpRaw,
        parsedKanji: parsed.kanji,
        parsedHiragana: parsed.hiragana,
      });
    }

    const hiragana = parsed.hiragana || (parsed.kanji && !hasKanji(parsed.kanji) ? toHiragana(parsed.kanji) : '');
    const fallbackSurface =
      parsed.kanji || parsed.hiragana ? '' : normalizeLookupText(jpRaw);
    const outputKanji =
      parsed.kanji && hasKanji(parsed.kanji)
        ? parsed.kanji
        : fallbackSurface;
    const noteBits = [
      `normal-import`,
      `source="${cleanCell(jpRaw)}"`,
      `sourcePos="${cleanCell(posRaw)}"`,
      `sourceCategory="${cleanCell(categoryRaw)}"`,
    ];

    if (outputKanji && hasKanji(outputKanji) && !hiragana) {
      stats.manualReadingNeeded += 1;
      noteBits.push('needs-manual-reading');
    }

    outputRows.push(
      buildOutputRow(
        {
          kanji: outputKanji,
          hiragana,
          katakana: hiragana ? toKatakana(hiragana) : '',
          romaji: hiragana ? toRomaji(hiragana) : '',
          meaningEn: '',
          meaningZh,
          pos:
            mappedPos === 'i-adjective' &&
            !hiragana.endsWith('い') &&
            !NA_ADJECTIVE_READINGS.has(hiragana)
              ? 'na-adjective'
              : mappedPos,
          category: mappedCategory,
          level: 'N5',
        },
        noteBits.join('; ')
      )
    );
  }

  const csvBody = [
    EXPORT_COLUMNS.join(','),
    ...outputRows.map((row) =>
      EXPORT_COLUMNS.map((column) => escapeCsvCell(String(row[column] ?? ''))).join(',')
    ),
  ].join('\r\n');

  await fs.writeFile(outputCsvPath, csvBody, 'utf8');

  console.log(
    JSON.stringify(
      {
        outputPath: outputCsvPath,
        ...stats,
        outputRows: outputRows.length,
        samples,
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
