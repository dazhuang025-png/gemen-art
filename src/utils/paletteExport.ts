/**
 * Pure client-side palette file encoders for professional artist & designer workflows.
 * - Procreate (.swatches): Standard uncompressed ZIP archive containing Swatches.json (HSV color space)
 * - Adobe Swatch Exchange (.ase): Spec-compliant v1.0 big-endian binary RGB float32 palette
 * - CSS Custom Properties: Clean clipboard snippet for UI / web designers
 */

interface RgbColor {
  r: number;
  g: number;
  b: number;
  hex: string;
}

function parseHexColor(input: string): RgbColor | null {
  const cleaned = input.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  const num = parseInt(cleaned, 16);
  return {
    r: (num >> 16) & 0xff,
    g: (num >> 8) & 0xff,
    b: num & 0xff,
    hex: `#${cleaned.toUpperCase()}`,
  };
}

function rgbToHsvNormalized(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta > 0) {
    if (max === rn) {
      h = ((gn - bn) / delta) % 6;
    } else if (max === gn) {
      h = (bn - rn) / delta + 2;
    } else {
      h = (rn - gn) / delta + 4;
    }
    h /= 6;
    if (h < 0) h += 1;
  }

  const s = max === 0 ? 0 : delta / max;
  const v = max;
  return {
    h: Number(h.toFixed(6)),
    s: Number(s.toFixed(6)),
    v: Number(v.toFixed(6)),
  };
}

function sanitizeSlug(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'gemen-art-palette'
  );
}

// Precompute standard IEEE 802.3 CRC32 lookup table for ZIP archive integrity
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Builds a minimal, 100% spec-compliant single-file ZIP archive using STORE (no compression).
 * Procreate natively reads STORE-method ZIP containers named *.swatches containing Swatches.json.
 */
function buildSingleFileZip(filename: string, fileBytes: Uint8Array): Uint8Array {
  const encoder = new TextEncoder();
  const nameBytes = encoder.encode(filename);
  const checksum = crc32(fileBytes);
  const size = fileBytes.length;

  const localHeaderSize = 30 + nameBytes.length;
  const centralHeaderSize = 46 + nameBytes.length;
  const endRecordSize = 22;
  const totalSize = localHeaderSize + size + centralHeaderSize + endRecordSize;

  const buffer = new ArrayBuffer(totalSize);
  const view = new DataView(buffer);
  const out = new Uint8Array(buffer);

  let offset = 0;

  // Local File Header (0x04034b50)
  view.setUint32(offset, 0x04034b50, true);
  offset += 4;
  view.setUint16(offset, 20, true); // Version needed: 2.0
  offset += 2;
  view.setUint16(offset, 0x0800, true); // UTF-8 filename flag
  offset += 2;
  view.setUint16(offset, 0, true); // Compression: STORE (0)
  offset += 2;
  view.setUint16(offset, 0, true); // Mod time
  offset += 2;
  view.setUint16(offset, 0x5821, true); // Mod date
  offset += 2;
  view.setUint32(offset, checksum, true);
  offset += 4;
  view.setUint32(offset, size, true); // Compressed size
  offset += 4;
  view.setUint32(offset, size, true); // Uncompressed size
  offset += 4;
  view.setUint16(offset, nameBytes.length, true);
  offset += 2;
  view.setUint16(offset, 0, true); // Extra field length
  offset += 2;

  out.set(nameBytes, offset);
  offset += nameBytes.length;
  out.set(fileBytes, offset);
  offset += size;

  const centralDirOffset = offset;

  // Central Directory File Header (0x02014b50)
  view.setUint32(offset, 0x02014b50, true);
  offset += 4;
  view.setUint16(offset, 20, true); // Version made by
  offset += 2;
  view.setUint16(offset, 20, true); // Version needed
  offset += 2;
  view.setUint16(offset, 0x0800, true); // UTF-8 flag
  offset += 2;
  view.setUint16(offset, 0, true); // STORE
  offset += 2;
  view.setUint16(offset, 0, true); // Mod time
  offset += 2;
  view.setUint16(offset, 0x5821, true); // Mod date
  offset += 2;
  view.setUint32(offset, checksum, true);
  offset += 4;
  view.setUint32(offset, size, true);
  offset += 4;
  view.setUint32(offset, size, true);
  offset += 4;
  view.setUint16(offset, nameBytes.length, true);
  offset += 2;
  view.setUint16(offset, 0, true); // Extra length
  offset += 2;
  view.setUint16(offset, 0, true); // Comment length
  offset += 2;
  view.setUint16(offset, 0, true); // Disk number start
  offset += 2;
  view.setUint16(offset, 0, true); // Internal attrs
  offset += 2;
  view.setUint32(offset, 0, true); // External attrs
  offset += 4;
  view.setUint32(offset, 0, true); // Local header offset
  offset += 4;

  out.set(nameBytes, offset);
  offset += nameBytes.length;

  // End of Central Directory Record (0x06054b50)
  view.setUint32(offset, 0x06054b50, true);
  offset += 4;
  view.setUint16(offset, 0, true); // Disk number
  offset += 2;
  view.setUint16(offset, 0, true); // Central dir disk
  offset += 2;
  view.setUint16(offset, 1, true); // Entries on disk
  offset += 2;
  view.setUint16(offset, 1, true); // Total entries
  offset += 2;
  view.setUint32(offset, centralHeaderSize, true);
  offset += 4;
  view.setUint32(offset, centralDirOffset, true);
  offset += 4;
  view.setUint16(offset, 0, true); // Comment length

  return out;
}

function encodeUtf16BeNullTerminated(str: string): Uint8Array {
  const len = str.length + 1;
  const bytes = new Uint8Array(len * 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < str.length; i++) {
    view.setUint16(i * 2, str.charCodeAt(i), false); // big-endian
  }
  view.setUint16(str.length * 2, 0, false); // null terminator
  return bytes;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

/**
 * Exports artwork dominant colors as a native Procreate `.swatches` file.
 */
export function exportProcreateSwatches(
  paletteName: string,
  hexColors: string[],
  filenameBase: string
): boolean {
  const parsed = hexColors
    .map(parseHexColor)
    .filter((c): c is RgbColor => c !== null);
  if (parsed.length === 0) return false;

  const swatches: Array<Record<string, unknown> | null> = parsed.map((c) => {
    const { h, s, v } = rgbToHsvNormalized(c.r, c.g, c.b);
    return {
      alpha: 1,
      origin: 2,
      colorSpace: 0,
      colorModel: 0,
      brightness: v,
      components: [h, s, v],
      version: '5.0',
      colorProfile: 'kColorProfileSRGB',
      saturation: s,
      hue: h,
    };
  });

  // Pad to Procreate's standard 30-slot palette grid
  while (swatches.length < 30) {
    swatches.push(null);
  }

  const payload = [
    {
      name: `GEMEN · ${paletteName}`.slice(0, 60),
      swatches: swatches.slice(0, 30),
    },
  ];

  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  const zipBytes = buildSingleFileZip('Swatches.json', jsonBytes);
  const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });
  triggerBlobDownload(blob, `gemen-art-${sanitizeSlug(filenameBase)}.swatches`);
  return true;
}

/**
 * Exports artwork dominant colors as a native Adobe Swatch Exchange (`.ase`) file
 * compatible with Adobe Photoshop, Illustrator, InDesign, and Affinity Designer.
 */
export function exportAdobeAse(
  paletteName: string,
  hexColors: string[],
  filenameBase: string
): boolean {
  const parsed = hexColors
    .map(parseHexColor)
    .filter((c): c is RgbColor => c !== null);
  if (parsed.length === 0) return false;

  const groupNameBytes = encodeUtf16BeNullTerminated(`GEMEN · ${paletteName}`.slice(0, 60));

  // Build individual blocks
  const blocks: Uint8Array[] = [];

  // 1. Group Start Block (0xC001)
  {
    const blockDataLen = 2 + groupNameBytes.length;
    const block = new Uint8Array(6 + blockDataLen);
    const view = new DataView(block.buffer);
    view.setUint16(0, 0xc001, false);
    view.setUint32(2, blockDataLen, false);
    view.setUint16(6, groupNameBytes.length / 2, false);
    block.set(groupNameBytes, 8);
    blocks.push(block);
  }

  // 2. Color Entry Blocks (0x0001)
  for (let i = 0; i < parsed.length; i++) {
    const color = parsed[i];
    const labelBytes = encodeUtf16BeNullTerminated(`Pigment ${i + 1} ${color.hex}`);
    // 2 bytes nameLen + labelBytes + 4 bytes 'RGB ' + 12 bytes (3x float32) + 2 bytes colorType
    const blockDataLen = 2 + labelBytes.length + 4 + 12 + 2;
    const block = new Uint8Array(6 + blockDataLen);
    const view = new DataView(block.buffer);

    let offset = 0;
    view.setUint16(offset, 0x0001, false); // Color entry
    offset += 2;
    view.setUint32(offset, blockDataLen, false);
    offset += 4;
    view.setUint16(offset, labelBytes.length / 2, false); // UTF-16 code units incl. null
    offset += 2;
    block.set(labelBytes, offset);
    offset += labelBytes.length;

    // Color model 'RGB '
    block[offset++] = 0x52; // R
    block[offset++] = 0x47; // G
    block[offset++] = 0x42; // B
    block[offset++] = 0x20; // space

    view.setFloat32(offset, color.r / 255, false);
    offset += 4;
    view.setFloat32(offset, color.g / 255, false);
    offset += 4;
    view.setFloat32(offset, color.b / 255, false);
    offset += 4;

    view.setUint16(offset, 2, false); // 2 = Normal (Process)
    blocks.push(block);
  }

  // 3. Group End Block (0xC002)
  {
    const block = new Uint8Array(6);
    const view = new DataView(block.buffer);
    view.setUint16(0, 0xc002, false);
    view.setUint32(2, 0, false);
    blocks.push(block);
  }

  const totalBodyLen = blocks.reduce((sum, b) => sum + b.length, 0);
  const fileBytes = new Uint8Array(12 + totalBodyLen);
  const headerView = new DataView(fileBytes.buffer);

  // 'ASEF' signature
  fileBytes[0] = 0x41;
  fileBytes[1] = 0x53;
  fileBytes[2] = 0x45;
  fileBytes[3] = 0x46;
  headerView.setUint16(4, 1, false); // Version major 1
  headerView.setUint16(6, 0, false); // Version minor 0
  headerView.setUint32(8, blocks.length, false); // Number of blocks

  let writeOffset = 12;
  for (const b of blocks) {
    fileBytes.set(b, writeOffset);
    writeOffset += b.length;
  }

  const blob = new Blob([fileBytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });
  triggerBlobDownload(blob, `gemen-art-${sanitizeSlug(filenameBase)}.ase`);
  return true;
}

/**
 * Generates a clean CSS custom property block for UI / graphic designers.
 */
export function buildCssPaletteSnippet(paletteName: string, hexColors: string[]): string {
  const valid = hexColors
    .map(parseHexColor)
    .filter((c): c is RgbColor => c !== null);
  const lines = valid.map(
    (c, idx) => `  --gemen-pigment-${idx + 1}: ${c.hex}; /* rgb(${c.r}, ${c.g}, ${c.b}) */`
  );
  return `/* GEMEN ART Palette · ${paletteName} */\n:root {\n${lines.join('\n')}\n}`;
}
