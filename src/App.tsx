import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  CHINESE_CURATED_ARTWORKS,
  COLLECTION_CATEGORIES,
  FEATURED_ARTWORKS,
  MUSEUM_GROUPS,
  type Artwork,
  type CollectionCategoryId,
  type MuseumGroupId,
} from './data/artworks';
import { Navbar } from './components/Navbar';
import { GalleryView } from './components/GalleryView';
import { MicroscopicViewer } from './components/MicroscopicViewer';
import { PatronageModal } from './components/PatronageModal';
import { Toast, type ToastMessage } from './components/Toast';
import { translateSearchQuery, type SearchIndexItem } from './utils/artDictionary';

const SHORTLIST_STORAGE_KEY = 'gemen_art_shortlist_v1';
const PAGE_SIZE = 24;
const CLIENT_CACHE_TTL_MS = 10 * 60 * 1000;
const ALL_CURATED_ARTWORKS: Artwork[] = [...FEATURED_ARTWORKS, ...CHINESE_CURATED_ARTWORKS];
const DEFAULT_PAGE_TITLE = 'GEMEN ART · 歌门艺术 — 公有领域高清数字美术馆';

interface CachedArchivePage {
  expiresAt: number;
  total: number;
  items: Artwork[];
}

const clientArchiveCache = new Map<string, CachedArchivePage>();

function loadShortlist(): Artwork[] {
  try {
    const raw = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
    if (!raw) return [...FEATURED_ARTWORKS];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as Artwork[];
  } catch {
    // Ignore storage errors
  }
  return [...FEATURED_ARTWORKS];
}

function createInitialMuseumTotals(): Record<MuseumGroupId, number> {
  return MUSEUM_GROUPS.reduce(
    (acc, group) => {
      acc[group.id] = group.baselineTotal;
      return acc;
    },
    {} as Record<MuseumGroupId, number>
  );
}

export default function App() {
  const [category, setCategory] = useState<CollectionCategoryId>('all-paintings');
  const [isOverviewMode, setIsOverviewMode] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  const [archiveItems, setArchiveItems] = useState<Artwork[]>([]);
  const [archiveTotal, setArchiveTotal] = useState<number>(0);
  const [archiveSkip, setArchiveSkip] = useState<number>(0);
  const [museumTotals, setMuseumTotals] = useState<Record<MuseumGroupId, number>>(
    createInitialMuseumTotals
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState<number>(0);

  const [shortlist, setShortlist] = useState<Artwork[]>(() => loadShortlist());
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(() => {
    if (typeof window === 'undefined') return null;
    const requestedId = new URLSearchParams(window.location.search).get('artwork');
    if (!requestedId) return null;
    return ALL_CURATED_ARTWORKS.find((item) => item.id === requestedId) || null;
  });
  const [patronageArtwork, setPatronageArtwork] = useState<Artwork | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const shortlistIds = useMemo(() => new Set(shortlist.map((item) => item.id)), [shortlist]);

  const translatedSearch = useMemo(
    () => translateSearchQuery(debouncedQuery),
    [debouncedQuery]
  );

  // When searching directly from the global overview, fan out across all 4 fast museums automatically
  const effectiveFetchCategory: CollectionCategoryId =
    isOverviewMode && category === 'all-paintings' && debouncedQuery
      ? 'global-search'
      : category;

  const aggregateCatalogTotal = useMemo(
    () => Object.values(museumTotals).reduce((sum, count) => sum + count, 0),
    [museumTotals]
  );

  // Persist curated shortlist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(shortlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [shortlist]);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 380);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const showToast = useCallback((text: string, swatchColor?: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, swatchColor });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Fetch open archive pages from our Express/Vercel backend proxy (with client-side session cache)
  const fetchArchivePage = useCallback(
    async (
      catId: CollectionCategoryId,
      q: string,
      skip: number,
      append: boolean,
      bypassCache = false
    ) => {
      const catDef = COLLECTION_CATEGORIES.find((c) => c.id === catId);
      if (!catDef || !catDef.apiSource) {
        setIsLoading(false);
        setIsLoadingMore(false);
        setFetchError(null);
        return;
      }

      if (abortRef.current) {
        abortRef.current.abort();
      }

      const limit = catDef.pageSize ?? PAGE_SIZE;
      const params = new URLSearchParams({
        source: catDef.apiSource,
        skip: String(skip),
        limit: String(limit),
      });
      if (catDef.apiType) params.set('type', catDef.apiType);
      if (catDef.apiDepartment) params.set('department', catDef.apiDepartment);
      if (catDef.apiDepartmentId) params.set('departmentId', catDef.apiDepartmentId);
      if (q) params.set('q', q);

      const queryKey = params.toString();

      // Serve immediately from client memory cache when switching back to a visited wing
      if (!bypassCache) {
        const cached = clientArchiveCache.get(queryKey);
        if (cached && cached.expiresAt > Date.now()) {
          setArchiveTotal(cached.total);
          setArchiveSkip(skip + limit);
          setArchiveItems((prev) => {
            if (!append) return cached.items;
            const seen = new Set(prev.map((a) => a.id));
            const fresh = cached.items.filter((a) => !seen.has(a.id));
            return [...prev, ...fresh];
          });
          setFetchError(null);
          setIsLoading(false);
          setIsLoadingMore(false);
          return;
        }
      }

      const controller = new AbortController();
      abortRef.current = controller;

      if (append) {
        setIsLoadingMore(true);
      } else {
        setIsLoading(true);
        setFetchError(null);
      }

      try {
        const res = await fetch(`/api/artworks?${queryKey}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`服务器响应异常 (${res.status})`);
        }
        const data = (await res.json()) as {
          total: number;
          skip: number;
          items: Artwork[];
        };

        if (clientArchiveCache.size >= 80) {
          const oldest = clientArchiveCache.keys().next().value;
          if (oldest) clientArchiveCache.delete(oldest);
        }
        clientArchiveCache.set(queryKey, {
          expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
          total: data.total,
          items: data.items,
        });

        setArchiveTotal(data.total);
        setArchiveSkip(skip + limit);
        setArchiveItems((prev) => {
          if (!append) return data.items;
          const seen = new Set(prev.map((a) => a.id));
          const fresh = data.items.filter((a) => !seen.has(a.id));
          return [...prev, ...fresh];
        });

        // Dynamically enrich museum catalog counts from live unfiltered responses
        if (
          !q &&
          data.total > 0 &&
          catDef.apiSource !== 'european-masters' &&
          catDef.apiSource !== 'classic-prints' &&
          (catDef.museumGroup === 'cma' ||
            catDef.museumGroup === 'met' ||
            catDef.museumGroup === 'smk' ||
            catDef.museumGroup === 'vam' ||
            catDef.museumGroup === 'rijks')
        ) {
          const museumKey = catDef.museumGroup;
          setMuseumTotals((prev) => {
            const nextVal = Math.max(prev[museumKey], data.total);
            if (nextVal === prev[museumKey]) return prev;
            return { ...prev, [museumKey]: nextVal };
          });
        }

        setFetchError(null);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setFetchError('无法拉取开放馆藏列表，请稍后重试或切换其他展厅。');
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    []
  );

  // Trigger initial load whenever category or debounced search changes
  useEffect(() => {
    if (category === 'featured' || category === 'shortlist' || category === 'cn-curated') {
      setIsLoading(false);
      setIsLoadingMore(false);
      setFetchError(null);
      return;
    }
    setArchiveItems([]);
    setArchiveSkip(0);
    fetchArchivePage(
      effectiveFetchCategory,
      translatedSearch.apiQuery,
      0,
      false,
      retryCounter > 0
    );
  }, [category, effectiveFetchCategory, translatedSearch.apiQuery, retryCounter, fetchArchivePage]);

  // Compute displayed artworks and total count cleanly per category
  const { displayedArtworks, displayedTotal, hasMore } = useMemo(() => {
    const qLower = debouncedQuery.toLowerCase();
    const mappedLower = translatedSearch.apiQuery.toLowerCase();
    const matchesLocal = (text: string) => {
      const target = text.toLowerCase();
      return target.includes(qLower) || (mappedLower !== '' && target.includes(mappedLower));
    };

    if (category === 'featured') {
      const filtered = qLower
        ? ALL_CURATED_ARTWORKS.filter(
            (a) =>
              matchesLocal(a.curatedTitleZh || a.titleZh) ||
              matchesLocal(a.titleEn) ||
              matchesLocal(a.artistEn) ||
              matchesLocal(a.artistZh)
          )
        : ALL_CURATED_ARTWORKS;
      return {
        displayedArtworks: filtered,
        displayedTotal: filtered.length,
        hasMore: false,
      };
    }

    if (category === 'cn-curated') {
      const filtered = qLower
        ? CHINESE_CURATED_ARTWORKS.filter(
            (a) =>
              matchesLocal(a.curatedTitleZh || a.titleZh) ||
              matchesLocal(a.titleEn) ||
              matchesLocal(a.artistEn) ||
              matchesLocal(a.artistZh) ||
              matchesLocal(a.year)
          )
        : CHINESE_CURATED_ARTWORKS;
      return {
        displayedArtworks: filtered,
        displayedTotal: filtered.length,
        hasMore: false,
      };
    }

    if (category === 'shortlist') {
      const filtered = qLower
        ? shortlist.filter(
            (a) =>
              matchesLocal(a.curatedTitleZh || a.titleZh) ||
              matchesLocal(a.titleEn) ||
              matchesLocal(a.artistEn) ||
              matchesLocal(a.artistZh)
          )
        : shortlist;
      return {
        displayedArtworks: filtered,
        displayedTotal: filtered.length,
        hasMore: false,
      };
    }

    // For "cn-all" with no search filter, lead with our 7 bilingual curated Chinese masterpieces
    if (category === 'cn-all' && !qLower) {
      const curatedIds = new Set(CHINESE_CURATED_ARTWORKS.map((w) => w.catalogNo));
      const dedupedArchive = archiveItems.filter((w) => !curatedIds.has(w.catalogNo));
      const combined = [...CHINESE_CURATED_ARTWORKS, ...dedupedArchive];
      return {
        displayedArtworks: combined,
        displayedTotal:
          archiveTotal > 0 ? archiveTotal + CHINESE_CURATED_ARTWORKS.length : combined.length,
        hasMore: archiveSkip < archiveTotal,
      };
    }

    // For "all-paintings" with no search filter, lead with our 5 flagship curated masterpieces
    if (category === 'all-paintings' && !qLower) {
      const combined = [...FEATURED_ARTWORKS, ...archiveItems];
      return {
        displayedArtworks: combined,
        displayedTotal: archiveTotal > 0 ? archiveTotal + FEATURED_ARTWORKS.length : combined.length,
        hasMore: archiveSkip < archiveTotal,
      };
    }

    return {
      displayedArtworks: archiveItems,
      displayedTotal: archiveTotal,
      hasMore: archiveSkip < archiveTotal,
    };
  }, [
    category,
    debouncedQuery,
    translatedSearch.apiQuery,
    shortlist,
    archiveItems,
    archiveTotal,
    archiveSkip,
  ]);

  // Lock body scroll when full-screen viewer or modal is open
  useEffect(() => {
    if (selectedArtwork || patronageArtwork) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedArtwork, patronageArtwork]);

  // Keep page title, canonical URL, og:url, and ?artwork= query in sync for SEO & sharing
  useEffect(() => {
    const baseUrl = window.location.origin + window.location.pathname;
    const isCuratedLinkable =
      selectedArtwork && ALL_CURATED_ARTWORKS.some((item) => item.id === selectedArtwork.id);
    const nextUrl = isCuratedLinkable
      ? `${baseUrl}?artwork=${encodeURIComponent(selectedArtwork.id)}`
      : baseUrl;

    if (selectedArtwork) {
      const title = selectedArtwork.curatedTitleZh || selectedArtwork.titleZh;
      const artist = selectedArtwork.artistZh || selectedArtwork.artistEn;
      document.title = `${title} · ${artist} — GEMEN ART 歌门艺术`;
    } else {
      document.title = DEFAULT_PAGE_TITLE;
    }

    try {
      const targetRelative = isCuratedLinkable
        ? `${window.location.pathname}?artwork=${encodeURIComponent(selectedArtwork.id)}`
        : window.location.pathname;
      if (window.location.pathname + window.location.search !== targetRelative) {
        window.history.replaceState(null, '', targetRelative);
      }
    } catch {
      // Ignore history API restrictions in embedded frames
    }

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute('href', nextUrl);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', nextUrl);
  }, [selectedArtwork]);

  const handleGoHome = useCallback(() => {
    setPatronageArtwork(null);
    setSelectedArtwork(null);
    setSearchQuery('');
    setCategory('all-paintings');
    setIsOverviewMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleCategoryChange = useCallback((cat: CollectionCategoryId) => {
    setCategory(cat);
    setIsOverviewMode(false);
    if (cat === 'shortlist') {
      setSearchQuery('');
      setDebouncedQuery('');
    }
  }, []);

  const handleSearchChange = useCallback(
    (nextQuery: string) => {
      setSearchQuery(nextQuery);
      if (!nextQuery.trim() && category === 'global-search') {
        setCategory('all-paintings');
        setIsOverviewMode(true);
      }
    },
    [category]
  );

  const handleSelectIndexItem = useCallback((item: SearchIndexItem) => {
    setCategory(item.targetCategory);
    setIsOverviewMode(false);
    setSearchQuery(item.queryZh);
    setDebouncedQuery(item.queryZh);
  }, []);

  const handleToggleShortlist = useCallback(
    (artwork: Artwork) => {
      const labelTitle = artwork.curatedTitleZh || artwork.titleZh;
      setShortlist((prev) => {
        const exists = prev.some((item) => item.id === artwork.id);
        if (exists) {
          showToast(`已从策展选单移出《${labelTitle}》`);
          return prev.filter((item) => item.id !== artwork.id);
        }
        showToast(`已纳入我的策展选单《${labelTitle}》`);
        return [artwork, ...prev];
      });
    },
    [showToast]
  );

  const handleExportShortlist = useCallback(() => {
    const payload = JSON.stringify(
      {
        museum: 'GEMEN ART · 歌门艺术',
        exportedAt: new Date().toISOString(),
        count: shortlist.length,
        works: shortlist.map((w) => ({
          id: w.id,
          catalogNo: w.catalogNo,
          titleZh: w.curatedTitleZh || w.titleZh,
          titleEn: w.titleEn,
          artistEn: w.artistEn,
          artistZh: w.artistZh,
          year: w.year,
          collection: w.collection,
          dimensionsPx: w.dimensionsPx,
          imageUrl: w.imageUrl,
          fullTiffUrl: w.fullTiffUrl || '',
        })),
      },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gemen-art-curated-shortlist-${shortlist.length}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast(`已导出 ${shortlist.length} 件策展选单 JSON`);
  }, [shortlist, showToast]);

  const handleLoadMore = useCallback(() => {
    if (isLoadingMore || !hasMore) return;
    fetchArchivePage(effectiveFetchCategory, translatedSearch.apiQuery, archiveSkip, true);
  }, [
    isLoadingMore,
    hasMore,
    fetchArchivePage,
    effectiveFetchCategory,
    translatedSearch.apiQuery,
    archiveSkip,
  ]);

  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F4F4F0] font-sans">
      <Navbar onGoHome={handleGoHome} />

      <GalleryView
        artworks={displayedArtworks}
        totalCount={displayedTotal}
        aggregateCatalogTotal={aggregateCatalogTotal}
        connectedMuseumCount={MUSEUM_GROUPS.length}
        isOverviewMode={isOverviewMode}
        category={category}
        searchQuery={searchQuery}
        mappedSearchTerm={translatedSearch.mappedFromZh ? translatedSearch.apiQuery : null}
        isCrossMuseumSearch={effectiveFetchCategory === 'global-search'}
        isLoading={isLoading}
        isLoadingMore={isLoadingMore}
        hasMore={hasMore}
        error={fetchError}
        shortlistIds={shortlistIds}
        shortlistCount={shortlist.length}
        onCategoryChange={handleCategoryChange}
        onSearchChange={handleSearchChange}
        onSelectIndexItem={handleSelectIndexItem}
        onLoadMore={handleLoadMore}
        onRetry={() => setRetryCounter((c) => c + 1)}
        onSelectArtwork={(artwork) => setSelectedArtwork(artwork)}
        onToggleShortlist={handleToggleShortlist}
        onExportShortlist={handleExportShortlist}
      />

      <AnimatePresence>
        {selectedArtwork && (
          <MicroscopicViewer
            key="microscopic-viewer"
            artwork={selectedArtwork}
            artworks={displayedArtworks.length > 0 ? displayedArtworks : [selectedArtwork]}
            isModalOpen={Boolean(patronageArtwork)}
            isShortlisted={shortlistIds.has(selectedArtwork.id)}
            onBack={() => setSelectedArtwork(null)}
            onSelectArtwork={(artwork) => setSelectedArtwork(artwork)}
            onOpenPatronage={(artwork) => setPatronageArtwork(artwork)}
            onToggleShortlist={handleToggleShortlist}
            onNotify={showToast}
          />
        )}
      </AnimatePresence>

      <PatronageModal
        artwork={patronageArtwork}
        onClose={() => setPatronageArtwork(null)}
        onNotify={(msg) => showToast(msg)}
      />

      <Toast toast={toast} />
    </div>
  );
}
