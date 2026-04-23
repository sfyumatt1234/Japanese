import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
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
  日曜日: 'にちようび',
  コメディ: 'こめでぃ',
  アクション: 'あくしょん',
  電子レンジ: 'でんしれんじ',
  泳ぎ: 'およぎ',
};

const MANUAL_ENTRY_PATCHES = {
  '|ぱすた|意粉/PASTA': {
    meaningEn: 'pasta',
    meaningZh: '義大利麵',
  },
  '|ろてぃてぃしゅ|印度簿餅': {
    meaningEn: 'roti',
    meaningZh: '印度薄餅',
  },
  '|ぱい|派': {
    meaningEn: 'pie',
    meaningZh: '派 / 派餅',
  },
  '|ほっとどっぐ|熱句': {
    meaningEn: 'hot dog',
    meaningZh: '熱狗',
  },
  '手ぶくる|てぶくる|手套': {
    kanji: '手袋',
    hiragana: 'てぶくろ',
    katakana: 'テブクロ',
    romaji: 'tebukuro',
  },
  '|Tしゃつ|T-裇': {
    hiragana: 'てぃーしゃつ',
    katakana: 'ティーシャツ',
    romaji: 'tiishatsu',
    meaningEn: 'T-shirt',
    meaningZh: 'T 恤',
  },
  '|じゃけっと|JACKET': {
    meaningEn: 'jacket',
    meaningZh: '夾克',
  },
  '|ぶらうす|blouse 女式衬衫': {
    meaningEn: 'blouse',
    meaningZh: '女式襯衫',
  },
  '看護|かんご|護士': {
    kanji: '看護師',
    hiragana: 'かんごし',
    katakana: 'カンゴシ',
    romaji: 'kangoshi',
    meaningEn: 'nurse',
    meaningZh: '護士',
  },
  '家族|ごかぞく|家人': {
    hiragana: 'かぞく',
    katakana: 'カゾク',
    romaji: 'kazoku',
    meaningEn: 'family',
    meaningZh: '家人 / 家族',
  },
  '両親|ごりょうしん<br|父母': {
    hiragana: 'りょうしん',
    katakana: 'リョウシン',
    romaji: 'ryoushin',
    meaningEn: 'parents',
    meaningZh: '父母 / 雙親',
  },
  '|けーきや|蛋糕店': {
    kanji: 'ケーキ屋',
    meaningEn: 'cake shop',
    meaningZh: '蛋糕店',
  },
  '|や|店': {
    meaningEn: 'shop suffix',
    meaningZh: '店（接尾）',
  },
  '屋|らーめんや|拉麵店': {
    kanji: 'ラーメン屋',
    meaningEn: 'ramen shop',
    meaningZh: '拉麵店',
  },
  '救急車きゅうきゅうしゃ|きゅうきゅうしゃ|救急車': {
    kanji: '救急車',
  },
  '飛行機|ひごうき|飛機': {
    hiragana: 'ひこうき',
    katakana: 'ヒコウキ',
    romaji: 'hikouki',
    meaningEn: 'airplane',
    meaningZh: '飛機',
  },
  '|ほーむ|站台/HOME': {
    meaningEn: 'platform',
    meaningZh: '站台',
  },
  '|からおけ|KARAOKE': {
    meaningEn: 'karaoke',
    meaningZh: '卡拉 OK',
  },
  '音楽|おんがく|音楽': {
    meaningEn: 'music',
    meaningZh: '音樂',
  },
  '友達|ともだち|朋友': {
    meaningEn: 'friend',
    meaningZh: '朋友',
  },
  '先生|せんせい|老師': {
    meaningEn: 'teacher',
    meaningZh: '老師',
  },
  '本|ほん|書本': {
    meaningEn: 'book',
    meaningZh: '書本',
  },
  '都市|とし|城市': {
    meaningEn: 'city',
    meaningZh: '城市',
  },
  '町|まち|城镇 / 町 / 大街': {
    meaningEn: 'town / neighborhood',
    meaningZh: '城鎮 / 街區',
  },
  '海|うみ|海邊': {
    meaningEn: 'sea / ocean',
    meaningZh: '海',
  },
  '|ほてる|酒店': {
    meaningEn: 'hotel',
    meaningZh: '酒店',
  },
  '所|ところ|地點': {
    meaningEn: 'place / spot',
    meaningZh: '地點',
  },
  '|こめでぃ|喜劇': {
    meaningEn: 'comedy',
    meaningZh: '喜劇',
  },
  '|あにめ|動浸': {
    meaningEn: 'anime',
    meaningZh: '動漫 / 動畫',
  },
  '|じゃず|JAZZ': {
    meaningEn: 'jazz',
    meaningZh: '爵士樂',
  },
  '|あくしょん|動作戲': {
    meaningEn: 'action',
    meaningZh: '動作片',
  },
  '土産|おみやげ|手信': {
    meaningEn: 'souvenir',
    meaningZh: '手信 / 伴手禮',
  },
  '|ふぃくしょん|虛構': {
    meaningEn: 'fiction',
    meaningZh: '虛構作品',
  },
  '|のんふぃくしょん|虛構': {
    meaningEn: 'non-fiction',
    meaningZh: '非虛構',
  },
  '話し|はなし|故事': {
    kanji: '話',
    meaningEn: 'story / talk',
    meaningZh: '故事 / 談話',
  },
  '|えあこん|空調': {
    meaningEn: 'air conditioner',
    meaningZh: '空調 / 冷氣',
  },
  '|べっと|床': {
    meaningEn: 'bed',
    meaningZh: '床 / 床鋪',
  },
  '冷蔵庫|れいぞうこ|雪櫃': {
    meaningEn: 'refrigerator',
    meaningZh: '雪櫃 / 冰箱',
  },
  '|てれび|TV': {
    meaningEn: 'television',
    meaningZh: '電視',
  },
  '|しゃわー|洗澡/花曬': {
    meaningEn: 'shower',
    meaningZh: '淋浴 / 花灑',
  },
  '|ごろ|最近/左右/約': {
    meaningEn: 'around / about',
    meaningZh: '大約 / 左右',
    category: 'time',
  },
  '|から|從。。': {
    pos: 'particle',
    meaningEn: 'from',
    meaningZh: '從',
    category: 'time',
  },
  '|まで|。。到': {
    pos: 'particle',
    meaningEn: 'until',
    meaningZh: '到 / 直到',
    category: 'time',
  },
  '|にじ|兩點': {
    kanji: '二時',
  },
  '|さんじ|三點': {
    kanji: '三時',
  },
  '|よじ|四點': {
    kanji: '四時',
  },
  '|ごじ|五點': {
    kanji: '五時',
  },
  '|ろくじ|六點': {
    kanji: '六時',
  },
  '|しちじ|七點': {
    kanji: '七時',
  },
  '|はちじ|八點': {
    kanji: '八時',
  },
  '|じゅういちじ|十一點': {
    kanji: '十一時',
  },
  '|じゅうにじ|十二點': {
    kanji: '十二時',
  },
  '|Jぽっぷ|JPOP': {
    hiragana: 'じぇいぽっぷ',
    katakana: 'ジェイポップ',
    romaji: 'jeipoppu',
    meaningEn: 'J-pop',
    meaningZh: 'J-POP',
  },
  '|ご|語言': {
    meaningEn: 'language suffix',
    meaningZh: '語（語言後綴）',
  },
  '元気|げんき|幾好嗎?': {
    pos: 'na-adjective',
    meaningEn: 'well / energetic',
    meaningZh: '有精神 / 還好嗎',
  },
  '雨|あめ|下雨': {
    meaningEn: 'rain',
    meaningZh: '雨',
  },
  '日|ひ|日': {
    meaningEn: 'day / sun',
    meaningZh: '日 / 太陽',
  },
  '|ぷれぜん|報告會': {
    meaningEn: 'presentation',
    meaningZh: '簡報 / 發表',
  },
  '|ぷりんたー|影印機': {
    meaningEn: 'printer',
    meaningZh: '打印機',
  },
  '|こちわ|這邊/這位': {
    hiragana: 'こちら',
    katakana: 'コチラ',
    romaji: 'kochira',
    meaningEn: 'this way / this person',
    meaningZh: '這邊 / 這位',
  },
  '|かばん|包': {
    meaningEn: 'bag',
    meaningZh: '袋 / 包包',
    category: 'daily-life',
  },
  '|ぱん|包': {
    meaningEn: 'bread',
    meaningZh: '麵包',
  },
  '|わいん|酒': {
    meaningEn: 'wine',
    meaningZh: '葡萄酒',
  },
  '今|いま|今天': {
    meaningEn: 'now',
    meaningZh: '現在',
    pos: 'adverb',
  },
  '今日|きょう|今天': {
    meaningEn: 'today',
  },
  '|なおみ|直美': {
    meaningEn: 'Naomi',
  },
  '|ちゃんと|好好地': {
    meaningEn: 'properly / correctly',
  },
  '|ちょっと|稍微、有點': {
    meaningEn: 'a little / a bit',
  },
  '本当に|ほんどうに|真的,,,': {
    hiragana: 'ほんとうに',
    katakana: 'ホントウニ',
    romaji: 'hontouni',
    meaningEn: 'really / truly',
    meaningZh: '真的',
  },
  'どう…ても…經常後接否定|どうても|怎麼也（不）…': {
    kanji: '',
    hiragana: 'どうしても',
    katakana: 'ドウシテモ',
    romaji: 'doushitemo',
    pos: 'adverb',
    meaningEn: 'no matter what / by all means',
    meaningZh: '無論如何 / 怎樣都',
  },
  '|【たぶん…だろうでしょう|大概、或許（推測語氣）': {
    kanji: '',
    hiragana: 'たぶん',
    katakana: 'タブン',
    romaji: 'tabun',
    meaningEn: 'probably / perhaps',
    meaningZh: '大概 / 或許',
  },
  '|なんで…か|為什麼': {
    kanji: '',
    hiragana: 'なんで',
    katakana: 'ナンデ',
    romaji: 'nande',
    meaningEn: 'why',
  },
  '|どうして…か|為什麼（比「なんで」鄭重）': {
    kanji: '',
    hiragana: 'どうして',
    katakana: 'ドウシテ',
    romaji: 'doushite',
    meaningEn: 'why',
  },
  '|なぜ…か|為何（比「どうして」鄭重）': {
    kanji: '',
    hiragana: 'なぜ',
    katakana: 'ナゼ',
    romaji: 'naze',
    meaningEn: 'why',
  },
  '二つ|ふたす|二個': {
    hiragana: 'ふたつ',
    katakana: 'フタツ',
    romaji: 'futatsu',
  },
  '|あひます|會做': {
    kanji: '会います',
    hiragana: 'あいます',
    katakana: 'アイマス',
    romaji: 'aimasu',
    meaningEn: 'meet',
    meaningZh: '見面',
  },
  '住んでいます|んでいます|住在': {
    hiragana: 'すんでいます',
    katakana: 'スンデイマス',
    romaji: 'sundeimasu',
    meaningEn: 'live',
  },
  '遊びます|あそ|玩': {
    hiragana: 'あそびます',
    katakana: 'アソビマス',
    romaji: 'asobimasu',
    meaningEn: 'play / hang out',
  },
  '行き|いき|去/行': {
    kanji: '行きます',
    hiragana: 'いきます',
    katakana: 'イキマス',
    romaji: 'ikimasu',
    meaningEn: 'go',
    meaningZh: '去',
  },
  '好き|すき|喜歡': {
    pos: 'na-adjective',
    meaningEn: 'like / fond of',
  },
  '起き|おき|起床/起身': {
    kanji: '起きます',
    hiragana: 'おきます',
    katakana: 'オキマス',
    romaji: 'okimasu',
    meaningEn: 'get up',
  },
  '話し|はなし|說': {
    kanji: '話します',
    hiragana: 'はなします',
    katakana: 'ハナシマス',
    romaji: 'hanashimasu',
    meaningEn: 'speak',
  },
  '作り|つくり|做/ 打扮 / 煮': {
    kanji: '作ります',
    hiragana: 'つくります',
    katakana: 'ツクリマス',
    romaji: 'tsukurimasu',
    meaningEn: 'make / cook',
    meaningZh: '做 / 煮',
  },
  '|あり|有': {
    hiragana: 'あります',
    katakana: 'アリマス',
    romaji: 'arimasu',
    meaningEn: 'exist / have',
  },
  '買いる|かいる|買': {
    kanji: '買います',
    hiragana: 'かいます',
    katakana: 'カイマス',
    romaji: 'kaimasu',
    meaningEn: 'buy',
  },
  '引越し|ひぅこし|搬家': {
    kanji: '引っ越しします',
    hiragana: 'ひっこしします',
    katakana: 'ヒッコシシマス',
    romaji: 'hikkoshishimasu',
    meaningEn: 'move house',
  },
  '寝|ね|睡': {
    kanji: '寝ます',
    hiragana: 'ねます',
    katakana: 'ネマス',
    romaji: 'nemasu',
    meaningEn: 'sleep',
  },
  '休み|やすみ|休息': {
    kanji: '休みます',
    hiragana: 'やすみます',
    katakana: 'ヤスミマス',
    romaji: 'yasumimasu',
    meaningEn: 'rest',
  },
  '泳ぐ|およく|泳水': {
    hiragana: 'およぐ',
    katakana: 'オヨグ',
    romaji: 'oyogu',
    meaningEn: 'swim',
    meaningZh: '游泳',
  },
  '座り|すわり|坐下': {
    kanji: '座ります',
    hiragana: 'すわります',
    katakana: 'スワリマス',
    romaji: 'suwarimasu',
    meaningEn: 'sit down',
  },
  '飲み|のみ|飲': {
    kanji: '飲みます',
    hiragana: 'のみます',
    katakana: 'ノミマス',
    romaji: 'nomimasu',
    meaningEn: 'drink',
  },
  '|います|在/有？ （人）': {
    hiragana: 'います',
    katakana: 'イマス',
    romaji: 'imasu',
    meaningEn: 'there is / be',
    meaningZh: '有（人 / 動物）',
  },
  '走り|はしり|跑步': {
    kanji: '走ります',
    hiragana: 'はしります',
    katakana: 'ハシリマス',
    romaji: 'hashirimasu',
    meaningEn: 'run',
  },
  '掛る|かかり|需要 （時間/金錢）/ 掛/停泊/捕捉/覆蓋 / 受影響 / 影響 / 責任': {
    kanji: '掛かる',
    hiragana: 'かかる',
    katakana: 'カカル',
    romaji: 'kakaru',
    meaningEn: 'take / cost / hang',
    meaningZh: '花費 / 需要',
  },
  '出がけ|でがけ|出去': {
    kanji: '出かけます',
    hiragana: 'でかけます',
    katakana: 'デカケマス',
    romaji: 'dekakemasu',
    meaningEn: 'go out',
  },
  '出がけ|でかけ|出去/出門': {
    kanji: '出かけます',
    hiragana: 'でかけます',
    katakana: 'デカケマス',
    romaji: 'dekakemasu',
    meaningEn: 'go out / leave home',
  },
  '悪い|わるい|不好': {
    pos: 'i-adjective',
    meaningEn: 'bad',
  },
  '|ができます|會': {
    kanji: 'できます',
    hiragana: 'できます',
    katakana: 'デキマス',
    romaji: 'dekimasu',
    meaningEn: 'can / be able to',
  },
  '楽しい|たのしみです|期待': {
    kanji: '楽しみです',
    hiragana: 'たのしみです',
    katakana: 'タノシミデス',
    romaji: 'tanoshimi desu',
    pos: 'expression',
    meaningEn: 'look forward to it',
  },
  'お願い・お願いします|おいおいします|拜托你/請你': {
    kanji: 'お願いします',
    hiragana: 'おねがいします',
    katakana: 'オネガイシマス',
    romaji: 'onegaishimasu',
    pos: 'expression',
    meaningEn: 'please / may I ask',
  },
  '予約します|よやします|要預約': {
    hiragana: 'よやくします',
    katakana: 'ヨヤクシマス',
    romaji: 'yoyakushimasu',
    meaningEn: 'make a reservation',
  },
  'ぐあいがわるい具合が悪い|ぐあいがわるいがい|身體不舒服/事物不好': {
    kanji: '具合が悪い',
    hiragana: 'ぐあいがわるい',
    katakana: 'グアイガワルイ',
    romaji: 'guai ga warui',
    pos: 'expression',
    meaningEn: 'feel unwell',
    meaningZh: '身體不舒服',
  },
  '|きます|來/穿': {
    kanji: '着ます',
    hiragana: 'きます',
    katakana: 'キマス',
    romaji: 'kimasu',
    meaningEn: 'wear',
    meaningZh: '穿',
  },
  '大好き|き|大好': {
    hiragana: 'だいすき',
    katakana: 'ダイスキ',
    romaji: 'daisuki',
    pos: 'na-adjective',
    meaningEn: 'love / like very much',
  },
  '|なんですが|是甚麼?': {
    kanji: '何ですか',
    hiragana: 'なんですか',
    katakana: 'ナンデスカ',
    romaji: 'nan desu ka',
    pos: 'expression',
    meaningEn: 'what is it?',
    meaningZh: '是什麼？',
  },
  '歌い|うたい|唱歌': {
    kanji: '歌います',
    hiragana: 'うたいます',
    katakana: 'ウタイマス',
    romaji: 'utaimasu',
    meaningEn: 'sing',
  },
  '使い|つかい|做用': {
    kanji: '使います',
    hiragana: 'つかいます',
    katakana: 'ツカイマス',
    romaji: 'tsukaimasu',
    meaningEn: 'use',
    meaningZh: '使用',
  },
  '作り|つくり|做': {
    kanji: '作ります',
    hiragana: 'つくります',
    katakana: 'ツクリマス',
    romaji: 'tsukurimasu',
    meaningEn: 'make',
  },
};

const MANUAL_ENTRY_REMOVALS = new Set([
  '手袋|てぶくろ|手袋',
  '|たかやま|高山',
  '|ながやま|中山',
  '|やまくち|山口',
  '|ひと|人',
]);

const SECTION_RULES = [
  { pattern: /^A1\.\s*單詞\/名詞/, context: '單詞 名詞', pos: 'noun' },
  { pattern: /^A2\.\s*代名詞/, context: '代名詞', pos: 'pronoun' },
  { pattern: /^A3\.\s*數字\/量詞/, context: '數字 量詞', pos: 'noun' },
  { pattern: /^B\.\s*動詞/, context: '動詞', pos: 'verb' },
  { pattern: /^C\.\s*形容詞/, context: '形容詞', pos: 'i-adjective' },
  { pattern: /^D\.\s*形容動詞/, context: '形容動詞', pos: 'na-adjective' },
  { pattern: /^E\.\s*副詞/, context: '副詞', pos: 'adverb' },
  { pattern: /^F\.\s*連體詞/, context: '連體詞', pos: 'expression' },
  { pattern: /^G\.\s*接續詞/, context: '接續詞', pos: 'conjunction' },
  { pattern: /^H\.\s*感動詞/, context: '感動詞', pos: 'interjection' },
  { pattern: /^I\.\s*助動詞/, context: '助動詞', pos: 'expression' },
];

const MEANING_EN_OVERRIDES = {
  水: 'water',
  便當: 'bento',
  茶: 'tea',
  咖喱: 'curry',
  寿司: 'sushi',
  蛋糕: 'cake',
  薄餅: 'pizza',
  咖啡: 'coffee',
  飯: 'rice / meal',
  沙律: 'salad',
  三文治: 'sandwich',
  晚飯: 'dinner',
  義大利麵: 'pasta',
  午飯: 'lunch',
  拉麵: 'ramen',
  '可可/朱古力': 'cocoa / chocolate',
  印度薄餅: 'roti',
  飯團: 'rice ball',
  冰咖啡: 'iced coffee',
  天婦羅: 'tempura',
  雪糕: 'ice cream',
  烏冬: 'udon',
  紅茶: 'black tea',
  套餐: 'set meal',
  味噌湯: 'miso soup',
  '派 / 派餅': 'pie',
  朱古力: 'chocolate',
  草莓: 'strawberry',
  餅乾: 'cookie',
  抹茶: 'matcha',
  杯子蛋糕: 'cupcake',
  甜甜圈: 'doughnut',
  料理: 'cooking / cuisine',
  可樂: 'cola',
  牛排: 'steak',
  熱狗: 'hot dog',
  爆米花: 'popcorn',
  甜點: 'dessert',
  炒飯: 'fried rice',
  薯條: 'french fries',
  啤酒: 'beer',
  豆腐: 'tofu',
  蔬菜: 'vegetables',
  雞蛋: 'egg',
  肉: 'meat',
  牛肉: 'beef',
  豬肉: 'pork',
  炸豬肉: 'pork cutlet',
  牛丼: 'beef bowl',
  魚: 'fish',
  鹽: 'salt',
  醬汁: 'sauce',
  醬油: 'soy sauce',
  花: 'flower',
  鞋: 'shoes',
  裙: 'dress',
  手套: 'gloves',
  手錶: 'wristwatch',
  頸鏈: 'necklace',
  帽子: 'hat',
  外套: 'coat',
  傘: 'umbrella',
  錢包: 'wallet',
  衣服: 'clothes',
  裙子: 'skirt',
  'T 恤': 'T-shirt',
  領帶: 'necktie',
  夾克: 'jacket',
  古著: 'vintage clothes',
  西裝: 'suit',
  女式襯衫: 'blouse',
  明日: 'tomorrow',
  幾點: 'what time',
  週末: 'weekend',
  毎日: 'every day',
  '時間/小時': 'time / hour',
  每天早上: 'every morning',
  今週: 'this week',
  毎晩: 'every night',
  '歲/最近': 'years old / recently',
  何時: 'when / what time',
  從: 'from',
  毎週: 'every week',
  '到 / 直到': 'until',
  下週: 'next week',
  上午: 'morning / a.m.',
  下午: 'afternoon / p.m.',
  星期日: 'Sunday',
  星期一: 'Monday',
  星期二: 'Tuesday',
  星期三: 'Wednesday',
  星期四: 'Thursday',
  星期五: 'Friday',
  星期六: 'Saturday',
  一點: "one o'clock",
  七點: "seven o'clock",
  兩點: "two o'clock",
  八點: "eight o'clock",
  三點: "three o'clock",
  九點: "nine o'clock",
  四點: "four o'clock",
  十點: "ten o'clock",
  五點: "five o'clock",
  十一點: "eleven o'clock",
  六點: "six o'clock",
  十二點: "twelve o'clock",
  醫生: 'doctor',
  朋友: 'friend',
  学生: 'student',
  人: 'person',
  老師: 'teacher',
  律師: 'lawyer',
  男朋友: 'boyfriend',
  警察: 'police',
  女朋友: 'girlfriend',
  護士: 'nurse',
  父: 'father',
  教練: 'coach',
  母: 'mother',
  導演: 'director',
  '家人 / 家族': 'family',
  工程師: 'engineer',
  哥: 'older brother',
  演員: 'actor',
  姐: 'older sister',
  '父母 / 雙親': 'parents',
  弟: 'younger brother',
  妹: 'younger sister',
  兄弟姐妹: 'siblings',
  小孩: 'child',
  孩子: 'child / children',
  '來自/出身': 'come from / be from',
  餐廳: 'restaurant',
  地圖: 'map',
  蛋糕店: 'cake shop',
  城市: 'city',
  咖啡店: 'cafe',
  '城鎮 / 街區': 'town / neighborhood',
  動物園: 'zoo',
  海: 'sea',
  廣場: 'plaza',
  電影院: 'movie theater',
  美術館: 'art museum',
  神社: 'shrine',
  山: 'mountain',
  拉麵店: 'ramen shop',
  寺: 'temple',
  酒吧: 'bar',
  '卡拉 OK': 'karaoke',
  超市: 'supermarket',
  大阪: 'Osaka',
  京都: 'Kyoto',
  日本: 'Japan',
  東京: 'Tokyo',
  美國: 'America / USA',
  中國: 'China',
  加拿大: 'Canada',
  首爾: 'Seoul',
  多倫多: 'Toronto',
  印度尼西亞: 'Indonesia',
  紐約: 'New York',
  台湾: 'Taiwan',
  巴西: 'Brazil',
  澳大利亞: 'Australia',
  越南: 'Vietnam',
  富士山: 'Mount Fuji',
  韓國: 'Korea',
  原宿: 'Harajuku',
  英國: 'United Kingdom',
  車站: 'station',
  換乘: 'transfer',
  機場: 'airport',
  醫院: 'hospital',
  大學: 'university',
  救急車: 'ambulance',
  地鐵: 'subway',
  監獄: 'prison',
  便利店: 'convenience store',
  飛機: 'airplane',
  酒店: 'hotel',
  地點: 'place',
  店: 'shop / store',
  食堂: 'cafeteria',
  終点站: 'last stop / terminal',
  '巴士/公交車': 'bus',
  '火車/電車': 'train',
  游泳池: 'swimming pool',
  的士: 'taxi',
  出口: 'exit',
  投幣儲物櫃: 'coin locker',
  自動售賣機: 'vending machine',
  樓梯: 'stairs',
  電梯: 'elevator',
  站台: 'platform',
  洗手間: 'restroom',
  垃圾桶: 'trash can',
  檢查口: 'ticket gate',
  '專區/角落': 'section / corner',
  票: 'ticket',
  幾樓: 'which floor',
  地下: 'basement / underground',
  一樓: 'first floor',
  電影: 'movie',
  'J-POP': 'J-pop',
  音樂: 'music',
  雜誌: 'magazine',
  喜劇: 'comedy',
  漫畫: 'manga',
  遊戲: 'game',
  '動漫 / 動畫': 'anime / animation',
  收音機: 'radio',
  爵士樂: 'jazz',
  懸疑: 'mystery',
  果汁: 'juice',
  温泉: 'hot spring',
  搖滾樂: 'rock music',
  音樂會: 'concert',
  書本: 'book',
  煙花: 'fireworks',
  電視劇: 'drama',
  影片: 'video',
  動作片: 'action movie',
  禮物: 'present / gift',
  生日: 'birthday',
  約會: 'date',
  '手信 / 伴手禮': 'souvenir',
  明信片: 'postcard',
  零食: 'snack',
  促銷: 'sale / promotion',
  紀錄片: 'documentary',
  卡牌遊戲: 'card game',
  益智遊戲: 'puzzle game',
  專輯: 'album',
  動漫歌曲: 'anime song',
  流行音樂: 'pop music',
  樂隊: 'band',
  虛構作品: 'fiction',
  非虛構: 'non-fiction',
  '故事 / 談話': 'story / talk',
  運動: 'sports',
  棒球: 'baseball',
  足球: 'soccer',
  籃球: 'basketball',
  排球: 'volleyball',
  瑜珈: 'yoga',
  空手道: 'karate',
  游泳: 'swimming',
  柔道: 'judo',
  冰箱: 'refrigerator',
  浴室: 'bathroom',
  書桌: 'desk',
  廚房: 'kitchen',
  洗衣機: 'washing machine',
  客廳: 'living room',
  桌子: 'table',
  家: 'home',
  被褥: 'futon',
  公寓: 'apartment',
  椅子: 'chair',
  微波爐: 'microwave',
  '空調 / 冷氣': 'air conditioner',
  吸塵機: 'vacuum cleaner',
  '床 / 床鋪': 'bed',
  書架: 'bookshelf',
  '雪櫃 / 冰箱': 'fridge / refrigerator',
  手機: 'mobile phone',
  電視: 'television',
  百貨商店: 'department store',
  護照: 'passport',
  '淋浴 / 花灑': 'shower',
  電話: 'telephone',
  插座: 'electrical outlet',
  電話號碼: 'phone number',
  照片: 'photo',
  行李箱: 'suitcase',
  海報: 'poster',
  '字/時': 'character / hour',
  感覚: 'sense',
  歲: 'years old',
  '大約 / 左右': 'around / about',
  過敏: 'allergy',
  '語（語言後綴）': 'language suffix',
  '有精神 / 還好嗎': 'well / energetic',
  冬天: 'winter',
  秋天: 'autumn',
  夏天: 'summer',
  春天: 'spring',
  雨: 'rain',
  '放假/假期': 'holiday / break',
  '下雪/雪': 'snow',
  晴天: 'sunny weather',
  '日 / 太陽': 'day / sun',
  今日: 'today',
  下月: 'next month',
  七月: 'July',
  九月: 'September',
  英文: 'English',
  日文: 'Japanese',
  韓文: 'Korean',
  中文: 'Chinese',
  獅子: 'lion',
  客戶: 'client',
  午休: 'lunch break',
  '簡報 / 發表': 'presentation',
  打印機: 'printer',
  迎新會: 'orientation',
  前台: 'front desk',
  會議: 'meeting',
  個人電腦: 'personal computer',
  '那里（無指定）': 'over there',
  這裡: 'here',
  那: 'that',
  哪裡: 'where',
  '這個/這': 'this',
  那個: 'that one',
  '那里 （遠，有指向，overthere)': 'that place over there',
  '這邊 / 這位': 'this side / this person',
  '下一個 （下一。。。）': 'next',
  全部: 'all',
  東西: 'thing / object',
  '半 （時間）': 'half (time)',
  百: 'hundred',
  千: 'thousand',
  十: 'ten',
  十一: 'eleven',
  一個: 'one item',
  二個: 'two items',
  三個: 'three items',
  四個: 'four items',
  五個: 'five items',
  六個: 'six items',
  七個: 'seven items',
  八個: 'eight items',
  九個: 'nine items',
  十個: 'ten items',
  一人: 'one person',
  二人: 'two people',
  聽: 'listen',
  '做 /運動': 'do / play',
  做: 'do / make',
  洗澡: 'take a shower',
  食: 'eat',
  會做: 'meet',
  住在: 'live',
  玩: 'play / hang out',
  看: 'see / watch',
  '需要 （時間/金錢）/ 掛/停泊/捕捉/覆蓋 / 受影響 / 影響 / 責任': 'take / cost / hang',
  讀: 'read',
  '來/': 'come',
  '去/行': 'go',
  喜歡: 'like',
  出去: 'go out',
  '起床/起身': 'get up',
  說: 'speak',
  '做/ 打扮 / 煮': 'make / prepare / cook',
  有: 'exist / have',
  買: 'buy',
  搬家: 'move house',
  睡: 'sleep',
  休息: 'rest',
  泳水: 'swim',
  坐下: 'sit down',
  飲: 'drink',
  '在/有？ （人）': 'there is / be',
  跑步: 'run',
  會: 'can / be able to',
  '出去/出門': 'go out / leave home',
  期待: 'look forward to',
  '拜托你/請你': 'please / I ask of you',
  要預約: 'make a reservation',
  '身體不舒服/事物不好': 'feel unwell / be in poor condition',
  '來/穿': 'come / wear',
  不好: 'bad',
  大好: 'love / like very much',
  是甚麼: 'what is it',
  唱歌: 'sing',
  做用: 'use',
  '→溫柔的': 'kind / gentle',
  友好: 'friendly',
  '→溫暖的': 'warm',
  '善意、好意': 'goodwill / kindness',
  '→富有同情心': 'compassionate',
  '關懷、同情': 'thoughtfulness / sympathy',
  '→親切': 'kind / considerate',
  飽含溫情: 'warmhearted',
  '→穩重': 'calm / gentle',
  '博愛、廣愛': 'benevolence / broad love',
  '純真善良的心、赤子之心': 'sincerity / pure heart',
  可愛: 'cute',
  度量大: 'broad-minded',
  '受人照顧；光顧、惠顧': 'patronage / favor',
  '爽朗、坦率': 'frank / easygoing',
  善良的人: 'good person',
  酷: 'cool',
  有趣的: 'interesting',
  安靜: 'quiet',
  '熱鬧、繁華': 'lively',
  小: 'small',
  '便宜/易': 'cheap / easy',
  有時: 'sometimes',
  '貴/高贵': 'expensive / noble',
  新: 'new',
  戀愛的: 'romantic / love-related',
  濃: 'strong / thick',
  長: 'long',
  舊: 'old',
  大概: 'approximately',
  '奇幻/幻想': 'fantasy',
  快: 'fast / early',
  恐怖: 'horror',
  狹窄: 'narrow',
  寬廣: 'wide / spacious',
  好: 'good',
  '高/昂貴': 'high / expensive',
  近: 'near',
  遠: 'far',
  '有空嗎': 'free / available',
  危險: 'dangerous',
  難: 'difficult',
  美味: 'delicious',
  大: 'big',
  甜: 'sweet',
  咸: 'salty',
  生: 'raw',
  明亮的: 'bright',
  '明亮/乾淨': 'clean / beautiful',
  古舊的: 'old / worn',
  時尚: 'fashionable',
  出名: 'famous',
  紅色的: 'red',
  白色的: 'white',
  藍色的: 'blue',
  黑色的: 'black',
  綠色的: 'green',
  冷: 'cold',
  熱: 'hot',
  暖: 'warm',
  沒事: 'okay / all right',
  非常: 'very',
  有點: 'a little',
  稍微: 'slightly',
  總是: 'always',
  之後: 'after',
  有時候: 'sometimes',
  '最/歲': 'most / years old',
  經常: 'often',
  最後: 'last / final',
  初次: 'for the first time',
  這之後: 'after this',
  '馬上、容易、距離近': 'right away / soon',
  很快: 'quickly / soon',
  '正好、剛好、恰好': 'just / exactly',
  但是: 'but',
  更多: 'more',
  '慢慢地、好好地、不疾不徐': 'slowly / leisurely',
  一起: 'together',
  '各式各樣、多方': 'various',
  '再度、又': 'again',
  '快要、已經': 'already / soon',
  '還/還是': 'still / yet',
  '好好地、仔細地': 'well / carefully',
  很大程度: 'considerably',
  '非常、相當': 'very / quite',
  '很、太（程度上的超越）': 'too / excessively',
  '十分，足夠': 'enough / sufficient',
  '漸漸地、逐漸': 'gradually',
  '一點點、一些': 'a little / some',
  '很多、足夠（一般指物品）': 'a lot / many',
  表人數眾多: 'many people',
  '很、非常': 'very',
  '很好、完美 (這裡有滿足、十分足夠的意思)': 'quite enough / fine',
  '大致、通常、大部分（指佔的比率高）': 'usually / mostly',
  '最、第一（表極致程度）': 'most / best',
  '真、實在': 'really / truly',
  真是: 'indeed / really',
  再: 'again / more',
  '更、再': 'more / further',
  '非常・怎也': 'very / by no means',
  如何: 'how',
  '如何、怎麼樣（是「どう」的客氣說法）': 'how / how about',
  '總覺得、怎麼感覺…': 'somehow',
  '怎麼也（不）…': 'not at all / no matter how',
  '大概、或許（推測語氣）': 'probably / perhaps',
  為什麼: 'why',
  '為什麼（比「なんで」鄭重）': 'why',
  '為何（比「どうして」鄭重）': 'why',
  '當然、不用說': 'of course',
  '簡直、宛如': 'as if / just like',
  何: 'what',
  '這個/這/這雙..': 'this',
  '那家/那個': 'that',
  '哪家/哪個': 'which',
  這: 'this',
  那麼: 'well then',
  '驚訝、呼應、呼喚、回應(呵、喉、呀、隈)': 'ah / oh',
  '好、喝=はい/或是驚訝之意': 'yes / uh-huh',
  '是、是喔、沒錯': 'yes / that is right',
  '那個、、 隈 (開頭的冒頭語)': 'um / well',
  '邀約、催促 / 遲疑、避答、躊躇': 'come on / well',
  是: 'yes',
  不是: 'no',
  '隈(在電話中呼喚對方)': 'hello (on the phone)',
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
    .replace(/しぇ/g, 'しぇ')
    .replace(/ぢぃ/g, 'でぃ');
}

function translateMeaningToEnglish(input) {
  const normalized = stripMarkup(input).replace(/^[：:]/, '').trim();
  return MEANING_EN_OVERRIDES[normalized] ?? normalized;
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
    /[＋+]/.test(value) ||
    /[〜～]/.test(value) ||
    /^(X|XX|0|[0-9]+)$/i.test(value) ||
    /^(?:X|XX|數字)/.test(value) ||
    /[XxＸｘ]{2,}/.test(value)
  ) {
    return null;
  }

  const rawKey = normalizeKey(value);
  const override = RAW_TERM_OVERRIDES[rawKey];
  const tokens = value
    .split(/\s+/)
    .filter(Boolean)
    .filter((token) => !/^[はがをにへとでやのも]$/.test(token));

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

function normalizeEntryPos(entry, fallbackPos) {
  if (fallbackPos === 'i-adjective') {
    if (
      ['きれい', 'しずか', 'にぎやか', 'ひま', 'おしゃれ', 'すてき', 'ゆうめい', 'だいじょうぶ'].includes(
        entry.hiragana
      ) ||
      /^(綺麗|静か|賑やか|暇|有名|大丈夫|素敵)$/.test(entry.kanji)
    ) {
      return 'na-adjective';
    }
    return entry.hiragana.endsWith('い') ? 'i-adjective' : 'na-adjective';
  }

  if (fallbackPos === 'na-adjective') {
    return 'na-adjective';
  }

  return fallbackPos;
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
    meaningEn: translateMeaningToEnglish(cleanMeaning),
    meaningZh: cleanMeaning,
    pos: normalizeEntryPos(parsed, pos),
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

  const rows = block.filter((row, index) => {
    if (index !== 1) return true;
    const compact = row.replace(/\|/g, '').trim();
    return !/^[:\-\s]+$/.test(compact);
  });
  for (const row of rows) {
    const cells = row
      .split('|')
      .slice(1, -1)
      .map((cell) => stripMarkup(cell));

    const isSeparator = cells.every((cell) => /^[:\-\s]*$/.test(cell));
    if (isSeparator) continue;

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

function entryKey(entry) {
  return `${entry.kanji}|${entry.hiragana}|${entry.meaningZh || entry.meaningEn}`;
}

function refineEntries(entries) {
  return dedupeEntries(
    entries
    .filter((entry) => !MANUAL_ENTRY_REMOVALS.has(entryKey(entry)))
    .map((entry) => {
      const patch = MANUAL_ENTRY_PATCHES[entryKey(entry)];
      if (!patch) return entry;
      return {
        ...entry,
        ...patch,
      };
    })
  );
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

  if (existsSync(inputPath)) {
    execFileSync(
      pandocPath,
      [inputPath, '-t', 'gfm', '--wrap=none', '-o', rawOutputPath],
      { stdio: 'inherit' }
    );
  } else if (!existsSync(rawOutputPath)) {
    throw new Error(`Source docx not found and raw markdown is missing: ${inputPath}`);
  }

  const raw = await fs.readFile(rawOutputPath, 'utf8');
  const lines = raw.split(/\r?\n/);
  const entries = [];
  let importMode = false;
  let currentContext = 'starter vocabulary';
  let currentSectionPos = 'noun';
  let currentPos = 'noun';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    const cleanLine = stripMarkup(line);

    const matchedSection = SECTION_RULES.find((rule) => rule.pattern.test(cleanLine));
    if (matchedSection) {
      importMode = true;
      currentContext = matchedSection.context;
      currentSectionPos = matchedSection.pos;
      currentPos = matchedSection.pos;
      continue;
    }

    if (/^J\.\s*助詞/.test(cleanLine)) break;
    if (!importMode) continue;

    if (cleanLine && !line.startsWith('|') && !line.startsWith('<') && cleanLine.length < 40) {
      currentContext = cleanLine;
      currentPos = currentSectionPos;
      if (/代名詞/.test(cleanLine)) currentPos = 'pronoun';
      else if (/感動詞/.test(cleanLine)) currentPos = 'interjection';
      else if (/接續詞/.test(cleanLine)) currentPos = 'conjunction';
      else if (/副詞/.test(cleanLine)) currentPos = 'adverb';
      else if (/形容動詞|表面\s*＋な/.test(cleanLine)) currentPos = 'na-adjective';
      else if (/動詞/.test(cleanLine)) currentPos = 'verb';
      else if (/形容詞|顏色|感覺/.test(cleanLine)) currentPos = 'i-adjective';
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

  const deduped = refineEntries(dedupeEntries(entries)).map((entry, index) => ({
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
