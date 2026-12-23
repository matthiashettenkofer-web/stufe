import { useEffect, useState, useSyncExternalStore } from 'react';
import { BEISPIELTAG, EINHEIT, GEWICHTE, UHRZEIT, type Satz } from './beispiel';
import type { Eintrag } from './rechnen';

export const KARTEN = {
  kalorien: 'Kalorien',
  makros: 'Makros',
  fasten: 'Fasten',
  training: 'Training',
  gewicht: 'Gewicht',
  wasser: 'Wasser',
};

export type KartenId = keyof typeof KARTEN;

/** All times are seconds since midnight of the example day. */
type Zustand = {
  eintraege: Eintrag[];
  wasser: number;
  gewicht: number;
  fastenSeit: number | null;
  karten: { id: KartenId; sichtbar: boolean }[];
  uebung: number;
  saetze: Satz[][];
  trainingSeit: number | null;
  trainingBis: number | null;
  /** While paused, `endet` is null and `rest` holds the remaining seconds. */
  pause: { dauer: number; endet: number | null; rest: number } | null;
};

const loaded = Date.now();
export const jetzt = () => UHRZEIT + (Date.now() - loaded) / 1000;

// Shared by the three samples and kept in memory only.
let state: Zustand = {
  eintraege: BEISPIELTAG,
  wasser: 1.25,
  gewicht: GEWICHTE.at(-1)!,
  fastenSeit: null,
  karten: (Object.keys(KARTEN) as KartenId[]).map((id) => ({ id, sichtbar: true })),
  uebung: 0,
  saetze: EINHEIT.uebungen.map((u) => Array.from({ length: u.saetze }, () => ({ wdh: u.wdh, kg: u.kg, fertig: false }))),
  trainingSeit: null,
  trainingBis: null,
  pause: null,
};

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useZustand = () => useSyncExternalStore(subscribe, () => state);

export function aendern(change: (current: Zustand) => Partial<Zustand>) {
  state = { ...state, ...change(state) };
  listeners.forEach((listener) => listener());
}

/** The current time; draws again every quarter second while `running`. */
export function useJetzt(running = true): number {
  const [, draw] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => draw((n) => n + 1), 250);
    return () => clearInterval(id);
  }, [running]);
  // Read on every drawing, so that no old time shows after a pause.
  return jetzt();
}
