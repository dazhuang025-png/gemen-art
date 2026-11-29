import { useCallback, useEffect, useRef, useState } from 'react';
import OpenSeadragon from 'openseadragon';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Compass,
  Contrast,
  Copy,
  Crop,
  Download,
  FlipHorizontal2,
  Grid3x3,
  Languages,
  Layers,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  Palette,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import type { Artwork, MicroTourStop } from '../data/artworks';
import { getCuratedMicroTour } from '../data/curatedToursRegistry';
import { extractDominantColors } from '../utils/extractPalette';
import {
  formatArtistDisplay,
  formatDateZh,
  formatMediumZh,
  hasLongEnglishPassage,
} from '../utils/artDictionary';
import type { NormalizedCropRect } from '../utils/microPosterCanvas';
import {
  buildCssPaletteSnippet,
  exportAdobeAse,
  exportProcreateSwatches,
} from '../utils/paletteExport';
import { detectVisualHotspots, type SilentCruisePoint } from '../utils/visualSaliency';
import { MicroSliceStudioModal } from './MicroSliceStudioModal';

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

  const [isPanelOpen, setIsPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [viewerStage, setViewerStage] = useState<'iiif' | 'direct' | 'proxy'>(() =>
    artwork.iiifInfoUrl ? 'iiif' : 'direct'
  );
  const [retryCount, setRetryCount] = useState(0);
  const [zoomFactor, setZoomFactor] = useState(1);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeHex, setActiveHex] = useState<string | null>(null);
  const [dominantColors, setDominantColors] = useState<string[]>(artwork.colors);
  const [isExtractingColors, setIsExtractingColors] = useState(false);

  // Artist Study & Copy Aid (临摹辅助模式) state
  type CompositionGridMode = 'none' | 'thirds' | 'golden' | 'diagonal';
  const [isGrayscale, setIsGrayscale] = useState(false);
  const [isContrastBoost, setIsContrastBoost] = useState(false);
  const [isMirrored, setIsMirrored] = useState(false);
  const [compositionGrid, setCompositionGrid] = useState<CompositionGridMode>('none');
  const [isStudyTrayOpen, setIsStudyTrayOpen] = useState(false);
  const [artworkBox, setArtworkBox] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
  } | null>(null);

  // On-demand translation state (never auto-loaded)
  const [translationsCache, setTranslationsCache] = useState<Record<string, string>>({});
  const [isTranslationExpanded, setIsTranslationExpanded] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);

  // Micro-Slice Collector Card Studio state
  const [studioCrop, setStudioCrop] = useState<NormalizedCropRect | null>(null);

  // Dual-Layer Micro-Tour state:
  // Layer 1 = offline curatedMicroTours.json (with curatorial captions)
  // Layer 2 = pure client-side Canvas pixel-sampling Silent Micro-Cruise (zero API, zero text)
  type TourPoint = {
    id: string;
    x: number;
    y: number;
    zoom: number;
    titleZh?: string;
    captionZh?: string;
  };

  const [silentCruiseCache, setSilentCruiseCache] = useState<Record<string, SilentCruisePoint[]>>(
    {}
  );
  const [isTourActive, setIsTourActive] = useState(false);
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [isSamplingCruise, setIsSamplingCruise] = useState(false);
  const [reticlePos, setReticlePos] = useState<{ x: number; y: number } | null>(null);

  const activeStopRef = useRef<TourPoint | null>(null);
  const isTourActiveRef = useRef(false);
  const isAutoPlayingRef = useRef(false);
  const pendingFlyStopRef = useRef<TourPoint | null>(null);
  const compositionGridRef = useRef<CompositionGridMode>('none');
  const isMirroredRef = useRef(false);

  const hasActiveStudyAid =
    isGrayscale || isContrastBoost || isMirrored || compositionGrid !== 'none';
  compositionGridRef.current = compositionGrid;
  isMirroredRef.current = isMirrored;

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

  const curatedStops: MicroTourStop[] = getCuratedMicroTour(artwork);
  const hasCuratedTour = curatedStops.length > 0;
  const silentStops: SilentCruisePoint[] = silentCruiseCache[artwork.id] || [];
  const tourStops: TourPoint[] = hasCuratedTour ? curatedStops : silentStops;
  const isSilentCruiseMode = !hasCuratedTour;
  const dwellDurationMs = isSilentCruiseMode ? 7500 : 6500;

  const activeStop: TourPoint | null =
    isTourActive && tourStops.length > 0
      ? tourStops[Math.min(activeStopIndex, tourStops.length - 1)] || null
      : null;

  activeStopRef.current = activeStop;
  isTourActiveRef.current = isTourActive;
  isAutoPlayingRef.current = isAutoPlaying;

  // Reset per-artwork ephemeral states when switching artworks
  useEffect(() => {
    setIsTranslationExpanded(false);
    setIsTranslating(false);
    setTranslateError(null);
    setIsTourActive(false);
    setActiveStopIndex(0);
    setIsAutoPlaying(false);
    setIsSamplingCruise(false);
    setReticlePos(null);
    setViewerStage(artwork.iiifInfoUrl ? 'iiif' : 'direct');
    setArtworkBox(null);
    pendingFlyStopRef.current = null;
  }, [artwork.id, artwork.iiifInfoUrl]);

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
    setArtworkBox(null);

    const isDesktop = window.innerWidth >= 768;
    const isNativeIiif = viewerStage === 'iiif' && Boolean(artwork.iiifInfoUrl);
    const resolvedViewerUrl =
      viewerStage === 'proxy' && artwork.imageUrl.startsWith('https://')
        ? `/api/image-proxy?url=${encodeURIComponent(artwork.imageUrl)}`
        : artwork.imageUrl;

    const tileSources = isNativeIiif
      ? (artwork.iiifInfoUrl as string)
      : ({
          type: 'image',
          url: resolvedViewerUrl,
          buildPyramid: false,
        } as unknown as OpenSeadragon.TileSourceOptions);

    const viewer = OpenSeadragon({
      element: container,
      tileSources,
      drawer: 'canvas',
      crossOriginPolicy: false,
      ajaxWithCredentials: false,
      showNavigationControl: false,
      showNavigator: false,
      animationTime: 0.8,
      blendTime: 0.25,
      springStiffness: 6.5,
      maxZoomPixelRatio: isNativeIiif ? 3 : 8,
      minZoomImageRatio: 0.7,
      visibilityRatio: 0.5,
      constrainDuringPan: false,
      zoomPerScroll: 1.25,
      zoomPerClick: 1.6,
      homeFillsViewer: false,
      viewportMargins: {
        top: 72,
        bottom: 72,
        left: isDesktop ? 48 : 16,
        right: isDesktop ? 48 : 16,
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

    const syncArtworkBounds = () => {
      if (!viewer.viewport || compositionGridRef.current === 'none') {
        return;
      }
      const tiledImage = viewer.world.getItemAt(0);
      if (!tiledImage) return;
      const size = tiledImage.getContentSize();
      const topLeftVp = tiledImage.imageToViewportCoordinates(new OpenSeadragon.Point(0, 0));
      const bottomRightVp = tiledImage.imageToViewportCoordinates(
        new OpenSeadragon.Point(size.x, size.y)
      );
      const p1 = viewer.viewport.viewportToViewerElementCoordinates(topLeftVp);
      const p2 = viewer.viewport.viewportToViewerElementCoordinates(bottomRightVp);
      const cw = container.clientWidth;
      const x1 = isMirroredRef.current ? cw - p1.x : p1.x;
      const x2 = isMirroredRef.current ? cw - p2.x : p2.x;
      const left = Math.min(x1, x2);
      const top = Math.min(p1.y, p2.y);
      const width = Math.abs(x2 - x1);
      const height = Math.abs(p2.y - p1.y);
      if (width > 8 && height > 8) {
        setArtworkBox({ left, top, width, height });
      }
    };

    const syncReticle = () => {
      const stop = activeStopRef.current;
      if (!viewer.viewport || !stop || !isTourActiveRef.current) {
        setReticlePos(null);
        return;
      }
      const tiledImage = viewer.world.getItemAt(0);
      if (!tiledImage) {
        setReticlePos(null);
        return;
      }
      const size = tiledImage.getContentSize();
      const vpPoint = tiledImage.imageToViewportCoordinates(
        new OpenSeadragon.Point(stop.x * size.x, stop.y * size.y)
      );
      const elPt = viewer.viewport.viewportToViewerElementCoordinates(vpPoint);
      const w = container.clientWidth;
      const h = container.clientHeight;
      const rx = isMirroredRef.current ? w - elPt.x : elPt.x;
      if (rx < 16 || rx > w - 16 || elPt.y < 16 || elPt.y > h - 16) {
        setReticlePos(null);
        return;
      }
      setReticlePos({ x: rx, y: elPt.y });
    };

    const syncOverlays = () => {
      syncReticle();
      syncArtworkBounds();
    };

    const handleUserManualInteract = () => {
      if (isAutoPlayingRef.current) {
        setIsAutoPlaying(false);
      }
    };

    viewer.addHandler('open', () => {
      setIsLoading(false);
      setLoadFailed(false);
      if (isMirroredRef.current && viewer.viewport) {
        viewer.viewport.setFlip(true);
      }
      updateZoomReadout();
      if (pendingFlyStopRef.current) {
        const stop = pendingFlyStopRef.current;
        pendingFlyStopRef.current = null;
        const tiledImage = viewer.world.getItemAt(0);
        if (tiledImage && viewer.viewport) {
          const size = tiledImage.getContentSize();
          const homeZoom = viewer.viewport.getHomeZoom();
          const vpPoint = tiledImage.imageToViewportCoordinates(
            new OpenSeadragon.Point(stop.x * size.x, stop.y * size.y)
          );
          const targetZoom = Math.min(
            viewer.viewport.getMaxZoom(),
            Math.max(homeZoom * 1.6, homeZoom * stop.zoom)
          );
          viewer.viewport.zoomTo(targetZoom, vpPoint, false);
          viewer.viewport.panTo(vpPoint, false);
        }
      }
      syncOverlays();
    });

    viewer.addHandler('zoom', () => {
      updateZoomReadout();
      syncOverlays();
    });
    viewer.addHandler('pan', syncOverlays);
    viewer.addHandler('resize', syncOverlays);
    viewer.addHandler('animation', () => {
      updateZoomReadout();
      syncOverlays();
    });
    viewer.addHandler('canvas-drag', handleUserManualInteract);
    viewer.addHandler('canvas-scroll', handleUserManualInteract);

    viewer.addHandler('open-failed', () => {
      if (viewerStage === 'iiif') {
        // Gracefully fall back from IIIF info.json to direct high-res image if CORS/network flakes
        setViewerStage('direct');
      } else if (viewerStage === 'direct' && artwork.imageUrl.startsWith('https://')) {
        // Automatically fall back to same-origin image proxy on direct CDN block/failure
        setViewerStage('proxy');
      } else {
        setIsLoading(false);
        setLoadFailed(true);
      }
    });

    return () => {
      viewer.destroy();
      viewerRef.current = null;
    };
  }, [artwork.id, artwork.imageUrl, artwork.iiifInfoUrl, viewerStage, retryCount]);

  // Apply OpenSeadragon native horizontal mirror flip (keeps mouse pan & zoom natural)
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer?.viewport) return;
    viewer.viewport.setFlip(isMirrored);
  }, [isMirrored]);

  // Sync live artwork bounding box whenever composition grid mode changes
  useEffect(() => {
    if (compositionGrid === 'none') {
      setArtworkBox(null);
      return;
    }
    const viewer = viewerRef.current;
    const tiledImage = viewer?.world?.getItemAt(0);
    if (!viewer?.viewport || !tiledImage) return;
    const size = tiledImage.getContentSize();
    const p1 = viewer.viewport.viewportToViewerElementCoordinates(
      tiledImage.imageToViewportCoordinates(new OpenSeadragon.Point(0, 0))
    );
    const p2 = viewer.viewport.viewportToViewerElementCoordinates(
      tiledImage.imageToViewportCoordinates(new OpenSeadragon.Point(size.x, size.y))
    );
    const cw = osdContainerRef.current?.clientWidth || window.innerWidth;
    const x1 = isMirrored ? cw - p1.x : p1.x;
    const x2 = isMirrored ? cw - p2.x : p2.x;
    const left = Math.min(x1, x2);
    const top = Math.min(p1.y, p2.y);
    const width = Math.abs(x2 - x1);
    const height = Math.abs(p2.y - p1.y);
    if (width > 8 && height > 8) {
      setArtworkBox({ left, top, width, height });
    }
  }, [compositionGrid, isPanelOpen, isMirrored]);

  // Resize OpenSeadragon symmetrically when toggling the right curatorial drawer
  useEffect(() => {
    const viewer = viewerRef.current;
    const container = osdContainerRef.current;
    if (!viewer?.viewport || !container) return;

    const syncStageSize = () => {
      if (!viewer.viewport || !container) return;
      const isDesktop = window.innerWidth >= 768;
      const viewport = viewer.viewport as OpenSeadragon.Viewport & {
        setMargins?: (margins: { top: number; bottom: number; left: number; right: number }) => void;
      };
      if (typeof viewport.setMargins === 'function') {
        viewport.setMargins({
          top: isDesktop && !isPanelOpen ? 48 : 72,
          bottom: isDesktop && !isPanelOpen ? 48 : 72,
          left: isDesktop ? 48 : 16,
          right: isDesktop ? 48 : 16,
        });
      }
      viewer.viewport.resize(
        new OpenSeadragon.Point(container.clientWidth, container.clientHeight),
        true
      );
      viewer.viewport.goHome(true);
      viewer.forceRedraw();
    };

    const rafId = window.requestAnimationFrame(syncStageSize);
    return () => window.cancelAnimationFrame(rafId);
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
    setIsAutoPlaying(false);
    viewer.viewport.goHome();
  }, []);

  const setViewportCameraTempo = useCallback((animationTimeSec: number) => {
    const viewer = viewerRef.current;
    const vp = viewer?.viewport as
      | (OpenSeadragon.Viewport & {
          centerSpringX?: { animationTime: number };
          centerSpringY?: { animationTime: number };
          zoomSpring?: { animationTime: number };
        })
      | undefined;
    if (!vp) return;
    if (vp.centerSpringX) vp.centerSpringX.animationTime = animationTimeSec;
    if (vp.centerSpringY) vp.centerSpringY.animationTime = animationTimeSec;
    if (vp.zoomSpring) vp.zoomSpring.animationTime = animationTimeSec;
  }, []);

  const flyToTourStop = useCallback(
    (stop: { x: number; y: number; zoom: number }, documentarySlow = false) => {
      const viewer = viewerRef.current;
      const container = osdContainerRef.current;
      const tiledImage = viewer?.world?.getItemAt(0);
      if (!viewer?.viewport || !tiledImage) {
        pendingFlyStopRef.current = { id: 'pending', ...stop };
        return;
      }
      pendingFlyStopRef.current = null;
      setViewportCameraTempo(documentarySlow ? 2.2 : 1.35);

      const size = tiledImage.getContentSize();
      const homeZoom = viewer.viewport.getHomeZoom();
      const vpPoint = tiledImage.imageToViewportCoordinates(
        new OpenSeadragon.Point(stop.x * size.x, stop.y * size.y)
      );
      const targetZoom = Math.min(
        viewer.viewport.getMaxZoom(),
        Math.max(homeZoom * 1.6, homeZoom * stop.zoom)
      );
      viewer.viewport.zoomTo(targetZoom, vpPoint, false);
      viewer.viewport.panTo(vpPoint, false);

      if (container) {
        const elPt = viewer.viewport.viewportToViewerElementCoordinates(vpPoint);
        if (
          elPt.x >= 16 &&
          elPt.x <= container.clientWidth - 16 &&
          elPt.y >= 16 &&
          elPt.y <= container.clientHeight - 16
        ) {
          setReticlePos({ x: elPt.x, y: elPt.y });
        }
      }
    },
    [setViewportCameraTempo]
  );

  const startTourAtStop = useCallback(
    (index: number, autoPlay: boolean, stopsOverride?: TourPoint[], silentOverride?: boolean) => {
      const list = stopsOverride || tourStops;
      if (!list.length) return;
      const safeIdx = ((index % list.length) + list.length) % list.length;
      const targetStop = list[safeIdx];
      activeStopRef.current = targetStop;
      isTourActiveRef.current = true;
      setIsTourActive(true);
      setActiveStopIndex(safeIdx);
      setIsAutoPlaying(autoPlay);
      const isSilent = silentOverride ?? isSilentCruiseMode;
      flyToTourStop(targetStop, isSilent);
    },
    [tourStops, isSilentCruiseMode, flyToTourStop]
  );

  const handleExitTour = useCallback(
    (resetOverview = false) => {
      isTourActiveRef.current = false;
      activeStopRef.current = null;
      setIsTourActive(false);
      setIsAutoPlaying(false);
      setReticlePos(null);
      setViewportCameraTempo(0.8);
      if (resetOverview) {
        viewerRef.current?.viewport?.goHome();
      }
    },
    [setViewportCameraTempo]
  );

  const handleStartTourOrCruise = useCallback(async () => {
    if (isSamplingCruise) return;

    if (tourStops.length > 0) {
      if (isTourActive) {
        handleExitTour(true);
      } else {
        startTourAtStop(0, true);
      }
      return;
    }

    // Layer 2: Zero-API local Canvas pixel-sampling focal point detection
    setIsSamplingCruise(true);
    const targetArtworkId = artwork.id;
    const isHandscroll =
      artwork.width / Math.max(1, artwork.height) >= 1.9 &&
      /手卷|handscroll|scroll/i.test(`${artwork.medium} ${artwork.titleZh} ${artwork.titleEn}`);

    try {
      const points = await detectVisualHotspots(
        targetArtworkId,
        artwork.thumbnailUrl || artwork.imageUrl,
        artwork.width,
        artwork.height,
        isHandscroll
      );
      setSilentCruiseCache((prev) => ({ ...prev, [targetArtworkId]: points }));
      startTourAtStop(0, true, points, true);
    } finally {
      setIsSamplingCruise(false);
    }
  }, [
    isSamplingCruise,
    tourStops.length,
    isTourActive,
    handleExitTour,
    startTourAtStop,
    artwork.id,
    artwork.thumbnailUrl,
    artwork.imageUrl,
    artwork.width,
    artwork.height,
    artwork.medium,
    artwork.titleZh,
    artwork.titleEn,
  ]);

  // Auto-advance camera choreography while playing
  useEffect(() => {
    if (!isTourActive || !isAutoPlaying || tourStops.length <= 1 || studioCrop || isModalOpen) {
      return;
    }
    const timer = window.setTimeout(() => {
      const nextIdx = (activeStopIndex + 1) % tourStops.length;
      startTourAtStop(nextIdx, true);
    }, dwellDurationMs);
    return () => window.clearTimeout(timer);
  }, [
    isTourActive,
    isAutoPlaying,
    activeStopIndex,
    tourStops.length,
    studioCrop,
    isModalOpen,
    dwellDurationMs,
    startTourAtStop,
  ]);

  const captureCurrentMicroCrop = useCallback((): NormalizedCropRect => {
    const viewer = viewerRef.current;
    const tiledImage = viewer?.world?.getItemAt(0);
    if (!viewer?.viewport || !tiledImage) {
      return { cx: 0.5, cy: 0.5, zoom: Math.max(2.2, Math.min(6, zoomFactor)) };
    }
    const bounds = viewer.viewport.getBounds(true);
    const imgRect = tiledImage.viewportToImageRectangle(bounds);
    const size = tiledImage.getContentSize();
    const imgW = Math.max(1, size.x);
    const imgH = Math.max(1, size.y);
    const cx = Math.min(0.95, Math.max(0.05, (imgRect.x + imgRect.width / 2) / imgW));
    const cy = Math.min(0.95, Math.max(0.05, (imgRect.y + imgRect.height / 2) / imgH));
    // If currently at full overview (~1.0x), step smoothly into 2.2x macro depth inside the studio
    const zoom = zoomFactor > 1.15 ? Math.min(6, Math.max(1, zoomFactor)) : 2.2;
    return { cx, cy, zoom };
  }, [zoomFactor]);

  const handleOpenSliceStudio = useCallback(() => {
    setStudioCrop(captureCurrentMicroCrop());
  }, [captureCurrentMicroCrop]);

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

  const handleResetStudyAid = useCallback(() => {
    setIsGrayscale(false);
    setIsContrastBoost(false);
    setIsMirrored(false);
    setCompositionGrid('none');
  }, []);

  const handleCycleCompositionGrid = useCallback(() => {
    setCompositionGrid((prev) => {
      if (prev === 'none') return 'thirds';
      if (prev === 'thirds') return 'golden';
      if (prev === 'golden') return 'diagonal';
      return 'none';
    });
  }, []);

  // Keyboard shortcuts for curatorial inspection & artist study aid
  useEffect(() => {
    if (isModalOpen || studioCrop !== null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Escape') {
        if (isTourActive) {
          handleExitTour(false);
        } else if (isStudyTrayOpen) {
          setIsStudyTrayOpen(false);
        } else {
          onBack();
        }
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
      } else if (e.key === 'g' || e.key === 'G') {
        setIsGrayscale((prev) => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        setIsMirrored((prev) => !prev);
      } else if (e.key === 'c' || e.key === 'C') {
        handleCycleCompositionGrid();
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
    studioCrop,
    isTourActive,
    isStudyTrayOpen,
    handleExitTour,
    onBack,
    handleZoomIn,
    handleZoomOut,
    handleReset,
    handleCycleCompositionGrid,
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

  const handleExportProcreate = () => {
    const ok = exportProcreateSwatches(
      displayTitle,
      dominantColors,
      artwork.titleEn || artwork.id
    );
    if (ok) {
      onNotify(`已导出 Procreate 色板 (.swatches) · 《${displayTitle}》`, dominantColors[0]);
    }
  };

  const handleExportPhotoshopAse = () => {
    const ok = exportAdobeAse(
      displayTitle,
      dominantColors,
      artwork.titleEn || artwork.id
    );
    if (ok) {
      onNotify(`已导出 Photoshop / Illustrator 色板 (.ase) · 《${displayTitle}》`, dominantColors[0]);
    }
  };

  const handleCopyCssPalette = async () => {
    const snippet = buildCssPaletteSnippet(displayTitle, dominantColors);
    try {
      await navigator.clipboard.writeText(snippet);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = snippet;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    onNotify(`已复制 ${dominantColors.length} 色 CSS 变量色板到剪贴板`, dominantColors[0]);
  };

  const studyCanvasFilter = (() => {
    if (isContrastBoost) {
      // Unmistakable high-contrast sketch / notan value separation
      return 'grayscale(100%) contrast(1.68) brightness(1.06)';
    }
    if (isGrayscale) {
      return 'grayscale(100%)';
    }
    return undefined;
  })();

  const activeStudySummary = [
    isGrayscale ? '黑白明度' : null,
    isContrastBoost ? '素描对比' : null,
    isMirrored ? '水平镜像' : null,
    compositionGrid === 'thirds'
      ? '九宫格'
      : compositionGrid === 'golden'
      ? '黄金分割'
      : compositionGrid === 'diagonal'
      ? '对角米字'
      : null,
  ].filter(Boolean);

  const handleDownloadWebPreview = async () => {
    if (isDownloading) return;
    setIsDownloading(true);

    const detectMagicMime = (
      bytes: Uint8Array
    ): { mime: string; ext: string } | null => {
      if (bytes.length < 2048) return null;
      // JPEG: FF D8 FF
      if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return { mime: 'image/jpeg', ext: 'jpg' };
      }
      // PNG: 89 50 4E 47
      if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
        return { mime: 'image/png', ext: 'png' };
      }
      // WebP: RIFF....WEBP
      if (
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      ) {
        return { mime: 'image/webp', ext: 'webp' };
      }
      // GIF: GIF8
      if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
        return { mime: 'image/gif', ext: 'gif' };
      }
      return null;
    };

    const tryFetchVerifiedImage = async (
      requestUrl: string,
      sameOrigin: boolean
    ): Promise<{ blob: Blob; ext: string } | null> => {
      try {
        const res = await fetch(requestUrl, {
          credentials: sameOrigin ? 'same-origin' : 'omit',
          mode: sameOrigin ? 'same-origin' : 'cors',
        });
        if (!res.ok) return null;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (ct && !ct.startsWith('image/') && !ct.includes('octet-stream')) {
          return null;
        }
        const buffer = await res.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const detected = detectMagicMime(bytes);
        if (!detected) return null;
        return {
          blob: new Blob([buffer], { type: detected.mime }),
          ext: detected.ext,
        };
      } catch {
        return null;
      }
    };

    const tryCanvasExportFallback = (
      imgUrl: string
    ): Promise<{ blob: Blob; ext: string } | null> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        const timer = window.setTimeout(() => resolve(null), 15000);
        img.onload = () => {
          window.clearTimeout(timer);
          try {
            const maxEdge = 1920;
            const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
            const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
            const targetH = Math.max(1, Math.round(img.naturalHeight * scale));
            const canvas = document.createElement('canvas');
            canvas.width = targetW;
            canvas.height = targetH;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(null);
              return;
            }
            ctx.drawImage(img, 0, 0, targetW, targetH);
            canvas.toBlob(
              (blob) => {
                if (blob && blob.size > 4096) {
                  resolve({ blob, ext: 'jpg' });
                } else {
                  resolve(null);
                }
              },
              'image/jpeg',
              0.92
            );
          } catch {
            resolve(null);
          }
        };
        img.onerror = () => {
          window.clearTimeout(timer);
          resolve(null);
        };
        img.src = imgUrl;
      });

    try {
      const candidateUrls = Array.from(
        new Set([artwork.thumbnailUrl, artwork.imageUrl].filter((u): u is string => Boolean(u)))
      );

      let verified: { blob: Blob; ext: string } | null = null;

      // 1. Try same-origin /api/image-proxy first (preserves session auth in iframe & bypasses CORS)
      for (const rawUrl of candidateUrls) {
        if (!rawUrl.startsWith('https://')) continue;
        const proxied = `/api/image-proxy?url=${encodeURIComponent(rawUrl)}`;
        verified = await tryFetchVerifiedImage(proxied, true);
        if (verified) break;
      }

      // 2. Fallback: direct CORS fetch to museum CDN (helpful if a specific proxy host timed out)
      if (!verified) {
        for (const rawUrl of candidateUrls) {
          verified = await tryFetchVerifiedImage(rawUrl, false);
          if (verified) break;
        }
      }

      // 3. Final fallback: render cleanly through an offscreen canvas (max 1920px 1080P web edition)
      if (!verified) {
        for (const rawUrl of candidateUrls) {
          const proxied = rawUrl.startsWith('https://')
            ? `/api/image-proxy?url=${encodeURIComponent(rawUrl)}`
            : rawUrl;
          verified =
            (await tryCanvasExportFallback(proxied)) ||
            (await tryCanvasExportFallback(rawUrl));
          if (verified) break;
        }
      }

      if (!verified) {
        onNotify('馆藏原图节点响应异常，未能获取有效图像，请稍后重试');
        return;
      }

      const baseName = artwork.downloadFilename
        .replace(/-2k\.(jpg|jpeg|png|webp)$/i, '-web')
        .replace(/\.(jpg|jpeg|png|webp)$/i, '');
      const finalFilename = `${baseName}.${verified.ext}`;

      const objectUrl = URL.createObjectURL(verified.blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = finalFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);

      const sizeLabel =
        verified.blob.size >= 1024 * 1024
          ? `${(verified.blob.size / (1024 * 1024)).toFixed(2)} MB`
          : `${Math.round(verified.blob.size / 1024)} KB`;
      onNotify(`已保存网页欣赏版《${displayTitle}》（${sizeLabel}）`);
    } catch {
      onNotify('图像保存未能完成，请稍后重试');
    } finally {
      window.setTimeout(() => setIsDownloading(false), 500);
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
      {/* Symmetric OpenSeadragon deep-zoom stage (keeps horizontal flip dead-center without left black void) */}
      <div
        ref={osdContainerRef}
        style={{ filter: studyCanvasFilter }}
        className={`absolute top-0 bottom-0 left-0 ${
          isPanelOpen ? 'right-0 md:right-[392px]' : 'right-0'
        } bg-[#0B0B0C] cursor-grab active:cursor-grabbing`}
        aria-label={`${displayTitle} 微米级无极缩放画布`}
      />

      {/* Artwork-Locked SVG Composition Guide Overlay (tracks pan & zoom in exact lockstep with the painting) */}
      {compositionGrid !== 'none' && artworkBox && !isLoading && (
        <svg
          className="pointer-events-none fixed inset-0 z-10 w-full h-full"
          aria-hidden="true"
        >
          <g transform={`translate(${artworkBox.left}, ${artworkBox.top})`}>
            {/* Subtle outer frame boundary */}
            <rect
              x={0}
              y={0}
              width={artworkBox.width}
              height={artworkBox.height}
              fill="none"
              stroke="rgba(197, 160, 89, 0.55)"
              strokeWidth={1}
            />

            {compositionGrid === 'thirds' && (
              <>
                {[1 / 3, 2 / 3].map((ratio) => (
                  <g key={`v-${ratio}`}>
                    <line
                      x1={artworkBox.width * ratio}
                      y1={0}
                      x2={artworkBox.width * ratio}
                      y2={artworkBox.height}
                      stroke="rgba(11, 11, 12, 0.55)"
                      strokeWidth={2.2}
                    />
                    <line
                      x1={artworkBox.width * ratio}
                      y1={0}
                      x2={artworkBox.width * ratio}
                      y2={artworkBox.height}
                      stroke="rgba(197, 160, 89, 0.72)"
                      strokeWidth={1}
                    />
                  </g>
                ))}
                {[1 / 3, 2 / 3].map((ratio) => (
                  <g key={`h-${ratio}`}>
                    <line
                      x1={0}
                      y1={artworkBox.height * ratio}
                      x2={artworkBox.width}
                      y2={artworkBox.height * ratio}
                      stroke="rgba(11, 11, 12, 0.55)"
                      strokeWidth={2.2}
                    />
                    <line
                      x1={0}
                      y1={artworkBox.height * ratio}
                      x2={artworkBox.width}
                      y2={artworkBox.height * ratio}
                      stroke="rgba(197, 160, 89, 0.72)"
                      strokeWidth={1}
                    />
                  </g>
                ))}
                {[1 / 3, 2 / 3].flatMap((rx) =>
                  [1 / 3, 2 / 3].map((ry) => (
                    <rect
                      key={`pt-${rx}-${ry}`}
                      x={artworkBox.width * rx - 3}
                      y={artworkBox.height * ry - 3}
                      width={6}
                      height={6}
                      fill="none"
                      stroke="#C5A059"
                      strokeWidth={1}
                    />
                  ))
                )}
              </>
            )}

            {compositionGrid === 'golden' && (
              <>
                {[0.381966, 0.618034].map((ratio) => (
                  <g key={`gv-${ratio}`}>
                    <line
                      x1={artworkBox.width * ratio}
                      y1={0}
                      x2={artworkBox.width * ratio}
                      y2={artworkBox.height}
                      stroke="rgba(11, 11, 12, 0.55)"
                      strokeWidth={2.2}
                    />
                    <line
                      x1={artworkBox.width * ratio}
                      y1={0}
                      x2={artworkBox.width * ratio}
                      y2={artworkBox.height}
                      stroke="rgba(197, 160, 89, 0.75)"
                      strokeWidth={1}
                    />
                  </g>
                ))}
                {[0.381966, 0.618034].map((ratio) => (
                  <g key={`gh-${ratio}`}>
                    <line
                      x1={0}
                      y1={artworkBox.height * ratio}
                      x2={artworkBox.width}
                      y2={artworkBox.height * ratio}
                      stroke="rgba(11, 11, 12, 0.55)"
                      strokeWidth={2.2}
                    />
                    <line
                      x1={0}
                      y1={artworkBox.height * ratio}
                      x2={artworkBox.width}
                      y2={artworkBox.height * ratio}
                      stroke="rgba(197, 160, 89, 0.75)"
                      strokeWidth={1}
                    />
                  </g>
                ))}
                {/* Subtle harmonic baroque diagonal */}
                <line
                  x1={0}
                  y1={artworkBox.height}
                  x2={artworkBox.width}
                  y2={0}
                  stroke="rgba(197, 160, 89, 0.35)"
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
              </>
            )}

            {compositionGrid === 'diagonal' && (
              <>
                {/* Classic Renaissance / Baroque diagonal & center cross armature */}
                {[
                  [0, 0, artworkBox.width, artworkBox.height],
                  [artworkBox.width, 0, 0, artworkBox.height],
                  [artworkBox.width / 2, 0, artworkBox.width / 2, artworkBox.height],
                  [0, artworkBox.height / 2, artworkBox.width, artworkBox.height / 2],
                ].map(([x1, y1, x2, y2], idx) => (
                  <g key={`diag-${idx}`}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="rgba(11, 11, 12, 0.55)"
                      strokeWidth={2.2}
                    />
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="rgba(197, 160, 89, 0.68)"
                      strokeWidth={1}
                    />
                  </g>
                ))}
              </>
            )}
          </g>
        </svg>
      )}

      {/* Minimalist Architectural Target Reticle for Real-Coordinate Guided Tour */}
      <AnimatePresence>
        {isTourActive && activeStop && reticlePos && !isLoading && (
          <motion.div
            key={`reticle-${activeStop.id}`}
            initial={{ opacity: 0, scale: 1.18 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            style={{ left: reticlePos.x, top: reticlePos.y }}
            className="pointer-events-none fixed z-10 -translate-x-1/2 -translate-y-1/2 w-14 h-14"
            aria-hidden="true"
          >
            {/* 4 crisp 1px museum gold corner brackets */}
            <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#C5A059]" />
            <span className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#C5A059]" />
            <span className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#C5A059]" />
            <span className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#C5A059]" />
            {/* Center optical hair-dot */}
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1 h-1 bg-[#C5A059]" />
            {/* Step index marker */}
            <span className="absolute -top-5 right-0 px-1.5 py-0.5 bg-[#0B0B0C]/85 border border-[#C5A059]/60 text-[9px] tracking-[0.14em] text-[#C5A059] tabular-nums">
              {String(activeStopIndex + 1).padStart(2, '0')}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Progressive Two-Stage Preview: instantly display cached thumbnail while UHD master opens */}
      {isLoading && !loadFailed && (
        <div
          className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-[padding] duration-300 ${
            isPanelOpen ? 'px-4 py-[72px] md:pl-12 md:pr-[424px]' : 'px-4 py-[72px] md:px-12'
          }`}
        >
          {artwork.thumbnailUrl ? (
            <img
              src={
                viewerStage === 'proxy' && artwork.thumbnailUrl.startsWith('https://')
                  ? `/api/image-proxy?url=${encodeURIComponent(artwork.thumbnailUrl)}`
                  : artwork.thumbnailUrl
              }
              alt=""
              referrerPolicy="no-referrer"
              onError={(e) => {
                const img = e.currentTarget;
                if (
                  !img.dataset.proxied &&
                  artwork.thumbnailUrl?.startsWith('https://')
                ) {
                  img.dataset.proxied = '1';
                  img.src = `/api/image-proxy?url=${encodeURIComponent(artwork.thumbnailUrl)}`;
                } else {
                  img.style.display = 'none';
                }
              }}
              style={{
                filter: studyCanvasFilter,
                transform: isMirrored ? 'scaleX(-1)' : undefined,
              }}
              className="max-w-full max-h-full object-contain opacity-90"
            />
          ) : null}

          <div className="fixed top-5 left-1/2 -translate-x-1/2 sm:top-6 z-20 flex items-center gap-2.5 px-3.5 h-10 bg-[#141416]/90 backdrop-blur-md border border-[#262629] text-[11px] tracking-[0.06em] text-[#F4F4F0] whitespace-nowrap">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" strokeWidth={1.5} />
            <span>{viewerStage === 'iiif' ? '正在连接原生 IIIF 瓦片' : '正在加载高清画布'}</span>
            <span className="text-[#262629]" aria-hidden="true">
              |
            </span>
            <span className="text-[#8E8E93] tabular-nums">{artwork.dimensionsPx}</span>
          </div>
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
            onClick={() => {
              setViewerStage(artwork.iiifInfoUrl ? 'iiif' : 'direct');
              setRetryCount((c) => c + 1);
            }}
            className="mt-5 px-5 py-2.5 text-xs border border-[#262629] hover:border-[#C5A059] text-[#F4F4F0] rounded-none transition-colors cursor-pointer"
          >
            重新加载画作
          </button>
        </div>
      )}

      {/* Top-Left Return Navigation + Active Artist Study Aid Status Bar */}
      <div className="fixed top-5 left-5 sm:top-6 sm:left-6 z-20 flex flex-wrap items-center gap-2.5">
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

        {hasActiveStudyAid && (
          <div className="h-11 px-3.5 bg-[#141416]/90 backdrop-blur-md border border-[#C5A059]/60 flex items-center gap-2.5 text-[11px] text-[#F4F4F0] whitespace-nowrap">
            <span className="text-[#C5A059] tracking-[0.04em]">
              临摹辅助 · {activeStudySummary.join(' / ')}
            </span>
            <button
              type="button"
              onClick={handleResetStudyAid}
              className="text-[#8E8E93] hover:text-[#F4F4F0] transition-colors cursor-pointer border-l border-[#262629] pl-2.5"
              title="关闭所有临摹辅助并还原原画"
            >
              还原
            </button>
          </div>
        )}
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

      {/* Floating Cinematic Micro-Tour HUD:
          - Layer 1 (Curated JSON): Full curatorial caption card with serif title & commentary
          - Layer 2 (Silent Micro-Cruise): Pure minimalist documentary transport bar with zero text clutter */}
      <AnimatePresence>
        {isTourActive && activeStop && (
          <motion.div
            key={`tour-hud-${artwork.id}-${isSilentCruiseMode ? 'silent' : 'curated'}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed bottom-[76px] left-5 right-5 sm:bottom-[80px] sm:left-6 sm:right-auto z-20 bg-[#141416]/90 backdrop-blur-md border border-[#262629] rounded-none ${
              isSilentCruiseMode ? 'sm:w-[396px]' : 'sm:w-[468px]'
            }`}
            role="region"
            aria-label={isSilentCruiseMode ? '静默微距巡航控制台' : '微距自动运镜导览解说'}
          >
            {/* 1px Documentary Auto-Advance Progress Hairline */}
            <div className="h-[1px] w-full bg-[#262629] overflow-hidden">
              {isAutoPlaying && tourStops.length > 1 && (
                <motion.div
                  key={`progress-${artwork.id}-${activeStop.id}-${activeStopIndex}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: dwellDurationMs / 1000, ease: 'linear' }}
                  style={{ transformOrigin: 'left center' }}
                  className="h-full w-full bg-[#C5A059]"
                />
              )}
            </div>

            {isSilentCruiseMode ? (
              /* Layer 2: Pure Visual Contemplation Bar (Zero text narration) */
              <div className="px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[10px] tracking-[0.14em] text-[#C5A059] uppercase whitespace-nowrap">
                    静默巡航
                  </span>
                  <div className="flex items-center gap-1">
                    {tourStops.map((stop, idx) => {
                      const isCurrent = idx === activeStopIndex;
                      return (
                        <button
                          key={stop.id}
                          type="button"
                          onClick={() => startTourAtStop(idx, false)}
                          className={`h-6 px-1.5 text-[10px] tracking-[0.08em] tabular-nums border rounded-none transition-colors cursor-pointer ${
                            isCurrent
                              ? 'border-[#C5A059] bg-[#C5A059]/12 text-[#C5A059]'
                              : 'border-[#262629] text-[#8E8E93] hover:border-[#8E8E93] hover:text-[#F4F4F0]'
                          }`}
                          title={`视觉焦点 ${idx + 1}`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startTourAtStop(activeStopIndex - 1, false)}
                    className="w-7 h-7 flex items-center justify-center border border-[#262629] hover:border-[#C5A059] text-[#F4F4F0] hover:text-[#C5A059] rounded-none transition-colors cursor-pointer"
                    aria-label="上一个视觉焦点"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAutoPlaying((prev) => !prev)}
                    className={`h-7 px-2.5 flex items-center gap-1 text-[11px] border rounded-none transition-colors cursor-pointer whitespace-nowrap ${
                      isAutoPlaying
                        ? 'border-[#C5A059] bg-[#C5A059] text-[#0B0B0C]'
                        : 'border-[#262629] hover:border-[#C5A059] text-[#F4F4F0]'
                    }`}
                    aria-label={isAutoPlaying ? '暂停静默巡航' : '继续静默巡航'}
                  >
                    {isAutoPlaying ? (
                      <>
                        <Pause className="w-3 h-3" strokeWidth={1.75} />
                        <span>暂停</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" strokeWidth={1.75} />
                        <span>巡航</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => startTourAtStop(activeStopIndex + 1, false)}
                    className="w-7 h-7 flex items-center justify-center border border-[#262629] hover:border-[#C5A059] text-[#F4F4F0] hover:text-[#C5A059] rounded-none transition-colors cursor-pointer"
                    aria-label="下一个视觉焦点"
                  >
                    <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExitTour(true)}
                    className="w-7 h-7 flex items-center justify-center text-[#8E8E93] hover:text-[#F4F4F0] transition-colors cursor-pointer"
                    aria-label="退出静默巡航并复位全览"
                    title="退出巡航 (Esc)"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            ) : (
              /* Layer 1: Offline Curated Masterpiece Guided Caption Card */
              <div className="px-5 py-4">
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2 text-[10px] tracking-[0.14em] uppercase tabular-nums">
                    <span className="text-[#C5A059]">
                      MICRO TOUR · {String(activeStopIndex + 1).padStart(2, '0')} /{' '}
                      {String(tourStops.length).padStart(2, '0')}
                    </span>
                    <span className="text-[#262629]" aria-hidden="true">
                      |
                    </span>
                    <span className="text-[#8E8E93]">镇馆精校实景坐标</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleExitTour(true)}
                    className="p-1 -mr-1 text-[#8E8E93] hover:text-[#F4F4F0] transition-colors cursor-pointer"
                    aria-label="退出微距导览并复位全览"
                    title="退出导览 (Esc)"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStop.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                  >
                    <h2 className="font-serif text-base text-[#F4F4F0] leading-snug">
                      {activeStop.titleZh}
                    </h2>
                    <p className="text-xs text-[#8E8E93] leading-[1.75] mt-1.5 select-text">
                      {activeStop.captionZh}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-4 pt-3 border-t border-[#262629] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1">
                    {tourStops.map((stop, idx) => {
                      const isCurrent = idx === activeStopIndex;
                      return (
                        <button
                          key={stop.id}
                          type="button"
                          onClick={() => startTourAtStop(idx, false)}
                          className={`h-7 px-2 text-[10px] tracking-[0.08em] tabular-nums border rounded-none transition-colors cursor-pointer ${
                            isCurrent
                              ? 'border-[#C5A059] bg-[#C5A059]/12 text-[#C5A059]'
                              : 'border-[#262629] text-[#8E8E93] hover:border-[#8E8E93] hover:text-[#F4F4F0]'
                          }`}
                          title={stop.titleZh || `焦点 ${idx + 1}`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startTourAtStop(activeStopIndex - 1, false)}
                      className="w-7 h-7 flex items-center justify-center border border-[#262629] hover:border-[#C5A059] text-[#F4F4F0] hover:text-[#C5A059] rounded-none transition-colors cursor-pointer"
                      aria-label="上一个细节坐标"
                      title="上一处细节"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsAutoPlaying((prev) => !prev)}
                      className={`h-7 px-2.5 flex items-center gap-1.5 text-[11px] border rounded-none transition-colors cursor-pointer whitespace-nowrap ${
                        isAutoPlaying
                          ? 'border-[#C5A059] bg-[#C5A059] text-[#0B0B0C]'
                          : 'border-[#262629] hover:border-[#C5A059] text-[#F4F4F0]'
                      }`}
                      aria-label={isAutoPlaying ? '暂停自动运镜' : '播放自动运镜'}
                    >
                      {isAutoPlaying ? (
                        <>
                          <Pause className="w-3 h-3" strokeWidth={1.75} />
                          <span>暂停</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3" strokeWidth={1.75} />
                          <span>自动运镜</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => startTourAtStop(activeStopIndex + 1, false)}
                      className="w-7 h-7 flex items-center justify-center border border-[#262629] hover:border-[#C5A059] text-[#F4F4F0] hover:text-[#C5A059] rounded-none transition-colors cursor-pointer"
                      aria-label="下一个细节坐标"
                      title="下一处细节"
                    >
                      <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Artist Study Aid Tray (opens above bottom-left toolbar when toggled) */}
      <AnimatePresence>
        {isStudyTrayOpen && !isTourActive && (
          <motion.div
            key="artist-study-tray"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-[76px] left-5 right-5 sm:bottom-[80px] sm:left-6 sm:right-auto sm:w-[448px] z-20 bg-[#141416]/94 backdrop-blur-md border border-[#262629] rounded-none px-4 py-3.5 space-y-3"
            role="region"
            aria-label="画师临摹辅助控制台"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[10px] tracking-[0.12em] uppercase">
                <span className="text-[#C5A059]">ARTIST STUDY AID · 临摹辅助模式</span>
              </div>
              <div className="flex items-center gap-2.5">
                {hasActiveStudyAid && (
                  <button
                    type="button"
                    onClick={handleResetStudyAid}
                    className="text-[11px] text-[#C5A059] hover:text-[#DFC180] transition-colors cursor-pointer"
                  >
                    全部还原
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsStudyTrayOpen(false)}
                  className="p-0.5 text-[#8E8E93] hover:text-[#F4F4F0] transition-colors cursor-pointer"
                  aria-label="关闭临摹辅助面板"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setIsGrayscale((v) => !v)}
                aria-pressed={isGrayscale}
                className={`h-9 px-2.5 border text-xs rounded-none transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isGrayscale
                    ? 'border-[#C5A059] bg-[#C5A059] text-[#0B0B0C]'
                    : 'border-[#262629] bg-[#0B0B0C] text-[#F4F4F0] hover:border-[#C5A059]'
                }`}
                title="黑白明度观察 · 快捷键 G"
              >
                <Contrast className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>黑白明度</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMirrored((v) => !v)}
                aria-pressed={isMirrored}
                className={`h-9 px-2.5 border text-xs rounded-none transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isMirrored
                    ? 'border-[#C5A059] bg-[#C5A059] text-[#0B0B0C]'
                    : 'border-[#262629] bg-[#0B0B0C] text-[#F4F4F0] hover:border-[#C5A059]'
                }`}
                title="水平镜像翻转查形 · 快捷键 M"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>水平镜像</span>
              </button>

              <button
                type="button"
                onClick={() => setIsContrastBoost((v) => !v)}
                aria-pressed={isContrastBoost}
                className={`h-9 px-2.5 border text-xs rounded-none transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isContrastBoost
                    ? 'border-[#C5A059] bg-[#C5A059] text-[#0B0B0C]'
                    : 'border-[#262629] bg-[#0B0B0C] text-[#F4F4F0] hover:border-[#C5A059]'
                }`}
                title="高反差黑白素描明暗观察，快速分辨受光与暗部层次"
              >
                <span>素描对比</span>
              </button>
            </div>

            <div className="pt-2.5 border-t border-[#262629] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#8E8E93] whitespace-nowrap shrink-0">
                构图参考线 (C)
              </span>
              <div className="grid grid-cols-4 gap-1 flex-1 max-w-[280px]">
                {(
                  [
                    { id: 'none', label: '关闭' },
                    { id: 'thirds', label: '九宫格' },
                    { id: 'golden', label: '黄金' },
                    { id: 'diagonal', label: '米字' },
                  ] as const
                ).map((opt) => {
                  const active = compositionGrid === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCompositionGrid(opt.id)}
                      className={`h-7 text-[11px] border rounded-none transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#C5A059] bg-[#C5A059]/15 text-[#C5A059]'
                          : 'border-[#262629] bg-[#0B0B0C] text-[#8E8E93] hover:text-[#F4F4F0]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-Left Frosted Dark Glass Zoom & Studio Controls */}
      <div
        className="fixed bottom-5 left-5 sm:bottom-6 sm:left-6 z-20 flex items-center max-w-[calc(100vw-2.5rem)] overflow-x-auto bg-[#141416]/85 backdrop-blur-md border border-[#262629] rounded-none"
        role="toolbar"
        aria-label="画布缩放与临摹控制台"
      >
        <button
          type="button"
          onClick={handleZoomIn}
          title="放大 (+)"
          aria-label="放大"
          className="w-10 sm:w-11 h-11 shrink-0 flex items-center justify-center text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50 transition-colors border-r border-[#262629] cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059]"
        >
          <Plus className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleZoomOut}
          title="缩小 (-)"
          aria-label="缩小"
          className="w-10 sm:w-11 h-11 shrink-0 flex items-center justify-center text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50 transition-colors border-r border-[#262629] cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059]"
        >
          <Minus className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleReset}
          title="复位全览 (0)"
          aria-label="复位全览"
          className="w-10 sm:w-11 h-11 shrink-0 flex items-center justify-center text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50 transition-colors border-r border-[#262629] cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059]"
        >
          <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>

        <button
          type="button"
          onClick={handleToggleFullscreen}
          title={isFullscreen ? '退出全屏' : '全屏切换'}
          aria-label={isFullscreen ? '退出全屏' : '全屏切换'}
          className="hidden sm:flex w-11 h-11 shrink-0 items-center justify-center text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50 transition-colors border-r border-[#262629] cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059]"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.5} />
          )}
        </button>

        <div
          className="px-3 h-11 shrink-0 flex items-center text-[11px] tracking-[0.06em] text-[#8E8E93] tabular-nums whitespace-nowrap border-r border-[#262629]"
          aria-label="当前缩放倍率"
        >
          {zoomFactor.toFixed(1)}×
        </div>

        <button
          type="button"
          onClick={() => {
            if (isTourActive) handleExitTour(false);
            setIsStudyTrayOpen((prev) => !prev);
          }}
          title="临摹辅助模式（黑白明度 / 水平镜像 / 构图辅助线）"
          aria-label="临摹辅助模式"
          aria-expanded={isStudyTrayOpen}
          className={`h-11 px-3 sm:px-3.5 shrink-0 flex items-center gap-1.5 text-xs transition-colors border-r border-[#262629] cursor-pointer whitespace-nowrap focus-visible:outline-1 focus-visible:outline-[#C5A059] ${
            isStudyTrayOpen || hasActiveStudyAid
              ? 'bg-[#C5A059]/15 text-[#C5A059]'
              : 'text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50'
          }`}
        >
          <Grid3x3 className="w-3.5 h-3.5 text-[#C5A059]" strokeWidth={1.5} />
          <span>临摹辅助</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsStudyTrayOpen(false);
            handleStartTourOrCruise();
          }}
          disabled={isSamplingCruise}
          title={
            hasCuratedTour
              ? isTourActive
                ? '退出镇馆精校运镜导览'
                : '开启镇馆精校微距运镜导览'
              : isTourActive
              ? '退出静默微距巡航'
              : '本地焦点采样 · 开启静默纪录片式微距巡航'
          }
          aria-label={hasCuratedTour ? '运镜导览' : '自动巡览'}
          className={`h-11 px-3 sm:px-3.5 shrink-0 flex items-center gap-1.5 text-xs transition-colors border-r border-[#262629] cursor-pointer whitespace-nowrap disabled:opacity-65 focus-visible:outline-1 focus-visible:outline-[#C5A059] ${
            isTourActive
              ? 'bg-[#C5A059] text-[#0B0B0C]'
              : 'text-[#F4F4F0] hover:text-[#C5A059] hover:bg-[#262629]/50'
          }`}
        >
          {isSamplingCruise ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" strokeWidth={1.5} />
              <span>采样中</span>
            </>
          ) : (
            <>
              <Compass
                className={`w-3.5 h-3.5 ${isTourActive ? 'text-[#0B0B0C]' : 'text-[#C5A059]'}`}
                strokeWidth={1.5}
              />
              <span>{hasCuratedTour ? '运镜导览' : '自动巡览'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleOpenSliceStudio}
          title="截取当前微距细节生成 2K 显微切片鉴赏卡"
          aria-label="生成显微切片鉴赏卡"
          className="h-11 px-3 sm:px-3.5 shrink-0 flex items-center gap-1.5 text-xs text-[#C5A059] hover:bg-[#C5A059] hover:text-[#0B0B0C] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-1 focus-visible:outline-[#C5A059]"
        >
          <Crop className="w-3.5 h-3.5" strokeWidth={1.5} />
          <span>显微切片卡</span>
        </button>
      </div>

      {/* Collapsible Right Curatorial Info Panel */}
      <aside
        aria-label="策展信息面板"
        className={`fixed top-0 right-0 bottom-0 z-30 w-full md:w-[392px] bg-[#141416]/96 backdrop-blur-md border-l border-[#262629] rounded-none flex flex-col transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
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
              className="h-9 px-2.5 -mr-2 flex items-center gap-1.5 text-xs text-[#C5A059] md:text-[#8E8E93] hover:text-[#F4F4F0] transition-colors cursor-pointer whitespace-nowrap"
              title="收起信息面板获得纯净视野 (I)"
              aria-label="收起策展信息面板"
            >
              <span className="md:hidden">返回画作</span>
              <span className="hidden md:inline">收起</span>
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
              <dt className="text-[#8E8E93] shrink-0">影像引擎</dt>
              <dd
                className={`text-right ${
                  viewerStage === 'iiif' && artwork.iiifInfoUrl
                    ? 'text-[#C5A059]'
                    : 'text-[#F4F4F0]'
                }`}
              >
                {viewerStage === 'iiif' && artwork.iiifInfoUrl
                  ? '博物馆原生 IIIF 瓦片金字塔'
                  : viewerStage === 'proxy'
                  ? '高清画布（同源代理通道）'
                  : '高清单幅直连画布'}
              </dd>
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
                    Curatorial Guide · 双语精校策展导读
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
                  Museum Raw Record · 博物馆原始档案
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

          {/* Dominant Colors Fingerprint + Procreate / Photoshop Palette Exporters */}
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
              <>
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

                {/* Procreate / Photoshop / CSS Studio Palette Export Strip */}
                {dominantColors.length > 0 && (
                  <div className="mt-4 pt-3.5 border-t border-[#262629]/70 space-y-2">
                    <div className="flex items-center justify-between text-[10px] tracking-[0.08em] text-[#8E8E93]">
                      <span className="inline-flex items-center gap-1.5">
                        <Palette className="w-3 h-3 text-[#C5A059]" strokeWidth={1.5} />
                        <span>设计师色板导出</span>
                      </span>
                      <span className="text-[#C5A059] tracking-[0.06em]">PRO · 公测限免</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={handleExportProcreate}
                        className="h-8 px-2 bg-[#0B0B0C] hover:bg-[#1C1C1F] border border-[#262629] hover:border-[#C5A059] text-[11px] text-[#F4F4F0] hover:text-[#C5A059] rounded-none transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        title="导出 iPad Procreate 原生色板文件 (.swatches)"
                      >
                        <Download className="w-3 h-3 shrink-0 text-[#C5A059]" strokeWidth={1.5} />
                        <span>Procreate</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleExportPhotoshopAse}
                        className="h-8 px-2 bg-[#0B0B0C] hover:bg-[#1C1C1F] border border-[#262629] hover:border-[#C5A059] text-[11px] text-[#F4F4F0] hover:text-[#C5A059] rounded-none transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        title="导出 Adobe Photoshop / Illustrator 色板 (.ase)"
                      >
                        <Download className="w-3 h-3 shrink-0 text-[#C5A059]" strokeWidth={1.5} />
                        <span>PS .ase</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyCssPalette}
                        className="h-8 px-2 bg-[#0B0B0C] hover:bg-[#1C1C1F] border border-[#262629] hover:border-[#C5A059] text-[11px] text-[#8E8E93] hover:text-[#F4F4F0] rounded-none transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                        title="复制 CSS Custom Properties 色板变量"
                      >
                        <Copy className="w-3 h-3 shrink-0" strokeWidth={1.5} />
                        <span>CSS 变量</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Artist Study & Copy Aid Section inside Right Panel */}
          <div className="border-t border-[#262629] pt-6 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] tracking-[0.1em] text-[#C5A059] uppercase">
                Artist Study Aid · 临摹辅助
              </span>
              {hasActiveStudyAid ? (
                <button
                  type="button"
                  onClick={handleResetStudyAid}
                  className="text-[11px] text-[#C5A059] hover:text-[#DFC180] transition-colors cursor-pointer"
                >
                  还原原画
                </button>
              ) : (
                <span className="text-[10px] tracking-[0.06em] text-[#C5A059]">
                  PRO · 公测限免
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setIsGrayscale((v) => !v)}
                aria-pressed={isGrayscale}
                className={`h-9 px-2 border text-[11px] rounded-none transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isGrayscale
                    ? 'border-[#C5A059] bg-[#C5A059] text-[#0B0B0C]'
                    : 'border-[#262629] bg-[#0B0B0C] text-[#F4F4F0] hover:border-[#C5A059]'
                }`}
              >
                <Contrast className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>黑白明度</span>
              </button>

              <button
                type="button"
                onClick={() => setIsMirrored((v) => !v)}
                aria-pressed={isMirrored}
                className={`h-9 px-2 border text-[11px] rounded-none transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  isMirrored
                    ? 'border-[#C5A059] bg-[#C5A059] text-[#0B0B0C]'
                    : 'border-[#262629] bg-[#0B0B0C] text-[#F4F4F0] hover:border-[#C5A059]'
                }`}
              >
                <FlipHorizontal2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>水平镜像</span>
              </button>

              <button
                type="button"
                onClick={() => setIsContrastBoost((v) => !v)}
                aria-pressed={isContrastBoost}
                className={`h-9 px-2 border text-[11px] rounded-none transition-colors flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                  isContrastBoost
                    ? 'border-[#C5A059] bg-[#C5A059] text-[#0B0B0C]'
                    : 'border-[#262629] bg-[#0B0B0C] text-[#F4F4F0] hover:border-[#C5A059]'
                }`}
              >
                <span>素描对比</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-[#8E8E93]">
                <span>画幅锁定构图参考线</span>
                <span>随缩放平移同步贴合画心</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'none', label: '关闭' },
                    { id: 'thirds', label: '九宫格' },
                    { id: 'golden', label: '黄金分割' },
                    { id: 'diagonal', label: '对角米字' },
                  ] as const
                ).map((opt) => {
                  const active = compositionGrid === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setCompositionGrid(opt.id)}
                      className={`h-8 text-[11px] border rounded-none transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#C5A059] bg-[#C5A059]/15 text-[#C5A059]'
                          : 'border-[#262629] bg-[#0B0B0C] text-[#8E8E93] hover:text-[#F4F4F0]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Dual-Layer Micro-Tour / Silent Documentary Cruise Section */}
          <div className="border-t border-[#262629] pt-6 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[11px] tracking-[0.1em] text-[#C5A059] uppercase">
                {hasCuratedTour
                  ? 'Guided Micro-Tour · 精校运镜导览'
                  : 'Silent Micro-Cruise · 静默微距巡航'}
              </p>
              <span className="text-[10px] tracking-[0.04em] text-[#8E8E93]">
                {hasCuratedTour ? '离线精校坐标' : '纯前端本地采样'}
              </span>
            </div>

            {hasCuratedTour ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() =>
                    isTourActive ? setIsAutoPlaying((prev) => !prev) : startTourAtStop(0, true)
                  }
                  className={`w-full py-2.5 px-3.5 border text-xs tracking-[0.04em] rounded-none transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    isTourActive && isAutoPlaying
                      ? 'bg-[#C5A059] border-[#C5A059] text-[#0B0B0C]'
                      : 'bg-[#0B0B0C] border-[#C5A059] text-[#C5A059] hover:bg-[#C5A059] hover:text-[#0B0B0C]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {isTourActive && isAutoPlaying ? (
                      <Pause className="w-3.5 h-3.5" strokeWidth={1.6} />
                    ) : (
                      <Play className="w-3.5 h-3.5" strokeWidth={1.6} />
                    )}
                    <span>
                      {isTourActive
                        ? isAutoPlaying
                          ? '正在自动运镜导览（点击暂停）'
                          : '继续自动运镜导览'
                        : `开启自动运镜导览（${curatedStops.length} 处精校坐标）`}
                    </span>
                  </span>
                  <Compass className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                </button>

                <div className="border border-[#262629] divide-y divide-[#262629]">
                  {curatedStops.map((stop, idx) => {
                    const isCurrent = isTourActive && idx === activeStopIndex;
                    return (
                      <button
                        key={stop.id}
                        type="button"
                        onClick={() => startTourAtStop(idx, false)}
                        className={`w-full px-3.5 py-2.5 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                          isCurrent
                            ? 'bg-[#C5A059]/10 text-[#F4F4F0]'
                            : 'bg-[#141416] hover:bg-[#1C1C1F] text-[#8E8E93] hover:text-[#F4F4F0]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`text-[10px] tracking-[0.12em] tabular-nums shrink-0 ${
                              isCurrent ? 'text-[#C5A059]' : 'text-[#8E8E93]/80'
                            }`}
                          >
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span className="text-xs truncate">{stop.titleZh}</span>
                        </span>
                        <span className="text-[10px] text-[#8E8E93] tabular-nums shrink-0">
                          {stop.zoom.toFixed(1)}×
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-[11px] leading-relaxed text-[#8E8E93]">
                  浏览器本地采样画面色彩对比与笔触丰富度，自动锁定 3 处视觉焦点并以纪录片节奏缓慢推拉巡航，保持纯粹无干扰的视觉凝视。
                </p>
                <button
                  type="button"
                  onClick={handleStartTourOrCruise}
                  disabled={isSamplingCruise}
                  className={`w-full py-3 px-4 border text-xs tracking-[0.04em] rounded-none transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-65 ${
                    isTourActive && isAutoPlaying
                      ? 'bg-[#C5A059] border-[#C5A059] text-[#0B0B0C]'
                      : 'bg-[#0B0B0C] hover:bg-[#C5A059] border-[#C5A059] text-[#C5A059] hover:text-[#0B0B0C]'
                  }`}
                >
                  {isSamplingCruise ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.5} />
                      <span>正在本地采样画面视觉焦点...</span>
                    </>
                  ) : isTourActive ? (
                    <>
                      <Pause className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>退出静默微距巡航</span>
                    </>
                  ) : (
                    <>
                      <Compass className="w-3.5 h-3.5" strokeWidth={1.5} />
                      <span>开启静默微距自动巡览</span>
                    </>
                  )}
                </button>

                {silentStops.length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {silentStops.map((stop, idx) => {
                      const isCurrent = isTourActive && idx === activeStopIndex;
                      return (
                        <button
                          key={stop.id}
                          type="button"
                          onClick={() => startTourAtStop(idx, false)}
                          className={`py-2 px-2 border text-[11px] tabular-nums rounded-none transition-colors cursor-pointer ${
                            isCurrent
                              ? 'border-[#C5A059] bg-[#C5A059]/10 text-[#C5A059]'
                              : 'border-[#262629] bg-[#141416] text-[#8E8E93] hover:text-[#F4F4F0]'
                          }`}
                        >
                          焦点 0{idx + 1} · {stop.zoom.toFixed(1)}×
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Pure Micro-Slice Collector Card Studio Section */}
          <div className="border-t border-[#262629] pt-6 space-y-2.5">
            <p className="text-[11px] tracking-[0.1em] text-[#C5A059] uppercase mb-2">
              Curatorial Studio · 显微切片鉴赏卡
            </p>
            <button
              type="button"
              onClick={handleOpenSliceStudio}
              className="w-full py-3.5 px-4 bg-[#0B0B0C] hover:bg-[#C5A059] border border-[#C5A059] text-[#C5A059] hover:text-[#0B0B0C] text-xs tracking-[0.04em] rounded-none transition-colors flex items-center justify-between gap-3 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Crop className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>截取当前微距生成 2K 切片卡</span>
              </span>
              <span className="text-[11px] opacity-85 whitespace-nowrap">PNG / JPG</span>
            </button>
          </div>

          {/* Tiered Download & GEMEN PRO Value Ladder */}
          <div className="border-t border-[#262629] pt-6 space-y-3">
            <p className="text-[11px] tracking-[0.1em] text-[#8E8E93] uppercase mb-3">
              Digital Archive · 馆藏与装裱获取
            </p>

            <button
              type="button"
              onClick={handleDownloadWebPreview}
              disabled={isDownloading}
              className="w-full py-3.5 px-4 bg-[#1C1C1F] hover:bg-[#262629] border border-[#262629] text-[#F4F4F0] text-xs tracking-[0.04em] rounded-none transition-colors duration-200 flex items-center justify-between gap-3 cursor-pointer disabled:opacity-60"
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Download className="w-3.5 h-3.5 text-[#8E8E93]" strokeWidth={1.5} />
                <span>{isDownloading ? '正在准备欣赏版图像...' : '免费保存网页欣赏版'}</span>
              </span>
              <span className="text-[11px] text-[#8E8E93] whitespace-nowrap">1080P · Free</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenPatronage(artwork)}
              className="w-full py-3.5 px-4 bg-transparent hover:bg-[#C5A059] border border-[#C5A059] text-[#C5A059] hover:text-[#0B0B0C] text-xs tracking-[0.04em] rounded-none transition-colors duration-200 flex items-center justify-between gap-3 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 whitespace-nowrap">
                <Layers className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>获取装裱级原图与 Pro 套件</span>
              </span>
              <span className="text-[11px] opacity-90 tabular-nums whitespace-nowrap">
                ¥9.9 起 / Pro 限免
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

      {/* Pure 2K Micro-Slice Collector Card Studio Modal */}
      <AnimatePresence>
        {studioCrop && (
          <MicroSliceStudioModal
            key={`studio-${artwork.id}`}
            artwork={artwork}
            dominantColors={dominantColors}
            initialCrop={studioCrop}
            onClose={() => setStudioCrop(null)}
            onNotify={onNotify}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
