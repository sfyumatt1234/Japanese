import { Fragment, type ReactElement, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getGrammarStudyContent } from '../data/studyContent';
import { getVocabulary, type VocabEntry } from '../data/vocabulary';
import type { NormalizedGrammarEntry } from '../lib/import/types';

type GrammarSubsection = {
  title: string;
  id: string;
  lines: string[];
};

type GrammarSection = {
  title: string;
  id: string;
  lines: string[];
  subsections: GrammarSubsection[];
};

type Block =
  | { type: 'paragraph'; lines: string[] }
  | { type: 'unordered-list'; items: string[] }
  | { type: 'ordered-list'; items: string[] }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'code'; lines: string[] };

type GrammarTopicView = {
  entry: NormalizedGrammarEntry;
  sections: GrammarSection[];
  relatedVocabulary: VocabEntry[];
};

function toAnchorId(entry: NormalizedGrammarEntry): string {
  return `grammar-${entry.slug || entry.id}`;
}

function toSectionAnchor(entry: NormalizedGrammarEntry, suffix: string): string {
  return `${toAnchorId(entry)}-${suffix}`;
}

function groupLabel(value: string): string {
  return value
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function slugifyText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseGrammarSections(bodyMd: string): GrammarSection[] {
  const lines = bodyMd.split(/\r?\n/).map((line) => line.trimEnd());
  const sections: GrammarSection[] = [];
  let currentSubsection: GrammarSubsection | null = null;
  let current: GrammarSection = {
    title: 'Overview',
    id: 'overview',
    lines: [],
    subsections: [],
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line.startsWith('# ')) continue;

    if (line.startsWith('## ')) {
      if (currentSubsection && currentSubsection.lines.some((entry) => entry.trim())) {
        current.subsections.push(currentSubsection);
      }
      currentSubsection = null;
      if (
        current.lines.some((entry) => entry.trim()) ||
        current.subsections.length > 0
      ) {
        sections.push(current);
      }
      const title = line.slice(3).trim();
      current = {
        title,
        id: slugifyText(title) || `section-${sections.length + 1}`,
        lines: [],
        subsections: [],
      };
      continue;
    }

    if (line.startsWith('### ')) {
      if (currentSubsection && currentSubsection.lines.some((entry) => entry.trim())) {
        current.subsections.push(currentSubsection);
      }
      const title = line.slice(4).trim();
      currentSubsection = {
        title,
        id: slugifyText(title) || `subsection-${current.subsections.length + 1}`,
        lines: [],
      };
      continue;
    }

    if (currentSubsection) currentSubsection.lines.push(rawLine);
    else current.lines.push(rawLine);
  }

  if (currentSubsection && currentSubsection.lines.some((entry) => entry.trim())) {
    current.subsections.push(currentSubsection);
  }
  if (current.lines.some((entry) => entry.trim()) || current.subsections.length > 0) {
    sections.push(current);
  }
  return sections.length
    ? sections
    : [{ title: 'Overview', id: 'overview', lines, subsections: [] }];
}

function toBlocks(lines: string[]): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];
  let quoteLines: string[] = [];
  let codeLines: string[] = [];
  let inCode = false;

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', lines: paragraph });
    paragraph = [];
  };

  const flushList = () => {
    if (listItems.length) blocks.push({ type: 'unordered-list', items: listItems });
    listItems = [];
  };

  const flushOrderedList = () => {
    if (orderedItems.length) blocks.push({ type: 'ordered-list', items: orderedItems });
    orderedItems = [];
  };

  const flushQuote = () => {
    if (quoteLines.length) blocks.push({ type: 'blockquote', lines: quoteLines });
    quoteLines = [];
  };

  const flushCode = () => {
    if (codeLines.length) blocks.push({ type: 'code', lines: codeLines });
    codeLines = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith('```')) {
      if (inCode) {
        flushCode();
        inCode = false;
      } else {
        flushParagraph();
        flushList();
        flushOrderedList();
        flushQuote();
        inCode = true;
      }
      continue;
    }

    if (inCode) {
      codeLines.push(rawLine);
      continue;
    }

    if (!line) {
      flushParagraph();
      flushList();
      flushOrderedList();
      flushQuote();
      continue;
    }

    if (line.startsWith('- ')) {
      flushParagraph();
      flushOrderedList();
      flushQuote();
      listItems.push(line.slice(2).trim());
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      flushList();
      flushQuote();
      orderedItems.push(line.replace(/^\d+\.\s+/, '').trim());
      continue;
    }

    if (line.startsWith('> ')) {
      flushParagraph();
      flushList();
      flushOrderedList();
      quoteLines.push(line.slice(2).trim());
      continue;
    }

    flushList();
    flushOrderedList();
    flushQuote();
    paragraph.push(line);
  }

  flushParagraph();
  flushList();
  flushOrderedList();
  flushQuote();
  flushCode();
  return blocks;
}

function renderInlineMarkdown(
  text: string,
  keyPrefix: string
): Array<string | ReactElement> {
  const pattern =
    /(\[([^\]]+)\]\(([^)]+)\))|(`([^`]+)`)|(\*\*([^*]+)\*\*)|(\*([^*]+)\*)/g;
  const nodes: Array<string | ReactElement> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    if (match[1]) {
      nodes.push(
        <a
          key={`${keyPrefix}-${match.index}`}
          href={match[3]}
          target="_blank"
          rel="noreferrer"
          className="text-sakura-700 underline decoration-sakura-200 underline-offset-2"
        >
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      nodes.push(
        <code
          key={`${keyPrefix}-${match.index}`}
          className="rounded bg-slate-200 px-1 py-0.5 text-[0.95em] text-slate-800"
        >
          {match[5]}
        </code>
      );
    } else if (match[6]) {
      nodes.push(
        <strong key={`${keyPrefix}-${match.index}`} className="font-semibold text-slate-900">
          {match[7]}
        </strong>
      );
    } else if (match[8]) {
      nodes.push(
        <em key={`${keyPrefix}-${match.index}`} className="italic">
          {match[9]}
        </em>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function normalizeSearchValue(value: string): string {
  return value.trim().toLowerCase();
}

function tokenizeGrammarText(value: string): string[] {
  return value
    .split(/[()[\]{}|/,:;、。・\s_-]+/)
    .map((part) => part.trim())
    .filter((part) => {
      if (!part) return false;
      if (/^[a-z0-9]+$/i.test(part)) return part.length >= 3;
      return part.length >= 1;
    });
}

function getGrammarSearchTerms(entry: NormalizedGrammarEntry): string[] {
  const rawTerms = [
    entry.title,
    entry.slug.replace(/[-_]/g, ' '),
    ...entry.relatedTerms,
    ...entry.tags,
  ];

  const seen = new Set<string>();
  const terms: string[] = [];

  for (const rawTerm of rawTerms) {
    for (const token of tokenizeGrammarText(rawTerm)) {
      const normalized = normalizeSearchValue(token);
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      terms.push(token);
    }
  }

  return terms;
}

function findRelatedVocabulary(
  entry: NormalizedGrammarEntry,
  vocabulary: VocabEntry[]
): VocabEntry[] {
  const searchTerms = getGrammarSearchTerms(entry);
  if (searchTerms.length === 0) return [];

  return vocabulary
    .filter((item) => {
      if (entry.level && item.level !== entry.level) return false;

      const haystack = normalizeSearchValue(
        [
          item.kanji,
          item.hiragana,
          item.katakana ?? '',
          item.romaji,
          item.meaningEn,
          item.meaningZh,
        ].join(' ')
      );

      return searchTerms.some((term) => haystack.includes(normalizeSearchValue(term)));
    })
    .slice(0, 6);
}

function buildVocabularySearch(term: string, level?: string): string {
  const params = new URLSearchParams();
  if (level) params.set('level', level);
  params.set('query', term);
  return `/vocab?${params.toString()}`;
}

function getPrimaryGrammarSearchTerm(
  entry: NormalizedGrammarEntry,
  relatedVocabulary: VocabEntry[]
): string {
  return (
    relatedVocabulary[0]?.kanji ||
    relatedVocabulary[0]?.hiragana ||
    entry.relatedTerms[0] ||
    tokenizeGrammarText(entry.title)[0] ||
    entry.title
  );
}

export default function Grammar() {
  const grammarEntries = getGrammarStudyContent();
  const vocabulary = getVocabulary();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedGroup = searchParams.get('group') ?? 'all';
  const selectedLevel = searchParams.get('level') ?? 'all';
  const selectedTopic = searchParams.get('topic') ?? '';
  const [activeAnchor, setActiveAnchor] = useState('');
  const visibleEntriesRef = useRef<Map<string, IntersectionObserverEntry>>(new Map());

  const grammarLevels = useMemo(
    () =>
      Array.from(
        new Set(grammarEntries.map((entry) => entry.level).filter(Boolean))
      ) as string[],
    [grammarEntries]
  );

  const groupedEntries = useMemo(() => {
    const groups = new Map<string, NormalizedGrammarEntry[]>();

    for (const entry of grammarEntries) {
      if (selectedLevel !== 'all' && entry.level !== selectedLevel) continue;
      const key = entry.group || 'general';
      const list = groups.get(key) ?? [];
      list.push(entry);
      groups.set(key, list);
    }

    return Array.from(groups.entries()).map(([group, entries]) => ({
      group,
      entries,
    }));
  }, [grammarEntries, selectedLevel]);

  const visibleGroups =
    selectedGroup === 'all'
      ? groupedEntries
      : groupedEntries.filter((group) => group.group === selectedGroup);

  const visibleGroupViews = useMemo(
    () =>
      visibleGroups.map((group) => ({
        group: group.group,
        entries: group.entries.map((entry) => ({
          entry,
          sections: parseGrammarSections(entry.bodyMd),
          relatedVocabulary: findRelatedVocabulary(entry, vocabulary),
        })),
      })),
    [visibleGroups, vocabulary]
  );

  const levelFilteredEntries = groupedEntries.flatMap((group) => group.entries);
  const flatVisibleTopics = visibleGroupViews.flatMap((group) => group.entries);

  const activeTopicSlug = useMemo(() => {
    const activeTopic = flatVisibleTopics.find((topic) =>
      activeAnchor.startsWith(toAnchorId(topic.entry))
    );
    return activeTopic?.entry.slug ?? selectedTopic;
  }, [activeAnchor, flatVisibleTopics, selectedTopic]);

  const observedIds = useMemo(
    () =>
      flatVisibleTopics.flatMap((topic) => [
        toAnchorId(topic.entry),
        ...topic.sections.flatMap((section) => [
          toSectionAnchor(topic.entry, section.id),
          ...section.subsections.map((subsection) =>
            toSectionAnchor(topic.entry, `${section.id}-${subsection.id}`)
          ),
        ]),
      ]),
    [flatVisibleTopics]
  );

  const updateFilters = (next: { group?: string; level?: string; topic?: string }) => {
    const params = new URLSearchParams(searchParams);

    const group = next.group ?? selectedGroup;
    const level = next.level ?? selectedLevel;
    const topic = next.topic ?? selectedTopic;

    if (group === 'all') params.delete('group');
    else params.set('group', group);

    if (level === 'all') params.delete('level');
    else params.set('level', level);

    if (!topic) params.delete('topic');
    else params.set('topic', topic);

    setSearchParams(params, { replace: true });
  };

  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash.replace(/^#/, '');
      if (hash) {
        setActiveAnchor(hash);
        return;
      }

      if (selectedTopic) {
        setActiveAnchor(`grammar-${selectedTopic}`);
        return;
      }

      const firstTopic = flatVisibleTopics[0];
      setActiveAnchor(firstTopic ? toAnchorId(firstTopic.entry) : '');
    };

    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, [selectedTopic, flatVisibleTopics]);

  useEffect(() => {
    visibleEntriesRef.current.clear();
    if (observedIds.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleEntriesRef.current.set(entry.target.id, entry);
        }

        const visible = Array.from(visibleEntriesRef.current.values())
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => {
            const topDelta =
              Math.abs(a.boundingClientRect.top - 160) -
              Math.abs(b.boundingClientRect.top - 160);
            if (topDelta !== 0) return topDelta;
            return b.intersectionRatio - a.intersectionRatio;
          });

        if (visible[0]) {
          setActiveAnchor(visible[0].target.id);
        }
      },
      {
        rootMargin: '-18% 0px -55% 0px',
        threshold: [0, 0.2, 0.4, 0.75, 1],
      }
    );

    for (const id of observedIds) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }

    return () => observer.disconnect();
  }, [observedIds]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="jp-serif text-3xl sm:text-4xl font-black text-slate-900">
            文法ノート · Grammar Notes
          </h1>
          <p className="mt-1 max-w-3xl text-slate-600">
            Imported grammar notes now render like a study handbook, with group
            filters, richer markdown, and a synchronized table of contents that
            follows your reading position.
          </p>
        </div>
        <div className="rounded-2xl bg-white/80 px-4 py-3 ring-1 ring-slate-200">
          <div className="text-xs uppercase tracking-widest text-slate-500">
            Imported grammar
          </div>
          <div className="jp-serif text-2xl font-bold text-slate-900">
            {grammarEntries.length}
          </div>
        </div>
      </div>

      {grammarEntries.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white/60 p-10 text-center text-slate-500">
          No imported grammar notes yet. Upload a grammar Markdown, CSV, or JSON
          file from the import workspace to populate this page.
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => updateFilters({ group: 'all' })}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition ${
                selectedGroup === 'all'
                  ? 'bg-sakura-500 text-white ring-sakura-500'
                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              All groups ({levelFilteredEntries.length || grammarEntries.length})
            </button>
            {groupedEntries.map((group) => (
              <button
                key={group.group}
                type="button"
                onClick={() => updateFilters({ group: group.group, topic: '' })}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition ${
                  selectedGroup === group.group
                    ? 'bg-sky-500 text-white ring-sky-500'
                    : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {groupLabel(group.group)} ({group.entries.length})
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => updateFilters({ level: 'all', group: 'all', topic: '' })}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition ${
                selectedLevel === 'all'
                  ? 'bg-amber-500 text-white ring-amber-500'
                  : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              All levels ({grammarEntries.length})
            </button>
            {grammarLevels.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => updateFilters({ level, group: 'all', topic: '' })}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition ${
                  selectedLevel === level
                    ? 'bg-amber-500 text-white ring-amber-500'
                    : 'bg-white text-slate-600 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
            <div className="space-y-8">
              {visibleGroupViews.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-sm text-slate-500">
                  No grammar topics match the current level/group filters.
                  <button
                    type="button"
                    onClick={() => updateFilters({ group: 'all', topic: '' })}
                    className="ml-2 font-semibold text-sakura-700"
                  >
                    Reset group filter
                  </button>
                </div>
              ) : (
                visibleGroupViews.map((group) => (
                  <section key={group.group}>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h2 className="jp-serif text-2xl font-bold text-slate-900">
                        {groupLabel(group.group)}
                      </h2>
                      <div className="text-xs text-slate-500">
                        {group.entries.length} topics
                      </div>
                    </div>

                    <div className="space-y-5">
                      {group.entries.map((topic) => {
                        const index = flatVisibleTopics.findIndex(
                          (visibleTopic) => visibleTopic.entry.id === topic.entry.id
                        );
                        const previousTopic =
                          index > 0 ? flatVisibleTopics[index - 1] : null;
                        const nextTopic =
                          index < flatVisibleTopics.length - 1
                            ? flatVisibleTopics[index + 1]
                            : null;

                        return (
                          <GrammarCard
                            key={topic.entry.id}
                            topic={topic}
                            previousTopic={previousTopic}
                            nextTopic={nextTopic}
                            isActiveTopic={activeTopicSlug === topic.entry.slug}
                            activeAnchor={activeAnchor}
                          />
                        );
                      })}
                    </div>
                  </section>
                ))
              )}
            </div>

            <aside className="hidden xl:block">
              <div className="sticky top-24 space-y-4">
                <section className="rounded-3xl border border-slate-200 bg-white/80 p-4 shadow-sm">
                  <div className="text-sm font-semibold text-slate-900">Contents</div>
                  <div className="mt-3 max-h-[75vh] space-y-4 overflow-y-auto pr-1">
                    {visibleGroupViews.map((group) => (
                      <div key={group.group}>
                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          {groupLabel(group.group)}
                        </div>
                        <div className="mt-2 space-y-2">
                          {group.entries.map((topic) => {
                            const entryAnchor = toAnchorId(topic.entry);
                            const entryActive = activeTopicSlug === topic.entry.slug;

                            return (
                              <div key={topic.entry.id}>
                                <a
                                  href={`#${entryAnchor}`}
                                  onClick={() => {
                                    updateFilters({ topic: topic.entry.slug });
                                    setActiveAnchor(entryAnchor);
                                  }}
                                  className={`block rounded-lg px-2 py-1.5 text-sm transition ${
                                    entryActive
                                      ? 'bg-sakura-50 font-medium text-sakura-700'
                                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                  }`}
                                >
                                  {topic.entry.title}
                                </a>
                                <div className="ml-3 mt-1 space-y-1 border-l border-slate-200 pl-3">
                                  {topic.sections.map((section) => {
                                    const sectionAnchor = toSectionAnchor(
                                      topic.entry,
                                      section.id
                                    );
                                    const sectionActive =
                                      activeAnchor === sectionAnchor ||
                                      activeAnchor.startsWith(`${sectionAnchor}-`);

                                    return (
                                      <Fragment key={`${topic.entry.id}-${section.id}`}>
                                        <a
                                          href={`#${sectionAnchor}`}
                                          onClick={() => {
                                            updateFilters({ topic: topic.entry.slug });
                                            setActiveAnchor(sectionAnchor);
                                          }}
                                          className={`block rounded px-1.5 py-0.5 text-xs transition ${
                                            sectionActive
                                              ? 'bg-sky-50 font-medium text-sky-700'
                                              : 'text-slate-500 hover:text-slate-800'
                                          }`}
                                        >
                                          {section.title}
                                        </a>
                                        {section.subsections.map((subsection) => {
                                          const subsectionAnchor = toSectionAnchor(
                                            topic.entry,
                                            `${section.id}-${subsection.id}`
                                          );
                                          const subsectionActive =
                                            activeAnchor === subsectionAnchor;

                                          return (
                                            <a
                                              key={`${topic.entry.id}-${section.id}-${subsection.id}`}
                                              href={`#${subsectionAnchor}`}
                                              onClick={() => {
                                                updateFilters({ topic: topic.entry.slug });
                                                setActiveAnchor(subsectionAnchor);
                                              }}
                                              className={`block rounded px-1.5 py-0.5 pl-4 text-xs transition ${
                                                subsectionActive
                                                  ? 'bg-amber-50 font-medium text-amber-700'
                                                  : 'text-slate-400 hover:text-slate-700'
                                              }`}
                                            >
                                              {subsection.title}
                                            </a>
                                          );
                                        })}
                                      </Fragment>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}

function GrammarCard({
  topic,
  previousTopic,
  nextTopic,
  isActiveTopic,
  activeAnchor,
}: {
  topic: GrammarTopicView;
  previousTopic: GrammarTopicView | null;
  nextTopic: GrammarTopicView | null;
  isActiveTopic: boolean;
  activeAnchor: string;
}) {
  const { entry, sections, relatedVocabulary } = topic;
  const primarySearchTerm = getPrimaryGrammarSearchTerm(entry, relatedVocabulary);

  return (
    <article
      id={toAnchorId(entry)}
      className="rounded-3xl border border-slate-200 bg-white/80 p-6 shadow-sm scroll-mt-24"
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="pill bg-slate-100 text-slate-700 ring-slate-200">
          {groupLabel(entry.group)}
        </span>
        <span>{entry.slug}</span>
        {entry.level && (
          <span className="pill bg-sakura-100 text-sakura-700 ring-sakura-200">
            {entry.level}
          </span>
        )}
        {entry.studyLevel && (
          <span className="pill bg-sky-100 text-sky-700 ring-sky-200">
            {entry.studyLevel}
          </span>
        )}
      </div>

      <h3 className="mt-3 jp-serif text-2xl font-bold text-slate-900">
        {entry.title}
      </h3>

      {entry.summary && (
        <div className="mt-4 rounded-2xl bg-sky-50 p-4 ring-1 ring-sky-100">
          <div className="text-xs font-semibold uppercase tracking-wider text-sky-700">
            Summary
          </div>
          <p className="mt-1 text-sm text-slate-700">{entry.summary}</p>
        </div>
      )}

      {(entry.tags.length > 0 || entry.relatedTerms.length > 0) && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {entry.tags.map((tag) => (
            <span
              key={`${entry.id}-${tag}`}
              className="pill bg-white text-slate-600 ring-slate-200"
            >
              {tag}
            </span>
          ))}
          {entry.relatedTerms.map((term) => (
            <span
              key={`${entry.id}-${term}`}
              className="pill bg-amber-100 text-amber-800 ring-amber-200"
            >
              {term}
            </span>
          ))}
        </div>
      )}

      <div className="mt-5 space-y-3">
        {sections.map((section, index) => {
          const sectionAnchor = toSectionAnchor(entry, section.id);
          const sectionIsActive =
            activeAnchor === sectionAnchor ||
            activeAnchor.startsWith(`${sectionAnchor}-`);

          return (
            <details
              key={`${entry.id}-${section.title}-${index}`}
              open={isActiveTopic || sectionIsActive || index === 0}
              className="rounded-2xl border border-slate-200 bg-slate-50/80"
            >
              <summary className="cursor-pointer list-none px-4 py-3 font-semibold text-slate-900">
                <div className="flex items-center justify-between gap-3">
                  <span>{section.title}</span>
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    Section
                  </span>
                </div>
              </summary>
              <div
                id={sectionAnchor}
                className="border-t border-slate-200 px-4 py-4 scroll-mt-28"
              >
                <SectionBody lines={section.lines} />
                {section.subsections.length > 0 && (
                  <div className="mt-4 space-y-5">
                    {section.subsections.map((subsection) => (
                      <section
                        key={`${entry.id}-${section.id}-${subsection.id}`}
                        id={toSectionAnchor(entry, `${section.id}-${subsection.id}`)}
                        className="scroll-mt-28"
                      >
                        <h4 className="jp-serif text-lg font-bold text-slate-900">
                          {subsection.title}
                        </h4>
                        <div className="mt-2">
                          <SectionBody lines={subsection.lines} />
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </div>

      {(relatedVocabulary.length > 0 || entry.level) && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white/70 p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Related study links
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <Link
                  to={buildVocabularySearch(primarySearchTerm, entry.level)}
                  className="rounded-lg bg-sakura-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-sakura-600"
                >
                  Search in vocabulary
                </Link>
                {entry.level && (
                  <Link
                    to={`/levels#level-${entry.level}`}
                    className="rounded-lg bg-sky-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-600"
                  >
                    Open {entry.level} roadmap
                  </Link>
                )}
              </div>
            </div>

            {relatedVocabulary.length > 0 && (
              <div className="max-w-xl">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Related vocabulary
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {relatedVocabulary.map((item) => (
                    <Link
                      key={`${entry.id}-${item.id}`}
                      to={buildVocabularySearch(item.kanji || item.hiragana, item.level)}
                      className="pill bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100"
                    >
                      {item.kanji || item.hiragana}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {(previousTopic || nextTopic) && (
        <div className="mt-6 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs uppercase tracking-widest text-slate-400">
            Navigate topics
          </div>
          <div className="flex flex-wrap gap-2">
            {previousTopic && (
              <Link
                to={`/grammar?${new URLSearchParams(
                  previousTopic.entry.level
                    ? {
                        level: previousTopic.entry.level,
                        topic: previousTopic.entry.slug,
                      }
                    : { topic: previousTopic.entry.slug }
                ).toString()}#${toAnchorId(previousTopic.entry)}`}
                className="rounded-lg bg-white px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                ← {previousTopic.entry.title}
              </Link>
            )}
            {nextTopic && (
              <Link
                to={`/grammar?${new URLSearchParams(
                  nextTopic.entry.level
                    ? { level: nextTopic.entry.level, topic: nextTopic.entry.slug }
                    : { topic: nextTopic.entry.slug }
                ).toString()}#${toAnchorId(nextTopic.entry)}`}
                className="rounded-lg bg-white px-3 py-2 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
              >
                {nextTopic.entry.title} →
              </Link>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

function SectionBody({ lines }: { lines: string[] }) {
  const blocks = toBlocks(lines);

  return (
    <div className="space-y-3 text-sm text-slate-700">
      {blocks.map((block, index) => {
        if (block.type === 'unordered-list') {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={`${index}-${itemIndex}`}>
                  {renderInlineMarkdown(item, `ul-${index}-${itemIndex}`)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ordered-list') {
          return (
            <ol key={index} className="list-decimal space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={`${index}-${itemIndex}`}>
                  {renderInlineMarkdown(item, `ol-${index}-${itemIndex}`)}
                </li>
              ))}
            </ol>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={index}
              className="rounded-r-xl border-l-4 border-sky-200 bg-sky-50 px-4 py-3 text-slate-700"
            >
              {block.lines.map((line, lineIndex) => (
                <p key={`${index}-${lineIndex}`} className="leading-7">
                  {renderInlineMarkdown(line, `quote-${index}-${lineIndex}`)}
                </p>
              ))}
            </blockquote>
          );
        }

        if (block.type === 'code') {
          return (
            <pre
              key={index}
              className="overflow-x-auto rounded-2xl bg-slate-900 p-4 text-xs text-slate-100"
            >
              <code>{block.lines.join('\n')}</code>
            </pre>
          );
        }

        return (
          <p key={index} className="leading-7">
            {renderInlineMarkdown(block.lines.join(' '), `p-${index}`)}
          </p>
        );
      })}
    </div>
  );
}
