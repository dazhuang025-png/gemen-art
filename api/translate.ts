import { GoogleGenAI, ThinkingLevel } from '@google/genai';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

async function translateViaPublicFallback(text: string): Promise<string> {
  try {
    const gUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-CN&dt=t&q=${encodeURIComponent(
      text
    )}`;
    const gRes = await fetch(gUrl, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });
    if (gRes.ok) {
      const gData = (await gRes.json()) as unknown[];
      if (Array.isArray(gData) && Array.isArray(gData[0])) {
        const joined = (gData[0] as unknown[])
          .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
          .join('')
          .trim();
        if (joined) return joined;
      }
    }
  } catch {
    // Fall through to MyMemory
  }

  const chunks: string[] = [];
  let remaining = text.trim();
  while (remaining.length > 0) {
    if (remaining.length <= 450) {
      chunks.push(remaining);
      break;
    }
    let splitAt = remaining.lastIndexOf('. ', 450);
    if (splitAt < 180) splitAt = remaining.lastIndexOf(' ', 450);
    if (splitAt < 120) splitAt = 450;
    chunks.push(remaining.slice(0, splitAt + 1).trim());
    remaining = remaining.slice(splitAt + 1).trim();
  }

  const translatedParts: string[] = [];
  for (const chunk of chunks.slice(0, 4)) {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      chunk
    )}&langpair=en|zh-CN`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) throw new Error(`Translation service error (${res.status})`);
    const data = (await res.json()) as {
      responseData?: { translatedText?: string };
    };
    const part = data.responseData?.translatedText?.trim();
    if (part) translatedParts.push(part);
  }

  const joined = translatedParts.join('');
  if (!joined) throw new Error('Empty translation response');
  return joined;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body =
      typeof req.body === 'string'
        ? (JSON.parse(req.body) as Record<string, unknown>)
        : ((req.body || {}) as Record<string, unknown>);

    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 2400) : '';
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 200) : '';
    const artist = typeof body.artist === 'string' ? body.artist.trim().slice(0, 120) : '';

    if (!text) {
      res.status(400).json({ error: 'Missing text to translate' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const prompt = [
          title ? `作品标题：${title}` : '',
          artist ? `艺术家：${artist}` : '',
          `待翻译博物馆档案原文：\n${text}`,
        ]
          .filter(Boolean)
          .join('\n');

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              '你是世界顶级美术馆的中文策展翻译专家。请将给定的英文博物馆画作档案与背景介绍精准、克制、优雅地翻译为简体中文。保留专有名词、历史年代与艺术史术语的学术准确性，直接输出纯文本中文译文，不要添加标题、引号、前缀或额外解释。',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });

        const translated = response.text?.trim();
        if (translated) {
          res.setHeader('Cache-Control', 'private, max-age=3600');
          res.status(200).json({ translation: translated });
          return;
        }
      } catch (geminiErr) {
        console.warn('Vercel Gemini translation fallback triggered:', geminiErr);
      }
    }

    const fallbackTranslation = await translateViaPublicFallback(text);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.status(200).json({ translation: fallbackTranslation });
  } catch (error) {
    console.error('Vercel translate API error:', error);
    res.status(502).json({ error: '翻译服务暂时不可用，请稍后重试' });
  }
}
