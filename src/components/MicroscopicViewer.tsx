import { useCallback, useEffect, useRef, useState } from 'react';
import OpenSeadragon from 'openseadragon';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  Languages,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  RotateCcw,
} from 'lucide-react';
import type { Artwork } from '../data/artworks';
import { extractDominantColors } from '../utils/extractPalette';
import {
  formatArtistDisplay,
  formatDateZh,
  formatMediumZh,
  hasLongEnglishPassage,
} from '../utils/artDictionary';

interface MicroscopicViewerProps {
  artwork: Artwork;
  artworks: Artwork[];
  isModalOpen: boolean;
  isShortlisted: boolean;
  onBack: () => void;
  onSelectArtwork: (artwork: Artwork) => void;
  onOpenPatronage: (artwork: Artwork) => void;
  onToggleShortlist: (artwork: Artwork) => void;
  onNotify: (message: string, swatchColor?: string) => void;
}

export function MicroscopicViewer({
  artwork,
  artworks,
  isModalOpen,
  isShortlisted,
  onBack,
  onSelectArtwork,
  onOpenPatronage,
  onToggleShortlist,
  onNotify,
}: MicroscopicViewerProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const osdContainerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<OpenSeadragon.Viewer | null>(null);

  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [zoomFactor, setZoomFactor] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeHex, setActiveHex] = useState<string | null>(null);
  const [dominantColors, setDominantColors] = useState<string[]>(artwork.colors);
  const [isExtractingColors, setIsExtractingColors] = useState(false);

  // On-demand translation state (never auto-loaded)
  const [translationsCache, setTranslationsCache] = useState<Record<string, string>>({});
  const [isTranslationExpanded, setIsTranslationExpanded] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const currentIndex = Math.max(
    0,
    artworks.findIndex((item) => item.id === artwork.id)
  );
  const prevArtwork = artworks[(currentIndex - 1 + artworks.length) % artworks.length] || artwork;
  const nextArtwork = artworks[(currentIndex + 1) % artworks.length] || artwork;

  const displayTitle = artwork.curatedTitleZh || artwork.titleZh;
  const showEnglishSubtitle =
    Boolean(artwork.titleEn) &&
    artwork.titleEn.trim().toLowerCase() !== displayTitle.trim().toLowerCase();
  const artistDisplay = formatArtistDisplay(artwork.artistEn, artwork.artistZh);
  const mediumDisplay = formatMediumZh(artwork.medium);
  const dateDisplay = formatDateZh(artwork.year);

  const hasStructuredBilingual = Boolean(
    artwork.curatorialIntroZh || artwork.brushworkAnalysisZh
  );
  const canTranslateNote =
    !hasStructuredBilingual && hasLongEnglishPassage(artwork.curatorialNote);
  const cachedTranslation = translationsCache[artwork.id];

  // Collapse on-demand translation when switching artworks
  useEffect(() => {
    setIsTranslationExpanded(false);
    setIsTranslating(false);
    setTranslateError(null);
  }, [artwork.id]);

  // Dynamically extract 5 dominant pigment colors when viewing live archive artworks
  useEffect(() => {
    let cancelled = false;
    if (artwork.colors && artwork.colors.length > 0) {
      setDominantColors(artwork.colors);
      setIsExtractingColors(false);
      return;
    }

    setDominantColors([]);
    setIsExtractingColors(true);
    extractDominantColors(artwork.id, artwork.thumbnailUrl || artwork.imageUrl).then((palette) => {
      if (cancelled) return;
      setDominantColors(
        palette.length > 0
          ? palette
          : ['#141416', '#3A3A3F', '#8E8E93', '#C5A059', '#F4F4F0']
      );
      setIsExtractingColors(false);
    });

    return () => {
      cancelled = true;
    };
  }, [artwork.id, artwork.colors, artwork.thumbnailUrl, artwork.imageUrl]);

  // Initialize OpenSeadragon instance whenever the active artwork changes
  useEffect(() => {
    const container = osdContainerRef.current;
    if (!container) return;

    setIsLoading(true);
    setLoadFailed(false);
    setZoomFactor(1);
    setActiveHex(null);

    const isDesktop = window.innerWidth >= 640;

    const viewer = OpenSeadragon({
      element: container,
      tileSources: {
        type: 'image',
        url: artwork.imageUrl,
        buildPyramid: false,
      } as unknown as OpenSeadragon.TileSourceOptions,
      drawer: 'canvas',
      crossOriginPolicy: false,
      ajaxWithCredentials: false,
      showNavigationControl: false,
      showNavigator: false,
      animationTime: 0.8,
      blendTime: 0.25,
      springStiffness: 6.5,
      maxZoomPixelRatio: 8,
      minZoomImageRatio: 0.7,
      visibilityRatio: 0.5,
      constrainDuringPan: false,
      zoomPerScroll: 1.25,
      zoomPerClick: 1.6,
      homeFillsViewer: false,
      viewportMargins: {
        top: 72,
        bottom: 72,
        left: isDesktop ? 48 : 24,
        right: isDesktop ? 424 : 24,
      },
      gestureSettingsMouse: {
        scrollToZoom: true,
        clickToZoom: false,
        dblClickToZoom: true,
        pinchToZoom: true,
        flickEnabled: true,
      },
      gestureSettingsTouch: {
        pinchToZoom: true,
        dblClickToZoom: true,
        flickEnabled: true,
      },
    } as OpenSeadragon.Options);

    viewerRef.current = viewer;

    const updateZoomReadout = () => {
      if (!viewer.viewport) return;
      const homeZoom = viewer.viewport.getHomeZoom();
      const currentZoom = viewer.viewport.getZoom(true);
      if (homeZoom > 0) {
        const ratio = Math.max(0.5, currentZoom / homeZoom);
        setZoomFactor(ratio);
      }
    };

    viewer.addHandler('open', () => {
      setIsLoading(false);
      setLoadFailed(false);
      updateZoomReadout();
    });

    viewer.addHandler('zoom', updateZoomReadout);
    viewer.addHandler('animation', updateZoomReadout);

    viewer.addHandler('open-failed', () => {
      setIsLoading(false);
      setLoadFailed(true);
    });

    return () => {
      viewer.destroy();
      viewerRef.current = null;
    };
  }, [artwork.id, artwork.imageUrl, retryCount]);

  // Rebalance OpenSeadragon viewport margins when toggling the right curatorial drawer
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer?.viewport) return;
    const isDesktop = window.innerWidth >= 640;
    const viewport = viewer.viewport as OpenSeadragon.Viewport & {
      setMargins?: (margins: { top: number; bottom: number; left: number; right: number }) => void;
    };
    if (typeof viewport.setMargins === 'function') {
      viewport.setMargins({
        top: isPanelOpen ? 72 : 48,
        bottom: isPanelOpen ? 72 : 48,
        left: isDesktop ? 48 : 24,
        right: isDesktop && isPanelOpen ? 424 : isDesktop ? 48 : 24,
      });
    }
  }, [isPanelOpen]);

  // Sync fullscreen state
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleZoomIn = useCallback(() => {
    const viewer = viewerRef.current;
    if (!viewer?.viewport) return;
    viewer.viewport.zoomBy(1.55);
    viewer.viewport.applyConstraints();
  }, []);

  const handleZoomOut = useCallback(() => {
    const viewer = viewerRef.current;
    if (!viewer?.viewport) return;
    viewer.viewport.zoomBy(0.65);
    viewer.viewport.applyConstraints();
  }, []);

  const handleReset = useCallback(() => {
    const viewer = viewerRef.current;
    if (!viewer?.viewport) return;
    viewer.viewport.goHome();
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      } else {
        setIsPanelOpen(false);
        onNotify('已为您收起侧边信息栏以获得纯净全览视野');
      }
    } catch {
      setIsPanelOpen((prev) => !prev);
      onNotify('当前窗口限制系统全屏，已为您切换沉浸画布模式');
    }
  }, [onNotify]);

  const handleToggleTranslation = useCallback(async () => {
    if (isTranslating) return;

    if (isTranslationExpanded) {
      setIsTranslationExpanded(false);
      return;
    }

    if (cachedTranslation) {
      setIsTranslationExpanded(true);
      setTranslateError(null);
      return;
    }

    setIsTranslating(true);
    setTranslateError(null);
    const targetId = artwork.id;

    try {
      const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: artwork.curatorialNote,
          title: artwork.titleEn,
          artist: artwork.artistEn,
        }),
      });
      if (!res.ok) {
        throw new Error('Translation failed');
      }
      const data = (await res.json()) as { translation?: string };
      const translated = data.translation?.trim();
      if (!translated) {
        throw new Error('Empty translation');
      }
      setTranslationsCache((prev) => ({ ...prev, [targetId]: translated }));
      setIsTranslationExpanded(true);
    } catch {
      setTranslateError('译文暂未加载成功，请稍后重试。');
    } finally {
      setIsTranslating(false);
    }
  }, [
    isTranslating,
    isTranslationExpanded,
    cachedTranslation,
    artwork.id,
    artwork.curatorialNote,
    artwork.titleEn,
    artwork.artistEn,
  ]);

  // Keyboard shortcuts for curatorial inspection
  useEffect(() => {
    if (isModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Escape') {
        onBack();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleReset();
      } else if (e.key === 'i' || e.key === 'I') {
        setIsPanelOpen((prev) => !prev);
      } else if (e.key === 'ArrowLeft' && artworks.length > 1) {
        onSelectArtwork(prevArtwork);
      } else if (e.key === 'ArrowRight' && artworks.length > 1) {
        onSelectArtwork(nextArtwork);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isModalOpen,
    onBack,
    handleZoomIn,
    handleZoomOut,
    handleReset,
    onSelectArtwork,
    prevArtwork,
    nextArtwork,
    artworks.length,
  ]);

  const handleCopyColor = async (hex: string) => {
    const upperHex = hex.toUpperCase();
    try {
      await navigator.clipboard.writeText(upperHex);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = upperHex;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    onNotify(`已复制色值 ${upperHex} 到剪贴板`, upperHex);
  };

  const handleDownloadWeb2K = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const proxyDownloadUrl = `/api/image-proxy?url=${encodeURIComponent(
        artwork.imageUrl
      )}&download=${encodeURIComponent(artwork.downloadFilename)}`;

      const link = document.createElement('a');
      link.href = proxyDownloadUrl;
      link.download = artwork.downloadFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onNotify(`已开始下载 2K 高清版《${displayTitle}》`);
    } catch {
      onNotify('下载请求未能启动，请稍后重试');
    } finally {
      window.setTimeout(() => setIsDownloading(false), 600);
    }
  };

  return (
    <motion.div
      ref={rootRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-40 bg-[#0B0B0C] text-[#F4F4F0] overflow-hidden select-none"
    >
      {/* Full-viewport OpenSeadragon deep-zoom canvas */}
      <div
        ref={osdContainerRef}
        className="absolute inset-0 w-full h-full bg-[#0B0B0C] cursor-grab active:cursor-grabbing"
        aria-label={`${displayTitle} 微米级无极缩放画布`}
      />

      {/* Subtle loading state while OpenSeadragon opens the high-res image */}
      {isLoading && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#0B0B0C]/60 z-10">
          <div className="w-8 h-[1px] bg-[#C5A059] animate-pulse mb-4" />
          <p className="font-serif text-sm tracking-[0.12em] text-[#F4F4F0] max-w-md text-center px-6 truncate">
            正在加载高清原图 · {displayTitle}
          </p>
          <p className="text-[11px] text-[#8E8E93] mt-1.5 tabular-nums">{artwork.dimensionsPx}</p>
        </div>
      )}

      {/* Graceful fallback if external image cannot be fetched */}
      {loadFailed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0B0C] z-10 px-6 text-center">
          <p className="font-serif text-lg text-[#F4F4F0]">高清画布暂未加载成功</p>
          <p className="text-xs text-[#8E8E93] mt-2 max-w-md leading-relaxed">
            连接公共博物馆高清图源时发生波动，请点击下方按钮重试加载。
          </p>
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="mt-5 px-5 py-2.5 text-xs border border-[#262629] hover:border-[#C5A059] text-[#F4F4F0] rounded-none transition-colors cursor-pointer"
          >
            重新加载画作
          </button>
        </div>
      )}

      {/* Top-Left Return Navigation */}
      <div className="fixed top-5 left-5 sm:top-6 sm:left-6 z-20 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-11 px-4 bg-[#141416]/85 backdrop-blur-md border border-[#262629] hover:border-[#C5A059] text-[#F4F4F0] text-xs tracking-[0.06em] rounded-none transition-colors duration-200 flex items-center gap-2.5 cursor-pointer whitespace-nowrap focus-visible:outline-1 focus-visible:outline-[#C5A059]"
          aria-label="返回画廊首页"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#C5A059]" strokeWidth={1.5} />
          <span>返回画廊</span>
          <span className="hidden sm:inline text-[#262629]" aria-hidden="true">
            |
          </span>
          <span className="hidden sm:inline font-serif tracking-[0.1em] text-[#8E8E93]">
            GEMEN ART
          </span>
        </button>
      </div>

      {/* Top-Right Re-open Curatorial Panel Trigger (visible when collapsed) */}
      {!isPanelOpen && (
        <div className="fixed top-5 right-5 sm:top-6 sm:right-6 z-20">
          <button
            type="button"
            onClick={() => setIsPanelOpen(true)}
            className="h-11 px-4 bg-[#141416]/85 backdrop-blur-md border border-[#262629] hover:border-[#C5A059] text-[#F4F4F0] text-xs tracking-[0.06em] rounded-none transition-colors duration-200 flex items-center gap-2 cursor-pointer whitespace-nowrap focus-visible:outline-1 focus-visible:outline-[#C5A059]"
            aria-label="展开策展信息面板"
          >
            <PanelRightOpen className="w-3.5 h-3.5 text-[#C5A059]" strokeWidth={1.5} />
            <span>展品信息</span>
          </button>
        </div>
      )}

      {/* Bottom-Left Frosted Dark Glass Zoom Controls */}
      <div
        className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-20 flex items-center bg-[#141416]/82 backdrop-blur-md border border-[#262629] rounded-none"
        role="toolbar"
        aria-label="画布缩放控制台"
      >
        <button
          type="button"
          onClick={handleZoomIn}
          title="放大 (+)"
          aria-label="放大"
          className="w-11 h-11 flex items-center justify-center text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50 transition-colors border-r border-[#262629] cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059]"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleZoomOut}
          title="缩小 (-)"
          aria-label="缩小"
          className="w-11 h-11 flex items-center justify-center text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50 transition-colors border-r border-[#262629] cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059]"
        >
          <Minus className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleReset}
          title="复位全览 (0)"
          aria-label="复位全览"
          className="w-11 h-11 flex items-center justify-center text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50 transition-colors border-r border-[#262629] cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059]"
        >
          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          title={isFullscreen ? '退出全屏' : '全屏切换'}
          aria-label={isFullscreen ? '退出全屏' : '全屏切换'}
          className="w-11 h-11 flex items-center justify-center text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50 transition-colors border-r border-[#262629] cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059]"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
        </button>

        <div
          className="px-3.5 h-11 flex items-center text-[11px] tracking-[0.06em] text-[#8E8E93] tabular-nums whitespace-nowrap"
          aria-label="当前缩放倍率"
        >
          {zoomFactor.toFixed(1)}×
        </div>
      </div>

      {/* Collapsible Right Curatorial Info Panel */}
      <aside
        aria-label="策展信息面板"
        className={`fixed top-0 right-0 bottom-0 z-30 w-full sm:w-[392px] bg-[#141416]/96 backdrop-blur-md border-l border-[#262629] rounded-none flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isPanelOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Panel Top Bar */}
        <div className="h-16 px-7 border-b border-[#262629] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 text-[11px] tracking-[0.1em] text-[#8E8E93] tabular-nums min-w-0">
            <span className="text-[#C5A059] truncate">{artwork.catalogNo}</span>
            <span aria-hidden="true">/</span>
            <span className="shrink-0">
              {String(currentIndex + 1).padStart(2, '0')} OF{' '}
              {String(artworks.length).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onToggleShortlist(artwork)}
              className={`h-9 px-2.5 flex items-center gap-1.5 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                isShortlisted
                  ? 'text-[#C5A059]'
                  : 'text-[#8E8E93] hover:text-[#F4F4F0]'
              }`}
              title={isShortlisted ? '移出我的策展选单' : '加入我的策展选单'}
            >
              <Bookmark
                className="w-3.5 h-3.5"
                strokeWidth={1.5}
                fill={isShortlisted ? 'currentColor' : 'none'}
              />
              <span>{isShortlisted ? '已入选' : '策展'}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPanelOpen(false)}
              className="h-9 px-2.5 -mr-2 flex items-center gap-1.5 text-xs text-[#8E8E93] hover:text-[#F4F4F0] transition-colors cursor-pointer whitespace-nowrap"
              title="收起信息面板获得纯净视野 (I)"
              aria-label="收起策展信息面板"
            >
              <span>收起</span>
              <PanelRightClose className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Scrollable Curatorial Metadata */}
        <div className="flex-1 overflow-y-auto px-7 py-7 space-y-7 select-text">
          {/* Bilingual / Archive Title & Artist */}
          <div>
            {artwork.curatorialWing && (
              <p className="text-[11px] tracking-[0.12em] text-[#C5A059] uppercase mb-2">
                {artwork.curatorialWing}
              </p>
            )}
            <h1 className="font-serif text-2xl leading-[1.3] text-[#F4F4F0]">
              {displayTitle}
            </h1>
            {showEnglishSubtitle && (
              <p className="font-serif italic text-base text-[#8E8E93] mt-1.5">
                {artwork.titleEn}
              </p>
            )}
            <div className="mt-4 pt-4 border-t border-[#262629] flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
              <span className="font-serif text-[#F4F4F0]">{artistDisplay.primary}</span>
              {artistDisplay.secondary && (
                <>
                  <span className="text-[#8E8E93] text-xs">/</span>
                  <span className="font-serif text-[#F4F4F0]/90 text-xs">
                    {artistDisplay.secondary}
                  </span>
                </>
              )}
              <span className="text-[#8E8E93] text-xs">·</span>
              <span className="text-xs text-[#C5A059] tabular-nums">{dateDisplay}</span>
            </div>
            {artwork.width / Math.max(1, artwork.height) >= 2.0 &&
              /手卷|handscroll|scroll/i.test(`${artwork.medium} ${artwork.titleZh}`) && (
                <p className="mt-3 text-[11px] text-[#C5A059]/90 tracking-[0.04em] border-l border-[#C5A059]/50 pl-2.5">
                  长卷形制 · 建议放大后自右向左平推展卷赏阅
                </p>
              )}
          </div>

          {/* Archival Specs List */}
          <dl className="space-y-3.5 text-xs border-t border-[#262629] pt-6">
            <div className="flex items-start justify-between gap-4">
              <dt className="text-[#8E8E93] shrink-0">馆藏来源</dt>
              <dd className="text-right text-[#F4F4F0] leading-relaxed">
                <div>{artwork.collection}</div>
                <div className="text-[#8E8E93] text-[11px] mt-0.5">{artwork.collectionZh}</div>
              </dd>
            </div>

            <div className="flex items-start justify-between gap-4">
              <dt className="text-[#8E8E93] shrink-0">作品媒介</dt>
              <dd className="text-right text-[#F4F4F0] leading-relaxed">
                <div>{mediumDisplay.primary}</div>
                {mediumDisplay.original && (
                  <div className="text-[#8E8E93] text-[11px] mt-0.5">{mediumDisplay.original}</div>
                )}
              </dd>
            </div>

            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[#8E8E93] shrink-0">原始超清尺寸</dt>
              <dd className="text-right text-[#F4F4F0] tabular-nums">{artwork.dimensionsPx}</dd>
            </div>

            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-[#8E8E93] shrink-0">版权声明</dt>
              <dd className="text-right text-[#C5A059]">CC0 Public Domain</dd>
            </div>
          </dl>

          {/* Structured Bilingual Curatorial Notes for 镇馆精选 OR Archive Note with On-Demand Translation */}
          {hasStructuredBilingual ? (
            <div className="border-t border-[#262629] pt-6 space-y-5">
              {artwork.curatorialIntroZh && (
                <div>
                  <p className="text-[11px] tracking-[0.1em] text-[#C5A059] uppercase mb-2">
                    Curatorial Guide · 策展导读
                  </p>
                  <p className="text-xs leading-[1.85] text-[#F4F4F0]/90">
                    {artwork.curatorialIntroZh}
                  </p>
                </div>
              )}

              {artwork.brushworkAnalysisZh && (
                <div className="pt-4 border-t border-[#262629]/70">
                  <p className="text-[11px] tracking-[0.1em] text-[#8E8E93] uppercase mb-2">
                    Microscopic Brushwork · 微米笔触赏析
                  </p>
                  <p className="text-xs leading-[1.85] text-[#8E8E93]">
                    {artwork.brushworkAnalysisZh}
                  </p>
                </div>
              )}

              {artwork.archiveNoteEn && (
                <div className="pt-4 border-t border-[#262629]/70">
                  <p className="text-[11px] tracking-[0.1em] text-[#8E8E93]/80 uppercase mb-2">
                    Original Archive · 英文原始档案
                  </p>
                  <p className="font-serif italic text-xs leading-[1.8] text-[#8E8E93]/90">
                    {artwork.archiveNoteEn}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="border-t border-[#262629] pt-6">
              <div className="flex items-center justify-between gap-3 mb-2.5">
                <p className="text-[11px] tracking-[0.1em] text-[#8E8E93] uppercase">
                  Curatorial Note · 馆藏导览
                </p>

                {canTranslateNote && (
                  <button
                    type="button"
                    onClick={handleToggleTranslation}
                    disabled={isTranslating}
                    className="inline-flex items-center gap-1 text-[11px] tracking-[0.04em] text-[#C5A059] hover:text-[#DFC180] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {isTranslating ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" strokeWidth={1.5} />
                        <span>正在翻译...</span>
                      </>
                    ) : (
                      <>
                        <Languages className="w-3 h-3" strokeWidth={1.5} />
                        <span>{isTranslationExpanded ? '收起译文' : '译为中文'}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              <p className="text-xs leading-[1.85] text-[#8E8E93]">
                {artwork.curatorialNote}
              </p>

              {translateError && (
                <p className="mt-2.5 text-[11px] text-[#C5A059]/85">{translateError}</p>
              )}

              {isTranslationExpanded && cachedTranslation && (
                <div className="mt-3.5 pl-3.5 border-l border-[#C5A059]/50">
                  <p className="text-[10px] tracking-[0.1em] text-[#C5A059] uppercase mb-1.5">
                    中文参考译文
                  </p>
                  <p className="text-xs leading-[1.85] text-[#F4F4F0]/90">
                    {cachedTranslation}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Dominant Colors Fingerprint */}
          <div className="border-t border-[#262629] pt-6">
            <div className="flex items-baseline justify-between mb-4">
              <span className="text-[11px] tracking-[0.1em] text-[#8E8E93] uppercase">
                Dominant Colors · 色彩指纹
              </span>
              <span className="text-[11px] text-[#8E8E93] tabular-nums">
                {isExtractingColors
                  ? '正在解析画布色域...'
                  : activeHex
                  ? activeHex
                  : '点击色卡复制 Hex'}
              </span>
            </div>

            {isExtractingColors ? (
              <div className="grid grid-cols-5 gap-3">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2">
                    <span className="w-9 h-9 rounded-full bg-[#1C1C1F] border border-[#262629] animate-pulse" />
                    <span className="h-2.5 w-11 bg-[#1C1C1F] animate-pulse" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-3">
                {dominantColors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => handleCopyColor(hex)}
                    onMouseEnter={() => setActiveHex(hex.toUpperCase())}
                    onMouseLeave={() => setActiveHex(null)}
                    onFocus={() => setActiveHex(hex.toUpperCase())}
                    onBlur={() => setActiveHex(null)}
                    className="group/swatch flex flex-col items-center gap-2 cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059] focus-visible:outline-offset-4"
                    aria-label={`复制色值 ${hex}`}
                    title={`点击复制 ${hex}`}
                  >
                    <span
                      className="w-9 h-9 rounded-full border border-[#F4F4F0]/20 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/swatch:scale-110 group-hover/swatch:border-[#C5A059]"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="text-[10px] text-[#8E8E93] group-hover/swatch:text-[#F4F4F0] transition-colors tabular-nums">
                      {hex}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Tiered Download Section */}
          <div className="border-t border-[#262629] pt-6 space-y-3">
            <p className="text-[11px] tracking-[0.1em] text-[#8E8E93] uppercase mb-3">
              Digital Archive · 馆藏获取
            </p>

            <button
              type="button"
              onClick={handleDownloadWeb2K}
              disabled={isDownloading}
              className="w-full py-3.5 px-4 bg-[#1C1C1F] hover:bg-[#262629] border border-[#262629] text-[#F4F4F0] text-xs tracking-[0.04em] rounded-none transition-colors duration-200 flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60"
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Download className="w-3.5 h-3.5 text-[#8E8E93]" strokeWidth={1.5} />
                <span>{isDownloading ? '正在准备 2K 图像...' : '免费下载 2K 网页版'}</span>
              </span>
              <span className="text-[11px] text-[#8E8E93] whitespace-nowrap">JPG · Free</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPatronage(artwork)}
              className="w-full py-3.5 px-4 bg-transparent hover:bg-[#C5A059] border border-[#C5A059] text-[#C5A059] hover:text-[#0B0B0C] text-xs tracking-[0.04em] rounded-none transition-colors duration-200 flex items-center justify-between gap-3 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Layers className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>获取打印级无损原图 (赞助支持)</span>
              </span>
              <span className="text-[11px] opacity-85 tabular-nums whitespace-nowrap">
                {artwork.losslessSize}
              </span>
            </button>
          </div>
        </div>

        {/* Bottom Prev / Next Masterpiece Switcher */}
        {artworks.length > 1 && (
          <div className="h-14 px-7 border-t border-[#262629] flex items-center justify-between shrink-0 text-xs text-[#8E8E93]">
            <button
              type="button"
              onClick={() => onSelectArtwork(prevArtwork)}
              className="flex items-center gap-1.5 hover:text-[#F4F4F0] transition-colors cursor-pointer py-2 whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span className="max-w-[120px] truncate">
                {prevArtwork.curatedTitleZh || prevArtwork.titleZh}
              </span>
            </button>

            <span className="text-[#262629]" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={() => onSelectArtwork(nextArtwork)}
              className="flex items-center gap-1.5 hover:text-[#F4F4F0] transition-colors cursor-pointer py-2 whitespace-nowrap"
            >
              <span className="max-w-[120px] truncate">
                {nextArtwork.curatedTitleZh || nextArtwork.titleZh}
              </span>
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        )}
      </aside>
    </motion.div>
  );
}
