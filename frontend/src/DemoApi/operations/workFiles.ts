import { DemoWork, DemoWorkFile, JsonObject } from '../DemoTypes';
import { seriesResource } from '../resources/series';
import {
  relativeFilePath,
  workFileResource,
  workResource,
} from '../resources/work';
import { ResponseError } from '../responseError';
import { collectionsOf, findCounterpart } from '../state/editions';
import { findSeries } from '../state/queries';
import { DemoDb } from '../state/store';
import { broadcast } from '../transport/signalR';

export function updateWorkFile(db: DemoDb, id: number, body: JsonObject) {
  const file = db.workFiles.find((f) => f.id === id);

  if (!file) {
    return undefined;
  }

  const quality = (body.quality as { quality?: { name?: string } } | undefined)
    ?.quality?.name;

  if (quality) {
    file.quality = quality;
  }

  if (typeof body.releaseGroup === 'string') {
    file.releaseGroup = body.releaseGroup;
  }

  const resource = workFileResource(db, file);

  broadcast('workfile', 'updated', resource);

  return resource;
}

function planMoves(db: DemoDb, file: DemoWorkFile, collectionId: number) {
  const series = findSeries(db, file.seriesId)!;
  const works = db.works.filter((work) => work.seriesId === series.id);
  const collection = collectionsOf(series.metadata).find(
    (c) => c.id === collectionId
  );
  const relativePath = relativeFilePath(db, file, series);

  return works
    .filter((work) => work.kind === 'volume' && work.workFileId === file.id)
    .map((source) => {
      const target = collection && findCounterpart(works, source, collection);

      if (!target) {
        throw new ResponseError(400, {
          message: `No matching volume in the other edition for ${relativePath}`,
          description: '',
        });
      }

      return { file, relativePath, source, target };
    });
}

function assignFile(
  db: DemoDb,
  work: DemoWork,
  file: DemoWorkFile | undefined,
  relativePath?: string
) {
  work.workFileId = file?.id ?? 0;

  if (file) {
    file.relativePath = relativePath;
    file.volumeNumber = work.volumeNumber ?? 0;
    broadcast('workfile', 'updated', workFileResource(db, file));
  }
}

export function moveToEdition(
  db: DemoDb,
  workFileIds: number[],
  collectionId: number
) {
  const moves = db.workFiles
    .filter((file) => workFileIds.includes(file.id))
    .flatMap((file) => planMoves(db, file, collectionId));
  const claimed = new Set<DemoWork>();

  moves.forEach(({ target, relativePath }) => {
    if (claimed.has(target)) {
      throw new ResponseError(400, {
        message: `${relativePath} would share a volume with another selected file`,
        description: '',
      });
    }

    claimed.add(target);
  });

  moves
    .filter(({ source, target }) => source !== target)
    .forEach(({ file, relativePath, source, target }) => {
      const series = findSeries(db, file.seriesId)!;
      const occupant = db.workFiles.find((f) => f.id === target.workFileId);
      const occupantPath = occupant && relativeFilePath(db, occupant, series);

      assignFile(db, target, file, relativePath);
      assignFile(db, source, occupant, occupantPath);

      [source, target].forEach((work) =>
        broadcast('work', 'updated', workResource(db, work))
      );
      broadcast('series', 'updated', seriesResource(db, series));
    });
}
