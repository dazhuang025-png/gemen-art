export interface Artwork {
  id: string;
  catalogNo: string;
  titleZh: string;
  titleEn: string;
  isUntranslated?: boolean;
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
  source?: 'featured' | 'cma' | 'met';
}

export type CollectionCategoryId =
  | 'all-paintings'
  | 'featured'
  | 'met-european'
  | 'met-asian'
  | 'european'
  | 'modern-european'
  | 'chinese'
  | 'japanese'
  | 'prints'
  | 'shortlist';

export interface CollectionCategory {
  id: CollectionCategoryId;
  label: string;
  subtitle: string;
  apiSource?: 'cma' | 'met';
  apiType?: 'Painting' | 'Print' | 'Drawing';
  apiDepartment?: string;
  apiDepartmentId?: string;
  pageSize?: number;
}

export const COLLECTION_CATEGORIES: CollectionCategory[] = [
  {
    id: 'all-paintings',
    label: '全部油画馆藏',
    subtitle: '含首批镇馆精选与克利夫兰艺术博物馆 3,964 幅 CC0 油画全库',
    apiSource: 'cma',
    apiType: 'Painting',
  },
  {
    id: 'met-european',
    label: '大都会 · 欧洲油画',
    subtitle: '纽约大都会艺术博物馆 2,668 幅 CC0 欧洲古典与印象派油画（The Met）',
    apiSource: 'met',
    apiDepartmentId: '11',
    pageSize: 12,
  },
  {
    id: 'met-asian',
    label: '大都会 · 亚洲书画',
    subtitle: '纽约大都会艺术博物馆 12,128 件 CC0 亚洲艺术与中国宋元明清书画、日本浮世绘',
    apiSource: 'met',
    apiDepartmentId: '6',
    pageSize: 12,
  },
  {
    id: 'featured',
    label: '首批策展精选',
    subtitle: '中英双语精校的 5 幅世界级传世杰作',
  },
  {
    id: 'european',
    label: '欧洲古典大师',
    subtitle: '克利夫兰艺术博物馆文艺复兴、巴洛克与洛可可油画真迹',
    apiSource: 'cma',
    apiType: 'Painting',
    apiDepartment: 'European Painting and Sculpture',
  },
  {
    id: 'modern-european',
    label: '印象派与现代',
    subtitle: '莫奈、梵高、雷诺阿、德加、毕加索等现当代欧洲绘画',
    apiSource: 'cma',
    apiType: 'Painting',
    apiDepartment: 'Modern European Painting and Sculpture',
  },
  {
    id: 'chinese',
    label: '中国古画',
    subtitle: '宋元明清历代卷轴、山水与花鸟传世名迹',
    apiSource: 'cma',
    apiType: 'Painting',
    apiDepartment: 'Chinese Art',
  },
  {
    id: 'japanese',
    label: '日本绘画',
    subtitle: '屏风、挂轴与江户时代经典绘画藏品',
    apiSource: 'cma',
    apiType: 'Painting',
    apiDepartment: 'Japanese Art',
  },
  {
    id: 'prints',
    label: '古典版画库',
    subtitle: '超过 10,000 幅公有领域铜版画、木刻与浮世绘版画',
    apiSource: 'cma',
    apiType: 'Print',
  },
  {
    id: 'shortlist',
    label: '我的策展选单',
    subtitle: '您从海量馆藏中亲自甄选的待策展画作清单',
  },
];

export const FEATURED_ARTWORKS: Artwork[] = [
  {
    id: 'girl-with-a-pearl-earring',
    catalogNo: 'GM-001',
    titleZh: '戴珍珠耳环的少女',
    titleEn: 'Girl with a Pearl Earring',
    artistEn: 'Johannes Vermeer',
    artistZh: '约翰内斯·维米尔',
    year: 'c. 1665',
    collection: 'Mauritshuis, The Hague',
    collectionZh: '海牙莫瑞泰斯皇家美术馆',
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
    curatorialNote:
      '荷兰黄金时代“表情肖像画”（Tronie）的巅峰之作。放大至微米级视角，可清晰辨识维米尔仅以两笔极简铅白高光便勾勒出珍珠温润光泽的惊人技法，以及群青头巾表面细密的岁月开片肌理。',
    downloadFilename: 'gemen-art-vermeer-girl-with-a-pearl-earring-2k.jpg',
    source: 'featured',
  },
  {
    id: 'the-starry-night',
    catalogNo: 'GM-002',
    titleZh: '星月夜',
    titleEn: 'The Starry Night',
    artistEn: 'Vincent van Gogh',
    artistZh: '文森特·梵高',
    year: '1889',
    collection: 'Museum of Modern Art (MoMA)',
    collectionZh: '纽约现代艺术博物馆',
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
    curatorialNote:
      '梵高在圣雷米疗养院期间透过东向铁窗创作的不朽杰作。在无极缩放下，厚涂法（Impasto）堆叠出的钴蓝、群青与铬黄颜料脊线如浮雕般清晰可见，完整保留了画笔高速旋转时的动能轨迹。',
    downloadFilename: 'gemen-art-van-gogh-the-starry-night-2k.jpg',
    source: 'featured',
  },
  {
    id: 'the-great-wave-off-kanagawa',
    catalogNo: 'GM-003',
    titleZh: '神奈川冲浪里',
    titleEn: 'The Great Wave off Kanagawa',
    artistEn: 'Katsushika Hokusai',
    artistZh: '葛饰北斋',
    year: 'c. 1831',
    collection: 'The Metropolitan Museum of Art',
    collectionZh: '大都会艺术博物馆',
    medium: '木版多色浮世绘 · Polychrome woodblock print',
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
    curatorialNote:
      '《富岳三十六景》最具世界影响力的版画杰作。近距检视可见当年自欧洲传入的普鲁士蓝（Berliner Blau）在和纸纤维中的自然晕染，以及雕版匠人在翻涌浪尖与押送船舱间刻画的精微线条。',
    downloadFilename: 'gemen-art-hokusai-great-wave-off-kanagawa-2k.jpg',
    source: 'featured',
  },
  {
    id: 'the-night-watch',
    catalogNo: 'GM-004',
    titleZh: '夜巡',
    titleEn: 'The Night Watch',
    artistEn: 'Rembrandt van Rijn',
    artistZh: '伦勃朗',
    year: '1642',
    collection: 'Rijksmuseum, Amsterdam',
    collectionZh: '阿姆斯特丹国立博物馆',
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
    curatorialNote:
      '巴洛克明暗对照法（Chiaroscuro）的宏大典范。深入画布微观层面，可见伦勃朗在副官刺绣金衫与红衣火枪手身上运用的多层次半透明罩染与粗糙笔触，令光影仿佛从深邃暗影内部自然涌现。',
    downloadFilename: 'gemen-art-rembrandt-the-night-watch-2k.jpg',
    source: 'featured',
  },
  {
    id: 'water-lilies',
    catalogNo: 'GM-005',
    titleZh: '睡莲',
    titleEn: 'Water Lilies',
    artistEn: 'Claude Monet',
    artistZh: '克劳德·莫奈',
    year: '1906',
    collection: 'Art Institute of Chicago',
    collectionZh: '芝加哥艺术博物馆',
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
    curatorialNote:
      '莫奈晚年于吉维尼花园池塘前消除地平线的沉浸式光色实验。放大细察可见水面倒影中垂直与横向交错的短促笔触，冷翠、灰蓝与淡粉颜料未经调和便在画布上并置，营造出流动的空气感。',
    downloadFilename: 'gemen-art-monet-water-lilies-1906-2k.jpg',
    source: 'featured',
  },
];
