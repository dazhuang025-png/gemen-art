import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Palette,
  X,
} from 'lucide-react';
import type { Artwork } from '../data/artworks';
import { extractDominantColors } from '../utils/extractPalette';
import {
  exportAdobeAse,
  exportProcreateSwatches,
} from '../utils/paletteExport';

interface PatronageModalProps {
  artwork: Artwork | null;
  onClose: () => void;
  onNotify: (message: string) => void;
}

type PlanTier = 'single' | 'pro';
type CheckoutStep = 'plans' | 'alipay' | 'unlocked';

const ALIPAY_QR_IMAGE = '/assets/aistudio/9d40d4059e42994409f2639024aaf72b_7d7249d1.jpg';

const MAX_IN_MEMORY_BLOB_BYTES = 95 * 1024 * 1024; // Avoid crashing tab RAM on 150MB–700MB gigapixel masters

function isSafeHttpsUrl(url: string | undefined): url is string {
  return typeof url === 'string' && url.startsWith('https://');
}

function detectMasterMagic(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes.length < 256) return null;
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  // PNG
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { mime: 'image/png', ext: 'png' };
  }
  // TIFF (little-endian II*\0 or big-endian MM\0*)
  if (
    (bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00) ||
    (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a)
  ) {
    return { mime: 'image/tiff', ext: 'tif' };
  }
  // WebP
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
  return null;
}

function formatByteSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * For Wikimedia Commons original files (which can be 70MB–696MB), derive the
 * official 3840px 4K print-ready JPEG rendition as a fast 2–6MB option alongside
 * the full gigapixel master.
 */
function deriveWikimedia4kUrl(originalUrl: string): string | null {
  const match = originalUrl.match(
    /^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/([0-9a-f]\/[0-9a-f]{2}\/([^/?#]+))$/i
  );
  if (!match) return null;
  const [, relPath, filename] = match;
  if (!/\.(jpg|jpeg)$/i.test(filename)) return null;
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${relPath}/3840px-${filename}`;
}

interface ProbedMasterMeta {
  bytes: number | null;
  sizeLabel: string | null;
  ext: string;
  formatLabel: string;
}

const masterMetaCache = new Map<string, ProbedMasterMeta>();

export function PatronageModal({ artwork, onClose, onNotify }: PatronageModalProps) {
  const [selectedTier, setSelectedTier] = useState<PlanTier>('single');
  const [step, setStep] = useState<CheckoutStep>('plans');
  const [orderRef, setOrderRef] = useState('');
  const [probedMeta, setProbedMeta] = useState<ProbedMasterMeta | null>(null);
  const [isProbingMeta, setIsProbingMeta] = useState(false);
  const [print4kSizeLabel, setPrint4kSizeLabel] = useState<string | null>(null);
  const [downloadState, setDownloadState] = useState<{
    active: boolean;
    label: string;
    loadedBytes: number;
    totalBytes: number;
    lastResult: string | null;
    error: string | null;
  }>({
    active: false,
    label: '',
    loadedBytes: 0,
    totalBytes: 0,
    lastResult: null,
    error: null,
  });
  const [resolvedColors, setResolvedColors] = useState<string[]>([]);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setStep('plans');
    setSelectedTier('single');
    setOrderRef('');
    setDownloadState({
      active: false,
      label: '',
      loadedBytes: 0,
      totalBytes: 0,
      lastResult: null,
      error: null,
    });
  }, [artwork?.id]);

  useEffect(() => {
    let cancelled = false;
    if (!artwork) {
      setResolvedColors([]);
      return;
    }
    if (artwork.colors && artwork.colors.length > 0) {
      setResolvedColors(artwork.colors);
      return;
    }
    extractDominantColors(artwork.id, artwork.thumbnailUrl || artwork.imageUrl).then((palette) => {
      if (!cancelled) {
        setResolvedColors(palette.length > 0 ? palette : ['#141416', '#8E8E93', '#C5A059', '#F4F4F0']);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [artwork]);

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

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const displayTitle = artwork ? artwork.curatedTitleZh || artwork.titleZh : '';

  const masterUrl = useMemo(() => {
    if (!artwork) return '';
    if (isSafeHttpsUrl(artwork.fullTiffUrl)) return artwork.fullTiffUrl;
    if (isSafeHttpsUrl(artwork.imageUrl)) return artwork.imageUrl;
    return '';
  }, [artwork]);

  const print4kUrl = useMemo(() => {
    if (!masterUrl) return null;
    const wiki4k = deriveWikimedia4kUrl(masterUrl);
    if (wiki4k) return wiki4k;
    if (artwork && isSafeHttpsUrl(artwork.imageUrl) && artwork.imageUrl !== masterUrl) {
      return artwork.imageUrl;
    }
    return null;
  }, [artwork, masterUrl]);

  const masterFileExt = useMemo(() => {
    if (probedMeta?.ext) return probedMeta.ext;
    if (/\.tiff?(\?|$)/i.test(masterUrl)) return 'tif';
    if (/\.png(\?|$)/i.test(masterUrl)) return 'png';
    return 'jpg';
  }, [masterUrl, probedMeta?.ext]);

  // Live zero-bandwidth HEAD probe for real museum master byte size & true file format
  useEffect(() => {
    let cancelled = false;
    setProbedMeta(null);
    setPrint4kSizeLabel(null);

    if (!artwork || !masterUrl) {
      setIsProbingMeta(false);
      return;
    }

    const cached = masterMetaCache.get(masterUrl);
    if (cached) {
      setProbedMeta(cached);
      setIsProbingMeta(false);
    } else {
      setIsProbingMeta(true);
      fetch(`/api/image-proxy?url=${encodeURIComponent(masterUrl)}&meta=1`, {
        credentials: 'same-origin',
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: ProbedMasterMeta | null) => {
          if (cancelled) return;
          if (data && typeof data.formatLabel === 'string') {
            masterMetaCache.set(masterUrl, data);
            setProbedMeta(data);
          }
          setIsProbingMeta(false);
        })
        .catch(() => {
          if (!cancelled) setIsProbingMeta(false);
        });
    }

    if (print4kUrl) {
      const cached4k = masterMetaCache.get(print4kUrl);
      if (cached4k?.sizeLabel) {
        setPrint4kSizeLabel(cached4k.sizeLabel);
      } else {
        fetch(`/api/image-proxy?url=${encodeURIComponent(print4kUrl)}&meta=1`, {
          credentials: 'same-origin',
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data: ProbedMasterMeta | null) => {
            if (cancelled || !data) return;
            masterMetaCache.set(print4kUrl, data);
            if (data.sizeLabel) setPrint4kSizeLabel(data.sizeLabel);
          })
          .catch(() => {});
      }
    }

    return () => {
      cancelled = true;
    };
  }, [artwork, masterUrl, print4kUrl]);

  const effectiveSizeLabel = useMemo(() => {
    if (probedMeta?.sizeLabel) return probedMeta.sizeLabel;
    if (!artwork) return '';
    const hasExactStaticSize = /^\d+(\.\d+)?\s*(KB|MB|GB)$/i.test(artwork.losslessSize.trim());
    if (hasExactStaticSize) return artwork.losslessSize;
    if (isProbingMeta) return '实测体积探测中…';
    return '动态生成原档（下载时实时显示）';
  }, [probedMeta?.sizeLabel, artwork, isProbingMeta]);

  const effectiveFormatLabel = useMemo(() => {
    if (probedMeta?.formatLabel) return probedMeta.formatLabel;
    return artwork?.losslessFormat || 'Museum Original Master';
  }, [probedMeta?.formatLabel, artwork?.losslessFormat]);

  const triggerBlobDownload = (blob: Blob, filename: string) => {
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);
  };

  const triggerNativeDownloadLink = (url: string, filename: string) => {
    if (!isSafeHttpsUrl(url)) return;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const streamVerifiedDownload = async (
    targetUrl: string,
    suffix: string,
    label: string
  ) => {
    if (!artwork || !isSafeHttpsUrl(targetUrl) || downloadState.active) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const baseName = artwork.downloadFilename
      .replace(/-2k\.(jpg|jpeg|png|webp|tif|tiff)$/i, '')
      .replace(/\.(jpg|jpeg|png|webp|tif|tiff)$/i, '');

    setDownloadState({
      active: true,
      label,
      loadedBytes: 0,
      totalBytes: 0,
      lastResult: null,
      error: null,
    });

    const attemptFetch = async (
      fetchUrl: string,
      sameOrigin: boolean
    ): Promise<
      | { status: 'ok'; blob: Blob; ext: string }
      | { status: 'too_large'; totalBytes: number }
      | { status: 'failed' }
    > => {
      try {
        const res = await fetch(fetchUrl, {
          credentials: sameOrigin ? 'same-origin' : 'omit',
          mode: sameOrigin ? 'same-origin' : 'cors',
          signal: controller.signal,
        });
        if (!res.ok) return { status: 'failed' };

        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (ct && !ct.startsWith('image/') && !ct.includes('octet-stream')) {
          return { status: 'failed' };
        }

        const contentLength = Number(res.headers.get('content-length') || '0');
        if (contentLength > MAX_IN_MEMORY_BLOB_BYTES) {
          controller.abort();
          return { status: 'too_large', totalBytes: contentLength };
        }

        setDownloadState((prev) => ({ ...prev, totalBytes: contentLength }));

        if (!res.body) {
          const buf = await res.arrayBuffer();
          const bytes = new Uint8Array(buf);
          const detected = detectMasterMagic(bytes);
          if (!detected) return { status: 'failed' };
          return {
            status: 'ok',
            blob: new Blob([buf], { type: detected.mime }),
            ext: detected.ext,
          };
        }

        const reader = res.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;
        let headerChecked = false;
        let detectedInfo: { mime: string; ext: string } | null = null;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value) continue;

          received += value.byteLength;
          if (received > MAX_IN_MEMORY_BLOB_BYTES) {
            reader.cancel().catch(() => {});
            return { status: 'too_large', totalBytes: contentLength || received };
          }

          chunks.push(value);

          if (!headerChecked && received >= 256) {
            const firstChunk = value.byteLength >= 256 ? value : new Uint8Array(await new Blob(chunks).slice(0, 512).arrayBuffer());
            detectedInfo = detectMasterMagic(firstChunk);
            headerChecked = true;
            if (!detectedInfo) {
              reader.cancel().catch(() => {});
              return { status: 'failed' };
            }
          }

          setDownloadState((prev) => ({
            ...prev,
            loadedBytes: received,
            totalBytes: contentLength || prev.totalBytes,
          }));
        }

        const combined = new Blob(chunks);
        if (!detectedInfo) {
          const headBytes = new Uint8Array(await combined.slice(0, 512).arrayBuffer());
          detectedInfo = detectMasterMagic(headBytes);
        }
        if (!detectedInfo || combined.size < 2048) {
          return { status: 'failed' };
        }

        return {
          status: 'ok',
          blob: new Blob([combined], { type: detectedInfo.mime }),
          ext: detectedInfo.ext,
        };
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return { status: 'failed' };
        }
        return { status: 'failed' };
      }
    };

    try {
      // 1. Direct museum CDN fetch first: bypasses Vercel's 4.5MB serverless limit & streams full master at CDN speed
      const directResult = await attemptFetch(targetUrl, false);
      if (directResult.status === 'too_large') {
        const fallbackFilename = `${baseName}-${suffix}.${masterFileExt}`;
        triggerNativeDownloadLink(targetUrl, fallbackFilename);
        const sizeNote = formatByteSize(directResult.totalBytes);
        setDownloadState({
          active: false,
          label: '',
          loadedBytes: 0,
          totalBytes: 0,
          lastResult: `该原档体积达 ${sizeNote}，已自动交由浏览器原生高速通道直连下载（避免网页内存溢出）`,
          error: null,
        });
        onNotify(`原档达 ${sizeNote}，已切换浏览器原生直连通道开始下载`);
        return;
      }

      if (directResult.status === 'ok') {
        const finalFilename = `${baseName}-${suffix}.${directResult.ext}`;
        triggerBlobDownload(directResult.blob, finalFilename);
        const sizeLabel = formatByteSize(directResult.blob.size);
        setDownloadState({
          active: false,
          label: '',
          loadedBytes: directResult.blob.size,
          totalBytes: directResult.blob.size,
          lastResult: `已通过二进制校验并保存：${finalFilename}（${sizeLabel}）`,
          error: null,
        });
        onNotify(`无损母版已保存：${finalFilename}（${sizeLabel}）`);
        return;
      }

      // 2. Fallback via same-origin /api/image-proxy (for non-CORS museum hosts under serverless size limit)
      const proxiedUrl = `/api/image-proxy?url=${encodeURIComponent(targetUrl)}`;
      const proxyResult = await attemptFetch(proxiedUrl, true);
      if (proxyResult.status === 'ok') {
        const finalFilename = `${baseName}-${suffix}.${proxyResult.ext}`;
        triggerBlobDownload(proxyResult.blob, finalFilename);
        const sizeLabel = formatByteSize(proxyResult.blob.size);
        setDownloadState({
          active: false,
          label: '',
          loadedBytes: proxyResult.blob.size,
          totalBytes: proxyResult.blob.size,
          lastResult: `已通过二进制校验并保存：${finalFilename}（${sizeLabel}）`,
          error: null,
        });
        onNotify(`无损母版已保存：${finalFilename}（${sizeLabel}）`);
        return;
      }

      // 3. Non-CORS large archival file (e.g. CMA 160MB uncompressed TIFF): hand off to browser native download
      const fallbackFilename = `${baseName}-${suffix}.${masterFileExt}`;
      triggerNativeDownloadLink(targetUrl, fallbackFilename);
      setDownloadState({
        active: false,
        label: '',
        loadedBytes: 0,
        totalBytes: 0,
        lastResult: `该馆藏源站禁止跨域代理流式读取（或单文件超大），已直接打开博物馆官方原档通道：${fallbackFilename}`,
        error: null,
      });
      onNotify(`已启动博物馆官方原档直连下载《${displayTitle}》`);
    } catch {
      setDownloadState({
        active: false,
        label: '',
        loadedBytes: 0,
        totalBytes: 0,
        lastResult: null,
        error: '下载中断，请点击下方“博物馆原档直链”直接保存。',
      });
    }
  };

  const handleCopyText = async (text: string, notice: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    onNotify(notice);
  };

  const handleProceed = () => {
    if (selectedTier === 'pro') {
      onNotify('当前为创世公测限免期，Pro 临摹辅助与 Procreate / PS 色板已为您全量开放');
      onClose();
      return;
    }
    setStep('alipay');
  };

  const handleConfirmAlipayPaid = () => {
    setStep('unlocked');
    onNotify(`已解锁《${displayTitle}》装裱级无损母版下载台`);
  };

  const progressPct =
    downloadState.totalBytes > 0
      ? Math.min(100, Math.round((downloadState.loadedBytes / downloadState.totalBytes) * 100))
      : 0;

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
          aria-labelledby="gemen-pro-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden bg-[#141416] border border-[#262629] rounded-none text-[#F4F4F0]"
          >
            {/* Header */}
            <div className="shrink-0 flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-[#262629]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 text-[11px] tracking-[0.14em] uppercase">
                  <span className="text-[#C5A059]">GEMEN PRO</span>
                  <span className="text-[#262629]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#8E8E93]">
                    {step === 'plans'
                      ? '装裱数字包与专业创作套件'
                      : step === 'alipay'
                      ? '支付宝扫码结算 · 单幅买断'
                      : '无损母版已解锁 · 极速交付台'}
                  </span>
                </div>
                <h2
                  id="gemen-pro-modal-title"
                  className="font-serif text-lg sm:text-xl text-[#F4F4F0] mt-1 truncate"
                >
                  《{displayTitle}》
                  {step === 'plans'
                    ? '打印级原图与 Pro 权益'
                    : step === 'alipay'
                    ? '装裱级微喷数字包 · ¥9.9'
                    : '无损母版与专业色板交付'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center text-[#8E8E93] hover:text-[#F4F4F0] border border-transparent hover:border-[#262629] transition-colors cursor-pointer shrink-0"
                aria-label="关闭窗口"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {/* Archival Master Specs Grid */}
              <dl className="grid grid-cols-2 gap-x-5 gap-y-2.5 pb-4 border-b border-[#262629] text-xs">
                <div>
                  <dt className="text-[11px] text-[#8E8E93]">原始超清像素</dt>
                  <dd className="text-[#F4F4F0] mt-0.5 tabular-nums">{artwork.dimensionsPx}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#8E8E93]">实测母版体积</dt>
                  <dd className="text-[#C5A059] mt-0.5 tabular-nums">{effectiveSizeLabel}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#8E8E93]">原始文件格式</dt>
                  <dd className="text-[#F4F4F0] mt-0.5">{effectiveFormatLabel}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-[#8E8E93]">艺术微喷建议幅面</dt>
                  <dd className="text-[#F4F4F0] mt-0.5 tabular-nums">{artwork.printDimensionsCm}</dd>
                </div>
              </dl>

              {step === 'plans' && (
                <>
                  {/* Value Positioning Statement */}
                  <p className="text-xs leading-[1.7] text-[#8E8E93]">
                    歌门艺术聚合五大世界级美术馆 <span className="text-[#F4F4F0] tabular-nums">7.2 万+</span> 件 CC0 公有领域馆藏。在线微米级赏画与静默运镜永久免费开放；若需用于客厅艺术微喷装裱，或作为画师与设计师的日常临摹、取色工作流，可按需选择以下方案：
                  </p>

                  {/* Two-Tier Value Ladder */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Tier 1: Single Framed Print Pack */}
                    <button
                      type="button"
                      onClick={() => setSelectedTier('single')}
                      className={`text-left p-4 border rounded-none transition-colors cursor-pointer flex flex-col justify-between ${
                        selectedTier === 'single'
                          ? 'border-[#C5A059] bg-[#0B0B0C]'
                          : 'border-[#262629] bg-[#0B0B0C]/45 hover:border-[#8E8E93]/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-medium text-[#F4F4F0]">
                            单幅装裱级微喷数字包
                          </span>
                          <span className="text-[10px] tracking-[0.06em] text-[#C5A059] whitespace-nowrap">
                            支持支付宝
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-baseline gap-2 tabular-nums">
                          <span className="font-serif text-2xl text-[#C5A059]">¥9.9</span>
                          <span className="text-xs text-[#8E8E93] line-through">¥18</span>
                          <span className="text-[11px] text-[#8E8E93]">/ 单幅买断</span>
                        </div>

                        <ul className="mt-3 pt-3 border-t border-[#262629] space-y-1.5 text-[11px] text-[#8E8E93] leading-relaxed">
                          <li className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.6} />
                            <span>本幅 {effectiveSizeLabel} 博物馆原始母版</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.6} />
                            <span>300 DPI 打印级超清原图与直连下载通道</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.6} />
                            <span>附赠本幅画 Procreate + Photoshop 色板包</span>
                          </li>
                        </ul>
                      </div>
                    </button>

                    {/* Tier 2: Artist & Designer Pro Annual */}
                    <button
                      type="button"
                      onClick={() => setSelectedTier('pro')}
                      className={`text-left p-4 border rounded-none transition-colors cursor-pointer flex flex-col justify-between ${
                        selectedTier === 'pro'
                          ? 'border-[#C5A059] bg-[#0B0B0C]'
                          : 'border-[#262629] bg-[#0B0B0C]/45 hover:border-[#8E8E93]/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-xs font-medium text-[#F4F4F0]">
                            画师与设计师 Pro 会员
                          </span>
                          <span className="text-[10px] tracking-[0.06em] text-[#C5A059] whitespace-nowrap">
                            公测限免中
                          </span>
                        </div>

                        <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                          <span className="font-serif text-2xl text-[#C5A059]">¥68</span>
                          <span className="text-xs text-[#8E8E93] line-through">¥98</span>
                          <span className="text-[11px] text-[#8E8E93]">/ 年 · 早鸟价</span>
                        </div>

                        <ul className="mt-3 pt-3 border-t border-[#262629] space-y-1.5 text-[11px] text-[#8E8E93] leading-relaxed">
                          <li className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.6} />
                            <span>7.2 万+ 全馆打印级无损原图不限次获取</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.6} />
                            <span>Procreate / Photoshop 色板无限一键导出</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.6} />
                            <span>全套临摹辅助（黑白明度 / 镜像 / 黄金与米字线）</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.6} />
                            <span>2K 显微切片卡自定义策展署名（正式版支持去尾标）</span>
                          </li>
                        </ul>
                      </div>
                    </button>
                  </div>

                  {/* Open-Beta Note */}
                  <div className="px-3.5 py-2.5 bg-[#0B0B0C] border border-[#262629] text-[11px] text-[#8E8E93] leading-relaxed flex flex-wrap items-center justify-between gap-2">
                    <span>
                      当前处于创世公测期：<span className="text-[#F4F4F0]">Pro 临摹辅助与 Procreate / PS 色板导出</span> 已全量免费开放体验。
                    </span>
                    <span className="text-[#C5A059] tabular-nums whitespace-nowrap">
                      正式版 ¥68 / 年
                    </span>
                  </div>
                </>
              )}

              {step === 'alipay' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-6 items-start bg-[#0B0B0C] border border-[#262629] p-5">
                    {/* Personal Alipay QR Code */}
                    <div className="flex flex-col items-center">
                      <div className="w-full max-w-[200px] border border-[#262629] bg-white p-1.5">
                        <img
                          src={ALIPAY_QR_IMAGE}
                          alt="歌门艺术支付宝收款码"
                          className="w-full h-auto block"
                        />
                      </div>
                      <p className="mt-2.5 text-[11px] text-[#C5A059] tabular-nums tracking-[0.06em]">
                        支付宝扫一扫 · 实付 ¥9.90
                      </p>
                    </div>

                    {/* Payment Instructions & Self-Service Confirmation */}
                    <div className="space-y-4 text-xs">
                      <div className="space-y-1.5">
                        <div className="text-[#F4F4F0] font-medium">
                          第一步：使用手机支付宝扫码支付 ¥9.90
                        </div>
                        <p className="text-[#8E8E93] leading-relaxed">
                          付款备注建议填写本幅作品档案编号，方便账单核对：
                        </p>
                        <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#141416] border border-[#262629]">
                          <span className="text-[#F4F4F0] tabular-nums font-mono text-[11px]">
                            {artwork.catalogNo} · {displayTitle}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyText(
                                `${artwork.catalogNo} ${displayTitle}`,
                                '已复制作业备注编号'
                              )
                            }
                            className="text-[11px] text-[#C5A059] hover:text-[#F4F4F0] flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Copy className="w-3 h-3" strokeWidth={1.6} />
                            <span>复制</span>
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-[#262629]">
                        <label
                          htmlFor="gemen-alipay-order-ref"
                          className="block text-[#F4F4F0] font-medium"
                        >
                          第二步：填写支付宝订单号后 4 位（选填）
                        </label>
                        <input
                          id="gemen-alipay-order-ref"
                          type="text"
                          maxLength={32}
                          value={orderRef}
                          onChange={(e) => setOrderRef(e.target.value)}
                          placeholder="例如：8392 或付款人姓氏（选填）"
                          className="w-full px-3 py-2 bg-[#141416] border border-[#262629] focus:border-[#C5A059] focus:outline-none text-xs text-[#F4F4F0] placeholder:text-[#8E8E93]/60 rounded-none"
                        />
                        <p className="text-[11px] text-[#8E8E93] leading-relaxed">
                          当前为个人收款码公测自助通道（无第三方自动回调），支付完成后点击下方按钮即可立即解锁本幅画的无损母版下载台。
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {step === 'unlocked' && (
                <div className="space-y-5">
                  <div className="border border-[#C5A059]/60 bg-[#0B0B0C] p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <Check
                          className="w-4 h-4 text-[#C5A059] mt-0.5 shrink-0"
                          strokeWidth={1.75}
                        />
                        <div className="space-y-1 text-xs">
                          <p className="text-[#F4F4F0] font-medium">
                            已解锁《{displayTitle}》装裱级无损数字包
                            {orderRef.trim() ? `（核对码：${orderRef.trim()}）` : ''}
                          </p>
                          <p className="text-[#8E8E93] leading-relaxed">
                            所有文件均直连世界级博物馆 CC0 原始图档库并进行真实二进制校验，确保下载后可直接用 Photoshop、系统相册或印刷厂 RIP 软件无损打开。
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Live Stream Progress Bar */}
                    {downloadState.active && (
                      <div className="px-3.5 py-3 bg-[#141416] border border-[#262629] space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[#F4F4F0] flex items-center gap-2">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C5A059]" />
                            <span>正在拉取 {downloadState.label}…</span>
                          </span>
                          <span className="text-[#C5A059] tabular-nums">
                            {formatByteSize(downloadState.loadedBytes)}
                            {downloadState.totalBytes > 0
                              ? ` / ${formatByteSize(downloadState.totalBytes)} (${progressPct}%)`
                              : ''}
                          </span>
                        </div>
                        <div className="w-full h-1 bg-[#262629] overflow-hidden">
                          <div
                            className="h-full bg-[#C5A059] transition-all duration-150"
                            style={{
                              width:
                                downloadState.totalBytes > 0
                                  ? `${Math.max(4, progressPct)}%`
                                  : '45%',
                            }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Verified Download Feedback */}
                    {downloadState.lastResult && (
                      <div className="px-3.5 py-2.5 bg-[#141416] border border-[#C5A059]/45 text-[11px] text-[#F4F4F0] leading-relaxed">
                        {downloadState.lastResult}
                      </div>
                    )}
                    {downloadState.error && (
                      <div className="px-3.5 py-2.5 bg-[#141416] border border-red-500/40 text-[11px] text-red-300 leading-relaxed">
                        {downloadState.error}
                      </div>
                    )}

                    {/* Primary Lossless Download Actions */}
                    <div className="space-y-2.5 pt-1">
                      <button
                        type="button"
                        disabled={downloadState.active || !masterUrl}
                        onClick={() =>
                          streamVerifiedDownload(masterUrl, 'archival-master', '博物馆原始无损母版')
                        }
                        className="w-full px-4 py-3 text-xs font-medium bg-[#C5A059] text-[#0B0B0C] hover:bg-[#d2b06c] disabled:opacity-50 rounded-none transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Download className="w-4 h-4 shrink-0" strokeWidth={1.75} />
                          <span>下载博物馆原始母版（{effectiveSizeLabel}）</span>
                        </span>
                        <span className="text-[10px] uppercase tracking-[0.1em] opacity-80">
                          .{masterFileExt}
                        </span>
                      </button>

                      {print4kUrl && (
                        <button
                          type="button"
                          disabled={downloadState.active}
                          onClick={() =>
                            streamVerifiedDownload(print4kUrl, 'print-4k', '4K 装裱微喷精选版')
                          }
                          className="w-full px-4 py-2.5 text-xs bg-[#141416] text-[#F4F4F0] border border-[#262629] hover:border-[#C5A059] disabled:opacity-50 rounded-none transition-colors flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <Download className="w-3.5 h-3.5 text-[#C5A059] shrink-0" strokeWidth={1.6} />
                            <span>
                              下载 4K 装裱微喷精选版
                              {print4kSizeLabel ? `（${print4kSizeLabel} · 适合相框打印）` : '（更轻快 · 适合常规相框打印）'}
                            </span>
                          </span>
                          <span className="text-[10px] text-[#8E8E93] uppercase">.jpg</span>
                        </button>
                      )}

                      {/* Direct Native Mirror Link for 100MB+ TIFF / Gigapixel Files */}
                      {masterUrl && (
                        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#141416] border border-[#262629] text-[11px]">
                          <span className="text-[#8E8E93]">
                            超大原档（100MB+ TIFF / 亿像素）备用直连通道：
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(masterUrl, '已复制博物馆原档直链，可粘贴至下载器')
                              }
                              className="text-[#8E8E93] hover:text-[#F4F4F0] flex items-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-3 h-3" strokeWidth={1.6} />
                              <span>复制直链</span>
                            </button>
                            <a
                              href={masterUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="text-[#C5A059] hover:text-[#F4F4F0] flex items-center gap-1"
                            >
                              <ExternalLink className="w-3 h-3" strokeWidth={1.6} />
                              <span>浏览器直链打开</span>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Bundled Pro Palette Exports */}
                    {resolvedColors.length > 0 && (
                      <div className="pt-3 border-t border-[#262629] space-y-2">
                        <div className="flex items-center gap-1.5 text-[11px] text-[#8E8E93]">
                          <Palette className="w-3.5 h-3.5 text-[#C5A059]" strokeWidth={1.5} />
                          <span>附赠本幅画专业色板包（{resolvedColors.length} 色）</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              exportProcreateSwatches(
                                displayTitle,
                                resolvedColors,
                                artwork.catalogNo
                              );
                              onNotify(`已导出 Procreate 色板《${displayTitle}》`);
                            }}
                            className="px-3 py-2 text-[11px] bg-[#141416] text-[#F4F4F0] border border-[#262629] hover:border-[#C5A059] rounded-none transition-colors cursor-pointer text-center"
                          >
                            导出 Procreate (.swatches)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              exportAdobeAse(
                                displayTitle,
                                resolvedColors,
                                artwork.catalogNo
                              );
                              onNotify(`已导出 Photoshop / AI 色板《${displayTitle}》`);
                            }}
                            className="px-3 py-2 text-[11px] bg-[#141416] text-[#F4F4F0] border border-[#262629] hover:border-[#C5A059] rounded-none transition-colors cursor-pointer text-center"
                          >
                            导出 Photoshop (.ase)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Pinned Sticky Bottom Action Footer (always visible above the fold on 1280x800 laptops) */}
            <div className="shrink-0 px-6 py-3.5 border-t border-[#262629] bg-[#141416]">
              {step === 'plans' && (
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 text-xs text-[#8E8E93] hover:text-[#F4F4F0] border border-[#262629] rounded-none transition-colors cursor-pointer whitespace-nowrap"
                  >
                    继续赏画
                  </button>
                  <button
                    type="button"
                    onClick={handleProceed}
                    className="px-6 py-2.5 text-xs font-medium bg-[#C5A059] text-[#0B0B0C] hover:bg-[#d2b06c] rounded-none transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {selectedTier === 'pro'
                        ? '立即免费体验 Pro 工具（公测限免）'
                        : '支付宝扫码获取无损原图 · ¥9.9'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              )}

              {step === 'alipay' && (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('plans')}
                    className="px-4 py-2.5 text-xs text-[#8E8E93] hover:text-[#F4F4F0] border border-[#262629] rounded-none transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span>返回方案</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmAlipayPaid}
                    className="px-6 py-2.5 text-xs font-medium bg-[#C5A059] text-[#0B0B0C] hover:bg-[#d2b06c] rounded-none transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>我已完成支付 · 立即解锁无损原图</span>
                  </button>
                </div>
              )}

              {step === 'unlocked' && (
                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setStep('alipay')}
                    className="px-4 py-2 text-xs text-[#8E8E93] hover:text-[#F4F4F0] border border-[#262629] rounded-none transition-colors cursor-pointer"
                  >
                    查看收款码
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2 text-xs bg-[#141416] text-[#F4F4F0] border border-[#262629] hover:border-[#C5A059] rounded-none transition-colors cursor-pointer"
                  >
                    返回画布继续使用
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
