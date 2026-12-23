/** Checks the check digit of EAN-8, UPC-A and EAN-13; UPC-A becomes EAN-13. */
export function normalizeBarcode(raw: string): string | null {
  const code = raw.replace(/\s/g, '');
  if (!/^(\d{8}|\d{12}|\d{13})$/.test(code)) return null;
  // GS1 weights 3 and 1, counted from the right; with the check digit the sum ends in 0.
  const sum = [...code].reverse().reduce((s, digit, i) => s + Number(digit) * (i % 2 ? 3 : 1), 0);
  if (sum % 10 !== 0) return null;
  return code.length === 12 ? `0${code}` : code;
}

/** True once a code equals the hit before it, which filters single misreads. */
export function repeated(): (code: string) => boolean {
  let last: string | null = null;
  return (code) => {
    const same = code === last;
    last = code;
    return same;
  };
}
