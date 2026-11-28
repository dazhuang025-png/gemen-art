interface VercelReq {
  method?: string;
  query: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  send: (body: Buffer | string) => void;
  end: () => void;
}

const ALLOWED_IMAGE_HOSTS = new Set([
  'openaccess-cdn.clevelandart.org',
  'upload.wikimedia.org',
  'images.metmuseum.org',
  'iip-thumb.smk.dk',
  'iip.smk.dk',
  'api.smk.dk',
  'framemark.vam.ac.uk',
  'iiif.micr.io',
  'media.artmuseum.princeton.edu',
]);

function queryString(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] || '';
  return typeof val === 'string' ? val : '';
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-').slice(0, 120) || 'gemen-art-2k.jpg';
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const rawUrl = queryString(req.query.url);
    const rawDownload = queryString(req.query.download);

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
      signal: AbortSignal.timeout(15000),
    });

    if (!upstream.ok) {
      res.status(upstream.status).end();
      return;
    }

    const contentType = upstream.headers.get('content-type') || 'image/jpeg';
    res.setHeader('Content-Type', contentType);
    // Public-domain museum image URLs are content-immutable; cache aggressively at Vercel Edge CDN & browser
    res.setHeader(
      'Cache-Control',
      'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400, immutable'
    );

    if (rawDownload) {
      res.setHeader('Content-Disposition', `attachment; filename="${sanitizeFilename(rawDownload)}"`);
    }

    const arrayBuffer = await upstream.arrayBuffer();
    res.status(200).send(Buffer.from(arrayBuffer));
  } catch (error) {
    console.error('Vercel image proxy error:', error);
    res.status(502).end();
  }
}
