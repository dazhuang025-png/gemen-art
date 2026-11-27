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
  [/hanging\s+scroll.*silk|ink\s+and\s+color\s+on\s+silk/i, '绢本设色'],
  [/ink\s+on\s+silk/i, '绢本水墨'],
  [/ink\s+and\s+color\s+on\s+paper/i, '纸本设色'],
  [/ink\s+on\s+paper/i, '纸本水墨'],
  [/hanging\s+scroll/i, '立轴书画'],
  [/handscroll/i, '手卷书画'],
  [/pen\s+and\s+.*ink/i, '钢笔墨水素描'],
  [/black\s+chalk|red\s+chalk|chalk/i, '粉笔素描'],
  [/charcoal/i, '炭笔素描'],
  [/graphite|pencil/i, '铅笔素描'],
  [/drawing/i, '素描手稿'],
  [/print/i, '版画'],
  [/painting/i, '绘画'],
];

const UNKNOWN_ARTIST_REGEX =
  /^(unknown(\s+(master|artist))?|anonymous|unidentified(\s+artist)?|dutch\s+master|n\/a|-|)$/i;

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
  [/shen zhou/i, '沈周'],
  [/wen zhengming/i, '文徵明'],
  [/qiu ying/i, '仇英'],
  [/dong qichang/i, '董其昌'],
  [/shitao|dao ji/i, '石涛'],
  [/bada shanren|zhu da/i, '八大山人'],
  [/guo xi/i, '郭熙'],
  [/zhao mengfu/i, '赵孟頫'],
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
 * Maps common archival English date phrases into clean Chinese.
 */
export function formatDateZh(rawDate: string): string {
  const cleaned = (rawDate || '').trim();
  if (!cleaned || /date unknown|unknown|undated/i.test(cleaned)) return '年代不详';
  if (/^pre-1920$/i.test(cleaned)) return '1920 年前';
  return cleaned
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
