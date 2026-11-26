const paletteCache = new Map<string, string[]>();

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function colorDistanceSq(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return dr * dr + dg * dg + db * db;
}

/**
 * Extracts 5 museum-grade dominant pigment colors from a painting image via same-origin proxy.
 * Uses bucket quantization + perceptual separation so the 5 swatches reflect distinct tonal pigments.
 */
export async function extractDominantColors(artworkId: string, sourceUrl: string): Promise<string[]> {
  const cached = paletteCache.get(artworkId);
  if (cached) return cached;

  const proxiedUrl = `/api/image-proxy?url=${encodeURIComponent(sourceUrl)}`;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const size = 64;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve([]);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // Quantize pixels into 5-bit buckets
        const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();
        for (let i = 0; i < data.length; i += 4) {
          const alpha = data[i + 3];
          if (alpha < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
          const existing = buckets.get(key);
          if (existing) {
            existing.r += r;
            existing.g += g;
            existing.b += b;
            existing.count += 1;
          } else {
            buckets.set(key, { r, g, b, count: 1 });
          }
        }

        const sorted = Array.from(buckets.values())
          .map((bucket) => ({
            rgb: [
              bucket.r / bucket.count,
              bucket.g / bucket.count,
              bucket.b / bucket.count,
            ] as [number, number, number],
            count: bucket.count,
          }))
          .sort((a, b) => b.count - a.count);

        const picked: [number, number, number][] = [];
        const minDistSq = 42 * 42;

        for (const candidate of sorted) {
          if (picked.length >= 5) break;
          if (picked.every((existing) => colorDistanceSq(existing, candidate.rgb) >= minDistSq)) {
            picked.push(candidate.rgb);
          }
        }

        // Fill remaining slots with relaxed threshold if painting is monochromatic
        if (picked.length < 5) {
          for (const candidate of sorted) {
            if (picked.length >= 5) break;
            if (picked.every((existing) => colorDistanceSq(existing, candidate.rgb) >= 18 * 18)) {
              picked.push(candidate.rgb);
            }
          }
        }

        const hexPalette = picked.map(([r, g, b]) => rgbToHex(r, g, b));
        if (hexPalette.length > 0) {
          paletteCache.set(artworkId, hexPalette);
        }
        resolve(hexPalette);
      } catch {
        resolve([]);
      }
    };

    img.onerror = () => resolve([]);
    img.src = proxiedUrl;
  });
}
