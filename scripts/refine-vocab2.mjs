import fs from 'node:fs/promises';
import path from 'node:path';

const targetFileName = process.argv[2] ?? 'vocab2.csv';
const filePath = path.join(process.cwd(), targetFileName);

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

const SKIP_SOURCES = new Set([
  '數字＋つ',
  '（N＋が）＋',
]);

const SOURCE_OVERRIDES = {
  'ていしゃく 定借/定食': {
    kanji: '定食',
    hiragana: 'ていしょく',
    katakana: 'テイショク',
    romaji: 'teishoku',
    meaningEn: 'set meal',
    meaningZh: '套餐',
    pos: 'noun',
    category: 'food',
  },
  'てぶくる 手ぶくる': {
    kanji: '手袋',
    hiragana: 'てぶくろ',
    katakana: 'テブクロ',
    romaji: 'tebukuro',
    meaningEn: 'gloves',
    meaningZh: '手套',
    pos: 'noun',
    category: 'daily-life',
  },
  Tシャツ: {
    kanji: 'Tシャツ',
    hiragana: 'てぃーしゃつ',
    katakana: 'ティーシャツ',
    romaji: 'tiishatsu',
    meaningEn: 'T-shirt',
    meaningZh: 'T-裇',
    pos: 'noun',
    category: 'daily-life',
  },
  'かんご 看護': {
    kanji: '看護師',
    hiragana: 'かんごし',
    katakana: 'カンゴシ',
    romaji: 'kangoshi',
    meaningEn: 'nurse',
    meaningZh: '護士',
    pos: 'noun',
    category: 'work',
  },
  ごりょうしん: {
    kanji: '両親',
    hiragana: 'りょうしん',
    katakana: 'リョウシン',
    romaji: 'ryoushin',
    meaningEn: 'parents',
    meaningZh: '父母 / 雙親',
    pos: 'noun',
    category: 'family',
  },
  や: {
    kanji: '屋',
    hiragana: 'や',
    katakana: 'ヤ',
    romaji: 'ya',
    meaningEn: 'shop suffix',
    meaningZh: '店（接尾）',
    pos: 'expression',
    category: 'daily-life',
  },
  本屋: {
    kanji: '本屋',
    hiragana: 'ほんや',
    katakana: 'ホンヤ',
    romaji: 'honya',
    meaningEn: 'bookstore',
    meaningZh: '書店',
    pos: 'noun',
    category: 'travel',
  },
  ATM: {
    kanji: 'ATM',
    hiragana: 'えーてぃーえむ',
    katakana: 'エーティーエム',
    romaji: 'eetiemu',
    meaningEn: 'ATM',
    meaningZh: '自動取款機',
    pos: 'noun',
    category: 'travel',
  },
  'あくシユン': {
    kanji: '',
    hiragana: 'あくしょん',
    katakana: 'アクション',
    romaji: 'akushon',
    meaningEn: 'action movie',
    meaningZh: '動作片',
    pos: 'noun',
    category: 'culture',
  },
  'Jポップ': {
    kanji: 'Jポップ',
    hiragana: 'じぇいぽっぷ',
    katakana: 'ジェイポップ',
    romaji: 'jeipoppu',
    meaningEn: 'J-pop',
    meaningZh: 'JPOP',
    pos: 'noun',
    category: 'culture',
  },
  'コメヂィ': {
    kanji: '',
    hiragana: 'こめでぃ',
    katakana: 'コメディ',
    romaji: 'komedi',
    meaningEn: 'comedy',
    meaningZh: '喜劇',
    pos: 'noun',
    category: 'culture',
  },
  予約: {
    kanji: '予約',
    hiragana: 'よやく',
    katakana: 'ヨヤク',
    romaji: 'yoyaku',
    meaningEn: 'reservation',
    meaningZh: '預約',
    pos: 'noun',
    category: 'daily-life',
  },
  RPG: {
    kanji: 'RPG',
    hiragana: 'あーるぴーじー',
    katakana: 'アールピージー',
    romaji: 'aarupiijii',
    meaningEn: 'role-playing game',
    meaningZh: 'RPG',
    pos: 'noun',
    category: 'culture',
  },
  SF: {
    kanji: 'SF',
    hiragana: 'えすえふ',
    katakana: 'エスエフ',
    romaji: 'esuefu',
    meaningEn: 'science fiction',
    meaningZh: '科幻',
    pos: 'noun',
    category: 'culture',
  },
  '泳ぎ': {
    kanji: '泳ぎ',
    hiragana: 'およぎ',
    katakana: 'オヨギ',
    romaji: 'oyogi',
    meaningEn: 'swimming',
    meaningZh: '游泳',
    pos: 'noun',
    category: 'culture',
  },
  たかやま: {
    kanji: '高山',
    hiragana: 'たかやま',
    katakana: 'タカヤマ',
    romaji: 'takayama',
    meaningEn: 'Takayama',
    meaningZh: '高山',
    pos: 'noun',
    category: 'daily-life',
  },
  やまくち: {
    kanji: '山口',
    hiragana: 'やまぐち',
    katakana: 'ヤマグチ',
    romaji: 'yamaguchi',
    meaningEn: 'Yamaguchi',
    meaningZh: '山口',
    pos: 'noun',
    category: 'daily-life',
  },
  ながやま: {
    kanji: '長山',
    hiragana: 'ながやま',
    katakana: 'ナガヤマ',
    romaji: 'nagayama',
    meaningEn: 'Nagayama',
    meaningZh: '長山',
    pos: 'noun',
    category: 'daily-life',
  },
  '雨の日': {
    kanji: '雨の日',
    hiragana: 'あめのひ',
    katakana: 'アメノヒ',
    romaji: 'amenohi',
    meaningEn: 'rainy day',
    meaningZh: '下雨天',
    pos: 'noun',
    category: 'nature',
  },
  'がつ 月': {
    kanji: '月',
    hiragana: 'がつ',
    katakana: 'ガツ',
    romaji: 'gatsu',
    meaningEn: 'month / month suffix',
    meaningZh: '月',
    pos: 'noun',
    category: 'time',
  },
  こちわ: {
    kanji: '',
    hiragana: 'こちら',
    katakana: 'コチラ',
    romaji: 'kochira',
    meaningEn: 'this way / this person',
    meaningZh: '這邊 / 這位',
    pos: 'pronoun',
    category: 'daily-life',
  },
  れい: {
    meaningEn: 'zero',
    meaningZh: '零',
    pos: 'noun',
    category: 'numbers',
  },
  し: {
    meaningEn: 'four',
    meaningZh: '四',
    pos: 'noun',
    category: 'numbers',
  },
  ろく: {
    meaningEn: 'six',
    meaningZh: '六',
    pos: 'noun',
    category: 'numbers',
  },
  しち: {
    meaningEn: 'seven',
    meaningZh: '七',
    pos: 'noun',
    category: 'numbers',
  },
  はち: {
    meaningEn: 'eight',
    meaningZh: '八',
    pos: 'noun',
    category: 'numbers',
  },
  きゅう: {
    meaningEn: 'nine',
    meaningZh: '九',
    pos: 'noun',
    category: 'numbers',
  },
  'に住んでいます': {
    kanji: '住んでいます',
    hiragana: 'すんでいます',
    katakana: 'スンデイマス',
    romaji: 'sundeimasu',
    meaningEn: 'live',
    meaningZh: '住在',
    pos: 'verb',
    category: 'daily-life',
  },
  'ほしい 欲しい': {
    kanji: '欲しい',
    hiragana: 'ほしい',
    katakana: 'ホシイ',
    romaji: 'hoshii',
    meaningEn: 'want / desired',
    meaningZh: '想要',
    pos: 'i-adjective',
    category: 'emotions',
  },
  'おき 起き': {
    kanji: '起きます',
    hiragana: 'おきます',
    katakana: 'オキマス',
    romaji: 'okimasu',
    meaningEn: 'get up',
    meaningZh: '起床 / 起身',
    pos: 'verb',
    category: 'daily-life',
  },
  'つくり /作り': {
    kanji: '作ります',
    hiragana: 'つくります',
    katakana: 'ツクリマス',
    romaji: 'tsukurimasu',
    meaningEn: 'make / cook',
    meaningZh: '做 / 打扮 / 煮',
    pos: 'verb',
    category: 'daily-life',
  },
  'かいる 買いる': {
    kanji: '買います',
    hiragana: 'かいます',
    katakana: 'カイマス',
    romaji: 'kaimasu',
    meaningEn: 'buy',
    meaningZh: '買',
    pos: 'verb',
    category: 'daily-life',
  },
  'ね 寝': {
    kanji: '寝ます',
    hiragana: 'ねます',
    katakana: 'ネマス',
    romaji: 'nemasu',
    meaningEn: 'sleep',
    meaningZh: '睡',
    pos: 'verb',
    category: 'daily-life',
  },
  'およく 泳ぐ': {
    kanji: '泳ぐ',
    hiragana: 'およぐ',
    katakana: 'オヨグ',
    romaji: 'oyogu',
    meaningEn: 'swim',
    meaningZh: '游泳',
    pos: 'verb',
    category: 'daily-life',
  },
  あひます: {
    kanji: '会います',
    hiragana: 'あいます',
    katakana: 'アイマス',
    romaji: 'aimasu',
    meaningEn: 'meet',
    meaningZh: '見面',
    pos: 'verb',
    category: 'daily-life',
  },
  '（あそ）遊びます': {
    kanji: '遊びます',
    hiragana: 'あそびます',
    katakana: 'アソビマス',
    romaji: 'asobimasu',
    meaningEn: 'play / hang out',
    meaningZh: '玩',
    pos: 'verb',
    category: 'daily-life',
  },
  'かかり 掛る': {
    kanji: '掛かる',
    hiragana: 'かかる',
    katakana: 'カカル',
    romaji: 'kakaru',
    meaningEn: 'take / cost / hang',
    meaningZh: '花費 / 需要',
    pos: 'verb',
    category: 'daily-life',
  },
  'きます 來ます': {
    kanji: '来ます',
    hiragana: 'きます',
    katakana: 'キマス',
    romaji: 'kimasu',
    meaningEn: 'come',
    meaningZh: '來',
    pos: 'verb',
    category: 'daily-life',
  },
  'いき 行き': {
    kanji: '行きます',
    hiragana: 'いきます',
    katakana: 'イキマス',
    romaji: 'ikimasu',
    meaningEn: 'go',
    meaningZh: '去 / 行',
    pos: 'verb',
    category: 'daily-life',
  },
  'でがけ 出がけ': {
    kanji: '出かけます',
    hiragana: 'でかけます',
    katakana: 'デカケマス',
    romaji: 'dekakemasu',
    meaningEn: 'go out',
    meaningZh: '出去',
    pos: 'verb',
    category: 'daily-life',
  },
  あり: {
    kanji: '',
    hiragana: 'あります',
    katakana: 'アリマス',
    romaji: 'arimasu',
    meaningEn: 'exist / have',
    meaningZh: '有',
    pos: 'verb',
    category: 'daily-life',
  },
  'ひぅこし 引越し': {
    kanji: '引っ越しします',
    hiragana: 'ひっこしします',
    katakana: 'ヒッコシシマス',
    romaji: 'hikkoshishimasu',
    meaningEn: 'move house',
    meaningZh: '搬家',
    pos: 'verb',
    category: 'daily-life',
  },
  '休み やすみ': {
    kanji: '休みます',
    hiragana: 'やすみます',
    katakana: 'ヤスミマス',
    romaji: 'yasumimasu',
    meaningEn: 'rest',
    meaningZh: '休息',
    pos: 'verb',
    category: 'daily-life',
  },
  '座り すわり': {
    kanji: '座ります',
    hiragana: 'すわります',
    katakana: 'スワリマス',
    romaji: 'suwarimasu',
    meaningEn: 'sit down',
    meaningZh: '坐下',
    pos: 'verb',
    category: 'daily-life',
  },
  'のみ 飲み': {
    kanji: '飲みます',
    hiragana: 'のみます',
    katakana: 'ノミマス',
    romaji: 'nomimasu',
    meaningEn: 'drink',
    meaningZh: '飲',
    pos: 'verb',
    category: 'daily-life',
  },
  'はしり 走り': {
    kanji: '走ります',
    hiragana: 'はしります',
    katakana: 'ハシリマス',
    romaji: 'hashirimasu',
    meaningEn: 'run',
    meaningZh: '跑步',
    pos: 'verb',
    category: 'daily-life',
  },
  'でかけ 出がけ': {
    kanji: '出かけます',
    hiragana: 'でかけます',
    katakana: 'デカケマス',
    romaji: 'dekakemasu',
    meaningEn: 'go out / leave home',
    meaningZh: '出去 / 出門',
    pos: 'verb',
    category: 'daily-life',
  },
  'ぐあいがわるい具合が悪い': {
    kanji: '具合が悪い',
    hiragana: 'ぐあいがわるい',
    katakana: 'グアイガワルイ',
    romaji: 'guai ga warui',
    meaningEn: 'feel unwell',
    meaningZh: '身體不舒服',
    pos: 'expression',
    category: 'daily-life',
  },
  なんですが: {
    kanji: '何ですか',
    hiragana: 'なんですか',
    katakana: 'ナンデスカ',
    romaji: 'nan desu ka',
    meaningEn: 'what is it?',
    meaningZh: '是什麼？',
    pos: 'expression',
    category: 'daily-life',
  },
  '歌い うたい': {
    kanji: '歌います',
    hiragana: 'うたいます',
    katakana: 'ウタイマス',
    romaji: 'utaimasu',
    meaningEn: 'sing',
    meaningZh: '唱歌',
    pos: 'verb',
    category: 'daily-life',
  },
  'つくり 作り': {
    kanji: '作ります',
    hiragana: 'つくります',
    katakana: 'ツクリマス',
    romaji: 'tsukurimasu',
    meaningEn: 'make',
    meaningZh: '做',
    pos: 'verb',
    category: 'daily-life',
  },
  ができます: {
    kanji: 'できます',
    hiragana: 'できます',
    katakana: 'デキマス',
    romaji: 'dekimasu',
    meaningEn: 'can / be able to',
    meaningZh: '會',
    pos: 'verb',
    category: 'daily-life',
  },
  'よやします 予約します': {
    kanji: '予約します',
    hiragana: 'よやくします',
    katakana: 'ヨヤクシマス',
    romaji: 'yoyakushimasu',
    meaningEn: 'make a reservation',
    meaningZh: '要預約',
    pos: 'verb',
    category: 'daily-life',
  },
  きます: {
    kanji: '着ます',
    hiragana: 'きます',
    katakana: 'キマス',
    romaji: 'kimasu',
    meaningEn: 'wear',
    meaningZh: '穿',
    pos: 'verb',
    category: 'daily-life',
  },
  大好き: {
    kanji: '大好き',
    hiragana: 'だいすき',
    katakana: 'ダイスキ',
    romaji: 'daisuki',
    meaningEn: 'love / like very much',
    meaningZh: '非常喜歡',
    pos: 'na-adjective',
    category: 'emotions',
  },
  '使い つかい': {
    kanji: '使います',
    hiragana: 'つかいます',
    katakana: 'ツカイマス',
    romaji: 'tsukaimasu',
    meaningEn: 'use',
    meaningZh: '使用',
    pos: 'verb',
    category: 'daily-life',
  },
  もうすぐ: {
    kanji: '',
    hiragana: 'もうすぐ',
    katakana: 'モウスグ',
    romaji: 'mousugu',
    meaningEn: 'soon',
    meaningZh: '快要 / 就快',
    pos: 'adverb',
    category: 'time',
  },
  '優しい（やさしい）': {
    kanji: '優しい',
    hiragana: 'やさしい',
    katakana: 'ヤサシイ',
    romaji: 'yasashii',
    meaningEn: 'kind / gentle',
    meaningZh: '溫柔的',
    pos: 'i-adjective',
    category: 'emotions',
  },
  '温かい（あたたかい）': {
    kanji: '温かい',
    hiragana: 'あたたかい',
    katakana: 'アタタカイ',
    romaji: 'atatakai',
    meaningEn: 'warm',
    meaningZh: '溫暖的',
    pos: 'i-adjective',
    category: 'emotions',
  },
  '穏やか（おだやか': {
    kanji: '穏やか',
    hiragana: 'おだやか',
    katakana: 'オダヤカ',
    romaji: 'odayaka',
    meaningEn: 'calm / gentle',
    meaningZh: '穩重',
    pos: 'na-adjective',
    category: 'emotions',
  },
  '気さく（きさく）': {
    kanji: '気さく',
    hiragana: 'きさく',
    katakana: 'キサク',
    romaji: 'kisaku',
    meaningEn: 'frank / easygoing',
    meaningZh: '爽朗 / 坦率',
    pos: 'na-adjective',
    category: 'emotions',
  },
  '思いやり（おもいやり）': {
    kanji: '思いやり',
    hiragana: 'おもいやり',
    katakana: 'オモイヤリ',
    romaji: 'omoiyari',
    meaningEn: 'thoughtfulness / sympathy',
    meaningZh: '關懷 / 同情',
    pos: 'na-adjective',
    category: 'emotions',
  },
  '温情ある（おんじょうある）': {
    kanji: '温情ある',
    hiragana: 'おんじょうある',
    katakana: 'オンジョウアル',
    romaji: 'onjouaru',
    meaningEn: 'warmhearted',
    meaningZh: '飽含溫情',
    pos: 'na-adjective',
    category: 'emotions',
  },
  '可愛い かわいい': {
    kanji: '可愛い',
    hiragana: 'かわいい',
    katakana: 'カワイイ',
    romaji: 'kawaii',
    meaningEn: 'cute',
    meaningZh: '可愛',
    pos: 'i-adjective',
    category: 'emotions',
  },
  'たかい 高い': {
    kanji: '高い',
    hiragana: 'たかい',
    katakana: 'タカイ',
    romaji: 'takai',
    meaningEn: 'high / expensive',
    meaningZh: '高 / 昂貴',
    pos: 'i-adjective',
    category: 'abstract',
  },
  'たかい 高い 互い': {
    kanji: '高い',
    hiragana: 'たかい',
    katakana: 'タカイ',
    romaji: 'takai',
    meaningEn: 'high / expensive',
    meaningZh: '高 / 昂貴',
    pos: 'i-adjective',
    category: 'abstract',
  },
  '難しい むずかしい': {
    kanji: '難しい',
    hiragana: 'むずかしい',
    katakana: 'ムズカシイ',
    romaji: 'muzukashii',
    meaningEn: 'difficult',
    meaningZh: '難',
    pos: 'i-adjective',
    category: 'abstract',
  },
  'あたたかい 暖かい': {
    kanji: '暖かい',
    hiragana: 'あたたかい',
    katakana: 'アタタカイ',
    romaji: 'atatakai',
    meaningEn: 'warm',
    meaningZh: '暖',
    pos: 'i-adjective',
    category: 'emotions',
  },
  '（は)ちょっと': {
    kanji: '',
    hiragana: 'ちょっと',
    katakana: 'チョット',
    romaji: 'chotto',
    meaningEn: 'a little / a bit',
    meaningZh: '有點',
    pos: 'adverb',
    category: 'daily-life',
  },
  'あまり～ない': {
    kanji: '',
    hiragana: 'あまり',
    katakana: 'アマリ',
    romaji: 'amari',
    meaningEn: 'not very (with negative)',
    meaningZh: '不很 / 不太',
    pos: 'adverb',
    category: 'daily-life',
  },
  'すこし 少し': {
    kanji: '少し',
    hiragana: 'すこし',
    katakana: 'スコシ',
    romaji: 'sukoshi',
    meaningEn: 'a little / some',
    meaningZh: '一點點 / 一些',
    pos: 'adverb',
    category: 'daily-life',
  },
  多分: {
    kanji: '多分',
    hiragana: 'たぶん',
    katakana: 'タブン',
    romaji: 'tabun',
    meaningEn: 'probably / perhaps',
    meaningZh: '大概 / 或許',
    pos: 'adverb',
    category: 'daily-life',
  },
  'ほんどうに 本当に': {
    kanji: '本当に',
    hiragana: 'ほんとうに',
    katakana: 'ホントウニ',
    romaji: 'hontouni',
    meaningEn: 'really / truly',
    meaningZh: '真的',
    pos: 'adverb',
    category: 'daily-life',
  },
  'どう…ても…經常後接否定': {
    kanji: '',
    hiragana: 'どうしても',
    katakana: 'ドウシテモ',
    romaji: 'doushitemo',
    meaningEn: 'no matter what / by all means',
    meaningZh: '無論如何 / 怎樣都',
    pos: 'adverb',
    category: 'daily-life',
  },
  '【たぶん…だろう（でしょう）】': {
    kanji: '',
    hiragana: 'たぶん',
    katakana: 'タブン',
    romaji: 'tabun',
    meaningEn: 'probably / perhaps',
    meaningZh: '大概 / 或許',
    pos: 'adverb',
    category: 'daily-life',
  },
  'なんで…か': {
    kanji: '',
    hiragana: 'なんで',
    katakana: 'ナンデ',
    romaji: 'nande',
    meaningEn: 'why',
    meaningZh: '為什麼',
    pos: 'adverb',
    category: 'daily-life',
  },
  'どうして…か': {
    kanji: '',
    hiragana: 'どうして',
    katakana: 'ドウシテ',
    romaji: 'doushite',
    meaningEn: 'why',
    meaningZh: '為什麼',
    pos: 'adverb',
    category: 'daily-life',
  },
  'なぜ…か': {
    kanji: '',
    hiragana: 'なぜ',
    katakana: 'ナゼ',
    romaji: 'naze',
    meaningEn: 'why',
    meaningZh: '為何',
    pos: 'adverb',
    category: 'daily-life',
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

const cleanedRows = [];
for (const row of rows) {
  const source = extractSource(row.notes);
  if (SKIP_SOURCES.has(source)) continue;

  const override = SOURCE_OVERRIDES[source];
  if (override) {
    const next = { ...row, ...override };
    next.notes = mainNote(row.notes, 'cleaned-manually');
    cleanedRows.push(next);
    continue;
  }

  if (row.notes.includes('normal-import')) {
    row.notes = mainNote(row.notes, 'reviewed-normal-import');
  }
  cleanedRows.push(row);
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
      removedRows: rows.length - uniqueRows.length,
      cleanedOverrides: Object.keys(SOURCE_OVERRIDES).length,
      skippedSources: [...SKIP_SOURCES],
    },
    null,
    2
  )
);
