import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, X } from 'lucide-react';
import type { Artwork } from '../data/artworks';

interface PatronageModalProps {
  artwork: Artwork | null;
  onClose: () => void;
  onNotify: (message: string) => void;
}

type PatronTier = 'single' | 'patron';

export function PatronageModal({ artwork, onClose, onNotify }: PatronageModalProps) {
  const [selectedTier, setSelectedTier] = useState<PatronTier>('single');
  const [channelReady, setChannelReady] = useState(false);

  useEffect(() => {
    setChannelReady(false);
    setSelectedTier('single');
  }, [artwork?.id]);

  useEffect(() => {
    if (!artwork) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [artwork, onClose]);

  const handleProceed = () => {
    setChannelReady(true);
    onNotify('赞助通道信息已就绪，感谢支持公有领域艺术数字化保存');
  };

  return (
    <AnimatePresence>
      {artwork && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0B0B0C]/85 backdrop-blur-sm"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="patronage-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#141416] border border-[#262629] rounded-none text-[#F4F4F0]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-7 pt-7 pb-5 border-b border-[#262629]">
              <div>
                <p className="text-[11px] tracking-[0.14em] text-[#C5A059] uppercase">
                  Archival Master · 无损原图赞助计划
                </p>
                <h2
                  id="patronage-modal-title"
                  className="font-serif text-xl text-[#F4F4F0] mt-1.5"
                >
                  《{artwork.titleZh}》打印级母版文件
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 flex items-center justify-center text-[#8E8E93] hover:text-[#F4F4F0] border border-transparent hover:border-[#262629] transition-colors cursor-pointer shrink-0"
                aria-label="关闭窗口"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Body */}
            <div className="px-7 py-6 space-y-6">
              {/* Lossless Specs Grid */}
              <dl className="grid grid-cols-2 gap-x-6 gap-y-4 pb-6 border-b border-[#262629] text-xs">
                <div>
                  <dt className="text-[#8E8E93]">原始超清像素</dt>
                  <dd className="text-[#F4F4F0] mt-1 tabular-nums">{artwork.dimensionsPx}</dd>
                </div>
                <div>
                  <dt className="text-[#8E8E93]">无损母版体积</dt>
                  <dd className="text-[#C5A059] mt-1 tabular-nums">{artwork.losslessSize}</dd>
                </div>
                <div>
                  <dt className="text-[#8E8E93]">存档格式与色深</dt>
                  <dd className="text-[#F4F4F0] mt-1">{artwork.losslessFormat}</dd>
                </div>
                <div>
                  <dt className="text-[#8E8E93]">艺术微喷建议幅面</dt>
                  <dd className="text-[#F4F4F0] mt-1 tabular-nums">{artwork.printDimensionsCm}</dd>
                </div>
              </dl>

              {/* Mechanism Explanation */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-medium tracking-[0.06em] text-[#F4F4F0]">
                  服务器带宽及高清瓦片化维护赞助机制
                </h3>
                <p className="text-xs leading-[1.8] text-[#8E8E93]">
                  歌门艺术所收录的全部馆藏画作均严格遵循 <span className="text-[#F4F4F0]">CC0 Public Domain</span> 公有领域许可，版权归属于全人类。我们永久免费开放 2K 网页版下载与在线微米级缩放浏览；您的自愿赞助将全部用于支付百兆级无损 TIFF 文件的全球 CDN 高速下行带宽、十亿像素深缩放瓦片化处理及新增世界级馆藏的数字化归档维护。
                </p>
              </div>

              {!channelReady ? (
                <>
                  {/* Patronage Tier Selector */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedTier('single')}
                      className={`text-left p-4 border rounded-none transition-colors cursor-pointer ${
                        selectedTier === 'single'
                          ? 'border-[#C5A059] bg-[#0B0B0C]'
                          : 'border-[#262629] bg-[#0B0B0C]/40 hover:border-[#8E8E93]/60'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-[#F4F4F0]">单幅母版带宽赞助</span>
                        <span className="font-serif text-base text-[#C5A059] tabular-nums">¥18</span>
                      </div>
                      <p className="text-[11px] text-[#8E8E93] mt-1.5 leading-relaxed">
                        获取本幅 {artwork.losslessSize} 打印级无损原图高速直链
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedTier('patron')}
                      className={`text-left p-4 border rounded-none transition-colors cursor-pointer ${
                        selectedTier === 'patron'
                          ? 'border-[#C5A059] bg-[#0B0B0C]'
                          : 'border-[#262629] bg-[#0B0B0C]/40 hover:border-[#8E8E93]/60'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-medium text-[#F4F4F0]">年度策展人之友</span>
                        <span className="font-serif text-base text-[#C5A059] tabular-nums">¥68</span>
                      </div>
                      <p className="text-[11px] text-[#8E8E93] mt-1.5 leading-relaxed">
                        全年支持瓦片化服务器运维并享全馆无损档案通道
                      </p>
                    </button>
                  </div>

                  {/* Action Footer */}
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-5 py-2.5 text-xs text-[#8E8E93] hover:text-[#F4F4F0] border border-[#262629] rounded-none transition-colors cursor-pointer whitespace-nowrap"
                    >
                      暂不需要
                    </button>
                    <button
                      type="button"
                      onClick={handleProceed}
                      className="px-6 py-2.5 text-xs font-medium bg-[#C5A059] text-[#0B0B0C] hover:bg-[#d2b06c] rounded-none transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                    >
                      <span>前往赞助通道</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </>
              ) : (
                <div className="border border-[#C5A059]/60 bg-[#0B0B0C] p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <Check className="w-4 h-4 text-[#C5A059] mt-0.5 shrink-0" strokeWidth={1.75} />
                    <div className="space-y-1.5 text-xs">
                      <p className="text-[#F4F4F0] font-medium">
                        赞助通道预留接口已激活（原型演示状态）
                      </p>
                      <p className="text-[#8E8E93] leading-relaxed">
                        已为您锁定档案编号 <span className="text-[#F4F4F0] tabular-nums">{artwork.catalogNo}</span> ·{' '}
                        {selectedTier === 'single' ? '单幅母版带宽赞助 (¥18)' : '年度策展人之友 (¥68)'}。正式接入微信支付 / 爱发电 / Stripe 支付网关后，将在此自动生成有效期 24 小时的无损 TIFF 加速下载直链。
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setChannelReady(false)}
                      className="px-4 py-2 text-xs text-[#8E8E93] hover:text-[#F4F4F0] border border-[#262629] rounded-none transition-colors cursor-pointer"
                    >
                      返回选择方案
                    </button>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-5 py-2 text-xs bg-[#141416] text-[#F4F4F0] border border-[#262629] hover:border-[#C5A059] rounded-none transition-colors cursor-pointer"
                    >
                      返回画作检视
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
