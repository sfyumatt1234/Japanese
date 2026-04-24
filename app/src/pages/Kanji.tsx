import { useMemo, useState } from 'react';
import {
  ALL_LEVELS,
  type JLPTLevel,
  getVocabulary,
} from '../data/vocabulary';
import { hasKanji, toKatakana } from '../lib/kana';
import SpeakButton from '../components/SpeakButton';

export default function Kanji() {
  const [level, setLevel] = useState<JLPTLevel | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const vocabulary = getVocabulary();

  const items = useMemo(() => {
    return vocabulary.filter((v) => {
      if (!hasKanji(v.kanji)) return false;
      if (level !== 'ALL' && v.level !== level) return false;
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
  }, [level, query]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="jp-serif text-3xl sm:text-4xl font-black text-slate-900">
        漢字 ⇄ 五十音 対照
      </h1>
      <p className="mt-1 text-slate-600 max-w-3xl">
        Each row shows a kanji alongside its hiragana (平仮名) and katakana
        (片仮名) readings — so you can cross-reference how the same sound is
        written in all three systems. Click the audio button to hear the
        Japanese pronunciation.
      </p>

      {/* Filters */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
        <input
          type="text"
          placeholder="検索 / Search kanji, reading, meaning…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm
                     focus:outline-none focus:ring-2 focus:ring-sakura-400"
        />
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', ...ALL_LEVELS] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setLevel(lvl)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ring-1 transition ${
                level === lvl
                  ? 'bg-sakura-500 text-white ring-sakura-500'
                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white/70">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs tracking-wider">
            <tr>
              <th className="text-left px-4 py-3">漢字 · Kanji</th>
              <th className="text-left px-4 py-3">平仮名</th>
              <th className="text-left px-4 py-3">片仮名</th>
              <th className="text-left px-4 py-3">Rōmaji</th>
              <th className="text-left px-4 py-3">意味 · Meaning</th>
              <th className="text-center px-4 py-3">Level</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((v) => {
              const kata = v.katakana ?? toKatakana(v.hiragana);
              return (
                <tr key={v.id} className="hover:bg-sakura-50/50 transition">
                  <td className="px-4 py-3">
                    <div className="jp-serif text-2xl font-bold text-slate-900">
                      {v.kanji}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="jp-serif text-lg text-sakura-700">
                      {v.hiragana}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="jp-serif text-lg text-sky-700">
                      {kata}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600 italic">
                    {v.romaji}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <div>{v.meaningEn}</div>
                    <div className="text-xs text-slate-500">{v.meaningZh}</div>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="pill bg-slate-100 text-slate-700 ring-slate-200">
                      {v.level}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <SpeakButton text={v.kanji || v.hiragana} size="sm" />
                  </td>
                </tr>
              );
            })}
            {items.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-10 text-center text-slate-500"
                >
                  No kanji entries match your filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Showing {items.length} kanji entries. Note: every kana on this page can
        also be found on the{' '}
        <span className="jp-serif">五十音</span> chart.
      </p>
    </div>
  );
}
