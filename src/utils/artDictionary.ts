const MEDIUM_RULES: Array<[RegExp, string]> = [
  [/oil\s+on\s+oak\s+panel/i, '橡木板油画'],
  [/oil\s+on\s+(wood\s+)?panel/i, '木板油画'],
  [/oil\s+on\s+wood/i, '木板油画'],
  [/oil\s+on\s+canvas/i, '布面油画'],
  [/oil\s+on\s+linen/i, '亚麻布面油画'],
  [/oil\s+on\s+copper/i, '铜板油画'],
  [/oil\s+on\s+(cardboard|board|paper)/i, '纸本油画'],
  [/oil\s+painting/i, '油画'],
  [/tempera\s+on\s+(wood|panel)/i, '木板蛋彩画'],
  [/tempera/i, '蛋彩画'],
  [/watercolou?r/i, '水彩'],
  [/gouache/i, '水粉画'],
  [/pastel/i, '色粉画'],
  [/fresco/i, '湿壁画'],
  [/drypoint/i, '干刻版画'],
  [/mezzotint/i, '美柔汀版画'],
  [/aquatint/i, '飞尘蚀刻版画'],
  [/etching/i, '蚀刻版画'],
  [/engraving/i, '雕版画'],
  [/lithograph/i, '石版画'],
  [/polychrome\s+woodblock\s+print|woodblock\s+print/i, '木版浮世绘'],
  [/woodcut/i, '木刻版画'],
  [/handscroll.*ink\s+and\s+colou?r.*silk/i, '绢本设色手卷'],
  [/handscroll.*ink.*silk/i, '绢本水墨手卷'],
  [/handscroll.*ink\s+and\s+colou?r.*paper/i, '纸本设色手卷'],
  [/handscroll.*ink.*paper/i, '纸本水墨手卷'],
  [/hanging\s+scroll.*ink\s+and\s+colou?r.*silk|ink\s+and\s+colou?rs?\s+on\s+silk/i, '绢本设色立轴'],
  [/hanging\s+scroll.*ink.*silk|ink\s+on\s+silk/i, '绢本水墨'],
  [/hanging\s+scroll.*ink\s+and\s+colou?r.*paper|ink\s+and\s+colou?rs?\s+on\s+paper/i, '纸本设色'],
  [/hanging\s+scroll.*ink.*paper|ink\s+on\s+paper/i, '纸本水墨'],
  [/album\s+leaf/i, '册页书画'],
  [/folding\s+fan|fan\s+mounted/i, '扇面书画'],
  [/hanging\s+scroll/i, '立轴书画'],
  [/handscroll/i, '手卷书画'],
  [/calligraphy/i, '法书墨迹'],
  [/pen\s+and\s+.*ink/i, '钢笔墨水素描'],
  [/black\s+chalk|red\s+chalk|chalk/i, '粉笔素描'],
  [/charcoal/i, '炭笔素描'],
  [/graphite|pencil/i, '铅笔素描'],
  [/drawing/i, '素描手稿'],
  [/print/i, '版画'],
  [/painting/i, '绘画'],
];

const UNKNOWN_ARTIST_REGEX =
  /^(unknown(\s+(master|artist))?|anonymous|unidentified(\s+artist)?|dutch\s+master|chinese|n\/a|-|)$/i;

const EXTRA_MASTER_ZH: Array<[RegExp, string]> = [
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
  [/john constable/i, '约翰·康斯特布尔'],
  [/william blake/i, '威廉·布莱克'],
  [/william morris/i, '威廉·莫里斯'],
  [/caravaggio/i, '卡拉瓦乔'],
  [/el greco/i, '埃尔·格列柯'],
  [/peter paul rubens/i, '彼得·保罗·鲁本斯'],
  [/francisco.*goya/i, '弗朗西斯科·戈雅'],
  [/titian|tiziano/i, '提香'],
  [/sandro botticelli|botticelli/i, '桑德罗·波提切利'],
  [/raphael|raffaello/i, '拉斐尔'],
  [/diego vel[aá]zquez|vel[aá]zquez/i, '迭戈·委拉斯开兹'],
  [/pieter bruegel/i, '彼得·勃鲁盖尔'],
  [/jan steen/i, '扬·斯滕'],
  [/jan toorop/i, '扬·托洛普'],
  [/vilhelm hammersh[øo]i/i, '维尔海姆·哈莫修伊'],
  [/christoffer wilhelm eckersberg|c\.?\s*w\.?\s*eckersberg/i, 'C.W. 埃克斯贝格'],
  [/christen k[øo]bke/i, '克里斯滕·克布克'],
  [/gustav klimt/i, '古斯塔夫·克里姆特'],
  [/nicolas poussin/i, '尼古拉·普桑'],
  [/camille corot|jean-baptiste-camille corot/i, '卡米耶·柯罗'],
  [/camille pissarro/i, '卡米耶·毕沙罗'],
  [/alfred sisley/i, '阿尔弗雷德·西斯莱'],
  [/berthe morisot/i, '贝尔特·莫里索'],
  [/mary cassatt/i, '玛丽·卡萨特'],
  [/[eé]douard manet/i, '爱德华·马奈'],
  [/georges seurat/i, '乔治·修拉'],
  [/henri rousseau/i, '亨利·卢梭'],
  [/henri matisse/i, '亨利·马蒂斯'],
  [/amedeo modigliani/i, '阿梅代奥·莫迪利亚尼'],
  [/katsushika hokusai/i, '葛饰北斋'],
  [/utagawa hiroshige/i, '歌川广重'],
  [/kitagawa utamaro/i, '喜多川歌麿'],
  [/john singer sargent/i, '约翰·辛格·萨金特'],
  [/winslow homer/i, '温斯洛·霍默'],
  [/thomas eakins/i, '托马斯·伊肯斯'],
  [/albrecht d[uü]rer/i, '阿尔布雷希特·丢勒'],
  [/anthony van dyck/i, '安东尼·凡·戴克'],
  [/frans hals/i, '弗兰斯·哈尔斯'],
  [/jacob van ruisdael/i, '雅各布·范·雷斯达尔'],
  [/jean-honor[eé] fragonard/i, '让-奥诺雷·弗拉戈纳尔'],
  [/jacques-louis david/i, '雅克-路易·大卫'],
  [/eug[eè]ne delacroix/i, '欧仁·德拉克罗瓦'],
  [/gustave courbet/i, '古斯塔夫·库尔贝'],
  [/jean-fran[cç]ois millet/i, '让-弗朗索瓦·米勒'],
  [/fan kuan/i, '范宽'],
  [/han gan/i, '韩干'],
  [/guo xi/i, '郭熙'],
  [/mi youren/i, '米友仁'],
  [/su shi/i, '苏轼'],
  [/huang tingjian/i, '黄庭坚'],
  [/li gonglin/i, '李公麟'],
  [/ma yuan/i, '马远'],
  [/xia gui/i, '夏圭'],
  [/zhao mengfu/i, '赵孟頫'],
  [/huang gongwang/i, '黄公望'],
  [/ni zan/i, '倪瓒'],
  [/wu zhen/i, '吴镇'],
  [/wang meng/i, '王蒙'],
  [/shen zhou/i, '沈周'],
  [/wen zhengming/i, '文徵明'],
  [/tang yin/i, '唐寅'],
  [/qiu ying/i, '仇英'],
  [/xu wei/i, '徐渭'],
  [/dong qichang/i, '董其昌'],
  [/chen hongshou/i, '陈洪绶'],
  [/zhang ruitu/i, '张瑞图'],
  [/wang duo/i, '王铎'],
  [/shitao|dao ji/i, '石涛'],
  [/bada shanren|zhu da/i, '八大山人（朱耷）'],
  [/kun can/i, '髡残'],
  [/hongren/i, '弘仁'],
  [/wang hui/i, '王翚'],
  [/wang yuanqi/i, '王原祁'],
  [/yun shouping/i, '恽寿平'],
  [/zheng xie/i, '郑板桥'],
  [/jin nong/i, '金农'],
  [/ren bonian|ren yi/i, '任伯年'],
  [/wu changshuo/i, '吴昌硕'],
];

/**
 * Automatically maps high-frequency museum art media to graceful Chinese labels
 * while keeping original English context readable when helpful.
 */
export function formatMediumZh(rawMedium: string): { primary: string; original?: string } {
  const cleaned = (rawMedium || '').trim();
  if (!cleaned) return { primary: '馆藏绘画' };

  // Already contains Chinese characters (e.g., curated flagship works)
  if (/[\u4e00-\u9fa5]/.test(cleaned)) {
    return { primary: cleaned };
  }

  for (const [regex, zh] of MEDIUM_RULES) {
    if (regex.test(cleaned)) {
      return { primary: zh, original: cleaned };
    }
  }
  return { primary: cleaned };
}

/**
 * Maps anonymous/unknown creators to 佚名 and attaches Chinese master names when known.
 */
export function formatArtistDisplay(
  artistEn: string,
  artistZh?: string
): { primary: string; secondary?: string; compact: string } {
  const cleanEn = (artistEn || '').trim();
  const cleanZh = (artistZh || '').trim();

  if (UNKNOWN_ARTIST_REGEX.test(cleanEn)) {
    return {
      primary: '佚名',
      secondary: cleanEn && cleanEn !== 'Unknown Master' ? cleanEn : undefined,
      compact: '佚名',
    };
  }

  const resolvedZh =
    cleanZh || EXTRA_MASTER_ZH.find(([regex]) => regex.test(cleanEn))?.[1] || '';

  if (resolvedZh) {
    return {
      primary: cleanEn,
      secondary: resolvedZh,
      compact: resolvedZh,
    };
  }

  return {
    primary: cleanEn,
    compact: cleanEn,
  };
}

/**
 * Maps common archival English date & Chinese dynasty phrases into clean Chinese.
 */
export function formatDateZh(rawDate: string): string {
  const cleaned = (rawDate || '').trim();
  if (!cleaned || /date unknown|unknown|undated/i.test(cleaned)) return '年代不详';
  if (/^pre-1920$/i.test(cleaned)) return '1920 年前';
  return cleaned
    .replace(/\bNorthern Song dynasty\b/gi, '北宋')
    .replace(/\bSouthern Song dynasty\b/gi, '南宋')
    .replace(/\bTang dynasty\b/gi, '唐代')
    .replace(/\bSong dynasty\b/gi, '宋代')
    .replace(/\bYuan dynasty\b/gi, '元代')
    .replace(/\bMing dynasty\b/gi, '明代')
    .replace(/\bQing dynasty\b/gi, '清代')
    .replace(/\b(\d{2})th century\b/gi, '$1 世纪')
    .replace(/\b(\d{2})th–(\d{2})th century\b/gi, '$1–$2 世纪');
}

/**
 * Detects whether a curatorial note contains a substantial English archival passage
 * warranting an on-demand "译为中文" action button.
 */
export function hasLongEnglishPassage(text: string): boolean {
  const cleaned = (text || '').trim();
  if (cleaned.length < 48) return false;
  const latinChars = (cleaned.match(/[A-Za-z]/g) || []).length;
  const cjkChars = (cleaned.match(/[\u4e00-\u9fa5]/g) || []).length;
  // Trigger when there is a meaningful English sentence/paragraph (at least 45 Latin letters and more Latin than Chinese)
  return latinChars >= 45 && latinChars > cjkChars * 1.4;
}

export interface SearchIndexItem {
  label: string;
  queryZh: string;
  queryEn: string;
  targetCategory: 'global-search' | 'cn-all';
}

export const WESTERN_MASTER_INDEX: SearchIndexItem[] = [
  { label: '莫奈', queryZh: '莫奈', queryEn: 'Monet', targetCategory: 'global-search' },
  { label: '梵高', queryZh: '梵高', queryEn: 'Van Gogh', targetCategory: 'global-search' },
  { label: '伦勃朗', queryZh: '伦勃朗', queryEn: 'Rembrandt', targetCategory: 'global-search' },
  { label: '透纳', queryZh: '透纳', queryEn: 'Turner', targetCategory: 'global-search' },
  { label: '德加', queryZh: '德加', queryEn: 'Degas', targetCategory: 'global-search' },
  { label: '雷诺阿', queryZh: '雷诺阿', queryEn: 'Renoir', targetCategory: 'global-search' },
  { label: '鲁本斯', queryZh: '鲁本斯', queryEn: 'Rubens', targetCategory: 'global-search' },
  { label: '戈雅', queryZh: '戈雅', queryEn: 'Goya', targetCategory: 'global-search' },
  { label: '塞尚', queryZh: '塞尚', queryEn: 'Cezanne', targetCategory: 'global-search' },
  { label: '丢勒', queryZh: '丢勒', queryEn: 'Durer', targetCategory: 'global-search' },
  { label: '康斯特布尔', queryZh: '康斯特布尔', queryEn: 'Constable', targetCategory: 'global-search' },
  { label: '毕沙罗', queryZh: '毕沙罗', queryEn: 'Pissarro', targetCategory: 'global-search' },
];

export const EASTERN_MASTER_INDEX: SearchIndexItem[] = [
  { label: '郭熙', queryZh: '郭熙', queryEn: 'Guo Xi', targetCategory: 'cn-all' },
  { label: '米友仁', queryZh: '米友仁', queryEn: 'Mi Youren', targetCategory: 'cn-all' },
  { label: '沈周', queryZh: '沈周', queryEn: 'Shen Zhou', targetCategory: 'cn-all' },
  { label: '文徵明', queryZh: '文徵明', queryEn: 'Wen Zhengming', targetCategory: 'cn-all' },
  { label: '仇英', queryZh: '仇英', queryEn: 'Qiu Ying', targetCategory: 'cn-all' },
  { label: '董其昌', queryZh: '董其昌', queryEn: 'Dong Qichang', targetCategory: 'cn-all' },
  { label: '八大山人', queryZh: '八大山人', queryEn: 'Zhu Da', targetCategory: 'cn-all' },
  { label: '石涛', queryZh: '石涛', queryEn: 'Shitao', targetCategory: 'cn-all' },
  { label: '葛饰北斋', queryZh: '葛饰北斋', queryEn: 'Hokusai', targetCategory: 'global-search' },
  { label: '歌川广重', queryZh: '歌川广重', queryEn: 'Hiroshige', targetCategory: 'global-search' },
];

export const SUBJECT_INDEX: SearchIndexItem[] = [
  { label: '风景', queryZh: '风景', queryEn: 'landscape', targetCategory: 'global-search' },
  { label: '肖像', queryZh: '肖像', queryEn: 'portrait', targetCategory: 'global-search' },
  { label: '静物', queryZh: '静物', queryEn: 'still life', targetCategory: 'global-search' },
  { label: '花卉', queryZh: '花卉', queryEn: 'flowers', targetCategory: 'global-search' },
  { label: '海洋', queryZh: '海洋', queryEn: 'sea', targetCategory: 'global-search' },
  { label: '冬雪', queryZh: '冬雪', queryEn: 'winter snow', targetCategory: 'global-search' },
  { label: '宗教神话', queryZh: '宗教神话', queryEn: 'virgin myth', targetCategory: 'global-search' },
  { label: '山水', queryZh: '山水', queryEn: 'landscape', targetCategory: 'cn-all' },
  { label: '花鸟', queryZh: '花鸟', queryEn: 'bird flower', targetCategory: 'cn-all' },
  { label: '竹石', queryZh: '竹石', queryEn: 'bamboo', targetCategory: 'cn-all' },
];

const ZH_SEARCH_DICTIONARY: Array<[string, string]> = [
  // Western Masters
  ['克劳德·莫奈', 'Monet'],
  ['莫奈', 'Monet'],
  ['文森特·梵高', 'Van Gogh'],
  ['梵高', 'Van Gogh'],
  ['维米尔', 'Vermeer'],
  ['伦勃朗', 'Rembrandt'],
  ['毕加索', 'Picasso'],
  ['达芬奇', 'Leonardo'],
  ['达·芬奇', 'Leonardo'],
  ['米开朗基罗', 'Michelangelo'],
  ['拉斐尔', 'Raphael'],
  ['波提切利', 'Botticelli'],
  ['提香', 'Titian'],
  ['卡拉瓦乔', 'Caravaggio'],
  ['格列柯', 'El Greco'],
  ['鲁本斯', 'Rubens'],
  ['戈雅', 'Goya'],
  ['委拉斯开兹', 'Velazquez'],
  ['勃鲁盖尔', 'Bruegel'],
  ['透纳', 'Turner'],
  ['康斯特布尔', 'Constable'],
  ['德加', 'Degas'],
  ['雷诺阿', 'Renoir'],
  ['塞尚', 'Cezanne'],
  ['高更', 'Gauguin'],
  ['马奈', 'Manet'],
  ['毕沙罗', 'Pissarro'],
  ['西斯莱', 'Sisley'],
  ['修拉', 'Seurat'],
  ['马蒂斯', 'Matisse'],
  ['克里姆特', 'Klimt'],
  ['莫迪利亚尼', 'Modigliani'],
  ['丢勒', 'Durer'],
  ['凡戴克', 'Van Dyck'],
  ['哈尔斯', 'Hals'],
  ['雷斯达尔', 'Ruisdael'],
  ['柯罗', 'Corot'],
  ['米勒', 'Millet'],
  ['库尔贝', 'Courbet'],
  ['德拉克罗瓦', 'Delacroix'],
  ['普桑', 'Poussin'],
  ['萨金特', 'Sargent'],
  ['霍默', 'Homer'],
  ['威廉布莱克', 'William Blake'],
  ['布莱克', 'Blake'],
  ['威廉莫里斯', 'William Morris'],
  ['莫里斯', 'Morris'],
  ['哈莫修伊', 'Hammershoi'],
  // Eastern & Chinese Masters
  ['葛饰北斋', 'Hokusai'],
  ['北斋', 'Hokusai'],
  ['歌川广重', 'Hiroshige'],
  ['广重', 'Hiroshige'],
  ['喜多川歌麿', 'Utamaro'],
  ['范宽', 'Fan Kuan'],
  ['韩干', 'Han Gan'],
  ['郭熙', 'Guo Xi'],
  ['米友仁', 'Mi Youren'],
  ['苏轼', 'Su Shi'],
  ['黄庭坚', 'Huang Tingjian'],
  ['李公麟', 'Li Gonglin'],
  ['马远', 'Ma Yuan'],
  ['夏圭', 'Xia Gui'],
  ['赵孟頫', 'Zhao Mengfu'],
  ['黄公望', 'Huang Gongwang'],
  ['倪瓒', 'Ni Zan'],
  ['沈周', 'Shen Zhou'],
  ['文徵明', 'Wen Zhengming'],
  ['文征明', 'Wen Zhengming'],
  ['唐寅', 'Tang Yin'],
  ['唐伯虎', 'Tang Yin'],
  ['仇英', 'Qiu Ying'],
  ['徐渭', 'Xu Wei'],
  ['董其昌', 'Dong Qichang'],
  ['陈洪绶', 'Chen Hongshou'],
  ['张瑞图', 'Zhang Ruitu'],
  ['王铎', 'Wang Duo'],
  ['八大山人', 'Zhu Da'],
  ['朱耷', 'Zhu Da'],
  ['石涛', 'Shitao'],
  ['王翚', 'Wang Hui'],
  ['恽寿平', 'Yun Shouping'],
  ['郑板桥', 'Zheng Xie'],
  ['金农', 'Jin Nong'],
  // Subjects, Motifs & Styles
  ['睡莲', 'Water Lilies'],
  ['星月夜', 'Starry Night'],
  ['向日葵', 'Sunflowers'],
  ['夜巡', 'Night Watch'],
  ['自画像', 'self-portrait'],
  ['宗教神话', 'virgin myth'],
  ['圣母', 'Madonna'],
  ['神话', 'mythology'],
  ['宗教', 'Christ'],
  ['风景画', 'landscape'],
  ['风景', 'landscape'],
  ['山水画', 'landscape'],
  ['山水', 'landscape'],
  ['肖像画', 'portrait'],
  ['肖像', 'portrait'],
  ['人物画', 'portrait'],
  ['人物', 'figure'],
  ['静物画', 'still life'],
  ['静物', 'still life'],
  ['花鸟', 'bird flower'],
  ['花卉', 'flowers'],
  ['玫瑰', 'rose'],
  ['牡丹', 'peony'],
  ['荷花', 'lotus'],
  ['莲花', 'lotus'],
  ['竹石', 'bamboo'],
  ['竹子', 'bamboo'],
  ['梅花', 'plum'],
  ['兰花', 'orchid'],
  ['松树', 'pine'],
  ['海洋', 'sea'],
  ['海景', 'seascape'],
  ['船', 'ship'],
  ['冬雪', 'winter snow'],
  ['雪景', 'snow'],
  ['冬天', 'winter'],
  ['春天', 'spring'],
  ['秋天', 'autumn'],
  ['夏天', 'summer'],
  ['夜晚', 'night'],
  ['森林', 'forest'],
  ['树木', 'trees'],
  ['骏马', 'horse'],
  ['马', 'horse'],
  ['猫', 'cat'],
  ['鸟', 'bird'],
  ['鱼', 'fish'],
  ['浮世绘', 'ukiyo-e'],
  ['印象派', 'impressionist'],
  ['巴洛克', 'baroque'],
  ['文艺复兴', 'renaissance'],
  ['书法', 'calligraphy'],
  ['法书', 'calligraphy'],
  ['手卷', 'handscroll'],
  ['立轴', 'hanging scroll'],
  ['北宋', 'Northern Song'],
  ['南宋', 'Southern Song'],
  ['唐代', 'Tang'],
  ['宋代', 'Song'],
  ['元代', 'Yuan'],
  ['明代', 'Ming'],
  ['清代', 'Qing'],
];

/**
 * Translates Chinese art search keywords (masters, subjects, dynasties, motifs)
 * into museum-API English search terms so users can search naturally in Chinese.
 */
export function translateSearchQuery(rawQuery: string): {
  apiQuery: string;
  mappedFromZh: boolean;
} {
  const cleaned = (rawQuery || '').trim();
  if (!cleaned || !/[\u4e00-\u9fa5]/.test(cleaned)) {
    return { apiQuery: cleaned, mappedFromZh: false };
  }

  // Exact match check first
  for (const [zh, en] of ZH_SEARCH_DICTIONARY) {
    if (cleaned === zh) {
      return { apiQuery: en, mappedFromZh: true };
    }
  }

  // Partial / compound Chinese replacement (e.g. "宋代 山水" -> "Song landscape")
  let transformed = cleaned;
  let matchedAny = false;
  for (const [zh, en] of ZH_SEARCH_DICTIONARY) {
    if (transformed.includes(zh)) {
      transformed = transformed.split(zh).join(` ${en} `);
      matchedAny = true;
    }
  }

  if (matchedAny) {
    const normalized = transformed
      .replace(/[\u4e00-\u9fa5·，、]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (normalized) {
      return { apiQuery: normalized, mappedFromZh: true };
    }
  }

  return { apiQuery: cleaned, mappedFromZh: false };
}
