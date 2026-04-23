import { Link } from 'react-router-dom';
import { getGrammarStudyContent } from '../data/studyContent';
import {
  ALL_LEVELS,
  JLPT_LEVEL_DESCRIPTIONS,
  PART_OF_SPEECH_LABELS,
  getVocabulary,
  type JLPTLevel,
  type PartOfSpeech,
} from '../data/vocabulary';

const LEVEL_GOALS: Record<JLPTLevel, { kanji: string; skills: string[] }> = {
  N5: {
    kanji: '約 100 字',
    skills: [
      '五十音（平仮名・片仮名）の読み書き',
      '挨拶と基本の自己紹介',
      'です・ます形と助詞「は・が・を・に」',
      '数字・時間・曜日',
    ],
  },
  N4: {
    kanji: '約 300 字',
    skills: [
      '日常会話・道案内ができる',
      '動詞の活用（て形・た形・ない形）',
      '形容詞・副詞の基本',
      '身近な作文（旅行・家族・趣味）',
    ],
  },
  N3: {
    kanji: '約 650 字',
    skills: [
      '職場や学校で一般的なトピックを理解',
      '受身・使役・可能形',
      '新聞・ニュースの見出しを把握',
      '複文・条件文を正しく使う',
    ],
  },
  N2: {
    kanji: '約 1000 字',
    skills: [
      '自然なスピードのニュースが理解できる',
      'ビジネス文書や論説を読む',
      '幅広い抽象語彙・四字熟語',
      'プレゼン・議論ができる',
    ],
  },
  N1: {
    kanji: '約 2000 字以上',
    skills: [
      '小説・社説・論文を深く理解',
      '微妙なニュアンス・敬語の使い分け',
      '慣用句・ことわざ・古風な表現',
      'ネイティブに近い表現力',
    ],
  },
};

export default function Levels() {
  const vocabulary = getVocabulary();
  const grammarEntries = getGrammarStudyContent();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="jp-serif text-3xl sm:text-4xl font-black text-slate-900">
        JLPT ロードマップ · N5 → N1
      </h1>
      <p className="mt-2 text-slate-600 max-w-3xl">
        The Japanese Language Proficiency Test (日本語能力試験) has five levels,
        from N5 (beginner) to N1 (advanced). Each level below lists learning
        goals, kanji count, and sample vocabulary from the bank.
      </p>

      <div className="mt-8 space-y-6">
        {ALL_LEVELS.map((lvl) => {
          const info = JLPT_LEVEL_DESCRIPTIONS[lvl];
          const goals = LEVEL_GOALS[lvl];
          const words = vocabulary.filter((v) => v.level === lvl);
          const grammarTopics = grammarEntries.filter((entry) => entry.level === lvl);
          const posBreakdown = words.reduce<Record<PartOfSpeech, number>>(
            (acc, v) => {
              acc[v.pos] = (acc[v.pos] ?? 0) + 1;
              return acc;
            },
            {} as Record<PartOfSpeech, number>
          );

          return (
            <div
              key={lvl}
              id={`level-${lvl}`}
              className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white/80 shadow-sm"
            >
              <div
                className={`absolute inset-y-0 left-0 w-2 bg-gradient-to-b ${info.color}`}
              />
              <div className="p-6 sm:p-8 pl-8 sm:pl-10">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div>
                    <div className="text-xs uppercase tracking-widest text-slate-500">
                      JLPT · Level
                    </div>
                    <div className="flex items-baseline gap-3">
                      <span
                        className={`jp-serif text-4xl font-black bg-gradient-to-br ${info.color} bg-clip-text text-transparent`}
                      >
                        {lvl}
                      </span>
                      <span className="jp-serif text-xl text-slate-700">
                        {info.title.split('·')[1]?.trim()}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {info.subtitle}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/vocab?level=${lvl}`}
                      className="rounded-lg bg-sakura-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-sakura-600"
                    >
                      {lvl} の語彙を見る
                    </Link>
                    <Link
                      to={`/grammar?level=${lvl}`}
                      className="rounded-lg bg-sky-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-sky-600"
                    >
                      {lvl} の文法を見る
                    </Link>
                  </div>
                </div>

                <div className="mt-6 grid gap-6 xl:grid-cols-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-2">
                      学習目標 · Skills
                    </h3>
                    <ul className="space-y-1 text-sm text-slate-600 list-disc pl-5">
                      {goals.skills.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-2">
                      漢字 · Kanji
                    </h3>
                    <div className="text-3xl jp-serif font-bold text-slate-900">
                      {goals.kanji}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Recommended cumulative kanji knowledge.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-2">
                      品詞分布 · Word Mix ({words.length} words)
                    </h3>
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(posBreakdown)
                        .sort((a, b) => b[1] - a[1])
                        .map(([p, n]) => (
                          <span
                            key={p}
                            className="pill bg-slate-100 text-slate-700 ring-slate-200"
                          >
                            {PART_OF_SPEECH_LABELS[p as PartOfSpeech]} · {n}
                          </span>
                        ))}
                    </div>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-2">
                      文法ノート · Grammar ({grammarTopics.length} topics)
                    </h3>
                    {grammarTopics.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        No imported grammar topics tagged for this level yet.
                      </p>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {grammarTopics.slice(0, 4).map((topic) => (
                            <Link
                              key={topic.id}
                              to={`/grammar?level=${lvl}&topic=${topic.slug}#grammar-${topic.slug || topic.id}`}
                              className="pill bg-sky-50 text-sky-700 ring-sky-200 hover:bg-sky-100"
                            >
                              {topic.title}
                            </Link>
                          ))}
                        </div>
                        {grammarTopics.length > 4 && (
                          <p className="mt-2 text-xs text-slate-500">
                            + {grammarTopics.length - 4} more topics on the grammar page
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
