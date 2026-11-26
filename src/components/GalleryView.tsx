import { useState } from 'react';
import { motion } from 'motion/react';
import { Bookmark, Download, Loader2, Search, X } from 'lucide-react';
import {
  COLLECTION_CATEGORIES,
  type Artwork,
  type CollectionCategoryId,
} from '../data/artworks';

interface GalleryViewProps {
  artworks: Artwork[];
  totalCount: number;
  category: CollectionCategoryId;
  searchQuery: string;
  isLoading: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  shortlistIds: Set<string>;
  shortlistCount: number;
  onCategoryChange: (cat: CollectionCategoryId) => void;
  onSearchChange: (q: string) => void;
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

function ArtworkFrame({
  artwork,
  index,
  isShortlisted,
  onSelect,
  onToggleShortlist,
}: ArtworkFrameProps) {
  const [hasError, setHasError] = useState(false);

  const displayTitle = artwork.titleZh;
  const displaySubtitle = artwork.isUntranslated ? artwork.collectionZh : artwork.titleEn;
  const displayArtistShort = artwork.artistZh || artwork.artistEn;

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.38,
        delay: Math.min(index % 12, 8) * 0.035,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="group relative flex flex-col"
    >
      {/* Sharp right-angle museum frame preserving natural aspect ratio */}
      <div className="relative w-full overflow-hidden rounded-none bg-[#141416] border border-[#262629] transition-colors duration-300 group-hover:border-[#3E3E44]">
        <button
          type="button"
          onClick={() => onSelect(artwork)}
          className="block w-full text-left cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059] focus-visible:outline-offset-[-2px]"
          aria-label={`进入微米级缩放检视：${displayTitle}`}
        >
          {!hasError ? (
            <img
              src={artwork.thumbnailUrl || artwork.imageUrl}
              alt={`${displayTitle} — ${artwork.artistEn}, ${artwork.year}`}
              referrerPolicy="no-referrer"
              loading={index < 6 ? 'eager' : 'lazy'}
              onError={() => setHasError(true)}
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
              <p className="text-xs text-[#8E8E93] mt-1.5">{artwork.artistEn}</p>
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
                {artwork.dimensionsPx}
              </span>
            </div>
            <p className="font-serif italic text-xs text-[#8E8E93] mt-0.5 truncate">
              {displaySubtitle}
            </p>
            <div className="flex items-center gap-2 text-[11px] text-[#8E8E93] mt-2.5 pt-2.5 border-t border-[#262629]">
              <span className="truncate">{artwork.artistEn}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums shrink-0">{artwork.year}</span>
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
        <span className="text-xs text-[#8E8E93] whitespace-nowrap shrink-0 max-w-[45%] truncate tabular-nums">
          {displayArtistShort} · {artwork.year}
        </span>
      </button>
    </motion.article>
  );
}

export function GalleryView({
  artworks,
  totalCount,
  category,
  searchQuery,
  isLoading,
  isLoadingMore,
  hasMore,
  error,
  shortlistIds,
  shortlistCount,
  onCategoryChange,
  onSearchChange,
  onLoadMore,
  onRetry,
  onSelectArtwork,
  onToggleShortlist,
  onExportShortlist,
}: GalleryViewProps) {
  const activeCategory =
    COLLECTION_CATEGORIES.find((c) => c.id === category) || COLLECTION_CATEGORIES[0];

  return (
    <main className="max-w-[1440px] mx-auto px-6 md:px-12 pb-24">
      {/* Curatorial Exhibition Intro */}
      <section className="pt-12 pb-8 md:pt-16 md:pb-10 border-b border-[#262629]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.14em] text-[#C5A059] uppercase">
              Global Open Access Collection · 全球公有领域开放馆藏
            </p>
            <h1 className="font-serif text-3xl md:text-[40px] leading-[1.2] text-[#F4F4F0] mt-3 [text-wrap:balance]">
              以微米级凝视，重逢人类艺术史的笔触与微光
            </h1>
            <p className="text-xs text-[#8E8E93] mt-3 leading-relaxed">
              {activeCategory.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#8E8E93] tabular-nums shrink-0">
            <span>
              当前馆藏 {totalCount.toLocaleString()} 件
            </span>
            <span aria-hidden="true">·</span>
            <span>CC0 公有领域</span>
            <span aria-hidden="true">·</span>
            <span>支持微米级缩放与策展甄选</span>
          </div>
        </div>
      </section>

      {/* Curatorial Filter Tabs & Minimalist Search Bar */}
      <section
        aria-label="馆藏分类与检索"
        className="border-b border-[#262629] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div
          className="flex items-center gap-6 overflow-x-auto py-0.5 -mb-px"
          role="tablist"
          aria-label="馆藏展厅分类"
        >
          {COLLECTION_CATEGORIES.map((item) => {
            const isActive = item.id === category;
            const label =
              item.id === 'shortlist'
                ? `${item.label} (${shortlistCount})`
                : item.label;

            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onCategoryChange(item.id)}
                className={`py-4 text-xs tracking-[0.04em] border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-[#C5A059] text-[#F4F4F0] font-medium'
                    : 'border-transparent text-[#8E8E93] hover:text-[#F4F4F0]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="flex items-center gap-3 pb-3 lg:pb-0 lg:py-2.5 shrink-0">
          {category === 'shortlist' && shortlistCount > 0 ? (
            <button
              type="button"
              onClick={onExportShortlist}
              className="h-9 px-4 border border-[#C5A059] text-[#C5A059] hover:bg-[#C5A059] hover:text-[#0B0B0C] text-xs tracking-[0.04em] rounded-none transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>导出策展选单 JSON</span>
            </button>
          ) : (
            <div className="relative flex items-center w-full lg:w-72 border-b border-[#262629] focus-within:border-[#C5A059] transition-colors">
              <Search className="w-3.5 h-3.5 text-[#8E8E93] shrink-0" strokeWidth={1.5} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="检索大师或画名（Monet、Rembrandt...）"
                aria-label="检索馆藏作品"
                className="w-full bg-transparent px-2.5 py-2 text-xs text-[#F4F4F0] placeholder:text-[#8E8E93]/70 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="p-1 text-[#8E8E93] hover:text-[#F4F4F0] cursor-pointer"
                  aria-label="清除搜索关键词"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Gallery Grid / Loading / Empty / Error States */}
      <section aria-label="馆藏画作列表" className="pt-12 md:pt-14">
        {isLoading ? (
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
        ) : error ? (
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
                ? '浏览全部油画、欧洲古典大师、中国古画或印象派展厅时，点击任意画作右上角的书签按钮即可将其收入您的专属策展选单。'
                : '可尝试使用英文大师姓名检索（如 Monet、Van Gogh、Rembrandt、Turner、Hokusai、Song），或切换回全部油画馆藏。'}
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
            </div>

            {/* Pagination / Load More Bar */}
            <div className="mt-16 pt-10 border-t border-[#262629] flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-[#8E8E93] tabular-nums">
                已陈列 {artworks.length.toLocaleString()} / {totalCount.toLocaleString()} 件公有领域馆藏作品
              </p>

              {hasMore && (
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
          Open Access Archive powered by CC0 Public Domain Collections · 点击任意画作开启微米级无极缩放检视
        </p>
      </footer>
    </main>
  );
}
