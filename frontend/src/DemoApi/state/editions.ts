import { DemoSeries, DemoWork, JsonObject, SeriesData } from '../DemoTypes';
import { DemoDb } from './store';

export type Collection = JsonObject & {
  id: number;
  kind: string;
  workIds: number[];
  language?: string;
  medium?: string;
  editionName?: string;
  monitored?: boolean;
};
type Ordering = 'hierarchical' | 'sequential' | 'chronological';
type LayoutWork = SeriesData['works'][number];

export function collectionsOf(metadata: JsonObject) {
  return metadata.collections as Collection[];
}

export function selectedCollection(series: DemoSeries) {
  return collectionsOf(series.metadata).find(
    (c) => c.id === series.metadata.selectedCollectionId
  );
}

export function isSeriesMonitored(series: DemoSeries) {
  return !!selectedCollection(series)?.monitored;
}

export function orderingFor(kind: string): Ordering {
  if (kind === 'chapter') return 'sequential';
  if (kind === 'magazine') return 'chronological';
  return 'hierarchical';
}

function pickEdition(collections: Collection[]) {
  const candidates = [...collections].sort(
    (a, b) => b.workIds.length - a.workIds.length || a.id - b.id
  );

  // The seeded quality profiles have no scored language formats.
  return candidates.find((c) => c.language === 'en') ?? candidates[0];
}

function defaultOrdering({ seriesType }: SeriesData): Ordering {
  if (
    ['manhwa', 'manhua', 'comic', 'doujinshi', 'oneShot'].includes(seriesType)
  ) {
    return 'sequential';
  }

  return seriesType === 'magazine' ? 'chronological' : 'hierarchical';
}

export function defaultEdition(seriesData: SeriesData, requested?: Ordering) {
  const ordering = requested ?? defaultOrdering(seriesData);
  const collections = collectionsOf(seriesData.metadata);
  const matching = collections.filter((c) => orderingFor(c.kind) === ordering);
  const selected = pickEdition(matching.length ? matching : collections);

  return { ordering, selectedCollectionId: selected?.id };
}

export function editionForOrdering(series: DemoSeries, ordering: unknown) {
  const matching = collectionsOf(series.metadata).filter(
    (c) => orderingFor(c.kind) === ordering
  );

  return matching.some((c) => c.id === series.metadata.selectedCollectionId)
    ? undefined
    : pickEdition(matching);
}

export function coveredIds(works: LayoutWork[], roots: number[]) {
  const children = new Map<number, number[]>();

  for (const work of works) {
    for (const parent of work.parentWorkIds) {
      const list = children.get(parent) ?? [];
      list.push(work.id);
      children.set(parent, list);
    }
  }

  const covered = new Set<number>();
  const pending = [...roots];

  while (pending.length) {
    const id = pending.pop()!;

    if (!covered.has(id)) {
      covered.add(id);
      pending.push(...(children.get(id) ?? []));
    }
  }

  return covered;
}

export function toggledIds(works: DemoWork[], parents: DemoWork[]) {
  const ids = coveredIds(
    works,
    parents.filter((work) => work.inEdition).map((work) => work.id)
  );

  parents.filter((work) => !work.inEdition).forEach((work) => ids.add(work.id));

  return ids;
}

export function applyLayout(series: DemoSeries, works: LayoutWork[]) {
  const selected = selectedCollection(series);
  const monitored = coveredIds(
    works,
    collectionsOf(series.metadata)
      .filter((c) => c.monitored)
      .flatMap((c) => c.workIds)
  );
  const members = selected?.workIds ?? [];
  const positions = new Map(members.map((id, index) => [id, index + 1]));
  const covered = coveredIds(works, members);
  const byId = new Map(works.map((e) => [e.id, e]));
  const ranks = new Map<string, number>();
  const ordered = [...works].sort(
    (a, b) =>
      a.number - b.number ||
      String(a.numberLabel ?? '').localeCompare(String(b.numberLabel ?? '')) ||
      a.id - b.id
  );

  for (const work of ordered) {
    const { kind } = work;
    const rank = (ranks.get(kind) ?? 0) + 1;
    ranks.set(kind, rank);
    work.inEdition = !members.length || covered.has(work.id);
    work.inMonitoredEdition = monitored.has(work.id);
    work.absoluteNumber = positions.get(work.id) ?? rank;
    let volumeNumber: number | null = null;

    if (kind === 'magazine') {
      const year = Number(work.releaseDateUtc.slice(0, 4) || NaN);
      volumeNumber = Number.isFinite(year) ? year : null;
    } else {
      const parents = work.parentWorkIds.flatMap((id) => byId.get(id) ?? []);

      if (kind === 'partialChapter') {
        const seen = new Set([work.id]);

        for (const parent of parents) {
          if (!seen.has(parent.id)) {
            seen.add(parent.id);
            parents.push(
              ...parent.parentWorkIds.flatMap((id) => byId.get(id) ?? [])
            );
          }
        }
      }

      const volumes =
        kind === 'volume' ? [work] : parents.filter((p) => p.kind === 'volume');
      const preferred = volumes.filter((v) => positions.has(v.id));
      const numbers = (preferred.length ? preferred : volumes)
        .map((v) => Number(v.numberLabel ?? v.number))
        .filter(Number.isFinite);
      if (numbers.length) volumeNumber = Math.trunc(Math.min(...numbers));
    }

    work.volumeNumber = volumeNumber;
  }
}

export function editionGroups<T extends LayoutWork>(
  series: DemoSeries,
  works: T[]
) {
  const hidden = collectionsOf(series.metadata).filter(
    (c) => c.id !== series.metadata.selectedCollectionId && c.workIds.length > 0
  );

  return [
    works.filter((work) => work.inEdition),
    ...hidden.map((collection) => {
      const covered = coveredIds(works, collection.workIds);

      return works.filter(
        (work) =>
          covered.has(work.id) &&
          !work.inEdition &&
          (work.kind === 'volume' || work.kind === 'magazine')
      );
    }),
  ];
}

export function setEditionsMonitored(
  db: DemoDb,
  series: DemoSeries,
  collectionIds: number[],
  monitored: boolean
) {
  collectionsOf(series.metadata)
    .filter((c) => collectionIds.includes(c.id))
    .forEach((c) => {
      c.monitored = monitored;
    });
  applyLayout(
    series,
    db.works.filter((work) => work.seriesId === series.id)
  );
}

export function setSelectedEditionMonitored(
  db: DemoDb,
  series: DemoSeries,
  monitored: boolean
) {
  const selected = selectedCollection(series);

  if (selected) {
    setEditionsMonitored(db, series, [selected.id], monitored);
  }
}

export function unmonitorHiddenEditions(db: DemoDb, series: DemoSeries) {
  const hidden = collectionsOf(series.metadata).filter(
    (c) => c.id !== series.metadata.selectedCollectionId
  );

  setEditionsMonitored(
    db,
    series,
    hidden.map((c) => c.id),
    false
  );
}

export function selectEdition(
  db: DemoDb,
  series: DemoSeries,
  collection: Collection
) {
  const previous = selectedCollection(series);
  const othersMonitored = collectionsOf(series.metadata).some(
    (c) => c.monitored && c !== previous
  );

  if (previous?.monitored && !othersMonitored) {
    previous.monitored = false;
    collection.monitored = true;
  }

  series.metadata.selectedCollectionId = collection.id;
  series.metadata.ordering = orderingFor(collection.kind);
  applyLayout(
    series,
    db.works.filter((work) => work.seriesId === series.id)
  );
}

export function findCounterpart(
  works: DemoWork[],
  volume: DemoWork,
  collection: Collection
) {
  const targets = works.filter(
    (work) => work.kind === 'volume' && collection.workIds.includes(work.id)
  );
  const childrenOf = ({ id }: DemoWork) =>
    works
      .filter((work) => work.parentWorkIds.includes(id))
      .map((work) => work.id)
      .sort((a, b) => a - b)
      .join();
  const numberOf = ({ number, numberLabel }: DemoWork) =>
    Number(numberLabel?.trim() || number);
  const children = childrenOf(volume);

  return (
    targets.find((target) => target.id === volume.id) ??
    targets.find((target) => children && childrenOf(target) === children) ??
    targets.find((target) => numberOf(target) === numberOf(volume))
  );
}
