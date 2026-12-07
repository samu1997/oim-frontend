import { describe, expect, it } from 'vitest';
import { buildCsvString, escapeCsvCell } from './export.utils';

describe('export.utils', () => {
  it('escapes commas and quotes per RFC-4180', () => {
    expect(escapeCsvCell('Paper, A4')).toBe('"Paper, A4"');
    expect(escapeCsvCell('Say "Hi"')).toBe('"Say ""Hi"""');
  });

  it('neutralizes formula injection prefixes', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+cmd')).toBe("'+cmd");
    expect(escapeCsvCell('-1+1')).toBe("'-1+1");
    expect(escapeCsvCell('@evil')).toBe("'@evil");
  });

  it('builds CRLF-delimited CSV output', () => {
    const csv = buildCsvString(['Name', 'Qty'], [['Pen', 10]]);
    expect(csv).toBe('Name,Qty\r\nPen,10');
  });
});
