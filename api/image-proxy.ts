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
  'images.smk.dk',
  'api.smk.dk',
  'framemark.vam.ac.uk',
  'iiif.micr.io',
  'media.artmuseum.princeton.edu',
]);

const UPSTREAM_IMAGE_HEADERS = {
  'User-Agent': 'GemenArtDigitalMuseum/1.0 (https://gemen-art.cc.cd; curator@gemen-art.cc.cd)',
  Accept: 'image/avif,image/webp,image/apng,image/jpeg,image/png,image/*,*/*;q=0.8',
};

function queryString(val: string | string[] | undefined): string {
  if (Array.isArray(val)) return val[0] || '';
  return typeof val === 'string' ? val : '';
}

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-').slice(0, 120) || 'gemen-art-web.jpg';
}

function detectValidImageMime(buffer: Buffer): string | null {
  if (buffer.length < 256) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }
  // GIF: GIF8
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x38) {
    return 'image/gif';
  }
  // TIFF: II*\0 or MM\0*
  if (
    (buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) ||
    (buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a)
  ) {
    return 'image/tiff';
  }
  // AVIF/HEIF: ....ftyp
  if (buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70) {
    return 'image/avif';
  }
  return null;
}

function formatExactFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return mb >= 10 ? `${mb.toFixed(1)} MB` : `${mb.toFixed(2)} MB`;
}

function classifyFormatFromHeader(contentType: string, urlPath: string): { ext: string; formatLabel: string } {
  const ct = contentType.toLowerCase();
  const path = urlPath.toLowerCase();
  if (ct.includes('tiff') || /\.tiff?$/.test(path)) {
    return { ext: 'tif', formatLabel: 'Uncompressed Archival TIFF (.tif)' };
  }
  if (ct.includes('png') || /\.png$/.test(path)) {
    return { ext: 'png', formatLabel: 'Lossless Archival PNG (.png)' };
  }
  if (ct.includes('webp') || /\.webp$/.test(path)) {
    return { ext: 'webp', formatLabel: 'Archival Master WebP (.webp)' };
  }
  return { ext: 'jpg', formatLabel: 'Museum Original Master (.jpg)' };
}

async function probeImageMeta(targetUrl: string, pathname: string) {
  let bytes: number | null = null;
  let contentType = '';

  const headRes = await fetch(targetUrl, {
    method: 'HEAD',
    headers: UPSTREAM_IMAGE_HEADERS,
    redirect: 'follow',
    signal: AbortSignal.timeout(10000),
  });

  if (headRes.ok) {
    contentType = (headRes.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const cl = Number(headRes.headers.get('content-length') || '0');
    if (Number.isFinite(cl) && cl > 0) {
      bytes = cl;
    }
  }

  // Fallback: 1-byte Range probe if upstream omits Content-Length on HEAD
  if (!bytes) {
    try {
      const rangeRes = await fetch(targetUrl, {
        method: 'GET',
        headers: { ...UPSTREAM_IMAGE_HEADERS, Range: 'bytes=0-0' },
        redirect: 'follow',
        signal: AbortSignal.timeout(8000),
      });
      if (!contentType) {
        contentType = (rangeRes.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      }
      const cr = rangeRes.headers.get('content-range') || '';
      const totalMatch = cr.match(/\/(\d+)$/);
      if (totalMatch) {
        const parsedTotal = Number(totalMatch[1]);
        if (Number.isFinite(parsedTotal) && parsedTotal > 0) {
          bytes = parsedTotal;
        }
      } else {
        const cl = Number(rangeRes.headers.get('content-length') || '0');
        if (rangeRes.status === 200 && Number.isFinite(cl) && cl > 0) {
          bytes = cl;
        }
      }
      rangeRes.body?.cancel().catch(() => {});
    } catch {
      // Ignore fallback error
    }
  }

  const { ext, formatLabel } = classifyFormatFromHeader(contentType, pathname);
  return {
    bytes,
    sizeLabel: bytes ? formatExactFileSize(bytes) : null,
    contentType: contentType || `image/${ext === 'jpg' ? 'jpeg' : ext}`,
    ext,
    formatLabel,
  };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Cache-Control', 'no-store');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const rawUrl = queryString(req.query.url);
    const rawDownload = queryString(req.query.download);
    const isMetaProbe = queryString(req.query.meta) === '1';

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.status(400).json({ error: 'Invalid URL' });
      return;
    }

    if (parsed.protocol !== 'https:' || !ALLOWED_IMAGE_HOSTS.has(parsed.hostname)) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(403).json({ error: 'Host not permitted' });
      return;
    }

    if (isMetaProbe) {
      const meta = await probeImageMeta(parsed.toString(), parsed.pathname);
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
      res.status(200).json(meta);
      return;
    }

    const upstream = await fetch(parsed.toString(), {
      headers: UPSTREAM_IMAGE_HEADERS,
      redirect: 'follow',
      signal: AbortSignal.timeout(20000),
    });

    if (!upstream.ok) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(upstream.status).json({ error: `Upstream HTTP ${upstream.status}` });
      return;
    }

    const upstreamType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const detectedMime = detectValidImageMime(buffer);

    if (!detectedMime || (upstreamType && !upstreamType.startsWith('image/') && upstreamType !== 'application/octet-stream')) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(502).json({ error: 'Upstream did not return a valid image binary' });
      return;
    }

    const finalContentType = upstreamType.startsWith('image/') ? upstreamType : detectedMime;
    res.setHeader('Content-Type', finalContentType);
    // Public-domain museum image URLs are content-immutable; cache aggressively at Vercel Edge CDN & browser
    res.setHeader(
      'Cache-Control',
      'public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400, immutable'
    );

    if (rawDownload) {
      res.setHeader('Content-Disposition', `attachment; filename="${sanitizeFilename(rawDownload)}"`);
    }

    res.status(200).send(buffer);
  } catch (error) {
    console.error('Vercel image proxy error:', error);
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'Image proxy upstream failure' });
  }
}
