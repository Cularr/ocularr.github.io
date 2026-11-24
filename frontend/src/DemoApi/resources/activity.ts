import { ENGLISH } from '../constants';
import { DemoBlocklist, DemoHistory, JsonObject } from '../DemoTypes';
import { qualityModel } from '../qualities/model';
import { DemoDb } from '../state/store';
import { seriesResource } from './series';
import { workResource } from './work';

export function historyResource(
  db: DemoDb,
  history: DemoHistory,
  includeSeries: boolean,
  includeWork: boolean
): JsonObject {
  const series = db.series.find((s) => s.id === history.seriesId);
  const work = db.works.find((e) => e.id === history.workId);

  return {
    id: history.id,
    workId: history.workId,
    seriesId: history.seriesId,
    sourceTitle: history.sourceTitle,
    languages: [ENGLISH],
    quality: qualityModel(history.quality),
    customFormats: [],
    customFormatScore: 0,
    qualityCutoffNotMet: false,
    date: history.date,
    downloadId: `demo-history-${history.id}`,
    eventType: history.eventType,
    data: history.data,
    series: includeSeries && series ? seriesResource(db, series) : undefined,
    work: includeWork && work ? workResource(db, work) : undefined,
  };
}

export function blocklistResource(db: DemoDb, item: DemoBlocklist): JsonObject {
  const series = db.series.find((s) => s.id === item.seriesId);

  return {
    id: item.id,
    seriesId: item.seriesId,
    workIds: item.workIds,
    sourceTitle: item.sourceTitle,
    title: item.sourceTitle,
    languages: [ENGLISH],
    quality: qualityModel(item.quality),
    customFormats: [],
    date: item.date,
    protocol: item.protocol,
    indexer: item.indexer,
    message: item.message,
    source: 'DownloadClient',
    series: series ? seriesResource(db, series) : undefined,
  };
}
