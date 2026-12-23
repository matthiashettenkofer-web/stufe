import { describe, expect, test } from 'vitest';
import { buildShortcutUrl, parseDecimal, parseHealthText } from './healthBridge';

const weight = (value: number, date = '2026-01-02') => ({ kind: 'weight', date, value });

describe('buildShortcutUrl', () => {
  test('startet den Kurzbefehl mit JSON als Texteingabe', () => {
    const url = buildShortcutUrl('Stufe an Health', { date: '2026-01-02', kcal: 640, weightKg: 82.4 });
    expect(url.startsWith('shortcuts://run-shortcut?name=Stufe%20an%20Health&input=text&text=')).toBe(true);
    expect(JSON.parse(decodeURIComponent(url.split('&text=')[1]!)))
      .toEqual({ date: '2026-01-02', kcal: 640, weightKg: 82.4 });
  });
});

describe('parseHealthText', () => {
  test('liest Gewicht und Aktivkalorien, auch mit Dezimalkomma', () => {
    expect(parseHealthText('gewicht;2026-01-02;82,4\naktiv;2026-01-02;512')).toEqual({
      samples: [weight(82.4), { kind: 'activeEnergy', date: '2026-01-02', value: 512 }],
      rejected: [],
    });
  });

  test('nimmt Dezimalpunkt, Leerzeichen, Großschreibung, Leerzeilen und Windows-Zeilenenden hin', () => {
    expect(parseHealthText('\r\n  Gewicht ; 2026-01-02 ; 82.4  \r\n\r\n')).toEqual({ samples: [weight(82.4)], rejected: [] });
  });

  test('meldet fremden Text als abgelehnt', () => {
    expect(parseHealthText('Hallo Welt')).toEqual({ samples: [], rejected: ['Hallo Welt'] });
  });

  test('überspringt nur gleiche Art, gleichen Tag und gleichen Wert', () => {
    expect(parseHealthText('gewicht;2026-01-02;82,4\ngewicht;2026-01-02;82,4').samples).toHaveLength(1);
    expect(parseHealthText('gewicht;2026-01-02;82,4\ngewicht;2026-01-02;82.40').samples).toHaveLength(1);
    const different = 'gewicht;2026-01-02;82,4\ngewicht;2026-01-03;82,4\ngewicht;2026-01-02;82,5\naktiv;2026-01-02;82,4';
    expect(parseHealthText(different).samples).toHaveLength(4);
  });

  test.each([
    'gewicht;2026-13-40;82,4',
    'gewicht;2026-02-30;82,4',
    'gewicht;2025-02-29;82,4',
    'gewicht;02.01.2026;82,4',
    'gewicht;2026-01-02;0',
    'gewicht;2026-01-02;-3',
    'gewicht;2026-01-02;',
    'gewicht;2026-01-02;82,4 kg',
    'gewicht;2026-01-02;82,4;5',
    'gewicht;2026-01-02',
    'puls;2026-01-02;60',
    'constructor;2026-01-02;60',
  ])('lehnt „%s“ ab', (line) => {
    expect(parseHealthText(line)).toEqual({ samples: [], rejected: [line] });
  });

  test('nimmt den Schalttag an', () => {
    expect(parseHealthText('gewicht;2028-02-29;82,4').samples).toEqual([weight(82.4, '2028-02-29')]);
  });
});

describe('parseDecimal', () => {
  test.each([
    ['82,4', 82.4],
    ['82.4', 82.4],
    [' 512 ', 512],
    ['1234,5', 1234.5],
    ['1.234,5', 1234.5],
    ['0.125', 0.125],
    ['512,345', 512.345],
  ])('liest „%s“ als %d', (text, value) => {
    expect(parseDecimal(text)).toBe(value);
  });

  // "1.234" may mean 1234 or 1,234, so it is not guessed.
  test.each(['1.234', '1,234.5', '1.234.567', '1 234', '12.34,5', '1e3', 'abc', '', '9'.repeat(400)])(
    'lehnt „%s“ ab',
    (text) => {
      expect(parseDecimal(text)).toBeNull();
    },
  );
});
