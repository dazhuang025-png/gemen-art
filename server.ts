import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const CMA_API_BASE = 'https://openaccess-api.clevelandart.org/api/artworks/';
const MET_SEARCH_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1.1/search';
const MET_OBJECT_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1/objects';

const ALLOWED_IMAGE_HOSTS = new Set([
  'openaccess-cdn.clevelandart.org',
  'upload.wikimedia.org',
  'images.metmuseum.org',
]);

const ALLOWED_TYPES = new Set(['Painting', 'Print', 'Drawing']);

const ALLOWED_DEPARTMENTS = new Set([
  'European Painting and Sculpture',
  'Modern European Painting and Sculpture',
  'Chinese Art',
  'Japanese Art',
  'American Painting and Sculpture',
  'Indian and South East Asian Art',
  'Islamic Art',
]);

const ALLOWED_MET_DEPTS = new Set(['6', '11', '1', '21']);

const MASTER_NAME_ZH: Array<[RegExp, string]> = [
  [/claude monet/i, '克劳德·莫奈'],
  [/vincent van gogh/i, '文森特·梵高'],
  [/johannes vermeer/i, '约翰内斯·维米尔'],
  [/rembrandt/i, '伦勃朗'],
  [/pablo picasso/i, '巴勃罗·毕加索'],
  [/edgar degas/i, '埃德加·德加'],
  [/pierre-auguste renoir/i, '皮埃尔-奥古斯特·雷诺阿'],
  [/paul c[eé]zanne/i, '保罗·塞尚'],
  [/paul gauguin/i, '保罗·高更'],
  [/j\.?\s*m\.?\s*w\.?\s*turner|joseph mallord william turner/i, 'J.M.W. 透纳'],
  [/caravaggio/i, '卡拉瓦乔'],
  [/el greco/i, '埃尔·格列柯'],
  [/peter paul rubens/i, '彼得·保罗·鲁本斯'],
  [/francisco.*goya/i, '弗朗西斯科·戈雅'],
  [/titian|tiziano/i, '提香'],
  [/sandro botticelli|botticelli/i, '桑德罗·波提切利'],
  [/raphael|raffaello/i, '拉斐尔'],
  [/diego vel[aá]zquez|vel[aá]zquez/i, '迭戈·委拉斯开兹'],
  [/pieter bruegel/i, '彼得·勃鲁盖尔'],
  [/gustav klimt/i, '古斯塔夫·克里姆特'],
  [/john constable/i, '约翰·康斯特布尔'],
  [/nicolas poussin/i, '尼古拉·普桑'],
  [/jean-baptiste-camille corot/i, '让-巴蒂斯特-卡米耶·柯罗'],
  [/camille pissarro/i, '卡米耶·毕沙罗'],
  [/alfred sisley/i, '阿尔弗雷德·西斯莱'],
  [/berthe morisot/i, '贝尔特·莫里索'],
  [/mary cassatt/i, '玛丽·卡萨特'],
  [/edouard manet|édouard manet/i, '爱德华·马奈'],
  [/georges seurat/i, '乔治·修拉'],
  [/henri rousseau/i, '亨利·卢梭'],
  [/henri matisse/i, '亨利·马蒂斯'],
  [/amedeo modigliani/i, '阿梅代奥·莫迪利亚尼'],
  [/katsushika hokusai/i, '葛饰北斋'],
  [/utagawa hiroshige/i, '歌川广重'],
  [/kitagawa utamaro/i, '喜多川歌麿'],
  [/guo xi/i, '郭熙'],
  [/zhao mengfu/i, '赵孟頫'],
  [/ma yuan/i, '马远'],
  [/xia gui/i, '夏圭'],
  [/ni zan/i, '倪瓒'],
  [/shen zhou/i, '沈周'],
  [/wen zhengming/i, '文徵明'],
  [/qiu ying/i, '仇英'],
  [/dong qichang/i, '董其昌'],
  [/shitao|dao ji/i, '石涛'],
  [/bada shanren|zhu da/i, '八大山人'],
  [/john singer sargent/i, '约翰·辛格·萨金特'],
  [/winslow homer/i, '温斯洛·霍默'],
  [/thomas eakins/i, '托马斯·伊肯斯'],
  [/george bellows/i, '乔治·贝洛斯'],
  [/albrecht d[uü]rer/i, '阿尔布雷希特·丢勒'],
  [/anthony van dyck/i, '安东尼·凡·戴克'],
  [/frans hals/i, '弗兰斯·哈尔斯'],
  [/jacob van ruisdael/i, '雅各布·范·雷斯达尔'],
  [/jean-honor[eé] fragonard/i, '让-奥诺雷·弗拉戈纳尔'],
  [/jacques-louis david/i, '雅克-路易·大卫'],
  [/eug[eè]ne delacroix/i, '欧仁·德拉克罗瓦'],
  [/gustave courbet/i, '古斯塔夫·库尔贝'],
  [/jean-fran[cç]ois millet/i, '让-弗朗索瓦·米勒'],
  [/odilon redon/i, '奥迪隆·雷东'],
  [/pierre bonnard/i, '皮埃尔·博纳尔'],
];

const DEPT_ZH_MAP: Record<string, string> = {
  'European Painting and Sculpture': '欧洲古典绘画馆',
  'Modern European Painting and Sculpture': '现代与印象派馆',
  'Chinese Art': '中国书画馆',
  'Japanese Art': '日本美术馆',
  'American Painting and Sculpture': '美洲绘画馆',
  'Indian and South East Asian Art': '南亚与东南亚艺术馆',
  'Islamic Art': '伊斯兰艺术馆',
  'European Paintings': '大都会 · 欧洲绘画馆',
  'Asian Art': '大都会 · 亚洲艺术馆',
  Prints: '经典版画馆',
  Drawings: '素描手稿馆',
};

interface CacheEntry {
  expiresAt: number;
  payload: unknown;
}

const apiCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 250;

function stripHtml(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function matchMasterZh(name: string): string {
  const matched = MASTER_NAME_ZH.find(([regex]) => regex.test(name));
  return matched ? matched[1] : '';
}

function parseArtistName(creators: unknown): { artistEn: string; artistZh: string } {
  if (!Array.isArray(creators) || creators.length === 0) {
    return { artistEn: 'Unknown Master', artistZh: '佚名大师' };
  }
  const first = creators[0] as { description?: string } | undefined;
  const raw = typeof first?.description === 'string' ? first.description.trim() : '';
  if (!raw) {
    return { artistEn: 'Unknown Master', artistZh: '佚名大师' };
  }
  const cleanName = raw.replace(/\s*\([^)]*\)\s*$/, '').trim() || raw;
  return {
    artistEn: cleanName,
    artistZh: matchMasterZh(cleanName),
  };
}

function formatBytesToMb(bytesStr: unknown, width: number, height: number): string {
  const bytes = Number(bytesStr);
  if (Number.isFinite(bytes) && bytes > 0) {
    const mb = bytes / (1024 * 1024);
    return mb >= 10 ? `${Math.round(mb)} MB` : `${mb.toFixed(1)} MB`;
  }
  const estimatedMb = Math.max(12, Math.round((width * height * 6) / (1024 * 1024)));
  return `${estimatedMb} MB`;
}

function formatPrintCm(width: number, height: number): string {
  const wCm = ((width / 300) * 2.54).toFixed(1);
  const hCm = ((height / 300) * 2.54).toFixed(1);
  return `${wCm} × ${hCm} cm (300 DPI)`;
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-').slice(0, 120) || 'gemen-art-2k.jpg';
}

interface CmaImageTier {
  url?: string;
  width?: string | number;
  height?: string | number;
  filesize?: string | number;
  filename?: string;
}

interface CmaRecord {
  id: number;
  accession_number?: string;
  title?: string;
  creation_date?: string;
  technique?: string;
  type?: string;
  department?: string;
  wall_description?: string;
  fun_fact?: string;
  tombstone?: string;
  creators?: unknown[];
  images?: {
    web?: CmaImageTier;
    print?: CmaImageTier;
    full?: CmaImageTier;
  };
}

interface MetObject {
  objectID: number;
  accessionNumber?: string;
  isPublicDomain?: boolean;
  primaryImage?: string;
  primaryImageSmall?: string;
  department?: string;
  title?: string;
  culture?: string;
  period?: string;
  dynasty?: string;
  artistDisplayName?: string;
  artistDisplayBio?: string;
  objectDate?: string;
  medium?: string;
  dimensions?: string;
  creditLine?: string;
}

function transformCmaRecord(item: CmaRecord) {
  const webImg = item.images?.web;
  const printImg = item.images?.print;
  const fullImg = item.images?.full;

  const thumbnailUrl = webImg?.url || printImg?.url || '';
  const viewerUrl = printImg?.url || webImg?.url || '';
  if (!thumbnailUrl || !viewerUrl) return null;

  const fullW = Number(fullImg?.width) || Number(printImg?.width) || Number(webImg?.width) || 2400;
  const fullH = Number(fullImg?.height) || Number(printImg?.height) || Number(webImg?.height) || 1800;

  const { artistEn, artistZh } = parseArtistName(item.creators);
  const title = (item.title || 'Untitled').trim();
  const dept = item.department || '';
  const deptZh = DEPT_ZH_MAP[dept] || '克利夫兰艺术博物馆';

  const note =
    stripHtml(item.wall_description) ||
    stripHtml(item.fun_fact) ||
    stripHtml(item.tombstone) ||
    `收录自克利夫兰艺术博物馆（The Cleveland Museum of Art）CC0 公有领域数字档案。原始高清数字母版分辨率达 ${fullW} × ${fullH} px，支持在微米级视图中自由检视颜料层次与画布肌理。`;

  const slug = sanitizeFilename(title.toLowerCase()).replace(/\.+$/, '');

  return {
    id: `cma-${item.id}`,
    catalogNo: item.accession_number || `CMA-${item.id}`,
    titleZh: title,
    titleEn: title,
    isUntranslated: true,
    artistEn,
    artistZh,
    year: item.creation_date || '年代待考',
    collection: 'The Cleveland Museum of Art',
    collectionZh: deptZh,
    department: dept,
    medium: item.technique || item.type || 'Painting',
    dimensionsPx: `${fullW} × ${fullH} px`,
    width: fullW,
    height: fullH,
    losslessSize: formatBytesToMb(fullImg?.filesize, fullW, fullH),
    losslessFormat: fullImg?.filename?.toLowerCase().endsWith('.tif')
      ? '16-bit Uncompressed TIFF'
      : 'Archival High-Res Master',
    printDimensionsCm: formatPrintCm(fullW, fullH),
    colors: [] as string[],
    thumbnailUrl,
    imageUrl: viewerUrl,
    fullTiffUrl: fullImg?.url || '',
    curatorialNote: note,
    downloadFilename: `gemen-art-${slug || item.id}-2k.jpg`,
    source: 'cma' as const,
  };
}

function transformMetObject(item: MetObject) {
  if (!item.isPublicDomain || !item.primaryImage) return null;

  const title = (item.title || 'Untitled').trim();
  const artistEn = (item.artistDisplayName || item.culture || 'Unknown Master').trim();
  const artistZh = matchMasterZh(artistEn);
  const dept = item.department || 'The Met Collection';
  const deptZh = DEPT_ZH_MAP[dept] || '纽约大都会艺术博物馆';

  const provenanceParts = [
    item.dynasty || item.period || item.culture,
    item.artistDisplayBio,
    item.dimensions,
    item.creditLine,
  ].filter(Boolean);

  const note =
    provenanceParts.length > 0
      ? `${provenanceParts.join(' · ')}。收录自纽约大都会艺术博物馆（The Metropolitan Museum of Art）CC0 开放数字馆藏，支持原始高清画幅微米级缩放检视。`
      : '收录自纽约大都会艺术博物馆（The Metropolitan Museum of Art）CC0 开放数字馆藏，支持原始高清画幅微米级缩放检视。';

  const slug = sanitizeFilename(title.toLowerCase()).replace(/\.+$/, '');

  return {
    id: `met-${item.objectID}`,
    catalogNo: item.accessionNumber || `MET-${item.objectID}`,
    titleZh: title,
    titleEn: title,
    isUntranslated: true,
    artistEn,
    artistZh,
    year: item.objectDate || '年代待考',
    collection: 'The Metropolitan Museum of Art',
    collectionZh: deptZh,
    department: dept,
    medium: item.medium || 'Painting',
    dimensionsPx: 'Open Access UHD Master',
    width: 3600,
    height: 3000,
    losslessSize: 'Archival Master',
    losslessFormat: 'Met Open Access Original',
    printDimensionsCm: item.dimensions ? item.dimensions.slice(0, 42) : 'Museum Print Grade',
    colors: [] as string[],
    thumbnailUrl: item.primaryImageSmall || item.primaryImage,
    imageUrl: item.primaryImage,
    fullTiffUrl: item.primaryImage,
    curatorialNote: note,
    downloadFilename: `gemen-art-met-${slug || item.objectID}-2k.jpg`,
    source: 'met' as const,
  };
}

async function fetchMetArtworks(opts: {
  q: string;
  departmentId: string;
  skip: number;
  limit: number;
}) {
  const safeLimit = Math.max(1, Math.min(18, opts.limit));
  const params = new URLSearchParams({
    isPublicDomain: 'true',
    hasImages: 'true',
    q: opts.q || 'painting',
    limit: String(safeLimit),
    offset: String(opts.skip),
  });
  if (opts.departmentId && ALLOWED_MET_DEPTS.has(opts.departmentId)) {
    params.set('departmentId', opts.departmentId);
  }

  const searchRes = await fetch(`${MET_SEARCH_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });
  if (!searchRes.ok) {
    throw new Error(`Met search failed (${searchRes.status})`);
  }

  const searchData = (await searchRes.json()) as {
    total?: number;
    objectIDs?: number[] | null;
  };
  const ids = Array.isArray(searchData.objectIDs) ? searchData.objectIDs.slice(0, safeLimit) : [];

  const settled = await Promise.allSettled(
    ids.map(async (id) => {
      const objRes = await fetch(`${MET_OBJECT_BASE}/${id}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(6500),
      });
      if (!objRes.ok) return null;
      const obj = (await objRes.json()) as MetObject;
      return transformMetObject(obj);
    })
  );

  const items = settled
    .map((r) => (r.status === 'fulfilled' ? r.value : null))
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    total: searchData.total ?? items.length,
    skip: opts.skip,
    limit: safeLimit,
    items,
  };
}

async function startServer() {
  const app = express();

  app.get('/api/artworks', async (req, res) => {
    try {
      const source = typeof req.query.source === 'string' ? req.query.source.trim() : 'cma';
      const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
      const rawType = typeof req.query.type === 'string' ? req.query.type.trim() : 'Painting';
      const rawDept = typeof req.query.department === 'string' ? req.query.department.trim() : '';
      const rawDeptId =
        typeof req.query.departmentId === 'string' ? req.query.departmentId.trim() : '';
      const skip = Math.max(0, Math.min(10000, parseInt(String(req.query.skip ?? '0'), 10) || 0));
      const limit = Math.max(1, Math.min(48, parseInt(String(req.query.limit ?? '24'), 10) || 24));

      const cacheKey = `${source}|${rawQ}|${rawType}|${rawDept}|${rawDeptId}|${skip}|${limit}`;
      const cached = apiCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        res.json(cached.payload);
        return;
      }

      let payload: unknown;

      if (source === 'met') {
        payload = await fetchMetArtworks({
          q: rawQ,
          departmentId: rawDeptId,
          skip,
          limit,
        });
      } else {
        const params = new URLSearchParams({
          cc0: '1',
          has_image: '1',
          skip: String(skip),
          limit: String(limit),
        });

        if (rawType && ALLOWED_TYPES.has(rawType)) {
          params.set('type', rawType);
        }
        if (rawDept && ALLOWED_DEPARTMENTS.has(rawDept)) {
          params.set('department', rawDept);
        }
        if (rawQ) {
          params.set('q', rawQ);
        }

        const upstream = await fetch(`${CMA_API_BASE}?${params.toString()}`, {
          headers: { Accept: 'application/json' },
          signal: AbortSignal.timeout(9000),
        });

        if (!upstream.ok) {
          res.status(502).json({ error: 'Museum archive temporarily unavailable' });
          return;
        }

        const json = (await upstream.json()) as {
          info?: { total?: number };
          data?: CmaRecord[];
        };

        const items = (json.data || [])
          .map(transformCmaRecord)
          .filter((item): item is NonNullable<typeof item> => item !== null);

        payload = {
          total: json.info?.total ?? items.length,
          skip,
          limit,
          items,
        };
      }

      if (apiCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = apiCache.keys().next().value;
        if (oldestKey) apiCache.delete(oldestKey);
      }
      apiCache.set(cacheKey, { expiresAt: Date.now() + CACHE_TTL_MS, payload });

      res.json(payload);
    } catch (error) {
      console.error('Error proxying museum artworks:', error);
      res.status(500).json({ error: 'Failed to load museum archive' });
    }
  });

  app.get('/api/image-proxy', async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
      const rawDownload = typeof req.query.download === 'string' ? req.query.download : '';

      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        res.status(400).json({ error: 'Invalid URL' });
        return;
      }

      if (parsed.protocol !== 'https:' || !ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) {
        res.status(403).json({ error: 'Host not permitted' });
        return;
      }

      const upstream = await fetch(parsed.toString(), {
        headers: { 'User-Agent': 'GemenArtDigitalMuseum/1.0' },
      });

      if (!upstream.ok) {
        res.status(upstream.status).end();
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');

      if (rawDownload) {
        res.setHeader('Content-Disposition', `attachment; filename="${sanitizeFilename(rawDownload)}"`);
      }

      const arrayBuffer = await upstream.arrayBuffer();
      res.send(Buffer.from(arrayBuffer));
    } catch (error) {
      console.error('Image proxy error:', error);
      res.status(502).end();
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GEMEN ART server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
