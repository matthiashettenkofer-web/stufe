// Data goes to and from Apple Health through two shortcuts; see docs/kurzbefehle.md.

export type HealthExport = {
  date: string;
  kcal?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  weightKg?: number;
};

export type HealthSample = { kind: 'weight' | 'activeEnergy'; date: string; value: number };

const KINDS = new Map<string, HealthSample['kind']>([
  ['gewicht', 'weight'],
  ['aktiv', 'activeEnergy'],
]);

export function buildShortcutUrl(name: string, data: HealthExport): string {
  return `shortcuts://run-shortcut?name=${encodeURIComponent(name)}&input=text&text=${encodeURIComponent(JSON.stringify(data))}`;
}

/**
 * Reads a non-negative number with decimal comma or point, also "1.234,5".
 * Returns null for anything else, including "1.234", which could mean 1234 or 1,234.
 */
export function parseDecimal(text: string): number | null {
  const s = text.trim();
  const grouped = /^[1-9]\d{0,2}(\.\d{3})+,\d+$/.test(s);
  const plain = /^\d+([.,]\d+)?$/.test(s) && !/^[1-9]\d{0,2}\.\d{3}$/.test(s);
  if (!grouped && !plain) return null;
  const value = Number((grouped ? s.replaceAll('.', '') : s).replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

function isCalendarDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  // Days such as 30 February roll over into the next month, so compare the round trip.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

function parseLine(line: string): HealthSample | null {
  const [name, date, number, ...rest] = line.split(';').map((part) => part.trim());
  const kind = KINDS.get(name!.toLowerCase());
  const value = parseDecimal(number ?? '');
  if (!kind || !date || !isCalendarDate(date) || !value || rest.length) return null;
  return { kind, date, value };
}

/** One sample per line: `gewicht;2026-01-02;82,4` or `aktiv;2026-01-02;512`. */
export function parseHealthText(text: string): { samples: HealthSample[]; rejected: string[] } {
  const samples = new Map<string, HealthSample>();
  const rejected: string[] = [];
  for (const line of text.split(/\r\n?|\n/).map((l) => l.trim())) {
    if (!line) continue;
    const sample = parseLine(line);
    if (sample) samples.set(`${sample.kind};${sample.date};${sample.value}`, sample);
    else rejected.push(line);
  }
  return { samples: [...samples.values()], rejected };
}
