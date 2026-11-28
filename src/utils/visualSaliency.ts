/**
 * Pure client-side Canvas Visual Saliency & Focal-Point Detector (Zero API, Zero ML weights).
 *
 * Samples a lightweight downscaled version of any museum artwork via same-origin
 * `/api/image-proxy` and computes a 2D pictorial richness map combining:
 *   1. Sobel edge gradient energy (fine brushwork, faces, intricate drapery, ink strokes)
 *   2. Local luminance contrast (chiaroscuro highlights & tonal drama)
 *   3. Chromatic contrast & saturation against the painting's global palette mean
 *
 * Uses spatial Non-Maximum Suppression (NMS) to select 3 distinct focal points ordered
 * along a calm documentary camera sweep (right-to-left for traditional Chinese handscrolls!).
 */

export interface SilentCruisePoint {
  id: string;
  /** Normalized image X coordinate [0..1] */
  x: number;
  /** Normalized image Y coordinate [0..1] */
  y: number;
  /** Documentary zoom depth relative to home zoom */
  zoom: number;
}

const cruiseCache = new Map<string, SilentCruisePoint[]>();

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function buildFallbackGoldenCruise(
  artworkId: string,
  aspectRatio: number,
  isHandscroll: boolean
): SilentCruisePoint[] {
  if (isHandscroll || aspectRatio >= 1.9) {
    // Traditional Chinese handscroll right-to-left unrolling sweep
    return [
      { id: `${artworkId}-cruise-1`, x: 0.78, y: 0.5, zoom: 3.4 },
      { id: `${artworkId}-cruise-2`, x: 0.5, y: 0.48, zoom: 3.6 },
      { id: `${artworkId}-cruise-3`, x: 0.22, y: 0.52, zoom: 3.4 },
    ];
  }
  if (aspectRatio < 0.78) {
    // Tall portrait / hanging scroll top-to-bottom documentary sweep
    return [
      { id: `${artworkId}-cruise-1`, x: 0.48, y: 0.3, zoom: 3.2 },
      { id: `${artworkId}-cruise-2`, x: 0.56, y: 0.54, zoom: 3.4 },
      { id: `${artworkId}-cruise-3`, x: 0.44, y: 0.76, zoom: 3.2 },
    ];
  }
  // Classic landscape / standard canvas rule-of-thirds sweep
  return [
    { id: `${artworkId}-cruise-1`, x: 0.34, y: 0.42, zoom: 3.1 },
    { id: `${artworkId}-cruise-2`, x: 0.54, y: 0.48, zoom: 3.4 },
    { id: `${artworkId}-cruise-3`, x: 0.68, y: 0.58, zoom: 3.1 },
  ];
}

function loadProxiedThumbnail(imageUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      img.onload = null;
      img.onerror = null;
      reject(new Error('Thumbnail sampling timeout'));
    }, 6000);

    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('Thumbnail sampling failed'));
    };

    const isAbsoluteHttp = /^https?:\/\//i.test(imageUrl);
    img.src = isAbsoluteHttp
      ? `/api/image-proxy?url=${encodeURIComponent(imageUrl)}`
      : imageUrl;
  });
}

function analyzeImagePixels(
  img: HTMLImageElement,
  artworkId: string,
  isHandscroll: boolean
): SilentCruisePoint[] {
  const natW = img.naturalWidth || 1;
  const natH = img.naturalHeight || 1;
  const aspectRatio = natW / natH;

  // Downsample to <= 160px max side (~15K pixels) for <10ms deterministic browser execution
  const maxDim = 160;
  const sampleW = aspectRatio >= 1 ? maxDim : Math.max(48, Math.round(maxDim * aspectRatio));
  const sampleH = aspectRatio >= 1 ? Math.max(48, Math.round(maxDim / aspectRatio)) : maxDim;

  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return buildFallbackGoldenCruise(artworkId, aspectRatio, isHandscroll);
  }

  ctx.drawImage(img, 0, 0, sampleW, sampleH);
  const { data } = ctx.getImageData(0, 0, sampleW, sampleH);
  const totalPx = sampleW * sampleH;

  // Precompute luminance, global color mean, and Sobel gradient magnitude
  const luma = new Float32Array(totalPx);
  let meanR = 0;
  let meanG = 0;
  let meanB = 0;

  for (let i = 0; i < totalPx; i++) {
    const idx = i * 4;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    luma[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    meanR += r;
    meanG += g;
    meanB += b;
  }
  meanR /= totalPx;
  meanG /= totalPx;
  meanB /= totalPx;

  const grad = new Float32Array(totalPx);
  for (let y = 1; y < sampleH - 1; y++) {
    const row = y * sampleW;
    for (let x = 1; x < sampleW - 1; x++) {
      const i = row + x;
      const gx =
        -luma[i - sampleW - 1] +
        luma[i - sampleW + 1] -
        2 * luma[i - 1] +
        2 * luma[i + 1] -
        luma[i + sampleW - 1] +
        luma[i + sampleW + 1];
      const gy =
        -luma[i - sampleW - 1] -
        2 * luma[i - sampleW] -
        luma[i - sampleW + 1] +
        luma[i + sampleW - 1] +
        2 * luma[i + sampleW] +
        luma[i + sampleW + 1];
      grad[i] = Math.abs(gx) + Math.abs(gy);
    }
  }

  // Evaluate overlapping spatial grid strictly inside [12%..88%] to ignore frames/margins
  const gridCols = aspectRatio >= 1.8 ? 18 : 13;
  const gridRows = aspectRatio <= 0.6 ? 18 : 13;
  const marginX = 0.12;
  const marginY = 0.12;

  interface CandidateCell {
    x: number;
    y: number;
    edgeScore: number;
    contrastScore: number;
    colorScore: number;
    totalScore: number;
  }

  const candidates: CandidateCell[] = [];
  let maxEdge = 1e-4;
  let maxContrast = 1e-4;
  let maxColor = 1e-4;

  const winHalfW = Math.max(3, Math.round(sampleW / (gridCols * 1.4)));
  const winHalfH = Math.max(3, Math.round(sampleH / (gridRows * 1.4)));

  for (let gy = 0; gy < gridRows; gy++) {
    const ny = marginY + ((gy + 0.5) / gridRows) * (1 - marginY * 2);
    const cy = Math.round(ny * sampleH);
    const y0 = Math.max(1, cy - winHalfH);
    const y1 = Math.min(sampleH - 2, cy + winHalfH);

    for (let gx = 0; gx < gridCols; gx++) {
      const nx = marginX + ((gx + 0.5) / gridCols) * (1 - marginX * 2);
      const cx = Math.round(nx * sampleW);
      const x0 = Math.max(1, cx - winHalfW);
      const x1 = Math.min(sampleW - 2, cx + winHalfW);

      let edgeSum = 0;
      let lumaSum = 0;
      let lumaSqSum = 0;
      let colorSum = 0;
      let count = 0;

      for (let py = y0; py <= y1; py++) {
        const row = py * sampleW;
        for (let px = x0; px <= x1; px++) {
          const i = row + px;
          const idx = i * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          edgeSum += grad[i];
          const lv = luma[i];
          lumaSum += lv;
          lumaSqSum += lv * lv;

          // Distance from global palette mean + local chromatic saturation
          const dr = r - meanR;
          const dg = g - meanG;
          const db = b - meanB;
          const meanDist = Math.sqrt(dr * dr + dg * dg + db * db);
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC > 0 ? ((maxC - minC) / maxC) * 120 : 0;
          colorSum += meanDist * 0.72 + sat * 0.28;
          count++;
        }
      }

      if (count === 0) continue;
      const edgeAvg = edgeSum / count;
      const lumaMean = lumaSum / count;
      const lumaStd = Math.sqrt(Math.max(0, lumaSqSum / count - lumaMean * lumaMean));
      const colorAvg = colorSum / count;

      if (edgeAvg > maxEdge) maxEdge = edgeAvg;
      if (lumaStd > maxContrast) maxContrast = lumaStd;
      if (colorAvg > maxColor) maxColor = colorAvg;

      candidates.push({
        x: nx,
        y: ny,
        edgeScore: edgeAvg,
        contrastScore: lumaStd,
        colorScore: colorAvg,
        totalScore: 0,
      });
    }
  }

  for (const c of candidates) {
    const eNorm = c.edgeScore / maxEdge;
    const cNorm = c.contrastScore / maxContrast;
    const colNorm = c.colorScore / maxColor;
    // Gentle pictorial composition prior (slightly favors inner visual harmony without suppressing corners)
    const distFromCenter = Math.hypot(c.x - 0.5, c.y - 0.5);
    const compWeight = 1.12 - distFromCenter * 0.22;
    c.totalScore = (eNorm * 0.48 + cNorm * 0.26 + colNorm * 0.26) * compWeight;
  }

  candidates.sort((a, b) => b.totalScore - a.totalScore);

  // Non-Maximum Suppression for 3 well-separated focal points
  const selected: CandidateCell[] = [];
  const minDistPrimary = aspectRatio >= 1.8 || aspectRatio <= 0.6 ? 0.22 : 0.27;

  const pickWithThreshold = (minDist: number) => {
    for (const cand of candidates) {
      if (selected.length >= 3) break;
      const tooClose = selected.some((s) => {
        // Aspect-weighted Euclidean distance so tall/wide scrolls separate naturally
        const dx = (cand.x - s.x) * Math.min(1.6, Math.max(0.7, aspectRatio));
        const dy = (cand.y - s.y) * Math.min(1.6, Math.max(0.7, 1 / aspectRatio));
        return Math.hypot(dx, dy) < minDist;
      });
      if (!tooClose) {
        selected.push(cand);
      }
    }
  };

  pickWithThreshold(minDistPrimary);
  if (selected.length < 3) {
    pickWithThreshold(0.16);
  }

  if (selected.length < 3) {
    return buildFallbackGoldenCruise(artworkId, aspectRatio, isHandscroll);
  }

  // Order selected focal points into a smooth documentary camera sweep
  if (isHandscroll || aspectRatio >= 1.9) {
    // Traditional Chinese handscroll right-to-left reading flow
    selected.sort((a, b) => b.x - a.x);
  } else if (aspectRatio < 0.78) {
    // Vertical hanging scroll / portrait top-to-bottom sweep
    selected.sort((a, b) => a.y - b.y);
  } else {
    // Standard landscape / oil canvas left-to-right documentary sweep
    selected.sort((a, b) => a.x - b.x);
  }

  const baseZoom = aspectRatio >= 2.0 ? 3.8 : aspectRatio <= 0.6 ? 3.4 : 3.1;

  return selected.map((pt, idx) => ({
    id: `${artworkId}-cruise-${idx + 1}`,
    x: Number(clamp(pt.x, 0.14, 0.86).toFixed(3)),
    y: Number(clamp(pt.y, 0.14, 0.86).toFixed(3)),
    zoom: Number(clamp(baseZoom + (idx === 1 ? 0.35 : 0), 2.8, 4.2).toFixed(1)),
  }));
}

/**
 * Computes (or retrieves cached) 3 visually salient documentary micro-cruise points
 * completely inside the user's browser — zero network AI API calls, zero latency after cache.
 */
export async function detectVisualHotspots(
  artworkId: string,
  imageUrl: string,
  width = 1600,
  height = 1200,
  isHandscroll = false
): Promise<SilentCruisePoint[]> {
  const cached = cruiseCache.get(artworkId);
  if (cached) return cached;

  const aspectRatio = width / Math.max(1, height);

  try {
    const img = await loadProxiedThumbnail(imageUrl);
    const points = analyzeImagePixels(img, artworkId, isHandscroll);
    if (cruiseCache.size > 200) cruiseCache.clear();
    cruiseCache.set(artworkId, points);
    return points;
  } catch {
    const fallback = buildFallbackGoldenCruise(artworkId, aspectRatio, isHandscroll);
    cruiseCache.set(artworkId, fallback);
    return fallback;
  }
}
