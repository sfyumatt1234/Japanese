import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  CATEGORY_LABELS,
  PART_OF_SPEECH_LABELS,
  curatedVocabulary,
  type Category,
  type PartOfSpeech,
  type VocabEntry,
} from '../data/vocabulary';
import { importedVocabulary } from '../data/imported/vocabulary';
import { loadImportedVocabulary } from '../lib/import/storage';

type Severity = 'high' | 'medium' | 'low';

interface IssueItem {
  id: string;
  label: string;
  detail: string;
  entries: VocabEntry[];
}

interface IssueGroup {
  id: string;
  title: string;
  severity: Severity;
  description: string;
  items: IssueItem[];
}

const SEVERITY_STYLES: Record<Severity, string> = {
  high: 'bg-rose-100 text-rose-700 ring-rose-200',
  medium: 'bg-amber-100 text-amber-800 ring-amber-200',
  low: 'bg-sky-100 text-sky-700 ring-sky-200',
};

const severityLabels: Record<Severity, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const I_ADJECTIVE_ALLOWLIST = new Set(['きれい']);

function normalizeText(value: string | undefined) {
  return (value ?? '').trim();
}

function getSurface(entry: VocabEntry) {
  return normalizeText(entry.kanji) || normalizeText(entry.hiragana);
}

function getSurfaceKey(entry: VocabEntry) {
  return `${getSurface(entry)}|${normalizeText(entry.hiragana)}`;
}

function getEntryLabel(entry: VocabEntry) {
  return `${getSurface(entry)} · ${entry.hiragana}`;
}

function getSearchTerm(entry: VocabEntry) {
  return entry.kanji || entry.hiragana;
}

function isLikelyVerbForm(reading: string) {
  return /(ます|る|う|く|ぐ|す|つ|ぬ|ぶ|む|ている|でいる)$/.test(reading);
}

function getGlossCount(meaningEn: string) {
  return meaningEn
    .split('/')
    .map((part) => part.trim())
    .filter(Boolean).length;
}

function groupBy<T>(items: T[], getKey: (item: T) => string) {
  const groups = new Map<string, T[]>();

  for (const item of items) {
    const key = getKey(item);
    const existing = groups.get(key);
    if (existing) existing.push(item);
    else groups.set(key, [item]);
  }

  return groups;
}

function buildIssueGroups(
  importedEntries: VocabEntry[],
  curatedEntries: VocabEntry[]
): IssueGroup[] {
  const bySurface = groupBy(importedEntries, getSurfaceKey);
  const curatedBySurface = groupBy(curatedEntries, getSurfaceKey);

  const exactDuplicates = [...groupBy(importedEntries, (entry) => {
    return [
      getSurfaceKey(entry),
      normalizeText(entry.meaningEn).toLowerCase(),
      entry.pos,
      entry.level,
    ].join('|');
  }).entries()]
    .filter(([, entries]) => entries.length > 1)
    .map(([key, entries]) => ({
      id: `duplicate-${key}`,
      label: getEntryLabel(entries[0]),
      detail: `${entries.length} imported rows share the same surface, gloss, part of speech, and level.`,
      entries,
    }))
    .sort((a, b) => b.entries.length - a.entries.length);

  const conflictingSurfaces = [...bySurface.entries()]
    .filter(([, entries]) => {
      if (entries.length < 2) return false;
      const variants = new Set(
        entries.map((entry) => `${entry.pos}|${normalizeText(entry.meaningEn).toLowerCase()}`)
      );
      return variants.size > 1;
    })
    .map(([key, entries]) => {
      const variantCount = new Set(
        entries.map((entry) => `${entry.pos}|${normalizeText(entry.meaningEn).toLowerCase()}`)
      ).size;
      return {
        id: `conflict-${key}`,
        label: getEntryLabel(entries[0]),
        detail: `${variantCount} variants share the same surface but differ in gloss or part of speech.`,
        entries,
      };
    })
    .sort((a, b) => b.entries.length - a.entries.length);

  const curatedOverlaps = [...bySurface.entries()]
    .filter(([key]) => curatedBySurface.has(key))
    .map(([key, entries]) => {
      const curatedMatches = curatedBySurface.get(key) ?? [];
      return {
        id: `curated-overlap-${key}`,
        label: getEntryLabel(entries[0]),
        detail: `Also exists in the curated bank (${curatedMatches.length} curated match${curatedMatches.length > 1 ? 'es' : ''}).`,
        entries: [...entries, ...curatedMatches],
      };
    })
    .sort((a, b) => b.entries.length - a.entries.length);

  const ambiguousGlosses = importedEntries
    .filter((entry) => getGlossCount(entry.meaningEn) >= 3)
    .map((entry) => ({
      id: `gloss-${entry.id}`,
      label: getEntryLabel(entry),
      detail: `English gloss has ${getGlossCount(entry.meaningEn)} chunks and may still be too broad for study use.`,
      entries: [entry],
    }))
    .sort(
      (a, b) =>
        getGlossCount(b.entries[0].meaningEn) - getGlossCount(a.entries[0].meaningEn)
    );

  const suspiciousForms = importedEntries
    .flatMap((entry) => {
      const reasons: string[] = [];
      const combinedText = `${entry.kanji} ${entry.hiragana} ${entry.meaningEn}`;

      if (/[【】…]/.test(combinedText)) {
        reasons.push('contains annotation-like punctuation');
      }

      if (entry.pos === 'verb' && !isLikelyVerbForm(entry.hiragana)) {
        reasons.push('verb reading does not look like a standard dictionary/polite form');
      }

      if (
        entry.pos === 'i-adjective' &&
        !entry.hiragana.endsWith('い') &&
        !I_ADJECTIVE_ALLOWLIST.has(entry.hiragana)
      ) {
        reasons.push('i-adjective reading does not end in い');
      }

      return reasons.map((reason, index) => ({
        id: `suspicious-${entry.id}-${index}`,
        label: getEntryLabel(entry),
        detail: reason,
        entries: [entry],
      }));
    })
    .sort((a, b) => a.label.localeCompare(b.label));

  return [
    {
      id: 'exact-duplicates',
      title: 'Exact Duplicate Rows',
      severity: 'high',
      description: 'Same imported surface, same gloss, same part of speech, same level.',
      items: exactDuplicates,
    },
    {
      id: 'conflicting-surfaces',
      title: 'Conflicting Surface Entries',
      severity: 'high',
      description: 'Same written form appears more than once but with different glosses or parts of speech.',
      items: conflictingSurfaces,
    },
    {
      id: 'curated-overlaps',
      title: 'Overlap With Curated Bank',
      severity: 'medium',
      description: 'Imported entries that already exist in the built-in vocabulary bank.',
      items: curatedOverlaps,
    },
    {
      id: 'ambiguous-glosses',
      title: 'Glosses Worth Tightening',
      severity: 'medium',
      description: 'English meanings with many slash-separated glosses that may still be too broad.',
      items: ambiguousGlosses,
    },
    {
      id: 'suspicious-forms',
      title: 'Suspicious Form Checks',
      severity: 'low',
      description: 'Shape-based heuristics for OCR residue, stray notes, or mismatched inflection patterns.',
      items: suspiciousForms,
    },
  ];
}

export default function VocabularyQA() {
  const browserImported = useMemo(() => loadImportedVocabulary(), []);

  const {
    combinedImported,
    issueGroups,
    issueEntryCount,
    posCounts,
    categoryCounts,
  } = useMemo(() => {
    const combined = [...importedVocabulary, ...browserImported];
    const groups = buildIssueGroups(combined, curatedVocabulary);
    const issueEntryIds = new Set(
      groups.flatMap((group) => group.items.flatMap((item) => item.entries.map((entry) => entry.id)))
    );

    const posCountMap = combined.reduce<Record<PartOfSpeech, number>>((acc, entry) => {
      acc[entry.pos] = (acc[entry.pos] ?? 0) + 1;
      return acc;
    }, {} as Record<PartOfSpeech, number>);

    const categoryCountMap = combined.reduce<Record<Category, number>>((acc, entry) => {
      acc[entry.category] = (acc[entry.category] ?? 0) + 1;
      return acc;
    }, {} as Record<Category, number>);

    return {
      combinedImported: combined,
      issueGroups: groups,
      issueEntryCount: issueEntryIds.size,
      posCounts: Object.entries(posCountMap).sort((a, b) => b[1] - a[1]) as [
        PartOfSpeech,
        number,
      ][],
      categoryCounts: Object.entries(categoryCountMap).sort((a, b) => b[1] - a[1]) as [
        Category,
        number,
      ][],
    };
  }, [browserImported]);

  const totalIssueBuckets = issueGroups.reduce((sum, group) => sum + group.items.length, 0);
  const passedChecks = issueGroups.filter((group) => group.items.length === 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="jp-serif text-3xl sm:text-4xl font-black text-slate-900">
            詞庫 QA · Vocabulary Audit
          </h1>
          <p className="mt-2 max-w-3xl text-slate-600">
            Review imported vocabulary quality before or after regeneration. This page
            highlights duplicate surfaces, overlaps with the curated bank, overly broad
            glosses, and shape-based anomalies that are still worth human review.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/vocab"
            className="rounded-lg bg-white px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            Open Vocabulary
          </Link>
          <Link
            to="/import"
            className="rounded-lg bg-sakura-600 px-3 py-2 text-sm font-medium text-white hover:bg-sakura-700"
          >
            Import Workspace
          </Link>
        </div>
      </div>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          label="Repo Imported"
          value={importedVocabulary.length}
          note="Static entries generated into the repository."
        />
        <SummaryCard
          label="Browser Imported"
          value={browserImported.length}
          note="Extra entries currently saved in local storage."
        />
        <SummaryCard
          label="Entries Touched By Rules"
          value={issueEntryCount}
          note="Unique imported rows appearing in at least one issue bucket."
        />
        <SummaryCard
          label="Issue Buckets"
          value={totalIssueBuckets}
          note="Grouped findings across duplicate, overlap, and heuristic checks."
        />
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white/80 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Audit Sections</h2>
              <p className="mt-1 text-sm text-slate-600">
                Jump into the highest-signal checks first, then use the search links to
                inspect each entry in the main vocabulary page.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              {combinedImported.length} imported rows
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {issueGroups.map((group) => (
              <a
                key={group.id}
                href={`#${group.id}`}
                className="rounded-full bg-slate-50 px-3 py-1.5 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
              >
                {group.title} · {group.items.length}
              </a>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <DistributionCard
            title="Top Parts Of Speech"
            items={posCounts.slice(0, 6).map(([pos, count]) => ({
              label: PART_OF_SPEECH_LABELS[pos],
              value: count,
            }))}
          />
          <DistributionCard
            title="Top Categories"
            items={categoryCounts.slice(0, 6).map(([category, count]) => ({
              label: CATEGORY_LABELS[category],
              value: count,
            }))}
          />
        </div>
      </section>

      {passedChecks.length > 0 && (
        <section className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <h2 className="text-lg font-semibold text-emerald-900">Passed Checks</h2>
          <p className="mt-1 text-sm text-emerald-800">
            These buckets are currently empty, which means the dataset passed them cleanly.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {passedChecks.map((group) => (
              <span
                key={group.id}
                className="rounded-full bg-white px-3 py-1 text-sm text-emerald-700 ring-1 ring-emerald-200"
              >
                {group.title}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="mt-8 space-y-5">
        {issueGroups
          .filter((group) => group.items.length > 0)
          .map((group) => (
            <details
              key={group.id}
              id={group.id}
              open={group.severity === 'high'}
              className="rounded-2xl border border-slate-200 bg-white/80 p-5"
            >
              <summary className="cursor-pointer list-none">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`pill ring-1 ${SEVERITY_STYLES[group.severity]}`}>
                        {severityLabels[group.severity]}
                      </span>
                      <h2 className="text-lg font-semibold text-slate-900">{group.title}</h2>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{group.description}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-medium text-slate-700">
                    {group.items.length} bucket{group.items.length === 1 ? '' : 's'}
                  </span>
                </div>
              </summary>

              <div className="mt-5 grid gap-4 xl:grid-cols-2">
                {group.items.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">{item.label}</h3>
                        <p className="mt-1 text-sm text-slate-600">{item.detail}</p>
                      </div>
                      <Link
                        to={`/vocab?query=${encodeURIComponent(getSearchTerm(item.entries[0]))}`}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                      >
                        Search In Vocabulary
                      </Link>
                    </div>

                    <div className="mt-4 space-y-3">
                      {item.entries.map((entry) => (
                        <div
                          key={`${item.id}-${entry.id}`}
                          className="rounded-xl bg-white p-3 ring-1 ring-slate-200"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="jp-serif text-lg font-bold text-slate-900">
                              {getSurface(entry)}
                            </span>
                            <span className="text-sm text-sakura-700">{entry.hiragana}</span>
                            <span className="text-xs italic text-slate-500">{entry.romaji}</span>
                          </div>
                          <div className="mt-2 flex flex-wrap gap-2 text-xs">
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                              {PART_OF_SPEECH_LABELS[entry.pos]}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                              {CATEGORY_LABELS[entry.category]}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                              {entry.level}
                            </span>
                          </div>
                          <div className="mt-2 text-sm text-slate-800">{entry.meaningEn}</div>
                          <div className="text-xs text-slate-500">{entry.meaningZh}</div>
                        </div>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </details>
          ))}
      </section>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  note,
}: {
  label: string;
  value: number;
  note: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-5">
      <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div className="mt-2 text-3xl font-black text-slate-900">{value}</div>
      <div className="mt-2 text-sm text-slate-600">{note}</div>
    </div>
  );
}

function DistributionCard({
  title,
  items,
}: {
  title: string;
  items: Array<{ label: string; value: number }>;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 p-5">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div key={item.label}>
            <div className="flex items-center justify-between gap-3 text-sm text-slate-700">
              <span>{item.label}</span>
              <span className="font-medium text-slate-900">{item.value}</span>
            </div>
            <div className="mt-1 h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-sakura-400"
                style={{ width: `${Math.min(100, item.value)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
