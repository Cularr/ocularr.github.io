import { DemoSeries, DemoWork, JsonObject } from '../DemoTypes';
import { queueStatus } from '../resources/queue';
import { seriesResource } from '../resources/series';
import { workResource } from '../resources/work';
import { ResponseError } from '../responseError';
import { idsFrom } from '../routes/request';
import { searchWorks } from '../simulation/queue';
import { addSeries, readMonitorType } from '../state/catalog';
import {
  collectionsOf,
  editionForOrdering,
  orderingFor,
  selectEdition,
  setSelectedEditionMonitored,
  toggledIds,
} from '../state/editions';
import { folderName, seriesPath } from '../state/paths';
import { findSeries, missingWorks } from '../state/queries';
import { DemoDb, nextId } from '../state/store';
import { broadcast } from '../transport/signalR';
import { applyTags } from './tags';

export function setVolumeMonitored(
  db: DemoDb,
  works: DemoWork[],
  workId: unknown,
  monitored: boolean
) {
  const volume = works.find(
    (work) => work.kind === 'volume' && work.id === workId
  );

  if (!volume) {
    return false;
  }

  const members = toggledIds(works, [volume]);

  for (const work of works) {
    if (members.has(work.id) && work.monitored !== monitored) {
      work.monitored = monitored;
      broadcast('work', 'updated', workResource(db, work));
    }
  }

  return true;
}

const ORDERINGS = ['chapter', 'volume', 'magazine'].map(orderingFor);

function readOrdering(body: JsonObject) {
  return ORDERINGS.find((ordering) => ordering === body.ordering);
}

export function updateSeries(db: DemoDb, series: DemoSeries, body: JsonObject) {
  const collection = collectionsOf(series.metadata).find(
    (c) => c.id === body.selectedCollectionId
  );

  series.metadata.ordering = readOrdering(body) ?? series.metadata.ordering;

  if (collection && collection.id !== series.metadata.selectedCollectionId) {
    selectEdition(db, series, collection);
  }

  if (typeof body.qualityProfileId === 'number') {
    series.qualityProfileId = body.qualityProfileId;
  }

  if (typeof body.seriesType === 'string') {
    series.seriesType = body.seriesType;
  }

  if (typeof body.volumeFolder === 'boolean') {
    series.volumeFolder = body.volumeFolder;
  }

  if (typeof body.editionFolder === 'boolean') {
    series.editionFolder = body.editionFolder;
  }

  if (typeof body.monitorNewItems === 'string') {
    series.monitorNewItems = body.monitorNewItems;
  }

  if (typeof body.path === 'string' && body.path) {
    series.path = body.path;
  }

  if (typeof body.rootFolderPath === 'string' && body.rootFolderPath) {
    series.path = `${body.rootFolderPath.replace(/\/$/, '')}/${folderName(
      seriesPath(series)
    )}`;
  }

  if (Array.isArray(body.tags)) {
    series.tags = applyTags(series.tags, idsFrom(body, 'tags'), body.applyTags);
  }

  const resource = seriesResource(db, series);

  broadcast('series', 'updated', resource);

  return resource;
}

export function editSeries(db: DemoDb, series: DemoSeries, body: JsonObject) {
  const { ordering, monitored, ...changes } = body;
  const collection = editionForOrdering(series, ordering);

  if (collection) {
    selectEdition(db, series, collection);
  }

  if (typeof monitored === 'boolean') {
    setSelectedEditionMonitored(db, series, monitored);
  }

  return updateSeries(db, series, changes);
}

export function deleteSeries(
  db: DemoDb,
  series: DemoSeries,
  addExclusion: boolean
) {
  db.series = db.series.filter((s) => s.id !== series.id);
  db.works = db.works.filter((e) => e.seriesId !== series.id);
  db.workFiles = db.workFiles.filter((f) => f.seriesId !== series.id);
  db.queue = db.queue.filter((item) => item.release.seriesId !== series.id);
  db.history = db.history.filter((h) => h.seriesId !== series.id);
  db.blocklist = db.blocklist.filter((b) => b.seriesId !== series.id);

  if (addExclusion) {
    db.collections.importlistexclusion.push({
      id: nextId(db),
      foreignSeriesId: series.foreignSeriesId,
      title: series.title,
    });
  }

  broadcast('series', 'deleted', { id: series.id });
  broadcast('queue', 'sync');
  broadcast('queue/status', 'updated', queueStatus(db));
}

export function deleteWorkFile(db: DemoDb, id: number) {
  const file = db.workFiles.find((f) => f.id === id);

  if (!file) {
    return;
  }

  db.workFiles = db.workFiles.filter((f) => f.id !== id);
  broadcast('workfile', 'deleted', { id });

  db.works
    .filter((e) => e.workFileId === id)
    .forEach((work) => {
      work.workFileId = 0;
      broadcast('work', 'updated', workResource(db, work));
    });

  const series = findSeries(db, file.seriesId);

  if (series) {
    broadcast('series', 'updated', seriesResource(db, series));
  }
}

const ADD_SEARCH_LIMIT = 6;

export function addSeriesFromBody(db: DemoDb, body: JsonObject) {
  const addOptions = (body.addOptions ?? {}) as JsonObject;
  const series = addSeries(db, String(body.foreignSeriesId), {
    qualityProfileId: Number(body.qualityProfileId) || undefined,
    ordering: readOrdering(body),
    monitor: readMonitorType(addOptions.monitor ?? 'all') ?? 'unknown',
    seriesType:
      typeof body.seriesType === 'string' ? body.seriesType : undefined,
    volumeFolder:
      typeof body.volumeFolder === 'boolean' ? body.volumeFolder : undefined,
    editionFolder:
      typeof body.editionFolder === 'boolean' ? body.editionFolder : undefined,
    monitorNewItems:
      typeof body.monitorNewItems === 'string'
        ? body.monitorNewItems
        : undefined,
    rootFolderPath:
      typeof body.rootFolderPath === 'string' ? body.rootFolderPath : undefined,
    tags: idsFrom(body, 'tags'),
  });

  if (!series) {
    throw new ResponseError(400, [
      {
        propertyName: 'ForeignSeriesId',
        errorMessage: 'This series has already been added',
        severity: 'error',
        isWarning: false,
      },
    ]);
  }

  const resource = seriesResource(db, series);

  broadcast('series', 'updated', resource);

  if (addOptions.searchForMissingChapters) {
    searchWorks(
      missingWorks(db, {
        filter: (e) => e.seriesId === series.id,
      }).slice(0, ADD_SEARCH_LIMIT)
    );
  }

  return resource;
}
