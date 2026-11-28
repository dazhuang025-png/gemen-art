import type { Artwork } from '../data/artworks';
import { formatArtistDisplay, formatDateZh } from './artDictionary';

export type PosterAspect = '3:4' | '9:16' | '1:1';
export type ExportFormat = 'png' | 'jpeg';

export interface NormalizedCropRect {
  /** Center X in normalized image coords [0..1] */
  cx: number;
  /** Center Y in normalized image coords [0..1] */
  cy: number;
  /** Zoom multiplier >= 1 */
  zoom: number;
}

export interface MicroPosterOptions {
  aspect: PosterAspect;
  artwork: Artwork;
  artworkImage: HTMLImageElement;
  dominantColors: string[];
  crop: NormalizedCropRect;
  showLocator: boolean;
  showPlacard: boolean;
  /** Optional collector inscription / exhibition note (max 24 chars) */
  visitorNote?: string;
  /** Subtle analog film grain [0..1] */
  filmGrain: number;
  /** 'preview' renders at 1080 base width for 60fps interaction; '2k' renders archival 2K export */
  quality?: 'preview' | '2k';
}

export function getPosterDimensions(
  aspect: PosterAspect,
  quality: 'preview' | '2k' = 'preview'
): { width: number; height: number; baseWidth: number; baseHeight: number } {
  const base =
    aspect === '9:16'
      ? { baseWidth: 1080, baseHeight: 1920 }
      : aspect === '1:1'
      ? { baseWidth: 1080, baseHeight: 1080 }
      : { baseWidth: 1080, baseHeight: 1440 };

  if (quality === '2k') {
    if (aspect === '9:16') {
      return { width: 1440, height: 2560, ...base };
    }
    if (aspect === '1:1') {
      return { width: 2048, height: 2048, ...base };
    }
    // 3:4 archival vertical card: 1800 x 2400 (true 2K crisp print & mobile display)
    return { width: 1800, height: 2400, ...base };
  }

  return { width: base.baseWidth, height: base.baseHeight, ...base };
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function fitEllipsisText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (maxWidth <= 20) return '';
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 1 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

/**
 * Computes exact source image sub-rectangle for Micro-Slice framing.
 */
export function computeSourceCropPixels(
  imgW: number,
  imgH: number,
  frameW: number,
  frameH: number,
  crop: NormalizedCropRect
): {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  nx: number;
  ny: number;
  nw: number;
  nh: number;
} {
  const frameAspect = frameW / frameH;
  const imgAspect = imgW / imgH;

  let baseSw: number;
  let baseSh: number;
  if (imgAspect > frameAspect) {
    baseSh = imgH;
    baseSw = imgH * frameAspect;
  } else {
    baseSw = imgW;
    baseSh = imgW / frameAspect;
  }

  const safeZoom = clamp(crop.zoom, 1, 8);
  const sw = baseSw / safeZoom;
  const sh = baseSh / safeZoom;

  const halfW = sw / 2;
  const halfH = sh / 2;
  const centerX = clamp(crop.cx * imgW, halfW, Math.max(halfW, imgW - halfW));
  const centerY = clamp(crop.cy * imgH, halfH, Math.max(halfH, imgH - halfH));

  const sx = clamp(centerX - halfW, 0, Math.max(0, imgW - sw));
  const sy = clamp(centerY - halfH, 0, Math.max(0, imgH - sh));

  return {
    sx,
    sy,
    sw,
    sh,
    nx: sx / imgW,
    ny: sy / imgH,
    nw: sw / imgW,
    nh: sh / imgH,
  };
}

/**
 * Renders a publication-grade GEMEN ART Microscopic Slice Collector Card
 * onto the target HTMLCanvasElement (supports 1080 base preview and native 2K export).
 *
 * Layout principle:
 * - Upper painting micro-crop is 100% pure and unobstructed (zero overlay elements).
 * - Original artwork locator mini-map sits inside the right side of the obsidian exhibition
 *   placard band alongside the pigment fingerprint swatches.
 * - Optional visitor note / signature dynamically expands the placard only when provided.
 */
export function renderMicroPoster(
  targetCanvas: HTMLCanvasElement,
  opts: MicroPosterOptions
): void {
  const quality = opts.quality || 'preview';
  const { width, height, baseWidth, baseHeight } = getPosterDimensions(opts.aspect, quality);
  if (targetCanvas.width !== width) targetCanvas.width = width;
  if (targetCanvas.height !== height) targetCanvas.height = height;

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  const scale = width / baseWidth;
  const imgW = opts.artworkImage.naturalWidth || opts.artwork.width || 1600;
  const imgH = opts.artworkImage.naturalHeight || opts.artwork.height || 1200;
  const trimmedNote = (opts.visitorNote || '').trim().slice(0, 24);
  const hasNote = trimmedNote.length > 0;

  ctx.save();
  ctx.scale(scale, scale);

  // 1. Archival obsidian card ground (#0B0B0C)
  ctx.fillStyle = '#0B0B0C';
  ctx.fillRect(0, 0, baseWidth, baseHeight);

  // Compute main unobstructed artwork viewport in 1080-base coordinate space
  const pad = opts.showPlacard ? 44 : 0;
  const baseFooter =
    opts.aspect === '1:1' ? 276 : opts.aspect === '9:16' ? 324 : 296;
  const noteExtra = hasNote ? 36 : 0;
  const footerHeight = opts.showPlacard ? baseFooter + noteExtra : 0;

  const frameX = pad;
  const frameY = pad;
  const frameW = baseWidth - pad * 2;
  const frameH = baseHeight - pad - footerHeight;

  const cropPx = computeSourceCropPixels(imgW, imgH, frameW, frameH, opts.crop);

  // 2. Render 100% pure, unobstructed microscopic painting crop
  ctx.save();
  ctx.beginPath();
  ctx.rect(frameX, frameY, frameW, frameH);
  ctx.clip();

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    opts.artworkImage,
    cropPx.sx,
    cropPx.sy,
    cropPx.sw,
    cropPx.sh,
    frameX,
    frameY,
    frameW,
    frameH
  );

  // Optional subtle archival silver-halide micro-grain
  if (opts.filmGrain > 0.02) {
    const grainAlpha = Math.round(clamp(opts.filmGrain, 0, 1) * 14);
    ctx.fillStyle = `rgba(244, 244, 240, ${(grainAlpha / 255).toFixed(3)})`;
    let seed = 1337;
    const step = 6;
    for (let y = frameY; y < frameY + frameH; y += step) {
      for (let x = frameX; x < frameX + frameW; x += step) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        if ((seed & 7) === 0) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
  }
  ctx.restore();

  // Sharp 1px museum frame hairline around viewport when placard is shown
  if (opts.showPlacard) {
    ctx.strokeStyle = '#262629';
    ctx.lineWidth = 1;
    ctx.strokeRect(frameX + 0.5, frameY + 0.5, frameW - 1, frameH - 1);
  }

  // Full-bleed wallpaper mode (no bottom exhibition placard)
  if (!opts.showPlacard) {
    ctx.save();
    ctx.fillStyle = 'rgba(244, 244, 240, 0.62)';
    ctx.font = '500 15px "Noto Serif SC", Georgia, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = 10;
    const titleLabel = opts.artwork.curatedTitleZh || opts.artwork.titleZh;
    const fullBleedMark = hasNote
      ? `${trimmedNote}  ·  GEMEN ART`
      : `GEMEN ART  ·  ${titleLabel}`;
    ctx.fillText(fullBleedMark, baseWidth - 30, baseHeight - 26);
    ctx.restore();
    ctx.restore();
    return;
  }

  // 3. Exhibition Placard Band (Pure Swiss Museum Editorial Grid)
  const placardTop = frameY + frameH + 26;
  const leftX = pad;
  const rightX = baseWidth - pad;
  const contentW = rightX - leftX;
  const colophonY = baseHeight - 36;
  const dividerY = colophonY - 26;
  const placardBodyH = dividerY - placardTop;

  const swatches = (opts.dominantColors || []).slice(0, 5);
  const swSize = 15;
  const swGap = 7;
  const totalSwW =
    swatches.length > 0 ? swatches.length * swSize + (swatches.length - 1) * swGap : 0;

  let rightColumnReserve = 0;

  // Right Column: Relocation of Original Artwork Locator Mini-Map + Pigment Swatches
  if (opts.showLocator) {
    const maxMiniW = 156;
    const maxMiniH = Math.min(112, Math.max(76, placardBodyH - 54));
    const fullAspect = imgW / Math.max(1, imgH);

    let miniW: number;
    let miniH: number;
    if (fullAspect >= maxMiniW / maxMiniH) {
      miniW = maxMiniW;
      miniH = Math.max(36, Math.round(maxMiniW / fullAspect));
    } else {
      miniH = maxMiniH;
      miniW = Math.max(44, Math.round(maxMiniH * fullAspect));
    }

    const miniPad = 6;
    const boxW = miniW + miniPad * 2;
    const boxH = miniH + miniPad * 2;
    const colBlockW = Math.max(boxW, totalSwW);
    rightColumnReserve = colBlockW + 30;

    // Anchor mini-map flush-right at the top of the placard body
    const boxX = rightX - boxW;
    const boxY = placardTop + 2;

    ctx.save();
    ctx.fillStyle = '#141416';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#262629';
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX + 0.5, boxY + 0.5, boxW - 1, boxH - 1);

    const imgX = boxX + miniPad;
    const imgY = boxY + miniPad;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(opts.artworkImage, imgX, imgY, miniW, miniH);

    // Dim non-selected painting regions
    ctx.fillStyle = 'rgba(11, 11, 12, 0.52)';
    ctx.fillRect(imgX, imgY, miniW, miniH);

    // Highlight exact active micro-slice rectangle in full fidelity
    const locX = imgX + cropPx.nx * miniW;
    const locY = imgY + cropPx.ny * miniH;
    const locW = Math.max(7, cropPx.nw * miniW);
    const locH = Math.max(7, cropPx.nh * miniH);

    ctx.save();
    ctx.beginPath();
    ctx.rect(locX, locY, locW, locH);
    ctx.clip();
    ctx.drawImage(opts.artworkImage, imgX, imgY, miniW, miniH);
    ctx.restore();

    ctx.strokeStyle = '#C5A059';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(locX, locY, locW, locH);

    // Pigment Fingerprint Swatches neatly aligned below the locator mini-map
    if (swatches.length > 0) {
      let sx = rightX - totalSwW;
      const sy = boxY + boxH + 14;
      for (const hex of swatches) {
        ctx.fillStyle = hex;
        ctx.fillRect(sx, sy, swSize, swSize);
        ctx.strokeStyle = 'rgba(244, 244, 240, 0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx + 0.5, sy + 0.5, swSize - 1, swSize - 1);
        sx += swSize + swGap;
      }
    }
    ctx.restore();
  } else if (swatches.length > 0) {
    // When locator is hidden, pigment swatches align cleanly top-right
    rightColumnReserve = totalSwW + 24;
    ctx.save();
    let sx = rightX - totalSwW;
    const sy = placardTop + 2;
    for (const hex of swatches) {
      ctx.fillStyle = hex;
      ctx.fillRect(sx, sy, swSize, swSize);
      ctx.strokeStyle = 'rgba(244, 244, 240, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(sx + 0.5, sy + 0.5, swSize - 1, swSize - 1);
      sx += swSize + swGap;
    }
    ctx.restore();
  }

  // Left Column: Typographic Hierarchy
  const leftMaxW = contentW - rightColumnReserve;

  ctx.save();
  // Eyebrow micro-magnification badge
  ctx.fillStyle = '#C5A059';
  ctx.font = '500 13px "Inter", "PingFang SC", sans-serif';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(
    fitEllipsisText(ctx, `MICROSCOPIC SLICE  ·  ${opts.crop.zoom.toFixed(1)}× DETAIL`, leftMaxW),
    leftX,
    placardTop + 2
  );

  // Masterpiece Primary Title
  const displayTitle = opts.artwork.curatedTitleZh || opts.artwork.titleZh;
  ctx.fillStyle = '#F4F4F0';
  ctx.font = '600 34px "Noto Serif SC", "Songti SC", Georgia, serif';
  ctx.fillText(fitEllipsisText(ctx, displayTitle, leftMaxW), leftX, placardTop + 30);

  // Artist · Date · Museum Archive
  const artistDisplay = formatArtistDisplay(opts.artwork.artistEn, opts.artwork.artistZh);
  const dateDisplay = formatDateZh(opts.artwork.year);
  const metaLine = `${artistDisplay.primary}  ·  ${dateDisplay}  ·  ${opts.artwork.collection}`;
  ctx.fillStyle = '#8E8E93';
  ctx.font = '400 16px "Inter", "PingFang SC", sans-serif';
  ctx.fillText(fitEllipsisText(ctx, metaLine, leftMaxW), leftX, placardTop + 80);

  // English Title & Catalog ID
  const secondLineText =
    opts.artwork.titleEn &&
    opts.artwork.titleEn.trim().toLowerCase() !== displayTitle.trim().toLowerCase()
      ? `${opts.artwork.titleEn}  ·  ${opts.artwork.catalogNo}`
      : `${opts.artwork.collectionZh}  ·  ${opts.artwork.catalogNo}`;
  ctx.fillStyle = 'rgba(142, 142, 147, 0.72)';
  ctx.font = 'italic 14px Georgia, "Noto Serif SC", serif';
  ctx.fillText(fitEllipsisText(ctx, secondLineText, leftMaxW), leftX, placardTop + 109);

  // Optional Exhibition Footnote / Collector Signature (only rendered when filled)
  if (hasNote) {
    const noteY = placardTop + 144;
    // Delicate museum-gold vertical accent hairline
    ctx.fillStyle = '#C5A059';
    ctx.fillRect(leftX, noteY + 2, 1.5, 16);

    ctx.fillStyle = 'rgba(244, 244, 240, 0.86)';
    ctx.font = '300 16px "Noto Serif SC", "Songti SC", Georgia, serif';
    ctx.fillText(fitEllipsisText(ctx, trimmedNote, contentW - 14), leftX + 12, noteY);
  }

  // Bottom Colophon Hairline & Archival Imprint
  ctx.strokeStyle = '#262629';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(leftX, dividerY);
  ctx.lineTo(rightX, dividerY);
  ctx.stroke();

  ctx.fillStyle = 'rgba(244, 244, 240, 0.78)';
  ctx.font = '500 15px "Noto Serif SC", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('GEMEN ART · 歌门艺术数字美术馆', leftX, colophonY);

  ctx.fillStyle = '#8E8E93';
  ctx.font = '400 14px "Inter", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('gemen-art.cc.cd  ·  CC0 ARCHIVE', rightX, colophonY);
  ctx.restore();

  ctx.restore();
}
