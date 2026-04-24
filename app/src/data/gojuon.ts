export type KanaKind = 'gojuon' | 'dakuten' | 'handakuten' | 'youon';

export interface KanaEntry {
  hiragana: string;
  katakana: string;
  romaji: string;
}

// Empty cell placeholder
export const E: KanaEntry = { hiragana: '', katakana: '', romaji: '' };

// Columns: a, i, u, e, o
export const gojuonRows: { label: string; cells: KanaEntry[] }[] = [
  {
    label: 'あ行 (a)',
    cells: [
      { hiragana: 'あ', katakana: 'ア', romaji: 'a' },
      { hiragana: 'い', katakana: 'イ', romaji: 'i' },
      { hiragana: 'う', katakana: 'ウ', romaji: 'u' },
      { hiragana: 'え', katakana: 'エ', romaji: 'e' },
      { hiragana: 'お', katakana: 'オ', romaji: 'o' },
    ],
  },
  {
    label: 'か行 (ka)',
    cells: [
      { hiragana: 'か', katakana: 'カ', romaji: 'ka' },
      { hiragana: 'き', katakana: 'キ', romaji: 'ki' },
      { hiragana: 'く', katakana: 'ク', romaji: 'ku' },
      { hiragana: 'け', katakana: 'ケ', romaji: 'ke' },
      { hiragana: 'こ', katakana: 'コ', romaji: 'ko' },
    ],
  },
  {
    label: 'さ行 (sa)',
    cells: [
      { hiragana: 'さ', katakana: 'サ', romaji: 'sa' },
      { hiragana: 'し', katakana: 'シ', romaji: 'shi' },
      { hiragana: 'す', katakana: 'ス', romaji: 'su' },
      { hiragana: 'せ', katakana: 'セ', romaji: 'se' },
      { hiragana: 'そ', katakana: 'ソ', romaji: 'so' },
    ],
  },
  {
    label: 'た行 (ta)',
    cells: [
      { hiragana: 'た', katakana: 'タ', romaji: 'ta' },
      { hiragana: 'ち', katakana: 'チ', romaji: 'chi' },
      { hiragana: 'つ', katakana: 'ツ', romaji: 'tsu' },
      { hiragana: 'て', katakana: 'テ', romaji: 'te' },
      { hiragana: 'と', katakana: 'ト', romaji: 'to' },
    ],
  },
  {
    label: 'な行 (na)',
    cells: [
      { hiragana: 'な', katakana: 'ナ', romaji: 'na' },
      { hiragana: 'に', katakana: 'ニ', romaji: 'ni' },
      { hiragana: 'ぬ', katakana: 'ヌ', romaji: 'nu' },
      { hiragana: 'ね', katakana: 'ネ', romaji: 'ne' },
      { hiragana: 'の', katakana: 'ノ', romaji: 'no' },
    ],
  },
  {
    label: 'は行 (ha)',
    cells: [
      { hiragana: 'は', katakana: 'ハ', romaji: 'ha' },
      { hiragana: 'ひ', katakana: 'ヒ', romaji: 'hi' },
      { hiragana: 'ふ', katakana: 'フ', romaji: 'fu' },
      { hiragana: 'へ', katakana: 'ヘ', romaji: 'he' },
      { hiragana: 'ほ', katakana: 'ホ', romaji: 'ho' },
    ],
  },
  {
    label: 'ま行 (ma)',
    cells: [
      { hiragana: 'ま', katakana: 'マ', romaji: 'ma' },
      { hiragana: 'み', katakana: 'ミ', romaji: 'mi' },
      { hiragana: 'む', katakana: 'ム', romaji: 'mu' },
      { hiragana: 'め', katakana: 'メ', romaji: 'me' },
      { hiragana: 'も', katakana: 'モ', romaji: 'mo' },
    ],
  },
  {
    label: 'や行 (ya)',
    cells: [
      { hiragana: 'や', katakana: 'ヤ', romaji: 'ya' },
      E,
      { hiragana: 'ゆ', katakana: 'ユ', romaji: 'yu' },
      E,
      { hiragana: 'よ', katakana: 'ヨ', romaji: 'yo' },
    ],
  },
  {
    label: 'ら行 (ra)',
    cells: [
      { hiragana: 'ら', katakana: 'ラ', romaji: 'ra' },
      { hiragana: 'り', katakana: 'リ', romaji: 'ri' },
      { hiragana: 'る', katakana: 'ル', romaji: 'ru' },
      { hiragana: 'れ', katakana: 'レ', romaji: 're' },
      { hiragana: 'ろ', katakana: 'ロ', romaji: 'ro' },
    ],
  },
  {
    label: 'わ行 (wa)',
    cells: [
      { hiragana: 'わ', katakana: 'ワ', romaji: 'wa' },
      E,
      E,
      E,
      { hiragana: 'を', katakana: 'ヲ', romaji: 'wo' },
    ],
  },
  {
    label: 'ん (n)',
    cells: [{ hiragana: 'ん', katakana: 'ン', romaji: 'n' }, E, E, E, E],
  },
];

export const dakutenRows: { label: string; cells: KanaEntry[] }[] = [
  {
    label: 'が行',
    cells: [
      { hiragana: 'が', katakana: 'ガ', romaji: 'ga' },
      { hiragana: 'ぎ', katakana: 'ギ', romaji: 'gi' },
      { hiragana: 'ぐ', katakana: 'グ', romaji: 'gu' },
      { hiragana: 'げ', katakana: 'ゲ', romaji: 'ge' },
      { hiragana: 'ご', katakana: 'ゴ', romaji: 'go' },
    ],
  },
  {
    label: 'ざ行',
    cells: [
      { hiragana: 'ざ', katakana: 'ザ', romaji: 'za' },
      { hiragana: 'じ', katakana: 'ジ', romaji: 'ji' },
      { hiragana: 'ず', katakana: 'ズ', romaji: 'zu' },
      { hiragana: 'ぜ', katakana: 'ゼ', romaji: 'ze' },
      { hiragana: 'ぞ', katakana: 'ゾ', romaji: 'zo' },
    ],
  },
  {
    label: 'だ行',
    cells: [
      { hiragana: 'だ', katakana: 'ダ', romaji: 'da' },
      { hiragana: 'ぢ', katakana: 'ヂ', romaji: 'ji' },
      { hiragana: 'づ', katakana: 'ヅ', romaji: 'zu' },
      { hiragana: 'で', katakana: 'デ', romaji: 'de' },
      { hiragana: 'ど', katakana: 'ド', romaji: 'do' },
    ],
  },
  {
    label: 'ば行',
    cells: [
      { hiragana: 'ば', katakana: 'バ', romaji: 'ba' },
      { hiragana: 'び', katakana: 'ビ', romaji: 'bi' },
      { hiragana: 'ぶ', katakana: 'ブ', romaji: 'bu' },
      { hiragana: 'べ', katakana: 'ベ', romaji: 'be' },
      { hiragana: 'ぼ', katakana: 'ボ', romaji: 'bo' },
    ],
  },
  {
    label: 'ぱ行',
    cells: [
      { hiragana: 'ぱ', katakana: 'パ', romaji: 'pa' },
      { hiragana: 'ぴ', katakana: 'ピ', romaji: 'pi' },
      { hiragana: 'ぷ', katakana: 'プ', romaji: 'pu' },
      { hiragana: 'ぺ', katakana: 'ペ', romaji: 'pe' },
      { hiragana: 'ぽ', katakana: 'ポ', romaji: 'po' },
    ],
  },
];

// Youon (contracted sounds) — display as 3-column rows
export const youonRows: { label: string; cells: KanaEntry[] }[] = [
  {
    label: 'き + ゃゅょ',
    cells: [
      { hiragana: 'きゃ', katakana: 'キャ', romaji: 'kya' },
      { hiragana: 'きゅ', katakana: 'キュ', romaji: 'kyu' },
      { hiragana: 'きょ', katakana: 'キョ', romaji: 'kyo' },
    ],
  },
  {
    label: 'し + ゃゅょ',
    cells: [
      { hiragana: 'しゃ', katakana: 'シャ', romaji: 'sha' },
      { hiragana: 'しゅ', katakana: 'シュ', romaji: 'shu' },
      { hiragana: 'しょ', katakana: 'ショ', romaji: 'sho' },
    ],
  },
  {
    label: 'ち + ゃゅょ',
    cells: [
      { hiragana: 'ちゃ', katakana: 'チャ', romaji: 'cha' },
      { hiragana: 'ちゅ', katakana: 'チュ', romaji: 'chu' },
      { hiragana: 'ちょ', katakana: 'チョ', romaji: 'cho' },
    ],
  },
  {
    label: 'に + ゃゅょ',
    cells: [
      { hiragana: 'にゃ', katakana: 'ニャ', romaji: 'nya' },
      { hiragana: 'にゅ', katakana: 'ニュ', romaji: 'nyu' },
      { hiragana: 'にょ', katakana: 'ニョ', romaji: 'nyo' },
    ],
  },
  {
    label: 'ひ + ゃゅょ',
    cells: [
      { hiragana: 'ひゃ', katakana: 'ヒャ', romaji: 'hya' },
      { hiragana: 'ひゅ', katakana: 'ヒュ', romaji: 'hyu' },
      { hiragana: 'ひょ', katakana: 'ヒョ', romaji: 'hyo' },
    ],
  },
  {
    label: 'み + ゃゅょ',
    cells: [
      { hiragana: 'みゃ', katakana: 'ミャ', romaji: 'mya' },
      { hiragana: 'みゅ', katakana: 'ミュ', romaji: 'myu' },
      { hiragana: 'みょ', katakana: 'ミョ', romaji: 'myo' },
    ],
  },
  {
    label: 'り + ゃゅょ',
    cells: [
      { hiragana: 'りゃ', katakana: 'リャ', romaji: 'rya' },
      { hiragana: 'りゅ', katakana: 'リュ', romaji: 'ryu' },
      { hiragana: 'りょ', katakana: 'リョ', romaji: 'ryo' },
    ],
  },
  {
    label: 'ぎ + ゃゅょ',
    cells: [
      { hiragana: 'ぎゃ', katakana: 'ギャ', romaji: 'gya' },
      { hiragana: 'ぎゅ', katakana: 'ギュ', romaji: 'gyu' },
      { hiragana: 'ぎょ', katakana: 'ギョ', romaji: 'gyo' },
    ],
  },
  {
    label: 'じ + ゃゅょ',
    cells: [
      { hiragana: 'じゃ', katakana: 'ジャ', romaji: 'ja' },
      { hiragana: 'じゅ', katakana: 'ジュ', romaji: 'ju' },
      { hiragana: 'じょ', katakana: 'ジョ', romaji: 'jo' },
    ],
  },
  {
    label: 'び + ゃゅょ',
    cells: [
      { hiragana: 'びゃ', katakana: 'ビャ', romaji: 'bya' },
      { hiragana: 'びゅ', katakana: 'ビュ', romaji: 'byu' },
      { hiragana: 'びょ', katakana: 'ビョ', romaji: 'byo' },
    ],
  },
  {
    label: 'ぴ + ゃゅょ',
    cells: [
      { hiragana: 'ぴゃ', katakana: 'ピャ', romaji: 'pya' },
      { hiragana: 'ぴゅ', katakana: 'ピュ', romaji: 'pyu' },
      { hiragana: 'ぴょ', katakana: 'ピョ', romaji: 'pyo' },
    ],
  },
];
