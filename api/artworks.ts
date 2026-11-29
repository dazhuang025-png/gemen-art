interface VercelReq {
  method?: string;
  query: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
}

const CMA_API_BASE = 'https://openaccess-api.clevelandart.org/api/artworks/';
const MET_SEARCH_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1.1/search';
const MET_OBJECT_BASE = 'https://collectionapi.metmuseum.org/public/collection/v1/objects';
const SMK_API_BASE = 'https://api.smk.dk/api/v1/art/search/';
const VAM_API_BASE = 'https://api.vam.ac.uk/v2/objects/search';
const RIJKS_SEARCH_BASE = 'https://data.rijksmuseum.nl/search/collection';
const PRINCETON_API_BASE = 'https://data.artmuseum.princeton.edu/search';

const ALLOWED_TYPES = new Set(['Painting', 'Print', 'Drawing', 'Calligraphy']);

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

function queryString(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] || '';
  return typeof val === 'string' ? val : '';
}

function interleaveItems<A, B>(first: A[], second: B[]): Array<A | B> {
  const result: Array<A | B> = [];
  const maxLen = Math.max(first.length, second.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < first.length) result.push(first[i]);
    if (i < second.length) result.push(second[i]);
  }
  return result;
}

function interleaveThree<A, B, C>(a: A[], b: B[], c: C[]): Array<A | B | C> {
  const result: Array<A | B | C> = [];
  const maxLen = Math.max(a.length, b.length, c.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < a.length) result.push(a[i]);
    if (i < b.length) result.push(b[i]);
    if (i < c.length) result.push(c[i]);
  }
  return result;
}

function interleaveFour<A, B, C, D>(
  a: A[],
  b: B[],
  c: C[],
  d: D[]
): Array<A | B | C | D> {
  const result: Array<A | B | C | D> = [];
  const maxLen = Math.max(a.length, b.length, c.length, d.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < a.length) result.push(a[i]);
    if (i < b.length) result.push(b[i]);
    if (i < c.length) result.push(c[i]);
    if (i < d.length) result.push(d[i]);
  }
  return result;
}

interface PrincetonHitSource {
  objectid?: number;
  objectnumber?: string;
  displaytitle?: string;
  displaymaker?: string | null;
  displaydate?: string | null;
  medium?: string | null;
  dimensions?: string | null;
  creditline?: string | null;
  primaryimage?: string[] | null;
}

const PRINCETON_ALLOW_MEDIUM =
  /scroll|album|fan|silk|paper|calligraphy|painting|ink\s+on|ink\s+and\s+colou?r/i;
const PRINCETON_REJECT_MEDIUM =
  /ink\s*cake|inkstone|ceramic|porcelain|stoneware|earthenware|jade|bronze|lacquer|ivory|bamboo\s+carv|wood\s+carv|textile|robe|snuff\s+bottle/i;

function parsePrincetonMaker(rawMaker: string | null | undefined): {
  artistEn: string;
  artistZh: string;
} {
  const raw = (rawMaker || '').split('|')[0]?.trim() || '';
  if (!raw) return { artistEn: 'Unknown', artistZh: '' };

  const cjkMatch = raw.match(/[\u4e00-\u9fff\u3400-\u4dbf]{2,6}/);
  const embeddedZh = cjkMatch ? cjkMatch[0] : '';

  const cleanEn = raw
    .replace(/[\u4e00-\u9fff\u3400-\u4dbf]+/g, ' ')
    .replace(/,?\s*\d{3,4}\s*[–-]\s*\d{3,4}.*$/, '')
    .replace(/,?\s*(active|attributed to|Qing|Ming|Yuan|Song|Tang|painter|calligrapher|carving agent).*$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/,\s*$/, '')
    .trim();

  const artistEn = cleanEn || 'Unknown';
  const artistZh = embeddedZh || matchMasterZh(artistEn);
  return { artistEn, artistZh };
}

function transformPrincetonHit(src: PrincetonHitSource, subWing: string) {
  const iiifBase = Array.isArray(src.primaryimage) ? src.primaryimage[0] : '';
  if (!iiifBase || !iiifBase.startsWith('https://media.artmuseum.princeton.edu/')) return null;

  const medium = (src.medium || '').trim();
  if (!medium || PRINCETON_REJECT_MEDIUM.test(medium) || !PRINCETON_ALLOW_MEDIUM.test(medium)) {
    return null;
  }

  const title = (src.displaytitle || 'Untitled').trim();
  const { artistEn, artistZh } = parsePrincetonMaker(src.displaymaker);
  const year = (src.displaydate || '年代待考').trim();
  const id = src.objectid ? String(src.objectid) : sanitizeFilename(src.objectnumber || title);
  const catalogNo = src.objectnumber || `PUAM-${id}`;
  const slug = sanitizeFilename(title.toLowerCase()).replace(/\.+$/, '');

  const thumbUrl = `${iiifBase}/full/!900,900/0/default.jpg`;
  const viewerUrl = `${iiifBase}/full/!2400,2400/0/default.jpg`;
  const fullUrl = `${iiifBase}/full/max/0/default.jpg`;

  const provenance = [
    src.displaymaker,
    src.dimensions?.replace(/\r?\n/g, ' · '),
    src.creditline,
  ]
    .filter(Boolean)
    .join('. ');

  return {
    id: `princeton-${id}`,
    catalogNo,
    titleZh: title,
    titleEn: title,
    isUntranslated: true,
    curatorialWing: subWing,
    artistEn,
    artistZh,
    year,
    collection: 'Princeton University Art Museum',
    collectionZh: '普林斯顿大学艺术博物馆 · 中国书画',
    department: 'Asian Art',
    medium,
    dimensionsPx: 'Princeton IIIF UHD Master',
    width: 3000,
    height: 2400,
    losslessSize: 'IIIF Master',
    losslessFormat: 'Princeton Archival IIIF Full',
    printDimensionsCm: src.dimensions
      ? src.dimensions.split(/\r?\n/)[0].slice(0, 42)
      : 'Museum Print Grade',
    colors: [] as string[],
    thumbnailUrl: thumbUrl,
    imageUrl: viewerUrl,
    iiifInfoUrl: `${iiifBase.replace(/\/$/, '')}/info.json`,
    fullTiffUrl: fullUrl,
    curatorialNote:
      provenance.length >= 48
        ? provenance
        : '收录自普林斯顿大学艺术博物馆（Princeton University Art Museum）亚洲书画开放数字馆藏，支持官方 IIIF 超高清微米级检视。',
    downloadFilename: `gemen-art-princeton-${slug || id}-2k.jpg`,
    source: 'princeton' as const,
  };
}

async function fetchPrincetonChineseArtworks(opts: {
  q: string;
  subWing: string;
  skip: number;
  limit: number;
}) {
  const safeLimit = Math.max(1, Math.min(24, opts.limit));
  const fetchSize = Math.min(36, safeLimit * 2 + 4);
  const params = new URLSearchParams({
    q: opts.q,
    type: 'artobjects',
    size: String(fetchSize),
    from: String(opts.skip),
  });

  const upstream = await fetch(`${PRINCETON_API_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(7000),
  });
  if (!upstream.ok) {
    throw new Error(`Princeton archive failed (${upstream.status})`);
  }

  const json = (await upstream.json()) as {
    hits?: {
      total?: number | { value?: number };
      hits?: Array<{ _source?: PrincetonHitSource }>;
    };
  };

  const totalRaw = json.hits?.total;
  const total = typeof totalRaw === 'number' ? totalRaw : totalRaw?.value ?? 0;

  const items = (json.hits?.hits || [])
    .map((h) => (h._source ? transformPrincetonHit(h._source, opts.subWing) : null))
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .slice(0, safeLimit);

  return {
    total,
    skip: opts.skip,
    limit: safeLimit,
    items,
  };
}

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

function formatBytesToMb(bytesStr: unknown): string {
  const bytes = Number(bytesStr);
  if (Number.isFinite(bytes) && bytes > 0) {
    if (bytes < 1024 * 1024) {
      return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    const mb = bytes / (1024 * 1024);
    return mb >= 10 ? `${mb.toFixed(1)} MB` : `${mb.toFixed(2)} MB`;
  }
  return '实测体积读取中';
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

  const curatorialWing =
    dept === 'European Painting and Sculpture'
      ? '欧洲古典大师'
      : item.type === 'Print'
      ? '古典版画库'
      : dept === 'Modern European Painting and Sculpture'
      ? '印象派与现代'
      : undefined;

  return {
    id: `cma-${item.id}`,
    catalogNo: item.accession_number || `CMA-${item.id}`,
    titleZh: title,
    titleEn: title,
    isUntranslated: true,
    curatorialWing,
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
    losslessSize: formatBytesToMb(fullImg?.filesize ?? printImg?.filesize),
    losslessFormat:
      fullImg?.filename?.toLowerCase().endsWith('.tif') ||
      fullImg?.url?.toLowerCase().endsWith('.tif')
        ? 'Uncompressed Archival TIFF'
        : 'Museum Print Master (JPEG)',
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

async function fetchCmaArtworks(opts: {
  q: string;
  type: string;
  department: string;
  skip: number;
  limit: number;
}) {
  const safeLimit = Math.max(1, Math.min(48, opts.limit));
  const params = new URLSearchParams({
    cc0: '1',
    has_image: '1',
    skip: String(opts.skip),
    limit: String(safeLimit),
  });

  if (opts.type && ALLOWED_TYPES.has(opts.type)) {
    params.set('type', opts.type);
  }
  if (opts.department && ALLOWED_DEPARTMENTS.has(opts.department)) {
    params.set('department', opts.department);
  }
  if (opts.q) {
    params.set('q', opts.q);
  }

  const upstream = await fetch(`${CMA_API_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  });

  if (!upstream.ok) {
    throw new Error(`CMA archive failed (${upstream.status})`);
  }

  const json = (await upstream.json()) as {
    info?: { total?: number };
    data?: CmaRecord[];
  };

  const items = (json.data || [])
    .map(transformCmaRecord)
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    total: json.info?.total ?? items.length,
    skip: opts.skip,
    limit: safeLimit,
    items,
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

  const enProvenance = provenanceParts.join('. ');
  const note =
    enProvenance.length >= 48
      ? enProvenance
      : provenanceParts.length > 0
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
    signal: AbortSignal.timeout(7000),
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
        signal: AbortSignal.timeout(5500),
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

interface SmkRecord {
  id: string;
  object_number?: string;
  titles?: Array<{ title?: string; language?: string }>;
  production?: Array<{
    creator?: string;
    creator_forename?: string;
    creator_surname?: string;
    creator_nationality?: string;
  }>;
  production_date?: Array<{ period?: string }>;
  techniques?: string[];
  materials?: string[];
  colors?: string[];
  image_thumbnail?: string;
  image_native?: string;
  image_iiif_id?: string;
  image_width?: number;
  image_height?: number;
  responsible_department?: string;
}

function transformSmkRecord(item: SmkRecord) {
  const thumb = item.image_thumbnail || '';
  if (!thumb) return null;

  const title = (item.titles?.[0]?.title || 'Untitled').trim();
  const prod = item.production?.[0];
  let artistEn = 'Unknown Master';
  if (prod?.creator_forename || prod?.creator_surname) {
    artistEn = [prod.creator_forename, prod.creator_surname].filter(Boolean).join(' ').trim();
  } else if (prod?.creator) {
    artistEn = prod.creator.trim();
  }
  const artistZh = matchMasterZh(artistEn);

  const w = Number(item.image_width) || 3200;
  const h = Number(item.image_height) || 2600;
  const year = item.production_date?.[0]?.period || '年代待考';
  const medium = item.techniques?.[0] || item.materials?.join(', ') || 'Painting';

  const viewerUrl = item.image_native || thumb;

  const palette = Array.isArray(item.colors)
    ? item.colors
        .filter((c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c))
        .slice(0, 5)
        .map((c) => c.toUpperCase())
    : [];

  const slug = sanitizeFilename(title.toLowerCase()).replace(/\.+$/, '');

  return {
    id: `smk-${item.id}`,
    catalogNo: item.object_number || `SMK-${item.id}`,
    titleZh: title,
    titleEn: title,
    isUntranslated: true,
    artistEn,
    artistZh,
    year,
    collection: 'Statens Museum for Kunst (SMK)',
    collectionZh: '丹麦国家美术馆',
    department: item.responsible_department || 'National Gallery of Denmark',
    medium,
    dimensionsPx: `${w} × ${h} px`,
    width: w,
    height: h,
    losslessSize: '实测体积读取中',
    losslessFormat: 'SMK Native Master (JPEG)',
    printDimensionsCm: formatPrintCm(w, h),
    colors: palette,
    thumbnailUrl: thumb,
    imageUrl: viewerUrl,
    iiifInfoUrl:
      typeof item.image_iiif_id === 'string' && item.image_iiif_id.startsWith('https://')
        ? item.image_iiif_id.endsWith('/info.json')
          ? item.image_iiif_id
          : `${item.image_iiif_id.replace(/\/$/, '')}/info.json`
        : undefined,
    fullTiffUrl: item.image_native || viewerUrl,
    curatorialNote: `${
      prod?.creator_nationality ? `${prod.creator_nationality} · ` : ''
    }${medium}。收录自丹麦国家美术馆（Statens Museum for Kunst）CC0 公有领域数字档案，原档分辨率高达 ${w} × ${h} px，支持微米级缩放与官方色彩指纹提取。`,
    downloadFilename: `gemen-art-smk-${slug || item.object_number || 'work'}-2k.jpg`,
    source: 'smk' as const,
  };
}

async function fetchSmkArtworks(opts: {
  q: string;
  objectName: string;
  skip: number;
  limit: number;
}) {
  const safeLimit = Math.max(1, Math.min(36, opts.limit));
  const objFilter = opts.objectName === 'drawing' ? 'drawing' : 'painting';
  const params = new URLSearchParams({
    keys: opts.q || '*',
    filters: `[public_domain:true],[has_image:true],[object_names:${objFilter}]`,
    lang: 'en',
    rows: String(safeLimit),
    offset: String(opts.skip),
  });

  const upstream = await fetch(`${SMK_API_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(7500),
  });
  if (!upstream.ok) {
    throw new Error(`SMK search failed (${upstream.status})`);
  }

  const json = (await upstream.json()) as {
    found?: number;
    items?: SmkRecord[];
  };

  const items = (json.items || [])
    .map(transformSmkRecord)
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    total: json.found ?? items.length,
    skip: opts.skip,
    limit: safeLimit,
    items,
  };
}

interface VamRecord {
  systemNumber: string;
  accessionNumber?: string;
  objectType?: string;
  _primaryTitle?: string;
  _primaryMaker?: { name?: string };
  _primaryDate?: string;
  _primaryPlace?: string;
  _primaryImageId?: string;
}

function flipLastFirst(name: string): string {
  const parts = name.split(',').map((s) => s.trim());
  if (parts.length === 2 && parts[0] && parts[1]) {
    return `${parts[1]} ${parts[0]}`;
  }
  return name.trim();
}

function transformVamRecord(item: VamRecord, requestedType?: string) {
  const imgId = item._primaryImageId || '';
  if (!imgId) return null;

  const isPrintWing =
    requestedType === 'print' ||
    /print|etching|engraving|drawing|design|lithograph|woodcut/i.test(item.objectType || '');

  const title = (item._primaryTitle || item.objectType || 'Untitled').trim();
  const rawMaker = item._primaryMaker?.name?.trim() || '';
  const artistEn = rawMaker ? flipLastFirst(rawMaker) : 'Unknown Master';
  const artistZh = matchMasterZh(artistEn);
  const year = item._primaryDate || 'Pre-1920';
  const medium = item.objectType || (isPrintWing ? 'Print' : 'Oil painting');
  const place = item._primaryPlace || 'London / Europe';

  const thumb = `https://framemark.vam.ac.uk/collections/${imgId}/full/!900,900/0/default.jpg`;
  const viewerUrl = `https://framemark.vam.ac.uk/collections/${imgId}/full/!2400,2400/0/default.jpg`;
  const fullUrl = `https://framemark.vam.ac.uk/collections/${imgId}/full/max/0/default.jpg`;
  const slug = sanitizeFilename(title.toLowerCase()).replace(/\.+$/, '');

  return {
    id: `vam-${item.systemNumber}`,
    catalogNo: item.accessionNumber || item.systemNumber,
    titleZh: title,
    titleEn: title,
    isUntranslated: true,
    curatorialWing: isPrintWing ? '古典版画库' : undefined,
    artistEn,
    artistZh,
    year,
    collection: 'Victoria and Albert Museum, London',
    collectionZh: isPrintWing ? '伦敦 V&A · 古典版画库' : '伦敦维多利亚与艾尔伯特博物馆',
    department: medium,
    medium,
    dimensionsPx: 'V&A IIIF UHD Master',
    width: 3000,
    height: 2400,
    losslessSize: 'IIIF Master',
    losslessFormat: 'V&A Archival IIIF Full',
    printDimensionsCm: 'Museum Print Grade',
    colors: [] as string[],
    thumbnailUrl: thumb,
    imageUrl: viewerUrl,
    iiifInfoUrl: `https://framemark.vam.ac.uk/collections/${imgId}/info.json`,
    fullTiffUrl: fullUrl,
    curatorialNote: `创作地：${place} · ${medium}。收录自伦敦维多利亚与艾尔伯特博物馆（V&A Museum）1920 年前公有领域开放馆藏，通过官方 IIIF 影像服务器提供高清微米级无极缩放。`,
    downloadFilename: `gemen-art-vam-${slug || item.systemNumber}-2k.jpg`,
    source: 'vam' as const,
  };
}

async function fetchVamArtworks(opts: {
  q: string;
  objectType: string;
  skip: number;
  limit: number;
}) {
  const safeLimit = Math.max(1, Math.min(36, opts.limit));
  const page = Math.floor(opts.skip / safeLimit) + 1;
  const normalizedType = opts.objectType.toLowerCase();

  const params = new URLSearchParams({
    images_exist: '1',
    year_made_to: '1920',
    page_size: String(safeLimit),
    page: String(page),
  });

  if (normalizedType === 'print') {
    params.set('id_category', 'THES48917');
  } else if (normalizedType === 'watercolour') {
    params.set('kw_object_type', 'Watercolour');
  } else {
    params.set('kw_object_type', 'Oil painting');
  }

  if (opts.q) {
    params.set('q', opts.q);
  }

  const upstream = await fetch(`${VAM_API_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(7500),
  });
  if (!upstream.ok) {
    throw new Error(`V&A search failed (${upstream.status})`);
  }

  const json = (await upstream.json()) as {
    info?: { record_count?: number };
    records?: VamRecord[];
  };

  const items = (json.records || [])
    .map((rec) => transformVamRecord(rec, normalizedType))
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    total: json.info?.record_count ?? items.length,
    skip: opts.skip,
    limit: safeLimit,
    items,
  };
}

interface LinkedArtNode {
  id?: string;
  type?: string;
  content?: string;
  language?: Array<{ id?: string }>;
  notation?: Array<{ '@language'?: string; '@value'?: string }>;
  carried_out_by?: LinkedArtNode[];
  part?: LinkedArtNode[];
  timespan?: {
    identified_by?: Array<{ content?: string }>;
    begin_of_the_begin?: string;
  };
  shows?: Array<{ id?: string }>;
  digitally_shown_by?: Array<{ id?: string }>;
  access_point?: Array<{ id?: string }>;
  identified_by?: LinkedArtNode[];
  referred_to_by?: LinkedArtNode[];
  produced_by?: LinkedArtNode;
}

async function resolveRijksObject(objectUrl: string, rijksType: 'painting' | 'print' = 'painting') {
  const headers = { Accept: 'application/ld+json' };
  const objRes = await fetch(objectUrl, { headers, signal: AbortSignal.timeout(4500) });
  if (!objRes.ok) return null;
  const obj = (await objRes.json()) as LinkedArtNode;

  const visualUrl = obj.shows?.[0]?.id;
  if (!visualUrl) return null;
  const visRes = await fetch(visualUrl, { headers, signal: AbortSignal.timeout(4500) });
  if (!visRes.ok) return null;
  const vis = (await visRes.json()) as LinkedArtNode;

  const digitalUrl = vis.digitally_shown_by?.[0]?.id;
  if (!digitalUrl) return null;
  const digRes = await fetch(digitalUrl, { headers, signal: AbortSignal.timeout(4500) });
  if (!digRes.ok) return null;
  const dig = (await digRes.json()) as LinkedArtNode;

  const fullUrl = dig.access_point?.[0]?.id || '';
  if (!fullUrl || !fullUrl.includes('iiif.micr.io')) return null;

  const thumbUrl = fullUrl.replace('/full/max/', '/full/900,/');
  const viewerUrl = fullUrl.replace('/full/max/', '/full/2400,/');

  const identified = obj.identified_by || [];
  const accNode = identified.find((n) => n.type === 'Identifier');
  const enTitleNode =
    identified.find(
      (n) =>
        n.type === 'Name' &&
        n.language?.some((l) => l.id?.includes('300388277'))
    ) || identified.find((n) => n.type === 'Name');

  const title = (enTitleNode?.content || 'Untitled').trim();
  const catalogNo = (accNode?.content || objectUrl.split('/').pop() || 'RIJKS').trim();

  const prod = obj.produced_by as LinkedArtNode | undefined;
  const makerNode =
    prod?.part?.[0]?.carried_out_by?.[0] || prod?.carried_out_by?.[0];
  const enMaker =
    makerNode?.notation?.find((n) => n['@language'] === 'en')?.['@value'] ||
    makerNode?.notation?.[0]?.['@value'] ||
    'Unknown';
  const artistEn = enMaker.trim();
  const artistZh = matchMasterZh(artistEn);

  const timespan = prod?.timespan || prod?.part?.[0]?.timespan;
  const rawDate =
    timespan?.identified_by?.[0]?.content ||
    (timespan?.begin_of_the_begin ? timespan.begin_of_the_begin.slice(0, 4) : '') ||
    '17th–19th century';

  const enBrief =
    obj.referred_to_by
      ?.find((r) => r.language?.some((l) => l.id?.includes('300388277')) && (r.content || '').length > 20)
      ?.content?.trim() ||
    obj.referred_to_by?.find((r) => r.language?.some((l) => l.id?.includes('300388277')))
      ?.content?.trim() ||
    '';

  const slug = sanitizeFilename(title.toLowerCase()).replace(/\.+$/, '');
  const idTail = objectUrl.split('/').pop() || catalogNo;
  const isPrint = rijksType === 'print';

  return {
    id: `rijks-${idTail}`,
    catalogNo,
    titleZh: title,
    titleEn: title,
    isUntranslated: true,
    curatorialWing: isPrint ? '古典版画库' : '欧洲古典大师',
    artistEn,
    artistZh,
    year: rawDate,
    collection: 'Rijksmuseum, Amsterdam',
    collectionZh: isPrint ? '阿姆斯特丹国立 · 古典版画库' : '阿姆斯特丹国立 · 欧洲古典大师',
    department: isPrint ? 'Prints & Etchings' : 'Dutch Golden Age & Paintings',
    medium: isPrint ? 'Etching / Engraving' : 'Oil on canvas',
    dimensionsPx: 'Rijksmuseum Micrio UHD',
    width: 3600,
    height: 3000,
    losslessSize: 'Micrio Master',
    losslessFormat: 'Rijksmuseum IIIF Full (CC0)',
    printDimensionsCm: 'Museum Print Grade',
    colors: [] as string[],
    thumbnailUrl: thumbUrl,
    imageUrl: viewerUrl,
    iiifInfoUrl: fullUrl.includes('/full/max/')
      ? fullUrl.replace(/\/full\/max\/.*$/, '/info.json')
      : undefined,
    fullTiffUrl: fullUrl,
    curatorialNote:
      enBrief.length >= 24
        ? enBrief
        : '收录自阿姆斯特丹国立博物馆（Rijksmuseum）CC0 开放数据馆藏，通过官方 Micrio IIIF 超高清引擎提供微米级笔触检视。',
    downloadFilename: `gemen-art-rijks-${slug || idTail}-2k.jpg`,
    source: 'rijks' as const,
  };
}

async function fetchRijksArtworks(opts: {
  q: string;
  objectType: string;
  skip: number;
  limit: number;
}) {
  const safeLimit = Math.max(1, Math.min(12, opts.limit));
  const rijksType = opts.objectType === 'print' ? 'print' : 'painting';

  const params = new URLSearchParams({
    type: rijksType,
    imageAvailable: 'true',
  });
  if (opts.q) {
    params.set('description', opts.q);
  }

  let pageUrl = `${RIJKS_SEARCH_BASE}?${params.toString()}`;
  const pageIndex = Math.floor(opts.skip / 100);
  const localOffset = opts.skip % 100;

  let searchJson: {
    partOf?: { totalItems?: number };
    orderedItems?: Array<{ id: string }>;
    next?: { id?: string };
  } = {};

  for (let p = 0; p <= pageIndex; p++) {
    const res = await fetch(pageUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      throw new Error(`Rijksmuseum search failed (${res.status})`);
    }
    searchJson = (await res.json()) as typeof searchJson;
    if (p < pageIndex) {
      if (!searchJson.next?.id) {
        return { total: searchJson.partOf?.totalItems ?? 0, skip: opts.skip, limit: safeLimit, items: [] };
      }
      pageUrl = searchJson.next.id;
    }
  }

  const slice = (searchJson.orderedItems || []).slice(localOffset, localOffset + safeLimit);
  const settled = await Promise.allSettled(
    slice.map((entry) => resolveRijksObject(entry.id, rijksType))
  );
  const items = settled
    .map((r) => (r.status === 'fulfilled' ? r.value : null))
    .filter((item): item is NonNullable<typeof item> => item !== null);

  return {
    total: searchJson.partOf?.totalItems ?? items.length,
    skip: opts.skip,
    limit: safeLimit,
    items,
  };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const source = queryString(req.query.source).trim() || 'cma';
    const rawQ = queryString(req.query.q).trim().slice(0, 100);
    const rawType = queryString(req.query.type).trim() || 'Painting';
    const rawDept = queryString(req.query.department).trim();
    const rawDeptId = queryString(req.query.departmentId).trim();
    const skip = Math.max(0, Math.min(10000, parseInt(queryString(req.query.skip) || '0', 10) || 0));
    const limit = Math.max(1, Math.min(48, parseInt(queryString(req.query.limit) || '24', 10) || 24));

    if (source === 'global-search') {
      const perSource = Math.max(2, Math.ceil(limit / 4));
      const perSkip = Math.floor(skip / 4);
      const isPrintQuery = /\b(hokusai|hiroshige|utamaro|durer|dürer|ukiyo-e|etching|engraving|woodcut|print)\b/i.test(
        rawQ
      );

      const [cmaSettled, smkSettled, vamSettled, metSettled] = await Promise.allSettled([
        fetchCmaArtworks({
          q: rawQ,
          type: isPrintQuery ? 'Print' : 'Painting',
          department: '',
          skip: perSkip,
          limit: perSource,
        }),
        fetchSmkArtworks({
          q: rawQ,
          objectName: isPrintQuery ? 'drawing' : 'painting',
          skip: perSkip,
          limit: perSource,
        }),
        fetchVamArtworks({
          q: rawQ,
          objectType: isPrintQuery ? 'print' : 'painting',
          skip: perSkip,
          limit: perSource,
        }),
        fetchMetArtworks({
          q: rawQ || 'painting',
          departmentId: '',
          skip: perSkip,
          limit: Math.min(6, perSource),
        }),
      ]);

      const cmaData = cmaSettled.status === 'fulfilled' ? cmaSettled.value : null;
      const smkData = smkSettled.status === 'fulfilled' ? smkSettled.value : null;
      const vamData = vamSettled.status === 'fulfilled' ? vamSettled.value : null;
      const metData = metSettled.status === 'fulfilled' ? metSettled.value : null;

      if (!cmaData && !smkData && !vamData && !metData) {
        res.status(502).json({ error: 'Global cross-museum search unavailable' });
        return;
      }

      res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
      res.status(200).json({
        total:
          (cmaData?.total ?? 0) +
          (smkData?.total ?? 0) +
          (vamData?.total ?? 0) +
          (metData?.total ?? 0),
        skip,
        limit,
        items: interleaveFour(
          cmaData?.items ?? [],
          smkData?.items ?? [],
          vamData?.items ?? [],
          metData?.items ?? []
        ),
      });
      return;
    }

    if (source === 'chinese-aggregate') {
      const subType = rawType.toLowerCase();
      const perSource = Math.max(3, Math.ceil(limit / 3));
      const perSkip = Math.floor(skip / 3);

      let cmaType = 'Painting';
      let cmaQuery = rawQ;
      let princetonQuery = rawQ ? `chinese ${rawQ} scroll` : 'chinese painting scroll ink';
      let metQuery = rawQ ? `China ${rawQ}` : 'China painting scroll';
      let wingLabel = '中国历代书画';

      if (subType === 'song') {
        cmaQuery = rawQ ? `${rawQ} Song` : 'Song';
        princetonQuery = rawQ ? `chinese Song ${rawQ} scroll` : 'chinese Song dynasty scroll painting';
        metQuery = rawQ ? `China Song ${rawQ}` : 'Song dynasty painting';
        wingLabel = '中国历代书画 · 唐宋名迹';
      } else if (subType === 'ming-qing') {
        cmaQuery = rawQ ? `${rawQ} Ming` : 'Ming';
        princetonQuery = rawQ ? `chinese Ming ${rawQ} scroll` : 'chinese Ming Qing hanging scroll ink';
        metQuery = rawQ ? `China Ming ${rawQ}` : 'Ming Qing Chinese painting';
        wingLabel = '中国历代书画 · 元明清画';
      } else if (subType === 'calligraphy') {
        cmaType = 'Calligraphy';
        cmaQuery = rawQ;
        princetonQuery = rawQ ? `chinese calligraphy ${rawQ}` : 'chinese calligraphy scroll ink';
        metQuery = rawQ ? `China calligraphy ${rawQ}` : 'China calligraphy';
        wingLabel = '中国历代书画 · 历代法书';
      }

      const [cmaSettled, princetonSettled, metSettled] = await Promise.allSettled([
        fetchCmaArtworks({
          q: cmaQuery,
          type: cmaType,
          department: 'Chinese Art',
          skip: perSkip,
          limit: perSource,
        }),
        fetchPrincetonChineseArtworks({
          q: princetonQuery,
          subWing: wingLabel,
          skip: perSkip,
          limit: perSource,
        }),
        fetchMetArtworks({
          q: metQuery,
          departmentId: '6',
          skip: perSkip,
          limit: Math.min(7, perSource),
        }),
      ]);

      const cmaData = cmaSettled.status === 'fulfilled' ? cmaSettled.value : null;
      const princetonData = princetonSettled.status === 'fulfilled' ? princetonSettled.value : null;
      const metData = metSettled.status === 'fulfilled' ? metSettled.value : null;

      if (!cmaData && !princetonData && !metData) {
        res.status(502).json({ error: 'Chinese Art aggregate archive unavailable' });
        return;
      }

      const taggedCma = (cmaData?.items ?? []).map((item) => ({
        ...item,
        curatorialWing: wingLabel,
      }));
      const taggedMet = (metData?.items ?? [])
        .filter(
          (item) =>
            !/\b(japan|japanese|edo|meiji|momoyama|heian|kamakura)\b/i.test(
              `${item.artistEn} ${item.titleEn} ${item.curatorialNote}`
            )
        )
        .map((item) => ({
          ...item,
          curatorialWing: wingLabel,
          collectionZh: '纽约大都会 · 中国书画',
        }));

      res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
      res.status(200).json({
        total: (cmaData?.total ?? 0) + (princetonData?.total ?? 0) + (metData?.total ?? 0),
        skip,
        limit,
        items: interleaveThree(taggedCma, princetonData?.items ?? [], taggedMet),
      });
      return;
    }

    if (source === 'european-masters') {
      const rijksLimit = Math.min(8, Math.max(4, Math.floor(limit * 0.4)));
      const cmaLimit = Math.max(1, limit - rijksLimit);
      const rijksSkip = Math.floor(skip * 0.4);
      const cmaSkip = Math.max(0, skip - rijksSkip);

      const [cmaSettled, rijksSettled] = await Promise.allSettled([
        fetchCmaArtworks({
          q: rawQ,
          type: 'Painting',
          department: 'European Painting and Sculpture',
          skip: cmaSkip,
          limit: cmaLimit,
        }),
        fetchRijksArtworks({
          q: rawQ,
          objectType: 'painting',
          skip: rijksSkip,
          limit: rijksLimit,
        }),
      ]);

      const cmaData = cmaSettled.status === 'fulfilled' ? cmaSettled.value : null;
      const rijksData = rijksSettled.status === 'fulfilled' ? rijksSettled.value : null;
      if (!cmaData && !rijksData) {
        res.status(502).json({ error: 'European Masters aggregate archive unavailable' });
        return;
      }

      res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
      res.status(200).json({
        total: (cmaData?.total ?? 0) + (rijksData?.total ?? 0),
        skip,
        limit,
        items: interleaveItems(cmaData?.items ?? [], rijksData?.items ?? []),
      });
      return;
    }

    if (source === 'classic-prints') {
      const vamLimit = Math.floor(limit / 2);
      const cmaLimit = Math.max(1, limit - vamLimit);
      const vamSkip = Math.floor(skip / 2);
      const cmaSkip = Math.max(0, skip - vamSkip);

      const [cmaSettled, vamSettled] = await Promise.allSettled([
        fetchCmaArtworks({
          q: rawQ,
          type: 'Print',
          department: '',
          skip: cmaSkip,
          limit: cmaLimit,
        }),
        fetchVamArtworks({
          q: rawQ,
          objectType: 'print',
          skip: vamSkip,
          limit: vamLimit,
        }),
      ]);

      const cmaData = cmaSettled.status === 'fulfilled' ? cmaSettled.value : null;
      const vamData = vamSettled.status === 'fulfilled' ? vamSettled.value : null;
      if (!cmaData && !vamData) {
        res.status(502).json({ error: 'Classic Prints aggregate archive unavailable' });
        return;
      }

      res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
      res.status(200).json({
        total: (cmaData?.total ?? 0) + (vamData?.total ?? 0),
        skip,
        limit,
        items: interleaveItems(cmaData?.items ?? [], vamData?.items ?? []),
      });
      return;
    }

    if (source === 'met') {
      const payload = await fetchMetArtworks({
        q: rawQ,
        departmentId: rawDeptId,
        skip,
        limit,
      });
      res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
      res.status(200).json(payload);
      return;
    }

    if (source === 'smk') {
      const payload = await fetchSmkArtworks({
        q: rawQ,
        objectName: rawType.toLowerCase(),
        skip,
        limit,
      });
      res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
      res.status(200).json(payload);
      return;
    }

    if (source === 'vam') {
      const payload = await fetchVamArtworks({
        q: rawQ,
        objectType: rawType.toLowerCase(),
        skip,
        limit,
      });
      res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
      res.status(200).json(payload);
      return;
    }

    if (source === 'rijks') {
      const payload = await fetchRijksArtworks({
        q: rawQ,
        objectType: rawType.toLowerCase(),
        skip,
        limit,
      });
      res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
      res.status(200).json(payload);
      return;
    }

    const payload = await fetchCmaArtworks({
      q: rawQ,
      type: rawType,
      department: rawDept,
      skip,
      limit,
    });

    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
    res.status(200).json(payload);
  } catch (error) {
    console.error('Vercel artworks API error:', error);
    res.status(500).json({ error: 'Failed to load museum archive' });
  }
}
