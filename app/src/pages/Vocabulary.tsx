import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ALL_CATEGORIES,
  ALL_LEVELS,
  ALL_POS,
  CATEGORY_LABELS,
  JLPT_LEVEL_DESCRIPTIONS,
  PART_OF_SPEECH_LABELS,
  type Category,
  getVocabulary,
  type JLPTLevel,
  type PartOfSpeech,
} from '../data/vocabulary';
import { toKatakana } from '../lib/kana';
import SpeakButton from '../components/SpeakButton';

const POS_COLOR: Record<PartOfSpeech, string> = {
  noun: 'bg-sky-100 text-sky-700 ring-sky-200',
  verb: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  'i-adjective': 'bg-amber-100 text-amber-800 ring-amber-200',
  'na-adjective': 'bg-orange-100 text-orange-800 ring-orange-200',
  adverb: 'bg-violet-100 text-violet-700 ring-violet-200',
  pronoun: 'bg-indigo-100 text-indigo-700 ring-indigo-200',
  particle: 'bg-slate-100 text-slate-700 ring-slate-200',
  conjunction: 'bg-cyan-100 text-cyan-700 ring-cyan-200',
  interjection: 'bg-pink-100 text-pink-700 ring-pink-200',
  position: 'bg-teal-100 text-teal-700 ring-teal-200',
  proverb: 'bg-rose-100 text-rose-700 ring-rose-200',
  expression: 'bg-fuchsia-100 text-fuchsia-700 ring-fuchsia-200',
};

const LEVEL_COLOR: Record<JLPTLevel, string> = {
  N5: 'bg-emerald-500 text-white',
  N4: 'bg-sky-500 text-white',
  N3: 'bg-violet-500 text-white',
  N2: 'bg-amber-500 text-white',
  N1: 'bg-rose-500 text-white',
};

export default function Vocabulary() {
  const [searchParams, setSearchParams] = useSearchParams();
  const vocabulary = getVocabulary();

  const [query, setQuery] = useState(searchParams.get('query') ?? '');
  const [levels, setLevels] = useState<Set<JLPTLevel>>(() => {
    const lvl = searchParams.get('level') as JLPTLevel | null;
    return new Set(lvl ? [lvl] : []);
  });
  const [posSet, setPosSet] = useState<Set<PartOfSpeech>>(new Set());
  const [categories, setCategories] = useState<Set<Category>>(new Set());

  useEffect(() => {
    const params: Record<string, string> = {};
    if (levels.size === 1) params.level = Array.from(levels)[0];
    if (query.trim()) params.query = query.trim();
    setSearchParams(params, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levels, query]);

  const toggle = <T,>(set: Set<T>, value: T, setter: (s: Set<T>) => void) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setter(next);
  };

  const filtered = useMemo(() => {
    return vocabulary.filter((v) => {
      if (levels.size && !levels.has(v.level)) return false;
      if (posSet.size && !posSet.has(v.pos)) return false;
      if (categories.size && !categories.has(v.category)) return false;
      if (query) {
        const q = query.toLowerCase();
        return (
          v.kanji.includes(query) ||
          v.hiragana.includes(query) ||
          v.romaji.toLowerCase().includes(q) ||
          v.meaningEn.toLowerCase().includes(q) ||
          v.meaningZh.includes(query)
        );
      }
      return true;
    });
  }, [query, levels, posSet, categories]);

  const counts = {
    byLevel: Object.fromEntries(
      ALL_LEVELS.map((l) => [l, vocabulary.filter((v) => v.level === l).length])
    ) as Record<JLPTLevel, number>,
    byPos: Object.fromEntries(
      ALL_POS.map((p) => [p, vocabulary.filter((v) => v.pos === p).length])
    ) as Record<PartOfSpeech, number>,
  };

  const resetAll = () => {
    setQuery('');
    setLevels(new Set());
    setPosSet(new Set());
    setCategories(new Set());
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="jp-serif text-3xl sm:text-4xl font-black text-slate-900">
            語彙バンク · Vocabulary Bank
          </h1>
          <p className="mt-1 text-slate-600 max-w-3xl">
            Browse a curated vocabulary bank filterable by JLPT level, category,
            and part of speech — from nouns and verbs to adjectives, adverbs,
            position words, proverbs, and more.
          </p>
        </div>
        <button
          onClick={resetAll}
          className="self-start rounded-lg bg-white px-3 py-1.5 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
        >
          フィルタをリセット
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-[18rem_1fr] gap-6">
        {/* Sidebar filters */}
        <aside className="space-y-6">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="検索 / Search…"
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm
                       focus:outline-none focus:ring-2 focus:ring-sakura-400"
          />

          <FilterSection title="JLPT レベル">
            <div className="flex flex-wrap gap-1.5">
              {ALL_LEVELS.map((lvl) => {
                const active = levels.has(lvl);
                return (
                  <button
                    key={lvl}
                    onClick={() => toggle(levels, lvl, setLevels)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold ring-1 transition ${
                      active
                        ? `${LEVEL_COLOR[lvl]} ring-transparent`
                        : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {lvl}
                    <span className="ml-1 opacity-70">({counts.byLevel[lvl]})</span>
                  </button>
                );
              })}
            </div>
          </FilterSection>

          <FilterSection title="品詞 · Part of Speech">
            <div className="flex flex-wrap gap-1.5">
              {ALL_POS.map((p) => {
                const active = posSet.has(p);
                return (
                  <button
                    key={p}
                    onClick={() => toggle(posSet, p, setPosSet)}
                    className={`pill ring-1 transition ${
                      active
                        ? POS_COLOR[p]
                        : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {PART_OF_SPEECH_LABELS[p]}
                    <span className="opacity-60">({counts.byPos[p]})</span>
                  </button>
                );
              })}
            </div>
          </FilterSection>

          <FilterSection title="カテゴリ · Category">
            <div className="flex flex-wrap gap-1.5">
              {ALL_CATEGORIES.map((c) => {
                const active = categories.has(c);
                return (
                  <button
                    key={c}
                    onClick={() => toggle(categories, c, setCategories)}
                    className={`pill ring-1 transition ${
                      active
                        ? 'bg-sakura-500 text-white ring-sakura-500'
                        : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {CATEGORY_LABELS[c]}
                  </button>
                );
              })}
            </div>
          </FilterSection>
        </aside>

        {/* Cards */}
        <section>
          <div className="mb-3 text-sm text-slate-500">
            {filtered.length} / {vocabulary.length} entries
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((v) => {
              const kata = v.katakana ?? toKatakana(v.hiragana);
              return (
                <article
                  key={v.id}
                  className="group rounded-2xl border border-slate-200 bg-white/80 p-5 backdrop-blur
                             hover:border-sakura-300 hover:shadow-lg transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`pill ${LEVEL_COLOR[v.level]} ring-transparent`}
                        >
                          {v.level}
                        </span>
                        <span className={`pill ring-1 ${POS_COLOR[v.pos]}`}>
                          {PART_OF_SPEECH_LABELS[v.pos]}
                        </span>
                        <span className="pill bg-slate-100 text-slate-600 ring-slate-200">
                          {CATEGORY_LABELS[v.category]}
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="jp-serif text-3xl font-black text-slate-900">
                          {v.kanji || v.hiragana}
                        </div>
                        <div className="mt-1 flex items-baseline gap-3 text-sm">
                          <span className="jp-serif text-sakura-700">
                            {v.hiragana}
                          </span>
                          <span className="jp-serif text-sky-700">{kata}</span>
                          <span className="italic text-slate-500">
                            {v.romaji}
                          </span>
                        </div>
                      </div>
                    </div>
                    <SpeakButton
                      text={v.example?.reading || v.kanji || v.hiragana}
                    />
                  </div>

                  <div className="mt-4 text-sm text-slate-800">
                    {v.meaningEn}
                  </div>
                  <div className="text-xs text-slate-500">{v.meaningZh}</div>

                  {v.example && (
                    <div className="mt-4 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="jp-serif text-sm text-slate-900">
                            {v.example.jp}
                          </div>
                          <div className="jp-serif text-xs text-slate-500 mt-0.5">
                            {v.example.reading}
                          </div>
                        </div>
                        <SpeakButton text={v.example.reading} size="sm" />
                      </div>
                      <div className="mt-2 text-xs text-slate-600">
                        {v.example.en}
                      </div>
                      <div className="text-xs text-slate-500">
                        {v.example.zh}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {filtered.length === 0 && (
            <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white/50 p-10 text-center text-slate-500">
              条件に一致する語彙が見つかりません。
              <br />
              No vocabulary matches the current filters.
            </div>
          )}

          {/* Level progress summary */}
          <div className="mt-10 grid gap-3 sm:grid-cols-5">
            {ALL_LEVELS.map((lvl) => {
              const info = JLPT_LEVEL_DESCRIPTIONS[lvl];
              return (
                <div
                  key={lvl}
                  className={`rounded-xl bg-gradient-to-br ${info.color} text-white p-4`}
                >
                  <div className="text-[11px] uppercase tracking-widest opacity-80">
                    Level
                  </div>
                  <div className="jp-serif text-2xl font-black">{lvl}</div>
                  <div className="mt-1 text-xs opacity-90">
                    {counts.byLevel[lvl]} words
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function FilterSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/70 p-4">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
        {title}
      </div>
      {children}
    </div>
  );
}
