interface NavbarProps {
  onGoHome: () => void;
}

export function Navbar({ onGoHome }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 w-full bg-[#0B0B0C]/95 backdrop-blur-md border-b border-[#262629]">
      <div className="max-w-[1440px] mx-auto px-6 md:px-12 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={onGoHome}
          className="font-serif text-base md:text-lg tracking-[0.08em] text-[#F4F4F0] hover:text-[#C5A059] transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059] focus-visible:outline-offset-4"
          aria-label="返回歌门艺术画廊首页"
        >
          <span>GEMEN ART</span>
          <span className="mx-2.5 text-[#C5A059]/75 font-light" aria-hidden="true">
            ·
          </span>
          <span className="font-normal tracking-[0.14em]">歌门艺术</span>
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="hidden sm:block text-xs tracking-[0.06em] text-[#8E8E93] hover:text-[#F4F4F0] transition-colors duration-200 whitespace-nowrap truncate cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C5A059] focus-visible:outline-offset-4"
        >
          Public Domain Masterpieces in Microscopic Detail
        </button>
      </div>
    </header>
  );
}
