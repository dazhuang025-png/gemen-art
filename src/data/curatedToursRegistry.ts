import curatedMicroToursJson from './curatedMicroTours.json';
import type { Artwork, MicroTourStop } from './artworks';

const CURATED_TOURS_MAP = curatedMicroToursJson as Record<string, MicroTourStop[]>;

/**
 * Resolves offline curated real-coordinate guided tour stops for an artwork
 * from the static JSON registry (`src/data/curatedMicroTours.json`), falling
 * back to any inline `artwork.microTour` stops if present.
 */
export function getCuratedMicroTour(artwork: Artwork): MicroTourStop[] {
  const fromJson = CURATED_TOURS_MAP[artwork.id];
  if (Array.isArray(fromJson) && fromJson.length > 0) {
    return fromJson;
  }
  if (Array.isArray(artwork.microTour) && artwork.microTour.length > 0) {
    return artwork.microTour;
  }
  return [];
}

export const CURATED_MICRO_TOUR_COUNT = Object.keys(CURATED_TOURS_MAP).length;
