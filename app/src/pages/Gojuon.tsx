import { useState } from 'react';
import {
  dakutenRows,
  gojuonRows,
  youonRows,
  type KanaEntry,
} from '../data/gojuon';
import { getKanaStudyContent } from '../data/studyContent';
import SpeakButton from '../components/SpeakButton';
import { speakJapanese } from '../lib/tts';

type KanaMode = 'hiragana' | 'katakana' | 'both';

const MODE_LABEL: Record<KanaMode, string> = {
  hiragana: '平仮名',
  katakana: '片仮名',
  both: '両方',
};

function KanaCell({ entry, mode }: { entry: KanaEntry; mode: KanaMode }) {
  const empty = !entry.hiragana;
  const play = () => {
    if (!empty) speakJapanese(entry.hiragana, { rate: 0.85 });
  };
  return (
    <button
      onClick={play}
      disabled={empty}
      data-empty={empty}
      className="kana-cell h-24 sm:h-28 p-2 group"
    >
      {!empty && (
        <>
          {mode === 'both' ? (
            <div className="flex items-baseline gap-2">
              <span className="jp-serif text-2xl sm:text-3xl text-slate-900">
                {entry.hiragana}
              </span>
              <span className="jp-serif text-xl sm:text-2xl text-slate-500">
                {entry.katakana}
              </span>
            </div>
          ) : (
            <span className="jp-serif text-3xl sm:text-4xl text-slate-900">
              {mode === 'hiragana' ? entry.hiragana : entry.katakana}
            </span>
          )}
          <div className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-500">
            {entry.romaji}
          </div>
          <span className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-sakura-500 text-white text-[10px]">
              ▶
            </span>
          </span>
        </>
      )}
    </button>
  );
}

function KanaGrid({
  rows,
  mode,
  columns,
}: {
  rows: { label: string; cells: KanaEntry[] }[];
  mode: KanaMode;
  columns: number;
}) {
  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div
          key={row.label}
          className="grid items-center gap-2"
          style={{ gridTemplateColumns: `6rem repeat(${columns}, minmax(0,1fr))` }}
        >
          <div className="jp-serif text-sm text-slate-500 pl-2">{row.label}</div>
          {row.cells.map((cell, idx) => (
            <KanaCell key={`${row.label}-${idx}`} entry={cell} mode={mode} />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Gojuon() {
  const [mode, setMode] = useState<KanaMode>('both');
  const [tab, setTab] = useState<'seion' | 'dakuten' | 'youon' | 'imported'>(
    'seion'
  );
  const importedKana = getKanaStudyContent();
  const importedGroups = importedKana.reduce<
    Array<{ group: string; entries: typeof importedKana }>
  >((acc, entry) => {
    const existing = acc.find((group) => group.group === entry.group);
    if (existing) existing.entries.push(entry);
    else acc.push({ group: entry.group, entries: [entry] });
    return acc;
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="jp-serif text-3xl sm:text-4xl font-black text-slate-900">
            五十音図
          </h1>
          <p className="mt-1 text-slate-600">
            Tap any kana to hear a Japanese demo pronunciation. Toggle between
            hiragana (平仮名) and katakana (片仮名) to drill recognition.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['hiragana', 'katakana', 'both'] as KanaMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ring-1 ${
                mode === m
                  ? 'bg-sakura-500 text-white ring-sakura-500'
                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {MODE_LABEL[m]}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 mb-6">
        {[
          { id: 'seion', label: '清音 (Seion)' },
          { id: 'dakuten', label: '濁音・半濁音 (Dakuten)' },
          { id: 'youon', label: '拗音 (Yōon)' },
          { id: 'imported', label: '匯入資料 (Imported)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition ${
              tab === t.id
                ? 'border-sakura-500 text-sakura-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white/70 border border-slate-200 p-4 sm:p-6 shadow-sm">
        {tab === 'seion' && (
          <KanaGrid rows={gojuonRows} mode={mode} columns={5} />
        )}
        {tab === 'dakuten' && (
          <KanaGrid rows={dakutenRows} mode={mode} columns={5} />
        )}
        {tab === 'youon' && (
          <KanaGrid rows={youonRows} mode={mode} columns={3} />
        )}
        {tab === 'imported' && (
          <div className="space-y-6">
            {importedGroups.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-8 text-center text-slate-500">
                No imported kana yet. Use the import workspace to upload kana
                files and they will appear here.
              </div>
            ) : (
              importedGroups.map((group) => (
                <section key={group.group}>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h2 className="jp-serif text-xl font-bold text-slate-900">
                      {group.group}
                    </h2>
                    <div className="text-xs text-slate-500">
                      {group.entries.length} entries
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {group.entries.map((entry) => (
                      <button
                        key={entry.id}
                        onClick={() => speakJapanese(entry.hiragana, { rate: 0.85 })}
                        className="kana-cell h-auto min-h-24 items-start p-4 text-left"
                      >
                        <div className="flex w-full items-start justify-between gap-3">
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="jp-serif text-2xl text-slate-900">
                                {mode === 'katakana' ? entry.katakana : entry.hiragana}
                              </span>
                              {mode === 'both' && (
                                <span className="jp-serif text-xl text-slate-500">
                                  {entry.katakana}
                                </span>
                              )}
                            </div>
                            <div className="mt-1 text-xs uppercase tracking-wider text-slate-500">
                              {entry.romaji}
                            </div>
                          </div>
                          <span className="pill bg-slate-100 text-slate-700 ring-slate-200">
                            {entry.rowLabel ?? 'custom'}
                          </span>
                        </div>
                        {entry.notes && (
                          <div className="mt-3 text-xs text-slate-500">{entry.notes}</div>
                        )}
                      </button>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        )}
      </div>

      {/* Demo bar */}
      <section className="mt-8 rounded-2xl bg-gradient-to-r from-sakura-100 to-sky-100 p-6">
        <h2 className="jp-serif text-xl font-bold text-slate-900">
          デモ音声 · Sample Phrases
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          Listen to Japanese demo pronunciations for full phrases. Powered by
          the browser's built-in ja-JP voice.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            { jp: 'おはようございます。', en: 'Good morning.' },
            { jp: 'はじめまして、よろしくお願いします。', en: 'Nice to meet you.' },
            { jp: 'このりんごはとてもおいしいです。', en: 'This apple is very delicious.' },
            { jp: '駅はどこですか。', en: 'Where is the station?' },
          ].map((s) => (
            <div
              key={s.jp}
              className="flex items-center justify-between gap-3 rounded-xl bg-white/80 border border-white px-4 py-3 shadow-sm"
            >
              <div>
                <div className="jp-serif text-base text-slate-900">{s.jp}</div>
                <div className="text-xs text-slate-500 mt-0.5">{s.en}</div>
              </div>
              <SpeakButton text={s.jp} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
