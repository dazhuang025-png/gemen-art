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
  source?: 'featured' | 'cma' | 'met' | 'smk' | 'vam' | 'rijks';
}

export type MuseumGroupId = 'cma' | 'met' | 'smk' | 'vam' | 'rijks';
export type SpecialViewId = 'featured' | 'shortlist';
export type ActiveScopeId = MuseumGroupId | SpecialViewId;

export type CollectionCategoryId =
  | 'all-paintings'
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
  apiSource?: 'cma' | 'met' | 'smk' | 'vam' | 'rijks' | 'european-masters' | 'classic-prints';
  apiType?: 'Painting' | 'Print' | 'Drawing' | 'Watercolour';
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
  featured:
    '歌门艺术中英双语精校「镇馆精选」特藏，逐幅配备中文策展导读、微米级笔触赏析与博物馆英文原始档案对照。',
  shortlist:
    '您从五大世界级美术馆海量公有领域馆藏中亲自甄选的待策展画作清单，支持随时对比检视与导出 JSON。',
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
