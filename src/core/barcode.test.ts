import { describe, expect, it } from 'vitest';
import { normalizeBarcode, repeated } from './barcode';

describe('normalizeBarcode', () => {
  it('nimmt gültige EAN-13 und EAN-8 an', () => {
    expect(normalizeBarcode('4006381333931')).toBe('4006381333931');
    expect(normalizeBarcode('96385074')).toBe('96385074');
  });

  it('macht aus UPC-A eine EAN-13', () => {
    expect(normalizeBarcode('036000291452')).toBe('0036000291452');
  });

  it('ignoriert Leerzeichen aus der Eingabe', () => {
    expect(normalizeBarcode(' 4 006381 333931 ')).toBe('4006381333931');
  });

  it('lehnt falsche Prüfziffer, Länge und Zeichen ab', () => {
    for (const raw of ['4006381333932', '96385075', '036000291453', 'abc', '', '1234', '40063813339310', '400638133393x']) {
      expect(normalizeBarcode(raw), raw).toBeNull();
    }
  });
});

describe('repeated', () => {
  it('zählt einen Code erst beim zweiten gleichen Treffer in Folge', () => {
    const seen = repeated();
    expect(seen('96385074')).toBe(false);
    expect(seen('4006381333931')).toBe(false);
    expect(seen('96385074')).toBe(false);
    expect(seen('96385074')).toBe(true);
  });
});
