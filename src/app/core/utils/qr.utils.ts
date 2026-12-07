/**
 * Compact ISO/IEC 18004 QR Code (Byte mode, ECC Level L, Versions 1–4) generator.
 * Produces real scannable QR SVG path strings with zero external dependencies.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsComputeEcc(data: Uint8Array, eccLen: number): Uint8Array {
  const gen = rsGeneratorPoly(eccLen);
  const res = new Uint8Array(data.length + eccLen);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

interface QrVersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  eccCodewords: number;
  alignCenters: number[];
}

// Version 1-4 ECC Level L specs (single block each)
const QR_SPECS: readonly QrVersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, eccCodewords: 7, alignCenters: [] },
  { version: 2, size: 25, dataCodewords: 34, eccCodewords: 10, alignCenters: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, eccCodewords: 15, alignCenters: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, eccCodewords: 20, alignCenters: [6, 26] },
];

// Precomputed 15-bit format info for ECC L (01) + mask 0..7 with BCH + XOR 0x5412
const FORMAT_INFO_L: readonly number[] = [
  0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976,
];

function placeFinder(grid: Int8Array, size: number, r0: number, c0: number): void {
  for (let dr = -1; dr <= 7; dr++) {
    for (let dc = -1; dc <= 7; dc++) {
      const r = r0 + dr;
      const c = c0 + dc;
      if (r < 0 || r >= size || c < 0 || c >= size) continue;
      const isDark =
        dr >= 0 &&
        dr <= 6 &&
        dc >= 0 &&
        dc <= 6 &&
        (dr === 0 ||
          dr === 6 ||
          dc === 0 ||
          dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
      grid[r * size + c] = isDark ? 1 : 0;
    }
  }
}

function placeAlignment(grid: Int8Array, size: number, r0: number, c0: number): void {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const r = r0 + dr;
      const c = c0 + dc;
      const isDark = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
      grid[r * size + c] = isDark ? 1 : 0;
    }
  }
}

export function buildQrMatrix(text: string): { size: number; modules: Uint8Array } {
  const bytes = new TextEncoder().encode(text);
  const spec =
    QR_SPECS.find(s => bytes.length + 2 <= s.dataCodewords) ?? QR_SPECS[QR_SPECS.length - 1];
  const payload = bytes.slice(0, spec.dataCodewords - 2);

  const bits: number[] = [];
  const pushBits = (val: number, len: number): void => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, 8);
  for (const b of payload) {
    pushBits(b, 8);
  }
  pushBits(0, Math.min(4, spec.dataCodewords * 8 - bits.length));
  while (bits.length % 8 !== 0) {
    bits.push(0);
  }
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (bits.length < spec.dataCodewords * 8) {
    pushBits(padBytes[padIdx % 2], 8);
    padIdx++;
  }

  const data = new Uint8Array(spec.dataCodewords);
  for (let i = 0; i < spec.dataCodewords; i++) {
    let byte = 0;
    for (let b = 0; b < 8; b++) {
      byte = (byte << 1) | bits[i * 8 + b];
    }
    data[i] = byte;
  }

  const ecc = rsComputeEcc(data, spec.eccCodewords);
  const allCodewords = new Uint8Array(data.length + ecc.length);
  allCodewords.set(data);
  allCodewords.set(ecc, data.length);

  const size = spec.size;
  const grid = new Int8Array(size * size).fill(-1);

  placeFinder(grid, size, 0, 0);
  placeFinder(grid, size, 0, size - 7);
  placeFinder(grid, size, size - 7, 0);

  if (spec.alignCenters.length >= 2) {
    const c = spec.alignCenters[spec.alignCenters.length - 1];
    placeAlignment(grid, size, c, c);
  }

  for (let i = 8; i < size - 8; i++) {
    if (grid[6 * size + i] === -1) grid[6 * size + i] = i % 2 === 0 ? 1 : 0;
    if (grid[i * size + 6] === -1) grid[i * size + 6] = i % 2 === 0 ? 1 : 0;
  }
  grid[(4 * spec.version + 9) * size + 8] = 1; // Dark module

  // Reserve format info cells
  for (let i = 0; i < 9; i++) {
    if (grid[8 * size + i] === -1) grid[8 * size + i] = 0;
    if (grid[i * size + 8] === -1) grid[i * size + 8] = 0;
  }
  for (let i = 0; i < 8; i++) {
    if (grid[8 * size + (size - 1 - i)] === -1) grid[8 * size + (size - 1 - i)] = 0;
    if (grid[(size - 1 - i) * size + 8] === -1) grid[(size - 1 - i) * size + 8] = 0;
  }

  // Place data bits (mask 0: (r + c) % 2 === 0)
  const maskId = 0;
  let bitIndex = 0;
  const totalBits = allCodewords.length * 8;
  let dirUp = true;

  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = dirUp ? size - 1 - step : step;
      for (const dc of [0, -1]) {
        const c = col + dc;
        if (grid[r * size + c] !== -1) continue;
        let bit = 0;
        if (bitIndex < totalBits) {
          bit = (allCodewords[bitIndex >> 3] >> (7 - (bitIndex & 7))) & 1;
          bitIndex++;
        }
        if ((r + c) % 2 === 0) {
          bit ^= 1;
        }
        grid[r * size + c] = bit;
      }
    }
    dirUp = !dirUp;
  }

  // Write format info
  const fmt = FORMAT_INFO_L[maskId];
  const fbit = (i: number): number => (fmt >> i) & 1;
  for (let i = 0; i <= 5; i++) grid[8 * size + i] = fbit(14 - i);
  grid[8 * size + 7] = fbit(8);
  grid[8 * size + 8] = fbit(7);
  grid[7 * size + 8] = fbit(6);
  for (let i = 0; i <= 5; i++) grid[(5 - i) * size + 8] = fbit(5 - i);
  for (let i = 0; i <= 7; i++) grid[8 * size + (size - 1 - i)] = fbit(i);
  for (let i = 0; i <= 6; i++) grid[(size - 1 - i) * size + 8] = fbit(14 - i);

  const modules = new Uint8Array(size * size);
  for (let i = 0; i < grid.length; i++) {
    modules[i] = grid[i] === 1 ? 1 : 0;
  }
  return { size, modules };
}

export function buildQrSvgPath(text: string): { size: number; path: string } {
  const { size, modules } = buildQrMatrix(text);
  const parts: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r * size + c] === 1) {
        parts.push(`M${c},${r}h1v1h-1z`);
      }
    }
  }
  return { size, path: parts.join('') };
}
