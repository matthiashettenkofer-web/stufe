import { Dexie, type EntityTable } from 'dexie';

export interface Probe {
  id?: number;
  createdAt: string;
}

export const db = new Dexie('stufe') as Dexie & { probe: EntityTable<Probe, 'id'> };

db.version(1).stores({ probe: '++id' });

/** Asks the browser not to evict the app's data. False if refused or unsupported. */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
