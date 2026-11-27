export interface Artwork {
  id: string;
  catalogNo: string;
  titleZh: string;
  titleEn: string;
  isUntranslated?: boolean;
  /** Dedicated bilingual curatorial fields for 镇馆精选 works */
  curatedTitleZh?: string;
  curatorialIntroZh?: string;
  brushworkAnalysisZh?: string;
  archiveNoteEn?: string;
  /** Curatorial wing classification tag (e.g. 欧洲古典大师 / 古典版画库) */
  curatorialWing?: string;
  artistEn: string;
  artistZh: string;
  year: string;
  collection: string;
  collectionZh: string;
  department?: string;
  medium: string;
  dimensionsPx: string;
  width: number;
  height: number;
  losslessSize: string;
  losslessFormat: string;
  printDimensionsCm: string;
  colors: string[];
  thumbnailUrl?: string;
  imageUrl: string;
  fullTiffUrl?: string;
  curatorialNote: string;
  downloadFilename: string;
  source?: 'featured' | 'cma' | 'met' | 'smk' | 'vam' | 'rijks' | 'princeton';
}

export type MuseumGroupId = 'cma' | 'met' | 'smk' | 'vam' | 'rijks';
export type SpecialViewId = 'chinese-art' | 'featured' | 'shortlist' | 'global-search';
export type ActiveScopeId = MuseumGroupId | SpecialViewId;

export type CollectionCategoryId =
  | 'all-paintings'
  | 'global-search'
  | 'cn-all'
  | 'cn-song'
  | 'cn-ming-qing'
  | 'cn-calligraphy'
  | 'cn-curated'
  | 'featured'
  | 'met-european'
  | 'met-asian'
  | 'smk-paintings'
  | 'smk-drawings'
  | 'vam-oils'
  | 'vam-watercolours'
  | 'vam-prints'
  | 'rijks-paintings'
  | 'rijks-prints'
  | 'european'
  | 'modern-european'
  | 'chinese'
  | 'japanese'
  | 'prints'
  | 'shortlist';

export interface CollectionCategory {
  id: CollectionCategoryId;
  museumGroup: ActiveScopeId;
  label: string;
  subtitle: string;
  apiSource?:
    | 'cma'
    | 'met'
    | 'smk'
    | 'vam'
    | 'rijks'
    | 'european-masters'
    | 'classic-prints'
    | 'chinese-aggregate'
    | 'global-search';
  apiType?: 'Painting' | 'Print' | 'Drawing' | 'Watercolour' | 'all' | 'song' | 'ming-qing' | 'calligraphy';
  apiDepartment?: string;
  apiDepartmentId?: string;
  pageSize?: number;
}

export interface MuseumGroup {
  id: MuseumGroupId;
  label: string;
  fullNameZh: string;
  overviewIntro: string;
  baselineTotal: number;
  defaultCategory: CollectionCategoryId;
}

export const GLOBAL_OVERVIEW_INTRO =
  '聚合克利夫兰、纽约大都会、丹麦国立、伦敦 V&A 与阿姆斯特丹国立五大世界级美术馆 CC0 公有领域数字档案，以微米级视角自由检视传世笔触。';

export const MUSEUM_GROUPS: MuseumGroup[] = [
  {
    id: 'cma',
    label: '克利夫兰',
    fullNameZh: '克利夫兰艺术博物馆',
    overviewIntro:
      '克利夫兰艺术博物馆（CMA）CC0 开放数字全库，涵盖欧洲古典、印象派、中国历代书画、日本绘画与万余件古典版画。',
    baselineTotal: 14896,
    defaultCategory: 'all-paintings',
  },
  {
    id: 'met',
    label: '大都会',
    fullNameZh: '纽约大都会艺术博物馆',
    overviewIntro:
      '纽约大都会艺术博物馆（The Met）CC0 公有领域开放馆藏，直连 2,668 幅欧洲古典与印象派油画及 12,128 件亚洲历代书画珍藏。',
    baselineTotal: 14796,
    defaultCategory: 'met-european',
  },
  {
    id: 'smk',
    label: '丹麦国立',
    fullNameZh: '丹麦国家美术馆',
    overviewIntro:
      '丹麦国家美术馆（SMK）CC0 开放档案，收录 4,628 幅欧洲与北欧超清油画及 13,950 幅皇家素描手稿，原档最高近亿像素并自带官方色彩指纹。',
    baselineTotal: 18578,
    defaultCategory: 'smk-paintings',
  },
  {
    id: 'vam',
    label: '伦敦 V&A',
    fullNameZh: '伦敦维多利亚与艾尔伯特博物馆',
    overviewIntro:
      '伦敦维多利亚与艾尔伯特博物馆（V&A）1920 年前公有领域 IIIF 数字馆藏，涵盖历史油画、英国经典水彩以及归入古典版画库的珍稀版画与设计手稿。',
    baselineTotal: 19573,
    defaultCategory: 'vam-oils',
  },
  {
    id: 'rijks',
    label: '阿姆斯特丹国立',
    fullNameZh: '阿姆斯特丹国立博物馆',
    overviewIntro:
      '阿姆斯特丹国立博物馆（Rijksmuseum）CC0 开放档案，以官方 Micrio 超高清引擎呈现 4,929 幅荷兰黄金时代欧洲古典大师油画与古典版画。',
    baselineTotal: 4929,
    defaultCategory: 'rijks-paintings',
  },
];

export const SPECIAL_VIEW_INTROS: Record<SpecialViewId, string> = {
  'chinese-art':
    '歌门艺术「中国历代书画」独立专题：跨馆聚合台北故宫传世精校名迹、克利夫兰艺术博物馆、纽约大都会及普林斯顿大学艺术博物馆公有领域中国书画与法书，涵盖唐宋山水、元明清文人画与历代碑帖手卷。',
  'global-search':
    '跨馆实时检索：同步并发调阅克利夫兰、纽约大都会、丹麦国立与伦敦 V&A 公开馆藏，按大师名录或经典题材一站式聚合呈现。',
  featured:
    '歌门艺术中英双语精校「镇馆精选」特藏，逐幅配备中文策展导读、微米级笔触赏析与博物馆英文原始档案对照。',
  shortlist:
    '您从五大世界级美术馆及中国历代书画专题中亲自甄选的待策展画作清单，支持随时对比检视与导出 JSON。',
};

export const COLLECTION_CATEGORIES: CollectionCategory[] = [
  {
    id: 'all-paintings',
    museumGroup: 'cma',
    label: '全部油画',
    subtitle: GLOBAL_OVERVIEW_INTRO,
    apiSource: 'cma',
    apiType: 'Painting',
  },
  {
    id: 'european',
    museumGroup: 'cma',
    label: '欧洲古典大师',
    subtitle: '聚合克利夫兰欧洲古典油画与阿姆斯特丹国立博物馆荷兰黄金时代油画真迹',
    apiSource: 'european-masters',
    apiType: 'Painting',
    apiDepartment: 'European Painting and Sculpture',
    pageSize: 20,
  },
  {
    id: 'modern-european',
    museumGroup: 'cma',
    label: '印象派与现代',
    subtitle: '克利夫兰艺术博物馆莫奈、梵高、雷诺阿、德加、毕加索等现当代欧洲绘画',
    apiSource: 'cma',
    apiType: 'Painting',
    apiDepartment: 'Modern European Painting and Sculpture',
  },
  {
    id: 'chinese',
    museumGroup: 'cma',
    label: '中国古画',
    subtitle: '克利夫兰艺术博物馆宋元明清历代卷轴、山水与花鸟传世名迹',
    apiSource: 'cma',
    apiType: 'Painting',
    apiDepartment: 'Chinese Art',
  },
  {
    id: 'japanese',
    museumGroup: 'cma',
    label: '日本绘画',
    subtitle: '克利夫兰艺术博物馆屏风、挂轴与江户时代经典绘画藏品',
    apiSource: 'cma',
    apiType: 'Painting',
    apiDepartment: 'Japanese Art',
  },
  {
    id: 'prints',
    museumGroup: 'cma',
    label: '古典版画库',
    subtitle: '聚合克利夫兰古典版画与伦敦 V&A 博物馆珍稀版画、设计手稿开放馆藏',
    apiSource: 'classic-prints',
    apiType: 'Print',
    pageSize: 24,
  },
  {
    id: 'met-european',
    museumGroup: 'met',
    label: '欧洲油画馆',
    subtitle: '纽约大都会艺术博物馆 2,668 幅 CC0 欧洲古典与印象派油画（The Met）',
    apiSource: 'met',
    apiDepartmentId: '11',
    pageSize: 12,
  },
  {
    id: 'met-asian',
    museumGroup: 'met',
    label: '亚洲书画馆',
    subtitle: '纽约大都会艺术博物馆 12,128 件 CC0 亚洲艺术与中国宋元明清书画、日本浮世绘',
    apiSource: 'met',
    apiDepartmentId: '6',
    pageSize: 12,
  },
  {
    id: 'smk-paintings',
    museumGroup: 'smk',
    label: '油画馆藏',
    subtitle: '丹麦国家美术馆（SMK）4,628 幅 CC0 欧洲与北欧油画，自带官方色彩指纹',
    apiSource: 'smk',
    apiType: 'Painting',
    pageSize: 24,
  },
  {
    id: 'smk-drawings',
    museumGroup: 'smk',
    label: '素描手稿馆',
    subtitle: '丹麦国家美术馆（SMK）13,950 幅皇家版画与素描部公有领域纸本珍藏',
    apiSource: 'smk',
    apiType: 'Drawing',
    pageSize: 24,
  },
  {
    id: 'vam-oils',
    museumGroup: 'vam',
    label: '历史油画馆',
    subtitle: '伦敦维多利亚与艾尔伯特博物馆（V&A）2,090 幅 1920 年前公有领域油画与肖像名作',
    apiSource: 'vam',
    apiType: 'Painting',
    pageSize: 24,
  },
  {
    id: 'vam-watercolours',
    museumGroup: 'vam',
    label: '经典水彩馆',
    subtitle: '伦敦 V&A 博物馆 7,039 幅英国及欧洲古典水彩画（透纳、康斯特布尔等）',
    apiSource: 'vam',
    apiType: 'Watercolour',
    pageSize: 24,
  },
  {
    id: 'vam-prints',
    museumGroup: 'vam',
    label: '古典版画库 · 设计手稿',
    subtitle: '伦敦 V&A 博物馆公有领域版画与设计手稿珍藏（自动归入古典版画库体系）',
    apiSource: 'vam',
    apiType: 'Print',
    pageSize: 24,
  },
  {
    id: 'rijks-paintings',
    museumGroup: 'rijks',
    label: '欧洲古典大师 · 荷兰油画',
    subtitle: '阿姆斯特丹国立博物馆（Rijksmuseum）4,929 幅荷兰黄金时代油画真迹（自动归入欧洲古典大师）',
    apiSource: 'rijks',
    apiType: 'Painting',
    pageSize: 12,
  },
  {
    id: 'rijks-prints',
    museumGroup: 'rijks',
    label: '古典版画库',
    subtitle: '阿姆斯特丹国立博物馆（Rijksmuseum）公有领域铜版画与蚀刻版画档案',
    apiSource: 'rijks',
    apiType: 'Print',
    pageSize: 12,
  },
  {
    id: 'cn-all',
    museumGroup: 'chinese-art',
    label: '历代全览',
    subtitle:
      '跨馆聚合中国历代传世名迹、克利夫兰、大都会与普林斯顿大学艺术博物馆公有领域书画真迹',
    apiSource: 'chinese-aggregate',
    apiType: 'all',
    pageSize: 21,
  },
  {
    id: 'cn-song',
    museumGroup: 'chinese-art',
    label: '唐宋名迹',
    subtitle:
      '聚焦唐代鞍马人物、北宋巨碑山水与南宋边角诗意，跨馆呈现范宽、郭熙、米友仁与宋人院体佳作',
    apiSource: 'chinese-aggregate',
    apiType: 'song',
    pageSize: 21,
  },
  {
    id: 'cn-ming-qing',
    museumGroup: 'chinese-art',
    label: '元明清画',
    subtitle:
      '元代文人笔墨、明代吴门四家（沈周、文徵明、唐寅、仇英）至清初四僧（八大山人、石涛）馆藏精选',
    apiSource: 'chinese-aggregate',
    apiType: 'ming-qing',
    pageSize: 21,
  },
  {
    id: 'cn-calligraphy',
    museumGroup: 'chinese-art',
    label: '历代法书',
    subtitle:
      '聚合普林斯顿大学艺术博物馆、大都会与克利夫兰中国历代行草手卷、题跋立轴与文人尺牍墨迹',
    apiSource: 'chinese-aggregate',
    apiType: 'calligraphy',
    pageSize: 21,
  },
  {
    id: 'cn-curated',
    museumGroup: 'chinese-art',
    label: '传世精校 (7)',
    subtitle:
      '歌门艺术双语精校中国历代书画传世名作特展，逐幅配备朝代考证、策展导读与微米笔墨赏析',
  },
  {
    id: 'global-search',
    museumGroup: 'global-search',
    label: '全馆跨馆检索',
    subtitle: SPECIAL_VIEW_INTROS['global-search'],
    apiSource: 'global-search',
    pageSize: 24,
  },
  {
    id: 'featured',
    museumGroup: 'featured',
    label: '镇馆精选',
    subtitle: SPECIAL_VIEW_INTROS.featured,
  },
  {
    id: 'shortlist',
    museumGroup: 'shortlist',
    label: '我的策展选单',
    subtitle: SPECIAL_VIEW_INTROS.shortlist,
  },
];

export const FEATURED_ARTWORKS: Artwork[] = [
  {
    id: 'girl-with-a-pearl-earring',
    catalogNo: 'GM-001',
    titleZh: '戴珍珠耳环的少女',
    curatedTitleZh: '戴珍珠耳环的少女',
    titleEn: 'Girl with a Pearl Earring',
    artistEn: 'Johannes Vermeer',
    artistZh: '约翰内斯·维米尔',
    year: 'c. 1665',
    collection: 'Mauritshuis, The Hague',
    collectionZh: '海牙莫瑞泰斯皇家美术馆',
    curatorialWing: '欧洲古典大师',
    medium: '布面油画 · Oil on canvas',
    dimensionsPx: '3883 × 4536 px',
    width: 3883,
    height: 4536,
    losslessSize: '106 MB',
    losslessFormat: '16-bit Uncompressed TIFF',
    printDimensionsCm: '32.9 × 38.4 cm (300 DPI)',
    colors: ['#121316', '#2B4C7E', '#D9A441', '#E6D5B8', '#6E5239'],
    thumbnailUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/1665_Girl_with_a_Pearl_Earring.jpg/1280px-1665_Girl_with_a_Pearl_Earring.jpg',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/1665_Girl_with_a_Pearl_Earring.jpg/1280px-1665_Girl_with_a_Pearl_Earring.jpg',
    curatorialIntroZh:
      '荷兰黄金时代“表情肖像画”（Tronie）的巅峰之作。维米尔以克制的深暗背景衬托转瞬即逝的回眸，令观者在四百年后仍能感受到画中少女欲言又止的呼吸感。',
    brushworkAnalysisZh:
      '放大至微米级视角，可清晰辨识维米尔并未刻画珍珠轮廓，仅以两笔极简铅白高光与下方衣领的微弱反光便构筑出温润球体感；青金石研磨的群青头巾上保留着细腻的自然开片肌理。',
    archiveNoteEn:
      'Johannes Vermeer’s most celebrated tronie depicts an imaginary figure in exotic dress and a luminous teardrop earring. Through subtle transitions of lead-tin yellow, natural ultramarine, and translucent glazes, Vermeer achieves an uncanny optical immediacy.',
    curatorialNote:
      '荷兰黄金时代“表情肖像画”（Tronie）的巅峰之作。放大至微米级视角，可清晰辨识维米尔仅以两笔极简铅白高光便勾勒出珍珠温润光泽的惊人技法，以及群青头巾表面细密的岁月开片肌理。',
    downloadFilename: 'gemen-art-vermeer-girl-with-a-pearl-earring-2k.jpg',
    source: 'featured',
  },
  {
    id: 'the-starry-night',
    catalogNo: 'GM-002',
    titleZh: '星月夜',
    curatedTitleZh: '星月夜',
    titleEn: 'The Starry Night',
    artistEn: 'Vincent van Gogh',
    artistZh: '文森特·梵高',
    year: '1889',
    collection: 'Museum of Modern Art (MoMA)',
    collectionZh: '纽约现代艺术博物馆',
    curatorialWing: '印象派与现代',
    medium: '布面油画 · Oil on canvas',
    dimensionsPx: '6000 × 4751 px',
    width: 6000,
    height: 4751,
    losslessSize: '164 MB',
    losslessFormat: '16-bit Uncompressed TIFF',
    printDimensionsCm: '50.8 × 40.2 cm (300 DPI)',
    colors: ['#1B2B4B', '#3B6291', '#E8C547', '#7FA6C9', '#141A26'],
    thumbnailUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg/1280px-Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ea/Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg/1280px-Van_Gogh_-_Starry_Night_-_Google_Art_Project.jpg',
    curatorialIntroZh:
      '梵高在普罗旺斯圣雷米疗养院期间透过东向铁窗创作的不朽杰作。它将肉眼所见的黎明前金星与内心翻涌的宇宙韵律融为一体，重塑了现代艺术对夜空的视觉想象。',
    brushworkAnalysisZh:
      '在无极缩放下，厚涂法（Impasto）堆叠出的钴蓝、群青与铬黄颜料脊线如微型浮雕般清晰可见，星晕边缘的短促排笔完整封存了画笔高速旋转时的动能轨迹与干湿交叠。',
    archiveNoteEn:
      'Painted in June 1889 from the east-facing window of his room at the Saint-Paul-de-Mausole asylum, Van Gogh combined observation of the pre-dawn sky with an idealized village and surging cypress trees.',
    curatorialNote:
      '梵高在圣雷米疗养院期间透过东向铁窗创作的不朽杰作。在无极缩放下，厚涂法（Impasto）堆叠出的钴蓝、群青与铬黄颜料脊线如浮雕般清晰可见，完整保留了画笔高速旋转时的动能轨迹。',
    downloadFilename: 'gemen-art-van-gogh-the-starry-night-2k.jpg',
    source: 'featured',
  },
  {
    id: 'the-great-wave-off-kanagawa',
    catalogNo: 'GM-003',
    titleZh: '神奈川冲浪里',
    curatedTitleZh: '神奈川冲浪里',
    titleEn: 'The Great Wave off Kanagawa',
    artistEn: 'Katsushika Hokusai',
    artistZh: '葛饰北斋',
    year: 'c. 1831',
    collection: 'The Metropolitan Museum of Art',
    collectionZh: '大都会艺术博物馆',
    curatorialWing: '古典版画库',
    medium: '木版浮世绘 · Polychrome woodblock print',
    dimensionsPx: '5420 × 3678 px',
    width: 5420,
    height: 3678,
    losslessSize: '118 MB',
    losslessFormat: '16-bit Uncompressed TIFF',
    printDimensionsCm: '45.9 × 31.1 cm (300 DPI)',
    colors: ['#1F3A52', '#E8DFCA', '#5B849E', '#C4B395', '#2E2A25'],
    thumbnailUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Tsunami_by_hokusai_19th_century.jpg/1280px-Tsunami_by_hokusai_19th_century.jpg',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Tsunami_by_hokusai_19th_century.jpg/1280px-Tsunami_by_hokusai_19th_century.jpg',
    curatorialIntroZh:
      '《富岳三十六景》最具世界影响力的版画杰作。七十余岁的葛饰北斋借低视平线与几何化巨浪，将远方静默的富士山压入惊涛骇浪的视觉框架之中。',
    brushworkAnalysisZh:
      '近距检视可见当年经由长崎传入日本的普鲁士蓝（Berliner Blau）在桑皮和纸纤维中的自然晕染，以及雕版匠人在浪花爪尖与押送船舱间套印的毫厘套色精度。',
    archiveNoteEn:
      'Published around 1831 as the opening print of Thirty-Six Views of Mount Fuji, Hokusai’s woodblock print pioneered the dramatic use of imported Prussian blue pigment alongside traditional Japanese bokashi gradation.',
    curatorialNote:
      '《富岳三十六景》最具世界影响力的版画杰作。近距检视可见当年自欧洲传入的普鲁士蓝（Berliner Blau）在和纸纤维中的自然晕染，以及雕版匠人在翻涌浪尖与押送船舱间刻画的精微线条。',
    downloadFilename: 'gemen-art-hokusai-great-wave-off-kanagawa-2k.jpg',
    source: 'featured',
  },
  {
    id: 'the-night-watch',
    catalogNo: 'GM-004',
    titleZh: '夜巡',
    curatedTitleZh: '夜巡',
    titleEn: 'The Night Watch',
    artistEn: 'Rembrandt van Rijn',
    artistZh: '伦勃朗',
    year: '1642',
    collection: 'Rijksmuseum, Amsterdam',
    collectionZh: '阿姆斯特丹国立博物馆',
    curatorialWing: '欧洲古典大师',
    medium: '布面油画 · Oil on canvas',
    dimensionsPx: '7087 × 5917 px',
    width: 7087,
    height: 5917,
    losslessSize: '242 MB',
    losslessFormat: '16-bit Uncompressed TIFF',
    printDimensionsCm: '60.0 × 50.1 cm (300 DPI)',
    colors: ['#16120E', '#3D2B1F', '#C89D54', '#8C3B2B', '#D9C7A3'],
    thumbnailUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/The_Night_Watch_-_HD.jpg/1280px-The_Night_Watch_-_HD.jpg',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/The_Night_Watch_-_HD.jpg/1280px-The_Night_Watch_-_HD.jpg',
    curatorialIntroZh:
      '巴洛克明暗对照法（Chiaroscuro）的宏大典范。伦勃朗彻底打破了传统荷兰民兵群像呆板排坐的陈规，用戏剧性的斜向光束将整支队伍推向行进中的瞬间。',
    brushworkAnalysisZh:
      '深入画布微观层面，可见伦勃朗在副官刺绣金衫、红衣火枪手与画面中央发光女孩身上运用的厚重铅白提亮与多层透明罩染，令织物金线在深暗影中自然浮动生辉。',
    archiveNoteEn:
      'Completed in 1642 for the Kloveniersdoelen militia hall in Amsterdam, Rembrandt transformed the conventional Dutch group portrait into a kinetic theatrical composition driven by light, shadow, and gesture.',
    curatorialNote:
      '巴洛克明暗对照法（Chiaroscuro）的宏大典范。深入画布微观层面，可见伦勃朗在副官刺绣金衫与红衣火枪手身上运用的多层次半透明罩染与粗糙笔触，令光影仿佛从深邃暗影内部自然涌现。',
    downloadFilename: 'gemen-art-rembrandt-the-night-watch-2k.jpg',
    source: 'featured',
  },
  {
    id: 'water-lilies',
    catalogNo: 'GM-005',
    titleZh: '睡莲',
    curatedTitleZh: '睡莲',
    titleEn: 'Water Lilies',
    artistEn: 'Claude Monet',
    artistZh: '克劳德·莫奈',
    year: '1906',
    collection: 'Art Institute of Chicago',
    collectionZh: '芝加哥艺术博物馆',
    curatorialWing: '印象派与现代',
    medium: '布面油画 · Oil on canvas',
    dimensionsPx: '4800 × 4560 px',
    width: 4800,
    height: 4560,
    losslessSize: '131 MB',
    losslessFormat: '16-bit Uncompressed TIFF',
    printDimensionsCm: '40.6 × 38.6 cm (300 DPI)',
    colors: ['#2D423F', '#5A7670', '#9AB0A6', '#C9A8A1', '#3D4F63'],
    thumbnailUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/Claude_Monet_-_Water_Lilies_-_1906%2C_Ryerson.jpg/1280px-Claude_Monet_-_Water_Lilies_-_1906%2C_Ryerson.jpg',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/a/aa/Claude_Monet_-_Water_Lilies_-_1906%2C_Ryerson.jpg/1280px-Claude_Monet_-_Water_Lilies_-_1906%2C_Ryerson.jpg',
    curatorialIntroZh:
      '莫奈晚年于吉维尼水园前彻底消除地平线的沉浸式光色实验。天空、垂柳与水面被折叠进同一平面，开启了二十世纪抽象表现主义的视觉先声。',
    brushworkAnalysisZh:
      '放大细察可见水面中纵向垂柳倒影与横向浮叶的短促笔触交错，冷翠、灰蓝与淡粉颜料未经调色盘充分混合便在亚麻画布上直接并置，保留了湿画法叠加的呼吸质感。',
    archiveNoteEn:
      'In this 1906 canvas from Giverny, Monet eliminated the shoreline and horizon entirely, suspending clusters of lily pads across a luminous mirror of reflected clouds and willow branches.',
    curatorialNote:
      '莫奈晚年于吉维尼花园池塘前消除地平线的沉浸式光色实验。放大细察可见水面倒影中垂直与横向交错的短促笔触，冷翠、灰蓝与淡粉颜料未经调和便在画布上并置，营造出流动的空气感。',
    downloadFilename: 'gemen-art-monet-water-lilies-1906-2k.jpg',
    source: 'featured',
  },
];

export const CHINESE_CURATED_ARTWORKS: Artwork[] = [
  {
    id: 'cn-fan-kuan-travelers',
    catalogNo: 'CN-001',
    titleZh: '溪山行旅图',
    curatedTitleZh: '溪山行旅图',
    titleEn: 'Travelers Among Mountains and Streams',
    artistEn: 'Fan Kuan',
    artistZh: '范宽（北宋）',
    year: '北宋 · c. 1000',
    collection: 'National Palace Museum, Taipei',
    collectionZh: '台北故宫博物院 · 传世精校',
    curatorialWing: '中国历代书画 · 宋画巅峰',
    medium: '绢本淡设色立轴 · Ink and slight color on silk',
    dimensionsPx: '2809 × 5633 px',
    width: 2809,
    height: 5633,
    losslessSize: '96 MB',
    losslessFormat: 'Archival Public Domain Master',
    printDimensionsCm: '23.8 × 47.7 cm (300 DPI)',
    colors: ['#26231D', '#4A4336', '#7A6F5A', '#A89B81', '#C8BDA4'],
    thumbnailUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Fan_Kuan_-_Travelers_Among_Mountains_and_Streams_-_Google_Art_Project.jpg/960px-Fan_Kuan_-_Travelers_Among_Mountains_and_Streams_-_Google_Art_Project.jpg',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c2/Fan_Kuan_-_Travelers_Among_Mountains_and_Streams_-_Google_Art_Project.jpg/1920px-Fan_Kuan_-_Travelers_Among_Mountains_and_Streams_-_Google_Art_Project.jpg',
    fullTiffUrl:
      'https://upload.wikimedia.org/wikipedia/commons/c/c2/Fan_Kuan_-_Travelers_Among_Mountains_and_Streams_-_Google_Art_Project.jpg',
    curatorialIntroZh:
      '北宋巨碑式山水画的千古丰碑。范宽以占满全幅三分之二的巍峨主峰压顶而来，右下角深谷林荫间却隐约穿行着驮物驴队与行旅之人，将宇宙的永恒雄浑与尘世的渺小宁静凝于一轴。',
    brushworkAnalysisZh:
      '放大至微米级视角，可清晰辨识范宽独创的“雨点皴”（芝麻皴）——数以万计细密劲健的短促中锋点斫层层积墨，赋予花岗岩山体沉甸甸的石质重量；在右下树丛行旅旁的枝叶间隙中，更隐藏着画家极其隐秘的“范宽”二字款识。',
    archiveNoteEn:
      'Fan Kuan’s monumental hanging scroll exemplifies Northern Song landscape painting. Built up with dense "raindrop" texture strokes (yudiancun), the towering central massif dwarfs a tiny mule caravan winding through the foreground gorge, where the artist concealed his signature among the foliage.',
    curatorialNote:
      '北宋巨碑式山水画的千古丰碑，以细密劲健的雨点皴层层积墨，右下树丛间隐现“范宽”二字藏款。',
    downloadFilename: 'gemen-art-fan-kuan-travelers-among-mountains-2k.jpg',
    source: 'featured',
  },
  {
    id: 'cn-guo-xi-early-spring',
    catalogNo: 'CN-002',
    titleZh: '早春图',
    curatedTitleZh: '早春图',
    titleEn: 'Early Spring',
    artistEn: 'Guo Xi',
    artistZh: '郭熙（北宋）',
    year: '北宋 · 1072',
    collection: 'National Palace Museum, Taipei',
    collectionZh: '台北故宫博物院 · 传世精校',
    curatorialWing: '中国历代书画 · 北宋山水',
    medium: '绢本淡设色立轴 · Ink and slight color on silk',
    dimensionsPx: '1952 × 2839 px',
    width: 1952,
    height: 2839,
    losslessSize: '64 MB',
    losslessFormat: 'Archival Public Domain Master',
    printDimensionsCm: '16.5 × 24.0 cm (300 DPI)',
    colors: ['#2C2820', '#5A5243', '#8C8069', '#B9AE96', '#D4CBB5'],
    thumbnailUrl:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/8/86/Guo_Xi_-_Early_Spring_%28large%29.jpg/960px-Guo_Xi_-_Early_Spring_%28large%29.jpg',
    imageUrl:
      'https://upload.wikimedia.org/wikipedia/commons/8/86/Guo_Xi_-_Early_Spring_%28large%29.jpg',
    fullTiffUrl:
      'https://upload.wikimedia.org/wikipedia/commons/8/86/Guo_Xi_-_Early_Spring_%28large%29.jpg',
    curatorialIntroZh:
      '北宋宫廷画院巨擘郭熙于熙宁五年（1072）绘制的传世神品，亦是其山水画论《林泉高致》“高远、深远、平远”三远法最完美的视觉实践。冬雪初融、烟岚浮动，万物在早春寒意中蠢蠢欲动。',
    brushworkAnalysisZh:
      '近距检视可见郭熙标志性的“卷云皴”与“蟹爪枝”：山岩如翻涌欲飞的云团般在虚实浓淡的水墨渲染中流转，古松枯枝屈曲如蟹爪直指苍穹，湿笔淡墨与干笔焦墨交融出呼吸般的空气透视。',
    archiveNoteEn:
      'Signed and dated 1072, Guo Xi’s Early Spring embodies his treatise on landscape aesthetics. Swirling "cloud-head" texture strokes and gnarled "crab-claw" pine branches animate the thawing mountains with living cosmic energy.',
    curatorialNote:
      '北宋熙宁五年郭熙代表作，以卷云皴、蟹爪枝与三远法勾勒早春烟岚浮动之气象。',
    downloadFilename: 'gemen-art-guo-xi-early-spring-1072-2k.jpg',
    source: 'featured',
  },
  {
    id: 'cn-mi-youren-cloudy-mountains',
    catalogNo: 'CMA 1933.220',
    titleZh: '云山图卷',
    curatedTitleZh: '云山图卷',
    titleEn: 'Cloudy Mountains',
    artistEn: 'Mi Youren',
    artistZh: '米友仁（南宋）',
    year: '南宋 · 1130',
    collection: 'The Cleveland Museum of Art',
    collectionZh: '克利夫兰艺术博物馆 · CC0 馆藏',
    curatorialWing: '中国历代书画 · 米家云山长卷',
    medium: '绢本设色手卷 · Ink, white lead, and slight color on silk',
    dimensionsPx: '17333 × 3085 px',
    width: 17333,
    height: 3085,
    losslessSize: '158 MB',
    losslessFormat: '16-bit Archival Master (CC0)',
    printDimensionsCm: '146.8 × 26.1 cm (300 DPI)',
    colors: ['#1E1B18', '#4A4338', '#7C705C', '#AEA28B', '#CFC5B0'],
    thumbnailUrl: 'https://openaccess-cdn.clevelandart.org/1933.220/1933.220_web.jpg',
    imageUrl: 'https://openaccess-cdn.clevelandart.org/1933.220/1933.220_print.jpg',
    fullTiffUrl: 'https://openaccess-cdn.clevelandart.org/1933.220/1933.220_full.tif',
    curatorialIntroZh:
      '米芾之子米友仁存世最早的纪年长卷真迹（建炎四年，1130）。此卷彻底摆脱了严谨刻画山石轮廓的院体传统，以江南雨后烟云变灭的湿润意象，确立了影响后世八百年的文人水墨“米家云山”范式。',
    brushworkAnalysisZh:
      '原档分辨率高达 17,333 × 3,085 像素。建议放大后自右向左平推赏阅：横卧饱墨的“米点皴”与铅白淡染的流动云气在千年古绢丝缕间交融，墨韵沉静而淋漓，卷尾尚存画家自题与历代名家跋文。',
    archiveNoteEn:
      'Dated 1130, Mi Youren’s Cloudy Mountains is the earliest surviving dated handscroll in the "Mi family" ink-play tradition. Abandoning linear outlines, Mi layered horizontal ink dots and washes to evoke mist-shrouded Jiangnan hills.',
    curatorialNote:
      '南宋建炎四年米友仁传世长卷真迹，17333 px 超清原档完整呈现“米点皴”与江南烟云墨韵。',
    downloadFilename: 'gemen-art-mi-youren-cloudy-mountains-1130-2k.jpg',
    source: 'cma',
  },
  {
    id: 'cn-han-gan-night-shining-white',
    catalogNo: 'MET 1977.78',
    titleZh: '照夜白图卷',
    curatedTitleZh: '照夜白图卷',
    titleEn: 'Night-Shining White',
    artistEn: 'Han Gan',
    artistZh: '韩干（唐代）',
    year: '唐代 · c. 750',
    collection: 'The Metropolitan Museum of Art',
    collectionZh: '纽约大都会艺术博物馆 · CC0 馆藏',
    curatorialWing: '中国历代书画 · 盛唐鞍马绝品',
    medium: '纸本水墨手卷 · Handscroll; ink on paper',
    dimensionsPx: 'Open Access UHD Master',
    width: 4000,
    height: 1920,
    losslessSize: 'Archival Master',
    losslessFormat: 'Met Open Access Original (CC0)',
    printDimensionsCm: '30.8 × 34.0 cm (画心)',
    colors: ['#241D17', '#6E553D', '#9F3C2F', '#B8A081', '#D6C5A7'],
    thumbnailUrl: 'https://images.metmuseum.org/CRDImages/as/web-large/DP153705.jpg',
    imageUrl: 'https://images.metmuseum.org/CRDImages/as/original/DP153705.jpg',
    fullTiffUrl: 'https://images.metmuseum.org/CRDImages/as/original/DP153705.jpg',
    curatorialIntroZh:
      '盛唐宫廷画马第一人韩干传世孤本，描绘唐玄宗最钟爱的西域神骏“照夜白”。画中骏马被系于木桩，却昂首嘶鸣、四蹄腾跃、鬃毛飞扬，将盛唐气象中桀骜不驯的生命张力凝缩在咫尺素纸之上。',
    brushworkAnalysisZh:
      '微米级放大下，可见盛唐铁线描般劲挺圆融的勾勒与极具雕塑感的淡淡晕染；画幅四周密布南唐后主李煜“韩干画照夜白”六字题签、宋米芾、明项元汴至清乾隆帝的朱红鉴藏印记，堪称一部活生生的中国书画流传史。',
    archiveNoteEn:
      'Attributed to the Tang court master Han Gan, Night-Shining White portrays Emperor Xuanzong’s favorite steed tethered to a post, eyes blazing and nostrils flaring. Seals and colophons by Southern Tang ruler Li Yu, Mi Fu, and Emperor Qianlong trace over a millennium of provenance.',
    curatorialNote:
      '盛唐韩干传世画马孤本，画心四周留存南唐李煜题签与历代帝王藏家朱红鉴藏印记。',
    downloadFilename: 'gemen-art-han-gan-night-shining-white-2k.jpg',
    source: 'met',
  },
  {
    id: 'cn-guo-xi-old-trees',
    catalogNo: 'MET 1981.276',
    titleZh: '树色平远图卷',
    curatedTitleZh: '树色平远图卷',
    titleEn: 'Old Trees, Level Distance',
    artistEn: 'Guo Xi',
    artistZh: '郭熙（北宋）',
    year: '北宋 · c. 1080',
    collection: 'The Metropolitan Museum of Art',
    collectionZh: '纽约大都会艺术博物馆 · CC0 馆藏',
    curatorialWing: '中国历代书画 · 北宋平远手卷',
    medium: '绢本水墨手卷 · Handscroll; ink and color on silk',
    dimensionsPx: 'Open Access UHD Master',
    width: 4000,
    height: 1800,
    losslessSize: 'Archival Master',
    losslessFormat: 'Met Open Access Original (CC0)',
    printDimensionsCm: '35.6 × 104.4 cm (画心)',
    colors: ['#26211B', '#544B3C', '#897B62', '#B5A588', '#D1C4A8'],
    thumbnailUrl: 'https://images.metmuseum.org/CRDImages/as/web-large/DP167812_CRD.jpg',
    imageUrl: 'https://images.metmuseum.org/CRDImages/as/original/DP167812_CRD.jpg',
    fullTiffUrl: 'https://images.metmuseum.org/CRDImages/as/original/DP167812_CRD.jpg',
    curatorialIntroZh:
      '郭熙晚年由宏伟巨碑转向疏朗空灵的抒情杰作。秋水寒林之间，两株盘根错节的古树挺立在低矮沙坡之上，江岸茅亭中隐士正待携琴访友，远处平沙落雁与微茫远山令观者心境豁然开朗。',
    brushworkAnalysisZh:
      '放大细察可见古树苍劲盘曲的墨笔皴擦与细若游丝的蟹爪末梢，水天交界处仅以极淡的几道水墨横抹便渲染出秋江浩渺的寒凉之气，与《早春图》形成壮丽与清旷的绝佳对照。',
    archiveNoteEn:
      'Painted late in Guo Xi’s career, Old Trees, Level Distance shifts from dramatic vertical peaks to an intimate horizontal vista of autumn water, gnarled foreground pines, and receding mist-veiled hills.',
    curatorialNote:
      '郭熙晚年平远山水传世手卷，苍劲古木与浩渺秋江水墨交融，意境清旷空灵。',
    downloadFilename: 'gemen-art-guo-xi-old-trees-level-distance-2k.jpg',
    source: 'met',
  },
  {
    id: 'cn-shen-zhou-tiger-hill',
    catalogNo: 'CMA 1964.371.9',
    titleZh: '虎丘十二景 · 千顷云',
    curatedTitleZh: '虎丘十二景 · 千顷云',
    titleEn: 'The Thousand Acres of Clouds, from Twelve Views of Tiger Hill',
    artistEn: 'Shen Zhou',
    artistZh: '沈周（明代）',
    year: '明代 · 1490 年后',
    collection: 'The Cleveland Museum of Art',
    collectionZh: '克利夫兰艺术博物馆 · CC0 馆藏',
    curatorialWing: '中国历代书画 · 吴门画派',
    medium: '纸本设色册页 · Album leaf; ink and color on paper',
    dimensionsPx: '4833 × 3570 px',
    width: 4833,
    height: 3570,
    losslessSize: '52 MB',
    losslessFormat: '16-bit Archival Master (CC0)',
    printDimensionsCm: '40.9 × 30.2 cm (300 DPI)',
    colors: ['#2B2620', '#5E5345', '#8E7F6B', '#B8AA93', '#D9CEBA'],
    thumbnailUrl: 'https://openaccess-cdn.clevelandart.org/1964.371.9/1964.371.9_web.jpg',
    imageUrl: 'https://openaccess-cdn.clevelandart.org/1964.371.9/1964.371.9_print.jpg',
    fullTiffUrl: 'https://openaccess-cdn.clevelandart.org/1964.371.9/1964.371.9_full.tif',
    curatorialIntroZh:
      '明代“吴门四家”之首沈周晚年描绘苏州虎丘名胜的经典册页。高士倚栏独立于危亭之中，远眺空蒙云海与连绵丘壑，全画以简驭繁，洋溢着江南文人冲淡平和的林泉诗意。',
    brushworkAnalysisZh:
      '放大可细品沈周晚年特有的苍润粗笔：披麻皴圆厚沉着，淡赭与花青点染其间，松针苔点率意而极富金石书法韵味，画面左上自题行书七言诗与朱文方印浑然一体。',
    archiveNoteEn:
      'By Shen Zhou, patriarch of the Ming-dynasty Wu School of Suzhou, this album leaf depicts a scholar gazing from a hilltop pavilion across drifting clouds at Tiger Hill, uniting bold brushwork, pale washes, and poetic calligraphy.',
    curatorialNote:
      '明代吴门画派开山鼻祖沈周晚年精品册页，笔墨苍润浑厚，诗书画印浑然一体。',
    downloadFilename: 'gemen-art-shen-zhou-tiger-hill-clouds-2k.jpg',
    source: 'cma',
  },
  {
    id: 'cn-zhuda-quince',
    catalogNo: 'PUAM 2008-345',
    titleZh: '木瓜图轴',
    curatedTitleZh: '木瓜图轴',
    titleEn: 'Quince (Mugua)',
    artistEn: 'Zhu Da (Bada Shanren)',
    artistZh: '八大山人 · 朱耷（清初）',
    year: '清代 · 1690',
    collection: 'Princeton University Art Museum',
    collectionZh: '普林斯顿大学艺术博物馆 · IIIF 馆藏',
    curatorialWing: '中国历代书画 · 清初四僧',
    medium: '纸本设色立轴 · Album leaf mounted as hanging scroll; ink and colors on paper',
    dimensionsPx: 'Princeton IIIF UHD Master',
    width: 2400,
    height: 3200,
    losslessSize: 'IIIF Master',
    losslessFormat: 'Princeton Archival IIIF Full',
    printDimensionsCm: '20.0 × 14.6 cm (画心)',
    colors: ['#1E1C1A', '#5C4E3C', '#9E8558', '#C6B89D', '#DFD5C3'],
    thumbnailUrl:
      'https://media.artmuseum.princeton.edu/iiif/3/collection/STU00243/full/!900,900/0/default.jpg',
    imageUrl:
      'https://media.artmuseum.princeton.edu/iiif/3/collection/STU00243/full/!2400,2400/0/default.jpg',
    fullTiffUrl:
      'https://media.artmuseum.princeton.edu/iiif/3/collection/STU00243/full/max/0/default.jpg',
    curatorialIntroZh:
      '明宗室遗民画家八大山人（朱耷）康熙二十九年（1690）写意极简名品。全幅大面积留白，仅以寥寥数笔孤悬一枚木瓜与几片残叶，却以冷峻孤傲的构图张力道尽身世苍凉与禅意空寂。',
    brushworkAnalysisZh:
      '微米缩放可见八大中锋篆籀笔意：果体圆浑饱满而墨色枯润相生，题款“八大山人”四字联缀似“哭之”“笑之”，下方钤印朱砂颗粒与生宣纤维的渗透质感纤毫毕现。',
    archiveNoteEn:
      'Painted in 1690 by Ming loyalist monk-painter Zhu Da (Bada Shanren), Quince distills expressive ink painting to stark economy—suspending a single fruit in luminous void alongside his famously cryptic signature.',
    curatorialNote:
      '清初四僧八大山人极简写意名作，大面积留白配以篆籀中锋笔意，尽显冷逸孤高气象。',
    downloadFilename: 'gemen-art-bada-shanren-quince-1690-2k.jpg',
    source: 'princeton',
  },
];
