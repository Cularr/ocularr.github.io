import { DAY, ROOT_FOLDER } from '../constants';
import { DemoSeries, DemoWork, SeriesData } from '../DemoTypes';
import {
  collectionsOf,
  coveredIds,
  defaultEdition,
  editionGroups,
  unmonitorHiddenEditions,
} from './editions';
import { seriesFolder } from './paths';
import { seedSeriesWorks } from './seedWorks';
import { DemoDb, nextId } from './store';

export function toDemoSeries(
  seriesData: SeriesData,
  id: number,
  {
    monitored = true,
    ordering,
  }: {
    monitored?: boolean;
    ordering?: Parameters<typeof defaultEdition>[1];
  } = {}
): DemoSeries {
  const {
    works: _works,
    extraMonitoredCollectionId: _extraMonitoredCollectionId,
    rollingDatesFrom: _rollingDatesFrom,
    library: _library,
    ...rest
  } = seriesData;
  const edition = defaultEdition(seriesData, ordering);

  return {
    ...rest,
    metadata: {
      ...seriesData.metadata,
      ...edition,
      collections: collectionsOf(seriesData.metadata).map((collection) => ({
        ...collection,
        medium: collection.medium ?? 'unknown',
        monitored: monitored && collection.id === edition.selectedCollectionId,
      })),
    },
    id,
    added: new Date(Date.now() - (400 + id * 20) * DAY).toISOString(),
    tags: [],
  };
}

let catalog: SeriesData[] = [];

export function setCatalog(seriesList: SeriesData[]) {
  catalog = seriesList;
}

export function catalogSeries() {
  return catalog;
}

const MONITOR_TYPES = [
  'unknown',
  'all',
  'future',
  'missing',
  'existing',
  'firstVolume',
  'lastVolume',
  'latestVolume',
  'pilot',
  'recent',
  'monitorSpecials',
  'unmonitorSpecials',
  'none',
  'skip',
  'unmonitorHiddenEditions',
] as const;

type MonitorTypes = (typeof MONITOR_TYPES)[number];

export function readMonitorType(value: unknown) {
  return MONITOR_TYPES.find((monitor) => monitor === value);
}

function monitoredWorks(
  works: DemoWork[],
  edition: DemoWork[],
  monitor: MonitorTypes
) {
  const now = Date.now();
  const recent = now - 90 * DAY;
  const regular = edition.filter((work) => work.countType !== 'extra');
  const volumes = regular
    .filter((work) => work.kind === 'volume')
    .sort((x, y) => x.number - y.number);

  const releasedAfter = (time: number) =>
    regular.filter(
      (work) => !work.releaseDateUtc || Date.parse(work.releaseDateUtc) >= time
    );

  const withChildren = (root: DemoWork | undefined) => {
    const covered = coveredIds(works, root ? [root.id] : []);

    return works.filter(
      (work) =>
        covered.has(work.id) &&
        (work.id === root?.id || work.countType !== 'extra')
    );
  };

  switch (monitor) {
    case 'all':
      return regular;
    case 'future':
      return releasedAfter(now);
    case 'missing':
      return regular.filter((work) => !work.workFileId);
    case 'existing':
      return regular.filter((work) => work.workFileId);
    case 'recent':
      return releasedAfter(recent);
    case 'pilot':
      return withChildren(
        regular
          .filter((work) => work.kind === 'chapter' || work.kind === 'magazine')
          .sort(
            (x, y) =>
              Number(x.kind !== 'magazine') - Number(y.kind !== 'magazine') ||
              (x.kind === 'magazine'
                ? (x.volumeNumber ?? 0) - (y.volumeNumber ?? 0)
                : 0) ||
              x.number - y.number
          )[0]
      );
    case 'firstVolume':
      return withChildren(volumes[0]);
    case 'lastVolume':
    case 'latestVolume':
      return withChildren(volumes[volumes.length - 1]);
    case 'monitorSpecials':
      return edition.filter(
        (work) => work.monitored || work.countType === 'extra'
      );
    case 'unmonitorSpecials':
      return regular.filter((work) => work.monitored);
    case 'none':
      return [];
    default:
      return edition.filter((work) => work.monitored);
  }
}

export function applyMonitor(
  db: DemoDb,
  series: DemoSeries,
  monitor: MonitorTypes,
  isAdding = false
) {
  if (monitor === 'skip' || monitor === 'unknown') {
    return;
  }

  if (monitor === 'unmonitorHiddenEditions') {
    unmonitorHiddenEditions(db, series);
    return;
  }

  const works = db.works.filter((work) => work.seriesId === series.id);
  const editions = editionGroups(series, works);
  const monitored = new Set(
    editions.flatMap((edition) => {
      const members = new Set(edition);

      return monitoredWorks(works, edition, monitor).filter((work) =>
        members.has(work)
      );
    })
  );

  (isAdding ? works : new Set(editions.flat())).forEach((work) => {
    work.monitored = monitored.has(work);
  });
}

export function addSeries(
  db: DemoDb,
  foreignSeriesId: string,
  options: {
    qualityProfileId?: number;
    ordering?: Parameters<typeof defaultEdition>[1];
    monitor?: MonitorTypes;
    seriesType?: string;
    volumeFolder?: boolean;
    editionFolder?: boolean;
    monitorNewItems?: string;
    rootFolderPath?: string;
    tags?: number[];
  }
) {
  const seriesData = catalog.find((s) => s.foreignSeriesId === foreignSeriesId);

  if (
    !seriesData ||
    db.series.some((s) => s.foreignSeriesId === foreignSeriesId)
  ) {
    return null;
  }

  const id = nextId(db);
  const series: DemoSeries = {
    ...toDemoSeries(seriesData, id, {
      monitored: options.monitor !== 'none',
      ordering: options.ordering,
    }),
    added: new Date().toISOString(),
    qualityProfileId: options.qualityProfileId ?? seriesData.qualityProfileId,
    seriesType: options.seriesType ?? seriesData.seriesType,
    volumeFolder: options.volumeFolder,
    editionFolder: options.editionFolder,
    monitorNewItems: options.monitorNewItems,
    tags: options.tags ?? [],
    path: `${(options.rootFolderPath ?? ROOT_FOLDER).replace(
      /\/$/,
      ''
    )}/${seriesFolder(seriesData)}`,
  };

  db.series.push(series);
  seedSeriesWorks(db, seriesData, series, false);
  applyMonitor(db, series, options.monitor ?? 'all', true);

  return series;
}
