import { coveredIds } from '../state/editions';
import { DemoDb } from '../state/store';

export function volumeWorks(
  db: DemoDb,
  seriesId: number,
  volumeNumber: number | undefined,
  volumeWorkId?: number
) {
  const works = db.works.filter((e) => e.seriesId === seriesId);

  if (volumeWorkId === undefined) {
    return works
      .filter((e) => e.volumeNumber === volumeNumber)
      .sort((a, b) => a.number - b.number);
  }

  const volume = works.find(
    (e) => e.id === volumeWorkId && e.kind === 'volume'
  );

  if (!volume) {
    return [];
  }

  const members = coveredIds(works, [volume.id]);
  return [volume, ...works.filter((e) => e !== volume && members.has(e.id))];
}
