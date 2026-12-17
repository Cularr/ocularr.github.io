import { DemoSeries, DemoWork } from '../DemoTypes';
import { languageName } from '../languages';
import { Collection, collectionsOf } from './editions';
import { DemoDb } from './store';

const KIND_NAMES: Record<string, string> = {
  chapter: 'Chapters',
  volume: 'Volumes',
  magazine: 'Magazines',
};

function kindName(kind: string, series: DemoSeries) {
  return kind === 'chapter' && series.metadata.chapterTerm === 'issue'
    ? 'Issues'
    : KIND_NAMES[kind] ?? '';
}

function editionName(edition: Collection, series: DemoSeries) {
  const { editionName: name, kind, language, medium = 'unknown' } = edition;
  const parts = [
    name,
    medium === 'unknown'
      ? ''
      : medium.charAt(0).toUpperCase() + medium.slice(1),
    languageName(language),
  ].filter(Boolean);

  if (parts.length) {
    return Array.from(new Set(parts)).join(' - ');
  }

  return kindName(kind, series);
}

export function editionTokens(
  edition: Collection | undefined,
  series: DemoSeries
) {
  return {
    'edition name': edition?.editionName ?? '',
    'edition language': languageName(edition?.language),
    'edition full': edition ? editionName(edition, series) : '',
  };
}

export function fileEdition(db: DemoDb, series: DemoSeries, works: DemoWork[]) {
  const { selectedCollectionId } = series.metadata;
  const collections = [...collectionsOf(series.metadata)].sort(
    (a, b) =>
      Number(b.id === selectedCollectionId) -
        Number(a.id === selectedCollectionId) || a.id - b.id
  );
  const pending = works.map((work) => work.id);
  const visited = new Set<number>();
  const ancestorIds: number[] = [];

  while (pending.length) {
    const id = pending.pop()!;

    if (!visited.has(id)) {
      visited.add(id);

      const parentIds =
        db.works.find((work) => work.seriesId === series.id && work.id === id)
          ?.parentWorkIds ?? [];
      ancestorIds.push(...parentIds);
      pending.push(...parentIds);
    }
  }

  const editionOf = (ids: number[]) =>
    collections.find((c) => c.workIds.some((id) => ids.includes(id)));

  return editionOf(works.map((work) => work.id)) ?? editionOf(ancestorIds);
}

export function usesChapterFolder(series: DemoSeries, work: DemoWork) {
  return (
    (series.editionFolder || series.volumeFolder !== false) &&
    (work.kind === 'chapter' || work.kind === 'partialChapter') &&
    work.countType === 'main' &&
    work.volumeNumber === null
  );
}

export function editionFolder(
  series: DemoSeries,
  work: DemoWork,
  edition: Collection | undefined,
  render: (tokens: Record<string, string>) => string
) {
  let target = series.editionFolder ? edition : undefined;

  if (usesChapterFolder(series, work)) {
    target =
      edition?.kind === 'chapter'
        ? edition
        : collectionsOf(series.metadata).find((c) => c.kind === 'chapter');

    if (!target) {
      return kindName('chapter', series);
    }
  }

  if (!target) {
    return '';
  }

  return (
    render(editionTokens(target, series)).replace(/^[ ._-]+|[ ._-]+$/g, '') ||
    editionName(target, series)
  );
}
