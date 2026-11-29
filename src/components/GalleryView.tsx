import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Bookmark,
  ChevronDown,
  Download,
  Loader2,
  ScrollText,
  Search,
  X,
} from 'lucide-react';
import {
  COLLECTION_CATEGORIES,
  GLOBAL_OVERVIEW_INTRO,
  MUSEUM_GROUPS,
  SPECIAL_VIEW_INTROS,
  type Artwork,
  type CollectionCategoryId,
} from '../data/artworks';
import {
  EASTERN_MASTER_INDEX,
  SUBJECT_INDEX,
  WESTERN_MASTER_INDEX,
  formatArtistDisplay,
  formatDateZh,
  formatMediumZh,
  type SearchIndexItem,
} from '../utils/artDictionary';

interface GalleryViewProps {
  artworks: Artwork[];
  totalCount: number;
  aggregateCatalogTotal: number;
  connectedMuseumCount: number;
  isOverviewMode: boolean;
  category: CollectionCategoryId;
  searchQuery: string;
  mappedSearchTerm: string | null;
  isCrossMuseumSearch: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  shortlistIds: Set<string>;
  shortlistCount: number;
  onCategoryChange: (cat: CollectionCategoryId) => void;
  onSearchChange: (q: string) => void;
  onSelectIndexItem: (item: SearchIndexItem) => void;
  onLoadMore: () => void;
  onRetry: () => void;
  onSelectArtwork: (artwork: Artwork) => void;
  onToggleShortlist: (artwork: Artwork) => void;
  onExportShortlist: () => void;
}

interface ArtworkFrameProps {
  artwork: Artwork;
  index: number;
  isShortlisted: boolean;
  onSelect: (artwork: Artwork) => void;
  onToggleShortlist: (artwork: Artwork) => void;
}

const prefetchedImageUrls = new Set<string>();

function ArtworkFrame({
  artwork,
  index,
  isShortlisted,
  onSelect,
  onToggleShortlist,
}: ArtworkFrameProps) {
  const [useProxyFallback, setUseProxyFallback] = useState(false);
  const [hasError, setHasError] = useState(false);
  const hoverTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const primaryThumb = artwork.thumbnailUrl || artwork.imageUrl;
  const imgSrc = useProxyFallback
    ? `/api/image-proxy?url=${encodeURIComponent(primaryThumb)}`
    : primaryThumb;

  const handleWarmHighRes = () => {
    const hiResUrl = artwork.imageUrl;
    if (!hiResUrl || hiResUrl === primaryThumb || prefetchedImageUrls.has(hiResUrl)) return;
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      if (prefetchedImageUrls.size > 40) prefetchedImageUrls.clear();
      prefetchedImageUrls.add(hiResUrl);
      const preload = new Image();
      preload.referrerPolicy = 'no-referrer';
      preload.decoding = 'async';
      preload.src = hiResUrl;
    }, 180);
  };

  const handleCancelWarm = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const isCuratedBilingual = Boolean(artwork.curatedTitleZh || artwork.curatorialIntroZh);
  const displayTitle = artwork.curatedTitleZh || artwork.titleZh;
  const displaySubtitle = isCuratedBilingual
    ? artwork.titleEn
    : artwork.collectionZh;
  const artistDisplay = formatArtistDisplay(artwork.artistEn, artwork.artistZh);
  const dateDisplay = formatDateZh(artwork.year);
  const mediumDisplay = formatMediumZh(artwork.medium);

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.38,
        delay: Math.min(index % 12, 8) * 0.035,
        ease: [0.16, 1, 0.3, 1],
      }}
      onMouseEnter={handleWarmHighRes}
      onMouseLeave={handleCancelWarm}
      className="group relative flex flex-col"
    >
      {/* Sharp right-angle museum frame preserving natural aspect ratio */}
      <div className="relative w-full overflow-hidden rounded-none bg-[#141416] border border-[#262629] transition-colors duration-300 group-hover:border-[#3E3E44]">
        <button
          type="button"
          onClick={() => onSelect(artwork)}
          onFocus={handleWarmHighRes}
          className="block w-full text-left cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059] focus-visible:outline-offset-[-2px]"
          aria-label={`进入微米级缩放检视：${displayTitle}`}
        >
          {!hasError ? (
            <img
              src={imgSrc}
              alt={`${displayTitle} — ${artistDisplay.primary}, ${dateDisplay}`}
              referrerPolicy="no-referrer"
              loading={index < 6 ? 'eager' : 'lazy'}
              decoding="async"
              fetchPriority={index < 3 ? 'high' : 'auto'}
              onError={() => {
                if (!useProxyFallback && primaryThumb.startsWith('https://')) {
                  setUseProxyFallback(true);
                } else {
                  setHasError(true);
                }
              }}
              className="w-full h-auto block rounded-none transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.02]"
            />
          ) : (
            <div
              className="w-full flex flex-col items-center justify-center p-8 bg-[#141416] text-center"
              style={{
                aspectRatio: `${Math.max(1, artwork.width)} / ${Math.max(1, artwork.height)}`,
              }}
            >
              <p className="font-serif text-base text-[#F4F4F0]">{displayTitle}</p>
              <p className="text-xs text-[#8E8E93] mt-1.5">{artistDisplay.compact}</p>
              <p className="text-[11px] text-[#8E8E93] mt-4">点击进入高清缩放画布重试加载</p>
            </div>
          )}

          {/* Minimalist hover metadata plate (flat dark surface, zero gradients) */}
          <div className="absolute inset-x-0 bottom-0 bg-[#0B0B0C]/92 backdrop-blur-sm border-t border-[#262629] px-5 py-4 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-serif text-base text-[#F4F4F0] leading-snug truncate">
                {displayTitle}
              </h2>
              <span className="text-[11px] text-[#C5A059] tabular-nums whitespace-nowrap shrink-0">
                {artwork.curatorialWing || mediumDisplay.primary}
              </span>
            </div>
            <p className="font-serif italic text-xs text-[#8E8E93] mt-0.5 truncate">
              {displaySubtitle}
            </p>
            {artwork.curatorialIntroZh && (
              <p className="text-[11px] text-[#8E8E93]/90 mt-2 line-clamp-2 leading-relaxed">
                {artwork.curatorialIntroZh}
              </p>
            )}
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#8E8E93] mt-2.5 pt-2.5 border-t border-[#262629]">
              <span className="truncate">
                {artistDisplay.secondary
                  ? `${artistDisplay.secondary} · ${artistDisplay.primary}`
                  : artistDisplay.primary}
              </span>
              <span className="tabular-nums shrink-0 flex items-center gap-2">
                {isCuratedBilingual ? (
                  <span className="text-[#C5A059]">双语精校</span>
                ) : artwork.iiifInfoUrl ? (
                  <span className="text-[#C5A059]/85">IIIF 瓦片 · 原始档案</span>
                ) : (
                  <span className="text-[#8E8E93]/80">原始英文档案</span>
                )}
                <span aria-hidden="true">·</span>
                <span>{dateDisplay}</span>
              </span>
            </div>
          </div>
        </button>

        {/* Quiet curatorial shortlist bookmark button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleShortlist(artwork);
          }}
          title={isShortlisted ? '移出我的策展选单' : '纳入我的策展选单'}
          aria-label={isShortlisted ? '移出我的策展选单' : '纳入我的策展选单'}
          className={`absolute top-3 right-3 z-10 w-9 h-9 flex items-center justify-center border rounded-none transition-all duration-200 cursor-pointer ${
            isShortlisted
              ? 'bg-[#0B0B0C]/90 border-[#C5A059] text-[#C5A059] opacity-100'
              : 'bg-[#0B0B0C]/80 border-[#262629] text-[#8E8E93] hover:text-[#F4F4F0] hover:border-[#C5A059] opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
          }`}
        >
          <Bookmark
            className="w-3.5 h-3.5"
            strokeWidth={1.5}
            fill={isShortlisted ? 'currentColor' : 'none'}
          />
        </button>
      </div>

      {/* Quiet gallery wall placard beneath the frame */}
      <button
        type="button"
        onClick={() => onSelect(artwork)}
        className="mt-3.5 flex items-baseline justify-between gap-4 text-left cursor-pointer"
      >
        <div className="min-w-0 flex items-baseline">
          <span className="text-[11px] text-[#8E8E93] tabular-nums mr-2.5 shrink-0">
            {String(index + 1).padStart(2, '0')}
          </span>
          <span className="font-serif text-sm text-[#F4F4F0] group-hover:text-[#C5A059] transition-colors duration-200 truncate">
            {displayTitle}
          </span>
        </div>
        <span className="text-xs text-[#8E8E93] whitespace-nowrap shrink-0 max-w-[46%] truncate tabular-nums">
          {artistDisplay.compact} · {dateDisplay}
        </span>
      </button>
    </motion.article>
  );
}

export function GalleryView({
  artworks,
  totalCount,
  aggregateCatalogTotal,
  connectedMuseumCount,
  isOverviewMode,
  category,
  searchQuery,
  mappedSearchTerm,
  isCrossMuseumSearch,
  isLoading,
  isLoadingMore,
  hasMore,
  error,
  shortlistIds,
  shortlistCount,
  onCategoryChange,
  onSearchChange,
  onSelectIndexItem,
  onLoadMore,
  onRetry,
  onSelectArtwork,
  onToggleShortlist,
  onExportShortlist,
}: GalleryViewProps) {
  const [isIndexOpen, setIsIndexOpen] = useState(false);

  const activeCategory =
    COLLECTION_CATEGORIES.find((c) => c.id === category) || COLLECTION_CATEGORIES[0];
  const activeScope = activeCategory.museumGroup;
  const activeMuseumMeta = MUSEUM_GROUPS.find((m) => m.id === activeScope);
  const subCategories = COLLECTION_CATEGORIES.filter(
    (c) => c.museumGroup === activeScope
  );

  // Dynamic Hero subtitle: global 5-museum overview by default; switches with selected museum/wing or special view
  const heroSubtitle = (() => {
    if (activeScope === 'global-search' || isCrossMuseumSearch) {
      return SPECIAL_VIEW_INTROS['global-search'];
    }
    if (isOverviewMode && category === 'all-paintings') {
      return GLOBAL_OVERVIEW_INTRO;
    }
    if (activeScope === 'chinese-art' && category === 'cn-all') {
      return SPECIAL_VIEW_INTROS['chinese-art'];
    }
    if (activeScope === 'featured') return SPECIAL_VIEW_INTROS.featured;
    if (activeScope === 'shortlist') return SPECIAL_VIEW_INTROS.shortlist;
    if (activeMuseumMeta && category === activeMuseumMeta.defaultCategory) {
      return activeMuseumMeta.overviewIntro;
    }
    return activeCategory.subtitle;
  })();

  const isChineseArtActive = activeScope === 'chinese-art';
  const isFeaturedActive = category === 'featured';
  const isShortlistActive = category === 'shortlist';
  const trimmedSearch = searchQuery.trim();

  const handlePickIndexItem = (item: SearchIndexItem) => {
    onSelectIndexItem(item);
    setIsIndexOpen(false);
  };

  return (
    <main className="max-w-[1440px] mx-auto px-6 md:px-12 pb-24">
      {/* Curatorial Exhibition Intro */}
      <section className="pt-12 pb-8 md:pt-16 md:pb-10 border-b border-[#262629]">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs tracking-[0.14em] text-[#C5A059] uppercase">
              Global Open Access Collection · 全球公有领域开放馆藏
            </p>
            <h1 className="font-serif text-[26px] sm:text-3xl md:text-[38px] leading-[1.24] text-[#F4F4F0] mt-3">
              <span className="block">以微米级凝视，</span>
              <span className="block">重逢人类艺术史的笔触与微光</span>
            </h1>
            <p className="text-xs text-[#8E8E93] mt-3.5 leading-relaxed max-w-2xl">
              {heroSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#8E8E93] tabular-nums shrink-0">
            <span>
              当前展厅 {totalCount.toLocaleString()} 件
            </span>
            <span aria-hidden="true">·</span>
            <span>{connectedMuseumCount} 大世界级美术馆直连</span>
            <span aria-hidden="true">·</span>
            <span>累计公开馆藏 {aggregateCatalogTotal.toLocaleString()}+ 件</span>
            <span aria-hidden="true">·</span>
            <span>CC0 公有领域</span>
          </div>
        </div>
      </section>

      {/* 2-Tier Architectural Museum Navigation & Independent Curatorial Utility Bar */}
      <section aria-label="五大美术馆与策展检索" className="border-b border-[#262629]">
        {/* Row 1: Five Museums Main Tabs (Left) + Search & Independent Curatorial Entries (Right) */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 2xl:gap-5">
          <div
            className="flex items-center gap-5 md:gap-6 xl:gap-5 2xl:gap-7 overflow-x-auto min-w-0 py-0.5 -mb-px"
            role="tablist"
            aria-label="五大世界级美术馆"
          >
            {MUSEUM_GROUPS.map((group) => {
              const isActive = group.id === activeScope;
              return (
                <button
                  key={group.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onCategoryChange(group.defaultCategory)}
                  className={`py-4 text-xs tracking-[0.05em] border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#C5A059] text-[#F4F4F0] font-medium'
                      : 'border-transparent text-[#8E8E93] hover:text-[#F4F4F0]'
                  }`}
                >
                  {group.label}
                </button>
              );
            })}
          </div>

          {/* Right Side: Search Input + Independent Curatorial Entries (镇馆精选 & 我的策展选单) */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 2xl:gap-4 pb-3.5 xl:pb-0 xl:py-2.5 shrink-0">
            {isShortlistActive && shortlistCount > 0 ? (
              <button
                type="button"
                onClick={onExportShortlist}
                className="h-9 px-3 border border-[#C5A059] text-[#C5A059] hover:bg-[#C5A059] hover:text-[#0B0B0C] text-xs tracking-[0.04em] rounded-none transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>导出选单 JSON</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex items-center w-full sm:w-48 xl:w-44 2xl:w-56 border-b border-[#262629] focus-within:border-[#C5A059] transition-colors">
                  <Search className="w-3.5 h-3.5 text-[#8E8E93] shrink-0" strokeWidth={1.5} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder={
                      isChineseArtActive
                        ? '检索书画名家或题材...'
                        : '中英检索大师或题材...'
                    }
                    aria-label="中英文检索馆藏作品"
                    className="w-full min-w-0 bg-transparent px-2 py-2 text-xs text-[#F4F4F0] placeholder:text-[#8E8E93]/70 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      className="p-1 text-[#8E8E93] hover:text-[#F4F4F0] cursor-pointer shrink-0"
                      aria-label="清除搜索关键词"
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsIndexOpen((open) => !open)}
                  aria-expanded={isIndexOpen}
                  aria-controls="curatorial-master-subject-index"
                  className={`h-9 px-2.5 border rounded-none text-xs tracking-[0.03em] transition-colors flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                    isIndexOpen
                      ? 'border-[#C5A059] bg-[#141416] text-[#C5A059]'
                      : 'border-[#262629] bg-transparent text-[#8E8E93] hover:border-[#3E3E44] hover:text-[#F4F4F0]'
                  }`}
                >
                  <span>大师 · 题材</span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform duration-200 ${
                      isIndexOpen ? 'rotate-180' : ''
                    }`}
                    strokeWidth={1.5}
                  />
                </button>
              </div>
            )}

            <span className="hidden sm:block h-4 w-px bg-[#262629] shrink-0" aria-hidden="true" />

            {/* Independent Curatorial Entries separated from the 5-museum nav */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 2xl:gap-2 shrink-0" aria-label="策展功能入口">
              <button
                type="button"
                onClick={() => onCategoryChange('cn-all')}
                aria-pressed={isChineseArtActive}
                className={`h-9 px-2.5 2xl:px-3 border rounded-none text-xs tracking-[0.03em] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  isChineseArtActive
                    ? 'border-[#C5A059] bg-[#141416] text-[#C5A059]'
                    : 'border-[#262629] bg-transparent text-[#F4F4F0]/85 hover:border-[#C5A059]/70 hover:text-[#C5A059]'
                }`}
              >
                <ScrollText className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>中国历代书画</span>
              </button>

              <button
                type="button"
                onClick={() => onCategoryChange('featured')}
                aria-pressed={isFeaturedActive}
                className={`h-9 px-2.5 2xl:px-3 border rounded-none text-xs tracking-[0.03em] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  isFeaturedActive
                    ? 'border-[#C5A059] bg-[#141416] text-[#C5A059]'
                    : 'border-[#262629] bg-transparent text-[#8E8E93] hover:border-[#3E3E44] hover:text-[#F4F4F0]'
                }`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" strokeWidth={1.5} />
                <span>镇馆精校</span>
              </button>

              <button
                type="button"
                onClick={() => onCategoryChange('shortlist')}
                aria-pressed={isShortlistActive}
                className={`h-9 px-2.5 2xl:px-3 border rounded-none text-xs tracking-[0.03em] transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  isShortlistActive
                    ? 'border-[#C5A059] bg-[#141416] text-[#C5A059]'
                    : 'border-[#262629] bg-transparent text-[#8E8E93] hover:border-[#3E3E44] hover:text-[#F4F4F0]'
                }`}
              >
                <Bookmark
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={1.5}
                  fill={isShortlistActive ? 'currentColor' : 'none'}
                />
                <span>策展选单 ({shortlistCount})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Minimalist Master & Subject Typographic Index Drawer (zero pills) */}
        {isIndexOpen && (
          <div
            id="curatorial-master-subject-index"
            className="border-t border-[#262629]/80 bg-[#141416]/55 px-4 sm:px-5 py-4 space-y-3"
          >
            {[
              { title: '西方大师', items: WESTERN_MASTER_INDEX },
              { title: '东方名家', items: EASTERN_MASTER_INDEX },
              { title: '经典题材', items: SUBJECT_INDEX },
            ].map((row) => (
              <div
                key={row.title}
                className="flex flex-col sm:flex-row sm:items-baseline gap-y-1.5 gap-x-6"
              >
                <span className="w-16 shrink-0 text-[11px] tracking-[0.1em] text-[#8E8E93]/75">
                  {row.title}
                </span>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  {row.items.map((item) => {
                    const isSelected = trimmedSearch === item.queryZh;
                    return (
                      <button
                        key={`${row.title}-${item.label}`}
                        type="button"
                        onClick={() => handlePickIndexItem(item)}
                        className={`text-xs transition-colors whitespace-nowrap cursor-pointer ${
                          isSelected
                            ? 'text-[#C5A059] underline underline-offset-4 decoration-[#C5A059]/60'
                            : 'text-[#F4F4F0]/80 hover:text-[#C5A059]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Row 2: Quiet Department Sub-Navigation (shown when an active museum has multiple wings) */}
        {subCategories.length > 1 && (
          <div
            className="flex items-center gap-6 overflow-x-auto border-t border-[#262629]/70 py-3"
            role="tablist"
            aria-label="馆内细分展厅"
          >
            <span className="text-[11px] tracking-[0.1em] text-[#8E8E93]/70 uppercase whitespace-nowrap shrink-0">
              展厅分区
            </span>
            {subCategories.map((sub) => {
              const isSubActive = sub.id === category;
              return (
                <button
                  key={sub.id}
                  type="button"
                  role="tab"
                  aria-selected={isSubActive}
                  onClick={() => onCategoryChange(sub.id)}
                  className={`text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSubActive
                      ? 'text-[#C5A059] font-medium'
                      : 'text-[#8E8E93] hover:text-[#F4F4F0]'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Gallery Grid / Loading / Empty / Error States */}
      <section aria-label="馆藏画作列表" className="pt-10 md:pt-12">
        {trimmedSearch ? (
          <div className="mb-8 pb-3.5 border-b border-[#262629] flex flex-wrap items-center justify-between gap-3 text-xs text-[#8E8E93]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 tabular-nums">
              <span>
                当前检索「<span className="text-[#F4F4F0]">{trimmedSearch}</span>」
              </span>
              {mappedSearchTerm && (
                <span className="text-[#C5A059]">→ 语义映射 {mappedSearchTerm}</span>
              )}
              {isCrossMuseumSearch && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>跨四馆原始英文档案联合检索</span>
                </>
              )}
              {!isLoading && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>共 {totalCount.toLocaleString()} 件</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="text-xs text-[#8E8E93] hover:text-[#C5A059] transition-colors cursor-pointer"
            >
              清除检索
            </button>
          </div>
        ) : (
          !isFeaturedActive &&
          !isShortlistActive &&
          category !== 'cn-curated' && (
            <div className="mb-8 pb-3.5 border-b border-[#262629]/70 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#8E8E93]">
              <span>
                当前展厅同步调阅博物馆 CC0 原始英文档案（支持高频大师中文映射与详情页一键翻译）
              </span>
              <button
                type="button"
                onClick={() => onCategoryChange('featured')}
                className="text-[#C5A059] hover:text-[#DFC180] transition-colors cursor-pointer whitespace-nowrap"
              >
                仅看 12 幅双语精校特展 →
              </button>
            </div>
          )
        )}
        {isLoading && artworks.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-12">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3.5">
                <div
                  className="w-full bg-[#141416] border border-[#262629] animate-pulse rounded-none"
                  style={{ aspectRatio: i % 2 === 0 ? '4 / 5' : '5 / 4' }}
                />
                <div className="flex justify-between gap-4">
                  <div className="h-3.5 w-36 bg-[#141416] animate-pulse" />
                  <div className="h-3.5 w-20 bg-[#141416] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : error && artworks.length === 0 ? (
          <div className="py-24 border border-[#262629] bg-[#141416] px-6 text-center">
            <p className="font-serif text-lg text-[#F4F4F0]">公开馆藏档案暂时连接受限</p>
            <p className="text-xs text-[#8E8E93] mt-2">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-6 px-6 py-2.5 text-xs border border-[#C5A059] text-[#C5A059] hover:bg-[#C5A059] hover:text-[#0B0B0C] rounded-none transition-colors cursor-pointer"
            >
              重新拉取馆藏数据
            </button>
          </div>
        ) : artworks.length === 0 ? (
          <div className="py-24 border border-[#262629] bg-[#141416] px-6 text-center">
            <p className="font-serif text-lg text-[#F4F4F0]">
              {category === 'shortlist'
                ? '您的策展选单尚为空白'
                : '未检索到匹配的公有领域画作'}
            </p>
            <p className="text-xs text-[#8E8E93] mt-2 max-w-md mx-auto leading-relaxed">
              {category === 'shortlist'
                ? '浏览五大美术馆展厅时，点击任意画作右上角的书签按钮即可将其收入您的专属策展选单。'
                : '可尝试中英文大师姓名或经典题材检索（如 莫奈、伦勃朗、沈周、静物、山水），或打开上方「大师 · 题材」快捷索引。'}
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('all-paintings');
              }}
              className="mt-6 px-6 py-2.5 text-xs border border-[#262629] hover:border-[#C5A059] text-[#F4F4F0] rounded-none transition-colors cursor-pointer"
            >
              浏览全部油画馆藏
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 lg:gap-12 items-center">
              {artworks.map((artwork, index) => (
                <ArtworkFrame
                  key={artwork.id}
                  artwork={artwork}
                  index={index}
                  isShortlisted={shortlistIds.has(artwork.id)}
                  onSelect={onSelectArtwork}
                  onToggleShortlist={onToggleShortlist}
                />
              ))}

              {/* Subtle progressive placeholders while live museum archive streams below instant curated works */}
              {isLoading &&
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={`sync-skeleton-${i}`} className="space-y-3.5">
                    <div
                      className="w-full bg-[#141416] border border-[#262629] animate-pulse rounded-none"
                      style={{ aspectRatio: i % 2 === 0 ? '4 / 5' : '5 / 4' }}
                    />
                    <div className="flex justify-between gap-4">
                      <div className="h-3.5 w-32 bg-[#141416] animate-pulse" />
                      <div className="h-3.5 w-16 bg-[#141416] animate-pulse" />
                    </div>
                  </div>
                ))}
            </div>

            {/* Pagination / Load More Bar */}
            <div className="mt-16 pt-10 border-t border-[#262629] flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-[#8E8E93] tabular-nums flex items-center gap-2">
                {isLoading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" strokeWidth={1.5} />
                    <span>已即刻呈现精选真迹 · 正在后台同步更多公开馆藏...</span>
                  </>
                ) : (
                  <span>
                    已陈列 {artworks.length.toLocaleString()} / {totalCount.toLocaleString()} 件公有领域馆藏作品
                  </span>
                )}
              </p>

              {!isLoading && hasMore && (
                <button
                  type="button"
                  onClick={onLoadMore}
                  disabled={isLoadingMore}
                  className="px-7 py-3 bg-[#141416] hover:bg-[#1E1E22] border border-[#262629] hover:border-[#C5A059] text-xs tracking-[0.06em] text-[#F4F4F0] rounded-none transition-colors flex items-center gap-2.5 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" strokeWidth={1.5} />
                      <span>正在调阅更多高清馆藏...</span>
                    </>
                  ) : (
                    <span>加载更多馆藏 (+{activeCategory.pageSize ?? 24})</span>
                  )}
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {/* Minimalist Institutional Footer */}
      <footer className="mt-20 pt-8 border-t border-[#262629] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#8E8E93]">
        <div className="font-serif tracking-[0.06em] text-[#F4F4F0]/80">
          GEMEN ART · 歌门艺术数字美术馆
        </div>
        <p>
          Open Access Archive powered by {connectedMuseumCount} World Museums (CC0) · 点击任意画作开启微米级无极缩放检视
        </p>
      </footer>
    </main>
  );
}
