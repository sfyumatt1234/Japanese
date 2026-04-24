import fs from 'node:fs/promises';
import path from 'node:path';

const filePath = path.join(process.cwd(), 'vocab4.csv');

const COLUMNS = [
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

const SOURCE_OVERRIDES = {
  スープ: {
    meaningEn: 'soup',
    meaningZh: '湯',
    pos: 'noun',
    category: 'food',
  },
  豆乳: {
    kanji: '豆乳',
    hiragana: 'とうにゅう',
    katakana: 'トウニュウ',
    romaji: 'tounyuu',
    meaningEn: 'soy milk',
    meaningZh: '豆漿 / 豆奶',
    pos: 'noun',
    category: 'food',
  },
  ごれから: {
    kanji: '',
    hiragana: 'これから',
    katakana: 'コレカラ',
    romaji: 'korekara',
    meaningEn: 'from now on',
    meaningZh: '從現在開始',
    pos: 'adverb',
    category: 'time',
  },
  さとう: {
    kanji: '砂糖',
    hiragana: 'さとう',
    katakana: 'サトウ',
    romaji: 'satou',
    meaningEn: 'sugar',
    meaningZh: '糖',
    pos: 'noun',
    category: 'food',
  },
  油っこい: {
    kanji: '油っこい',
    hiragana: 'あぶらっこい',
    katakana: 'アブラッコイ',
    romaji: 'aburakkoi',
    meaningEn: 'greasy / oily',
    meaningZh: '油膩的',
    pos: 'i-adjective',
    category: 'food',
  },
  果物: {
    kanji: '果物',
    hiragana: 'くだもの',
    katakana: 'クダモノ',
    romaji: 'kudamono',
    meaningEn: 'fruit',
    meaningZh: '水果',
    pos: 'noun',
    category: 'food',
  },
  'ブロッコリい': {
    kanji: '',
    hiragana: 'ぶろっこりー',
    katakana: 'ブロッコリー',
    romaji: 'burokkorii',
    meaningEn: 'broccoli',
    meaningZh: '西蘭花',
    pos: 'noun',
    category: 'food',
  },
  オレンジ: {
    meaningEn: 'orange',
    meaningZh: '橙子',
    pos: 'noun',
    category: 'food',
  },
  九つ: {
    kanji: '九つ',
    hiragana: 'ここのつ',
    katakana: 'ココノツ',
    romaji: 'kokonotsu',
    meaningEn: 'nine things',
    meaningZh: '九個',
    pos: 'noun',
    category: 'numbers',
  },
  りんご: {
    kanji: '',
    hiragana: 'りんご',
    katakana: 'リンゴ',
    romaji: 'ringo',
    meaningEn: 'apple',
    meaningZh: '蘋果',
    pos: 'noun',
    category: 'food',
  },
  ヨーグルト: {
    meaningEn: 'yogurt',
    meaningZh: '乳酪',
    pos: 'noun',
    category: 'food',
  },
  けんこうてき: {
    kanji: '健康的',
    hiragana: 'けんこうてき',
    katakana: 'ケンコウテキ',
    romaji: 'kenkouteki',
    meaningEn: 'healthy',
    meaningZh: '健康',
    pos: 'na-adjective',
    category: 'emotions',
  },
  八つ: {
    kanji: '八つ',
    hiragana: 'やっつ',
    katakana: 'ヤッツ',
    romaji: 'yattsu',
    meaningEn: 'eight things',
    meaningZh: '八個',
    pos: 'noun',
    category: 'numbers',
  },
  いくつ: {
    kanji: '',
    hiragana: 'いくつ',
    katakana: 'イクツ',
    romaji: 'ikutsu',
    meaningEn: 'how many',
    meaningZh: '幾多個',
    pos: 'pronoun',
    category: 'numbers',
  },
  ジム: {
    meaningEn: 'gym',
    meaningZh: '健身房',
    pos: 'noun',
    category: 'daily-life',
  },
  ポロテインバー: {
    kanji: '',
    hiragana: 'ぷろていんばー',
    katakana: 'プロテインバー',
    romaji: 'puroteinbaa',
    meaningEn: 'protein bar',
    meaningZh: '蛋白棒',
    pos: 'noun',
    category: 'food',
  },
  大會: {
    kanji: '大会',
    hiragana: 'たいかい',
    katakana: 'タイカイ',
    romaji: 'taikai',
    meaningEn: 'tournament / competition',
    meaningZh: '比賽',
    pos: 'noun',
    category: 'culture',
  },
  'すいえい 水泳': {
    kanji: '水泳',
    hiragana: 'すいえい',
    katakana: 'スイエイ',
    romaji: 'suiei',
    meaningEn: 'swimming',
    meaningZh: '游泳',
    pos: 'noun',
    category: 'culture',
  },
  サークル: {
    meaningEn: 'club / circle',
    meaningZh: '俱樂部',
    pos: 'noun',
    category: 'school',
  },
  ボランティア: {
    meaningEn: 'volunteer work',
    meaningZh: '志願服務',
    pos: 'noun',
    category: 'society',
  },
  チェス: {
    meaningEn: 'chess',
    meaningZh: '棋 / 國際象棋',
    pos: 'noun',
    category: 'culture',
  },
  ボードゲーム: {
    meaningEn: 'board game',
    meaningZh: '桌游',
    pos: 'noun',
    category: 'culture',
  },
  に入ります: {
    kanji: '入ります',
    hiragana: 'はいります',
    katakana: 'ハイリマス',
    romaji: 'hairimasu',
    meaningEn: 'join / enter',
    meaningZh: '加入',
    pos: 'verb',
    category: 'daily-life',
  },
  '寮 りょう': {
    kanji: '寮',
    hiragana: 'りょう',
    katakana: 'リョウ',
    romaji: 'ryou',
    meaningEn: 'dormitory',
    meaningZh: '宿舍',
    pos: 'noun',
    category: 'school',
  },
  駅: {
    kanji: '駅',
    hiragana: 'えき',
    katakana: 'エキ',
    romaji: 'eki',
    meaningEn: 'station',
    meaningZh: '車站',
    pos: 'noun',
    category: 'travel',
  },
  のちかく: {
    kanji: '近くの',
    hiragana: 'ちかくの',
    katakana: 'チカクノ',
    romaji: 'chikakuno',
    meaningEn: 'nearby',
    meaningZh: '附近的',
    pos: 'expression',
    category: 'travel',
  },
  キャンパス: {
    meaningEn: 'campus',
    meaningZh: '校園',
    pos: 'noun',
    category: 'school',
  },
  ルームメイト: {
    meaningEn: 'roommate',
    meaningZh: '室友',
    pos: 'noun',
    category: 'daily-life',
  },
  ドイツ語: {
    kanji: 'ドイツ語',
    hiragana: 'どいつご',
    katakana: 'ドイツゴ',
    romaji: 'doitsugo',
    meaningEn: 'German',
    meaningZh: '德語',
    pos: 'noun',
    category: 'culture',
  },
  ドイツ: {
    meaningEn: 'Germany',
    meaningZh: '德國',
    pos: 'noun',
    category: 'travel',
  },
  タガログ語: {
    kanji: 'タガログ語',
    hiragana: 'たがろぐご',
    katakana: 'タガログゴ',
    romaji: 'tagarogugo',
    meaningEn: 'Tagalog',
    meaningZh: '他加碌語 / 菲律賓語',
    pos: 'noun',
    category: 'culture',
  },
  'ヒィりピン': {
    kanji: '',
    hiragana: 'ふぃりぴん',
    katakana: 'フィリピン',
    romaji: 'firipin',
    meaningEn: 'the Philippines',
    meaningZh: '菲律賓',
    pos: 'noun',
    category: 'travel',
  },
  四年生: {
    kanji: '四年生',
    hiragana: 'よねんせい',
    katakana: 'ヨネンセイ',
    romaji: 'yonensei',
    meaningEn: 'fourth-year student',
    meaningZh: '四年級生',
    pos: 'noun',
    category: 'school',
  },
  'せんこう 専攻': {
    kanji: '専攻',
    hiragana: 'せんこう',
    katakana: 'センコウ',
    romaji: 'senkou',
    meaningEn: 'major',
    meaningZh: '專業',
    pos: 'noun',
    category: 'school',
  },
  ビジネス: {
    meaningEn: 'business',
    meaningZh: '商業',
    pos: 'noun',
    category: 'work',
  },
  すうがく: {
    kanji: '数学',
    hiragana: 'すうがく',
    katakana: 'スウガク',
    romaji: 'suugaku',
    meaningEn: 'mathematics',
    meaningZh: '數學',
    pos: 'noun',
    category: 'school',
  },
  三年生: {
    kanji: '三年生',
    hiragana: 'さんねんせい',
    katakana: 'サンネンセイ',
    romaji: 'sannensei',
    meaningEn: 'third-year student',
    meaningZh: '三年級生',
    pos: 'noun',
    category: 'school',
  },
  二年生: {
    kanji: '二年生',
    hiragana: 'にねんせい',
    katakana: 'ニネンセイ',
    romaji: 'ninensei',
    meaningEn: 'second-year student',
    meaningZh: '二年級生',
    pos: 'noun',
    category: 'school',
  },
  一年生: {
    kanji: '一年生',
    hiragana: 'いちねんせい',
    katakana: 'イチネンセイ',
    romaji: 'ichinensei',
    meaningEn: 'first-year student',
    meaningZh: '一年級生',
    pos: 'noun',
    category: 'school',
  },
  セム: {
    kanji: '',
    hiragana: 'せむ',
    katakana: 'セム',
    romaji: 'semu',
    meaningEn: 'Sam',
    meaningZh: '山姆',
    pos: 'noun',
    category: 'daily-life',
  },
  何年生: {
    kanji: '何年生',
    hiragana: 'なんねんせい',
    katakana: 'ナンネンセイ',
    romaji: 'nannensei',
    meaningEn: 'what year student',
    meaningZh: '幾年級生',
    pos: 'noun',
    category: 'school',
  },
  イルミネーション: {
    meaningEn: 'illumination / light display',
    meaningZh: '燈光大會',
    pos: 'noun',
    category: 'culture',
  },
  カウントダウン: {
    meaningEn: 'countdown',
    meaningZh: '倒數',
    pos: 'noun',
    category: 'time',
  },
  おおみそか: {
    kanji: '大晦日',
    hiragana: 'おおみそか',
    katakana: 'オオミソカ',
    romaji: 'oomisoka',
    meaningEn: "New Year's Eve",
    meaningZh: '除夕',
    pos: 'noun',
    category: 'time',
  },
  十二月: {
    kanji: '十二月',
    hiragana: 'じゅうにがつ',
    katakana: 'ジュウニガツ',
    romaji: 'juunigatsu',
    meaningEn: 'December',
    meaningZh: '十二月',
    pos: 'noun',
    category: 'time',
  },
  クリスマス: {
    meaningEn: 'Christmas',
    meaningZh: '聖誕節',
    pos: 'noun',
    category: 'culture',
  },
  パーティー: {
    meaningEn: 'party',
    meaningZh: '派對',
    pos: 'noun',
    category: 'culture',
  },
  ハロウィン: {
    meaningEn: 'Halloween',
    meaningZh: '萬聖節',
    pos: 'noun',
    category: 'culture',
  },
  十月: {
    kanji: '十月',
    hiragana: 'じゅうがつ',
    katakana: 'ジュウガツ',
    romaji: 'juugatsu',
    meaningEn: 'October',
    meaningZh: '十月',
    pos: 'noun',
    category: 'time',
  },
  三十一日: {
    kanji: '三十一日',
    hiragana: 'さんじゅういちにち',
    katakana: 'サンジュウイチニチ',
    romaji: 'sanjuuichinichi',
    meaningEn: 'the thirty-first',
    meaningZh: '三十一日',
    pos: 'noun',
    category: 'time',
  },
  パレット: {
    kanji: '',
    hiragana: 'ぱれーど',
    katakana: 'パレード',
    romaji: 'pareedo',
    meaningEn: 'parade',
    meaningZh: '游行',
    pos: 'noun',
    category: 'culture',
  },
  コミュニティセンター: {
    meaningEn: 'community center',
    meaningZh: '社區中心',
    pos: 'noun',
    category: 'society',
  },
  太鼓: {
    kanji: '太鼓',
    hiragana: 'たいこ',
    katakana: 'タイコ',
    romaji: 'taiko',
    meaningEn: 'taiko drum',
    meaningZh: '太鼓',
    pos: 'noun',
    category: 'culture',
  },
  近くの: {
    kanji: '近くの',
    hiragana: 'ちかくの',
    katakana: 'チカクノ',
    romaji: 'chikakuno',
    meaningEn: 'nearby',
    meaningZh: '最近的',
    pos: 'expression',
    category: 'travel',
  },
  コンテスト: {
    meaningEn: 'contest',
    meaningZh: '競賽',
    pos: 'noun',
    category: 'culture',
  },
  ダンス: {
    meaningEn: 'dance',
    meaningZh: '舞蹈',
    pos: 'noun',
    category: 'culture',
  },
  八月: {
    kanji: '八月',
    hiragana: 'はちがつ',
    katakana: 'ハチガツ',
    romaji: 'hachigatsu',
    meaningEn: 'August',
    meaningZh: '八月',
    pos: 'noun',
    category: 'time',
  },
  お祭り: {
    kanji: 'お祭り',
    hiragana: 'おまつり',
    katakana: 'オマツリ',
    romaji: 'omatsuri',
    meaningEn: 'festival',
    meaningZh: '節慶',
    pos: 'noun',
    category: 'culture',
  },
  チョコバナナ: {
    meaningEn: 'chocolate banana',
    meaningZh: '巧克力香蕉',
    pos: 'noun',
    category: 'food',
  },
  食べ物: {
    kanji: '食べ物',
    hiragana: 'たべもの',
    katakana: 'タベモノ',
    romaji: 'tabemono',
    meaningEn: 'food',
    meaningZh: '食物',
    pos: 'noun',
    category: 'food',
  },
  今週末: {
    kanji: '今週末',
    hiragana: 'こんしゅうまつ',
    katakana: 'コンシュウマツ',
    romaji: 'konshuumatsu',
    meaningEn: 'this weekend',
    meaningZh: '今週末',
    pos: 'noun',
    category: 'time',
  },
  イベント: {
    meaningEn: 'event',
    meaningZh: '活動',
    pos: 'noun',
    category: 'culture',
  },
  花火大会: {
    kanji: '花火大会',
    hiragana: 'はなびたいかい',
    katakana: 'ハナビタイカイ',
    romaji: 'hanabitaikai',
    meaningEn: 'fireworks festival',
    meaningZh: '煙火大會',
    pos: 'noun',
    category: 'culture',
  },
  おさら: {
    kanji: 'お皿',
    hiragana: 'おさら',
    katakana: 'オサラ',
    romaji: 'osara',
    meaningEn: 'plate',
    meaningZh: '盤子',
    pos: 'noun',
    category: 'daily-life',
  },
  いらっしゃい: {
    kanji: '',
    hiragana: 'いらっしゃい',
    katakana: 'イラッシャイ',
    romaji: 'irasshai',
    meaningEn: 'welcome',
    meaningZh: '歡迎',
    pos: 'interjection',
    category: 'greetings',
  },
  ナイフ: {
    meaningEn: 'knife',
    meaningZh: '刀子',
    pos: 'noun',
    category: 'daily-life',
  },
  切ります: {
    kanji: '切ります',
    hiragana: 'きります',
    katakana: 'キリマス',
    romaji: 'kirimasu',
    meaningEn: 'cut',
    meaningZh: '切',
    pos: 'verb',
    category: 'daily-life',
  },
  六百: {
    kanji: '六百',
    hiragana: 'ろっぴゃく',
    katakana: 'ロッピャク',
    romaji: 'roppyaku',
    meaningEn: 'six hundred',
    meaningZh: '六百',
    pos: 'noun',
    category: 'numbers',
  },
  おもちゃ: {
    kanji: '',
    hiragana: 'おもちゃ',
    katakana: 'オモチャ',
    romaji: 'omocha',
    meaningEn: 'toy',
    meaningZh: '玩具',
    pos: 'noun',
    category: 'daily-life',
  },
  ヘッドホン: {
    meaningEn: 'headphones',
    meaningZh: '耳機',
    pos: 'noun',
    category: 'technology',
  },
  タブレット: {
    meaningEn: 'tablet',
    meaningZh: '平板電腦',
    pos: 'noun',
    category: 'technology',
  },
  電気屋: {
    kanji: '電気屋',
    hiragana: 'でんきや',
    katakana: 'デンキヤ',
    romaji: 'denkiya',
    meaningEn: 'electronics store',
    meaningZh: '電器店',
    pos: 'noun',
    category: 'travel',
  },
  カップ: {
    meaningEn: 'cup',
    meaningZh: '杯子',
    pos: 'noun',
    category: 'daily-life',
  },
  百円ショップ: {
    kanji: '百円ショップ',
    hiragana: 'ひゃくえんしょっぷ',
    katakana: 'ヒャクエンショップ',
    romaji: 'hyakuenshoppu',
    meaningEn: '100-yen shop',
    meaningZh: '一百日元店',
    pos: 'noun',
    category: 'travel',
  },
  フォーク: {
    meaningEn: 'fork',
    meaningZh: '叉子',
    pos: 'noun',
    category: 'daily-life',
  },
  れたります: {
    kanji: '渡ります',
    hiragana: 'わたります',
    katakana: 'ワタリマス',
    romaji: 'watarimasu',
    meaningEn: 'cross',
    meaningZh: '過 / 經過',
    pos: 'verb',
    category: 'travel',
  },
  途中で: {
    kanji: '途中で',
    hiragana: 'とちゅうで',
    katakana: 'トチュウデ',
    romaji: 'tochuude',
    meaningEn: 'on the way',
    meaningZh: '在路上',
    pos: 'adverb',
    category: 'travel',
  },
  フライドチキン: {
    meaningEn: 'fried chicken',
    meaningZh: '炸雞',
    pos: 'noun',
    category: 'food',
  },
  どうやって: {
    kanji: '',
    hiragana: 'どうやって',
    katakana: 'ドウヤッテ',
    romaji: 'douyatte',
    meaningEn: 'how',
    meaningZh: '怎麼',
    pos: 'adverb',
    category: 'daily-life',
  },
  めち: {
    kanji: '道',
    hiragana: 'みち',
    katakana: 'ミチ',
    romaji: 'michi',
    meaningEn: 'road / way',
    meaningZh: '路',
    pos: 'noun',
    category: 'travel',
  },
  ポテトチップス: {
    meaningEn: 'potato chips',
    meaningZh: '薯片',
    pos: 'noun',
    category: 'food',
  },
  待ちます: {
    kanji: '待ちます',
    hiragana: 'まちます',
    katakana: 'マチマス',
    romaji: 'machimasu',
    meaningEn: 'wait',
    meaningZh: '等待',
    pos: 'verb',
    category: 'daily-life',
  },
  いとこ: {
    kanji: '',
    hiragana: 'いとこ',
    katakana: 'イトコ',
    romaji: 'itoko',
    meaningEn: 'cousin',
    meaningZh: '表親',
    pos: 'noun',
    category: 'family',
  },
  円: {
    kanji: '円',
    hiragana: 'えん',
    katakana: 'エン',
    romaji: 'en',
    meaningEn: 'yen',
    meaningZh: '日元',
    pos: 'noun',
    category: 'numbers',
  },
};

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

function extractSource(notes) {
  const match = String(notes ?? '').match(/source="([^"]+)"/);
  return match?.[1] ?? '';
}

function mainNote(existingNotes, extraTag) {
  const base = String(existingNotes ?? '')
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part && part !== 'needs-manual-reading');
  if (extraTag && !base.includes(extraTag)) base.unshift(extraTag);
  return base.join('; ');
}

const raw = await fs.readFile(filePath, 'utf8');
const lines = raw.split(/\r?\n/).filter(Boolean);
const header = parseCsvLine(lines[0]);
const rows = lines.slice(1).map((line) => {
  const cells = parseCsvLine(line);
  return Object.fromEntries(header.map((key, index) => [key, cells[index] ?? '']));
});

const cleanedRows = rows.map((row) => {
  const source = extractSource(row.notes);
  const override = SOURCE_OVERRIDES[source];
  if (!override) return row;
  return {
    ...row,
    ...override,
    notes: mainNote(row.notes, 'cleaned-manually'),
  };
});

const unresolved = cleanedRows.filter(
  (row) =>
    row.notes.includes('normal-import') &&
    (!String(row.meaningEn).trim() ||
      !String(row.hiragana).trim() ||
      !String(row.pos).trim() ||
      !String(row.category).trim())
);

if (unresolved.length > 0) {
  throw new Error(`Still have ${unresolved.length} unresolved rows in vocab4.csv`);
}

const uniqueRows = [];
const seen = new Set();
for (const row of cleanedRows) {
  const key = [row.kanji, row.hiragana, row.meaningEn, row.pos, row.level].join('|');
  if (seen.has(key)) continue;
  seen.add(key);
  uniqueRows.push(row);
}

const output = [
  COLUMNS.join(','),
  ...uniqueRows.map((row) =>
    COLUMNS.map((column) => escapeCsvCell(String(row[column] ?? ''))).join(',')
  ),
].join('\r\n');

await fs.writeFile(filePath, output, 'utf8');

console.log(
  JSON.stringify(
    {
      filePath,
      inputRows: rows.length,
      outputRows: uniqueRows.length,
      unresolvedRows: unresolved.length,
      overridesApplied: Object.keys(SOURCE_OVERRIDES).length,
    },
    null,
    2
  )
);
