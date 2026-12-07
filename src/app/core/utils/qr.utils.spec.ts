import { describe, expect, it } from 'vitest';
import { buildQrMatrix, buildQrSvgPath } from './qr.utils';

describe('qr.utils', () => {
  it('builds a valid Version 1 or 2 QR matrix for item URLs', () => {
    const matrix = buildQrMatrix('/inventory/abc12345');
    expect(matrix.size).toBeGreaterThanOrEqual(21);
    expect(matrix.modules.length).toBe(matrix.size * matrix.size);
    // Top-left finder pattern corner is always dark
    expect(matrix.modules[0]).toBe(1);
  });

  it('produces an SVG path string with dark modules', () => {
    const svg = buildQrSvgPath('/inventory/item-42');
    expect(svg.path).toContain('M0,0h1v1h-1z');
  });
});
