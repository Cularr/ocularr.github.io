import { copyFileSync, existsSync, mkdirSync } from 'fs';
import path from 'path';

type Image = { coverType: string; url: string };

export function avifName(url: string) {
  return `${path.parse(path.basename(url)).name}.avif`;
}

function artworkFlags(images: Image[]) {
  return {
    hasPoster: images.some((image) => image.coverType === 'poster'),
    hasBanner: images.some((image) => image.coverType === 'banner'),
    hasFanart: images.some((image) => image.coverType === 'fanart'),
  };
}

export function saveArtwork(
  images: Image[],
  sourceDir: string,
  coverDir: string
) {
  mkdirSync(coverDir, { recursive: true });

  for (const image of images) {
    copyFileSync(
      path.join(sourceDir, path.basename(image.url)),
      path.join(coverDir, avifName(image.url))
    );
  }

  return artworkFlags(images);
}

export function reuseArtwork(source: string, target: string, images: Image[]) {
  if (
    !images.length ||
    !images.every((image) => existsSync(path.join(source, avifName(image.url))))
  ) {
    return null;
  }

  mkdirSync(target, { recursive: true });
  images.forEach((image) =>
    copyFileSync(
      path.join(source, avifName(image.url)),
      path.join(target, avifName(image.url))
    )
  );

  return artworkFlags(images);
}
