import { useCallback, useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import { motion } from 'motion/react';
import { Download, Loader2, Move, RotateCcw, X } from 'lucide-react';
import type { Artwork } from '../data/artworks';
import {
  getPosterDimensions,
  renderMicroPoster,
  type ExportFormat,
  type NormalizedCropRect,
  type PosterAspect,
} from '../utils/microPosterCanvas';

interface MicroSliceStudioModalProps {
  artwork: Artwork;
  dominantColors: string[];
  initialCrop: NormalizedCropRect;
  onClose: () => void;
  onNotify: (message: string, swatchColor?: string) => void;
}

const ASPECT_OPTIONS: Array<{ id: PosterAspect; label: string; sub: string }> = [
  { id: '3:4', label: '3:4', sub: '竖版展卡' },
  { id: '9:16', label: '9:16', sub: '全屏壁纸' },
  { id: '1:1', label: '1:1', sub: '典藏方卡' },
];

const FORMAT_OPTIONS: Array<{ id: ExportFormat; label: string; desc: string }> = [
  { id: 'png', label: 'PNG 无损', desc: '档案级无压缩' },
  { id: 'jpeg', label: 'JPG 超清', desc: '社交平台直出' },
];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function MicroSliceStudioModal({
  artwork,
  dominantColors,
  initialCrop,
  onClose,
  onNotify,
}: MicroSliceStudioModalProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originCx: number;
    originCy: number;
  } | null>(null);

  const [aspect, setAspect] = useState<PosterAspect>('3:4');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [crop, setCrop] = useState<NormalizedCropRect>(initialCrop);
  const [showLocator, setShowLocator] = useState<boolean>(true);
  const [showPlacard, setShowPlacard] = useState<boolean>(true);
  const [visitorNote, setVisitorNote] = useState<string>('');
  const [filmGrain, setFilmGrain] = useState<number>(0.12);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Clean CORS-free artwork image loaded through same-origin /api/image-proxy
  const [artworkImage, setArtworkImage] = useState<HTMLImageElement | null>(null);
  const [isLoadingArtwork, setIsLoadingArtwork] = useState<boolean>(true);
  const [artworkError, setArtworkError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    setIsLoadingArtwork(true);
    setArtworkError(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    const proxiedUrl = `/api/image-proxy?url=${encodeURIComponent(artwork.imageUrl)}`;

    img.onload = () => {
      if (cancelled) return;
      setArtworkImage(img);
      setIsLoadingArtwork(false);
    };

    img.onerror = () => {
      if (cancelled) return;
      if (artwork.thumbnailUrl && artwork.thumbnailUrl !== artwork.imageUrl) {
        const fallbackImg = new Image();
        fallbackImg.crossOrigin = 'anonymous';
        fallbackImg.onload = () => {
          if (cancelled) return;
          setArtworkImage(fallbackImg);
          setIsLoadingArtwork(false);
        };
        fallbackImg.onerror = () => {
          if (cancelled) return;
          setArtworkError('高清画作母版暂未响应，请关闭后重试或切换其他馆藏。');
          setIsLoadingArtwork(false);
        };
        fallbackImg.src = `/api/image-proxy?url=${encodeURIComponent(artwork.thumbnailUrl)}`;
      } else {
        setArtworkError('高清画作母版暂未响应，请关闭后重试。');
        setIsLoadingArtwork(false);
      }
    };

    img.src = proxiedUrl;
    return () => {
      cancelled = true;
    };
  }, [artwork.imageUrl, artwork.thumbnailUrl]);

  // Real-time 60fps preview rendering
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !artworkImage) return;

    const raf = window.requestAnimationFrame(() => {
      renderMicroPoster(canvas, {
        aspect,
        artwork,
        artworkImage,
        dominantColors,
        crop,
        showLocator,
        showPlacard,
        visitorNote,
        filmGrain,
        quality: 'preview',
      });
    });

    return () => window.cancelAnimationFrame(raf);
  }, [aspect, artwork, artworkImage, dominantColors, crop, showLocator, showPlacard, visitorNote, filmGrain]);

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originCx: crop.cx,
      originCy: crop.cy,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const state = dragStateRef.current;
    const canvas = previewCanvasRef.current;
    if (!state?.active || !canvas) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxNorm = (e.clientX - state.startX) / rect.width;
    const dyNorm = (e.clientY - state.startY) / rect.height;
    const sensitivity = 1 / Math.max(1, crop.zoom);

    setCrop((prev) => ({
      ...prev,
      cx: clamp(state.originCx - dxNorm * sensitivity, 0.04, 0.96),
      cy: clamp(state.originCy - dyNorm * sensitivity, 0.04, 0.96),
    }));
  };

  const handlePointerUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current;
    if (canvas && dragStateRef.current?.pointerId === e.pointerId) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if not captured
      }
    }
    dragStateRef.current = null;
  };

  const handleWheelZoom = (e: WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setCrop((prev) => ({
      ...prev,
      zoom: Number(clamp(prev.zoom + delta, 1, 6).toFixed(2)),
    }));
  };

  const handleExport2K = useCallback(() => {
    if (!artworkImage || isExporting) return;

    setIsExporting(true);
    window.setTimeout(() => {
      try {
        const exportCanvas = document.createElement('canvas');
        renderMicroPoster(exportCanvas, {
          aspect,
          artwork,
          artworkImage,
          dominantColors,
          crop,
          showLocator,
          showPlacard,
          visitorNote,
          filmGrain,
          quality: '2k',
        });

        const mime = exportFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
        const ext = exportFormat === 'jpeg' ? 'jpg' : 'png';
        const dataUrl = exportCanvas.toDataURL(mime, exportFormat === 'jpeg' ? 0.96 : 1.0);

        const safeSlug = (artwork.catalogNo || artwork.id)
          .toLowerCase()
          .replace(/[^a-z0-9-_]+/g, '-')
          .slice(0, 42);
        const filename = `gemen-micro-slice-2k-${safeSlug}-${aspect.replace(':', 'x')}.${ext}`;

        const link = document.createElement('a');
        link.href = dataUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        const dims = getPosterDimensions(aspect, '2k');
        onNotify(
          `已导出 2K 超清显微切片卡（${dims.width}×${dims.height} ${ext.toUpperCase()}）`
        );
      } catch {
        onNotify('2K 切片卡导出失败，请稍后重试');
      } finally {
        setIsExporting(false);
      }
    }, 30);
  }, [
    artwork,
    artworkImage,
    aspect,
    crop,
    dominantColors,
    exportFormat,
    filmGrain,
    isExporting,
    onNotify,
    showLocator,
    showPlacard,
    visitorNote,
  ]);

  const exportDims = getPosterDimensions(aspect, '2k');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 bg-[#0B0B0C]/94 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="GEMEN ART STUDIO · 显微切片鉴赏卡"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[1140px] max-h-[94vh] bg-[#141416] border border-[#262629] rounded-none flex flex-col lg:flex-row overflow-hidden"
      >
        {/* Left Stage: Interactive Preview Canvas (Drag to Pan / Scroll to Zoom) */}
        <div className="relative flex-1 min-h-[340px] lg:min-h-[640px] bg-[#0B0B0C] flex flex-col items-center justify-center p-4 sm:p-7 overflow-hidden">
          {isLoadingArtwork ? (
            <div className="flex flex-col items-center justify-center text-center py-16">
              <Loader2 className="w-6 h-6 text-[#C5A059] animate-spin mb-3" strokeWidth={1.5} />
              <p className="font-serif text-sm text-[#F4F4F0]">正在载入馆藏超清原画...</p>
              <p className="text-[11px] text-[#8E8E93] mt-1">
                {artwork.curatedTitleZh || artwork.titleZh}
              </p>
            </div>
          ) : artworkError ? (
            <div className="text-center max-w-sm px-6">
              <p className="font-serif text-base text-[#F4F4F0]">画作暂未完成加载</p>
              <p className="text-xs text-[#8E8E93] mt-2 leading-relaxed">{artworkError}</p>
            </div>
          ) : (
            <>
              <div className="relative flex items-center justify-center max-w-full max-h-full">
                <canvas
                  ref={previewCanvasRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onWheel={handleWheelZoom}
                  className="max-h-[54vh] lg:max-h-[76vh] max-w-full w-auto h-auto border border-[#262629] touch-none cursor-grab active:cursor-grabbing block"
                />
              </div>

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#8E8E93]">
                <span className="inline-flex items-center gap-1.5">
                  <Move className="w-3 h-3 text-[#C5A059]" strokeWidth={1.5} />
                  <span>直接拖拽画布平移微距取景 · 滚轮调节放大倍率</span>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Right Panel: Pure Micro-Slice Collector Card Controls */}
        <div className="w-full lg:w-[396px] border-t lg:border-t-0 lg:border-l border-[#262629] bg-[#141416] flex flex-col max-h-[44vh] lg:max-h-none">
          {/* Single-Purpose Studio Header (No Tab Switcher) */}
          <div className="h-16 px-6 border-b border-[#262629] flex items-center justify-between shrink-0">
            <div>
              <p className="text-[10px] tracking-[0.14em] text-[#C5A059] uppercase">
                GEMEN ART STUDIO
              </p>
              <h2 className="font-serif text-base text-[#F4F4F0] leading-tight mt-0.5">
                显微切片鉴赏卡
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭显微切片工坊"
              className="w-8 h-8 flex items-center justify-center text-[#8E8E93] hover:text-[#F4F4F0] border border-transparent hover:border-[#262629] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>

          {/* Scrollable Curatorial Edition Controls */}
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
            {/* 1. Micro-Slice Framing */}
            <div className="space-y-4 pb-5 border-b border-[#262629]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] tracking-[0.1em] text-[#C5A059] uppercase">
                  显微取景 · MICRO FRAMING
                </span>
                <button
                  type="button"
                  onClick={() => setCrop(initialCrop)}
                  className="text-[11px] text-[#8E8E93] hover:text-[#C5A059] inline-flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3 h-3" strokeWidth={1.5} />
                  <span>复原视角</span>
                </button>
              </div>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#8E8E93]">微距笔触放大倍率</span>
                  <span className="text-[#C5A059] tabular-nums">{crop.zoom.toFixed(1)}×</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={0.1}
                  value={crop.zoom}
                  onChange={(e) =>
                    setCrop((prev) => ({ ...prev, zoom: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-[#C5A059] cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#8E8E93]">银盐胶片微粒</span>
                  <span className="text-[#F4F4F0] tabular-nums">
                    {Math.round(filmGrain * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={filmGrain}
                  onChange={(e) => setFilmGrain(parseFloat(e.target.value))}
                  className="w-full accent-[#C5A059] cursor-pointer"
                />
              </label>
            </div>

            {/* 2. Exhibition Placard & Optional Collector Footnote */}
            <div className="space-y-4 pb-5 border-b border-[#262629]">
              <span className="block text-[11px] tracking-[0.1em] text-[#8E8E93] uppercase">
                展签排版与注脚 · PLACARD
              </span>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowPlacard((v) => !v)}
                  className={`w-full py-2.5 px-3 border text-xs rounded-none transition-colors cursor-pointer text-left flex items-center justify-between ${
                    showPlacard
                      ? 'border-[#C5A059] bg-[#0B0B0C] text-[#F4F4F0]'
                      : 'border-[#262629] text-[#8E8E93] hover:text-[#F4F4F0]'
                  }`}
                >
                  <span>美术馆黑色展签与色彩指纹</span>
                  <span className="text-[11px] text-[#C5A059]">
                    {showPlacard ? '已开启' : '纯图模式'}
                  </span>
                </button>

                {showPlacard && (
                  <button
                    type="button"
                    onClick={() => setShowLocator((v) => !v)}
                    className={`w-full py-2.5 px-3 border text-xs rounded-none transition-colors cursor-pointer text-left flex items-center justify-between ${
                      showLocator
                        ? 'border-[#C5A059] bg-[#0B0B0C] text-[#F4F4F0]'
                        : 'border-[#262629] text-[#8E8E93] hover:text-[#F4F4F0]'
                    }`}
                  >
                    <span>展签右侧原画定位小地图</span>
                    <span className="text-[11px] text-[#C5A059]">
                      {showLocator ? '已开启' : '已隐藏'}
                    </span>
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <label htmlFor="gemen-visitor-note" className="text-[#8E8E93]">
                    观展注脚 / 署名
                  </label>
                  <span className="text-[#8E8E93] tabular-nums">{visitorNote.length} / 24</span>
                </div>
                <input
                  id="gemen-visitor-note"
                  type="text"
                  maxLength={24}
                  value={visitorNote}
                  onChange={(e) => setVisitorNote(e.target.value.slice(0, 24))}
                  placeholder="留下一句观展注脚或署名（选填）"
                  className="w-full h-10 px-3 bg-[#0B0B0C] border border-[#262629] focus:border-[#C5A059] text-xs text-[#F4F4F0] placeholder:text-[#8E8E93]/65 rounded-none outline-none transition-colors"
                />
              </div>
            </div>

            {/* 3. Pure Museum Aspect Ratio & Output Format */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] tracking-[0.1em] text-[#8E8E93] uppercase">
                  出版画幅与格式 · EDITION
                </span>
                <span className="text-[10px] text-[#8E8E93] tabular-nums">
                  {exportDims.width} × {exportDims.height} px
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {ASPECT_OPTIONS.map((opt) => {
                  const active = aspect === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAspect(opt.id)}
                      className={`py-2.5 px-2 border rounded-none text-center transition-colors cursor-pointer ${
                        active
                          ? 'border-[#C5A059] bg-[#0B0B0C] text-[#F4F4F0]'
                          : 'border-[#262629] text-[#8E8E93] hover:border-[#3E3E44] hover:text-[#F4F4F0]'
                      }`}
                    >
                      <div className="text-xs font-medium tabular-nums">{opt.label}</div>
                      <div className="text-[10px] text-[#8E8E93] mt-0.5">{opt.sub}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {FORMAT_OPTIONS.map((fmt) => {
                  const active = exportFormat === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setExportFormat(fmt.id)}
                      className={`py-2 px-3 border rounded-none text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#C5A059] bg-[#0B0B0C] text-[#F4F4F0]'
                          : 'border-[#262629] text-[#8E8E93] hover:border-[#3E3E44] hover:text-[#F4F4F0]'
                      }`}
                    >
                      <div className="text-xs font-medium">{fmt.label}</div>
                      <div className="text-[10px] text-[#8E8E93] mt-0.5">{fmt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Sticky 2K Export Footer */}
          <div className="p-5 border-t border-[#262629] bg-[#0B0B0C]/70 shrink-0 space-y-2">
            <button
              type="button"
              onClick={handleExport2K}
              disabled={!artworkImage || isLoadingArtwork || isExporting}
              className="w-full h-11 bg-[#C5A059] hover:bg-[#D4B06A] text-[#0B0B0C] text-xs font-medium tracking-[0.06em] rounded-none transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
                  <span>正在渲染 2K 超清藏品卡...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>导出 2K 超清显微切片卡</span>
                </>
              )}
            </button>
            <p className="text-[10px] text-center text-[#8E8E93] tabular-nums">
              2K 出版级本地渲染 · {exportDims.width}×{exportDims.height} · 免费无限制导出
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
