import { Link } from 'react-router-dom';
import {
  ALL_LEVELS,
  JLPT_LEVEL_DESCRIPTIONS,
  getVocabulary,
} from '../data/vocabulary';
import SpeakButton from '../components/SpeakButton';

export default function Home() {
  const vocabulary = getVocabulary();
  const totalWords = vocabulary.length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sakura-500 via-rose-500 to-amber-400 text-white shadow-xl">
        <div className="absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-20 -left-10 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="relative px-8 py-14 sm:px-14 sm:py-20">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-emerald-300" />
            N5 → N1 · 五十音 · 漢字 · 語彙
          </div>
          <h1 className="jp-serif mt-5 text-4xl sm:text-6xl font-black tracking-tight drop-shadow-sm">
            日本語を、<br className="sm:hidden" />
            <span className="text-amber-100">一歩ずつ。</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base sm:text-lg text-white/90">
            A structured Japanese learning hub with JLPT N1–N5 pathways, the full
            50音 chart with demo audio, 漢字 ⇄ 仮名 comparison, and a tagged
            vocabulary bank searchable by category and part of speech.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/gojuon"
              className="inline-flex items-center rounded-xl bg-white px-5 py-3 font-semibold text-sakura-700 shadow hover:bg-sakura-50 transition"
            >
              五十音から始める
            </Link>
            <Link
              to="/vocab"
              className="inline-flex items-center rounded-xl bg-black/20 px-5 py-3 font-semibold text-white ring-1 ring-white/30 backdrop-blur hover:bg-black/30 transition"
            >
              語彙バンクを見る
            </Link>
            <Link
              to="/word-sheet"
              className="inline-flex items-center rounded-xl bg-white/15 px-5 py-3 font-semibold text-white ring-1 ring-white/30 backdrop-blur hover:bg-white/25 transition"
            >
              表格輸入單詞
            </Link>
            <SpeakButton
              text="こんにちは、日本語の世界へようこそ。"
              label="サンプル音声"
              className="!bg-white !text-sakura-700 hover:!bg-sakura-50"
            />
          </div>
        </div>
      </section>

      {/* Feature highlights */}
      <section className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: '五十音マスター',
            desc: 'Full Hiragana / Katakana chart incl. dakuten, handakuten & yōon with click-to-hear demo voices.',
            to: '/gojuon',
          },
          {
            title: '漢字対照',
            desc: 'Side-by-side kanji with hiragana & katakana readings, meanings and stroke-aware display.',
            to: '/kanji',
          },
          {
            title: '語彙バンク',
            desc: 'Filter by JLPT level, category, and 10+ parts of speech — nouns, verbs, adjectives, adverbs, position words, proverbs.',
            to: '/vocab',
          },
          {
            title: '詞庫 QA',
            desc: 'Audit imported vocabulary for duplicate surfaces, overlap with curated entries, and suspicious OCR or gloss patterns.',
            to: '/vocab-qa',
          },
          {
            title: '單詞工作表',
            desc: 'Add words in a spreadsheet-style editor with mobile cards, live validation, and one-click save to browser storage.',
            to: '/word-sheet',
          },
          {
            title: '文法ノート',
            desc: 'Review imported grammar notes, theory summaries, and related terms from your own study materials.',
            to: '/grammar',
          },
          {
            title: 'JLPT N1–N5',
            desc: 'Structured roadmap from absolute beginner (N5) to advanced mastery (N1).',
            to: '/levels',
          },
        ].map((f) => (
          <Link
            key={f.title}
            to={f.to}
            className="group rounded-2xl border border-slate-200 bg-white/70 p-5 backdrop-blur hover:border-sakura-300 hover:shadow-lg transition"
          >
            <div className="jp-serif text-lg font-bold text-slate-900 group-hover:text-sakura-700 transition">
              {f.title}
            </div>
            <p className="mt-2 text-sm text-slate-600">{f.desc}</p>
            <div className="mt-4 text-xs font-semibold text-sakura-600 group-hover:translate-x-1 transition">
              開く →
            </div>
          </Link>
        ))}
      </section>

      {/* Level pathway */}
      <section className="mt-14">
        <div className="flex items-end justify-between mb-4">
          <div>
            <h2 className="jp-serif text-2xl font-bold text-slate-900">
              JLPT ロードマップ
            </h2>
            <p className="text-sm text-slate-600">
              {totalWords} words curated across five proficiency levels.
            </p>
          </div>
          <Link
            to="/levels"
            className="text-sm font-medium text-sakura-600 hover:text-sakura-700"
          >
            全レベルを見る →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {ALL_LEVELS.map((lvl) => {
            const info = JLPT_LEVEL_DESCRIPTIONS[lvl];
            const count = vocabulary.filter((v) => v.level === lvl).length;
            return (
              <Link
                key={lvl}
                to={`/vocab?level=${lvl}`}
                className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${info.color}
                  p-5 text-white shadow hover:shadow-lg hover:-translate-y-0.5 transition`}
              >
                <div className="text-xs uppercase tracking-widest opacity-80">
                  Level
                </div>
                <div className="jp-serif text-3xl font-black mt-1">{lvl}</div>
                <div className="mt-2 text-sm/snug opacity-95">
                  {info.subtitle}
                </div>
                <div className="mt-4 inline-flex items-center rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium backdrop-blur">
                  {count} words in bank
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
