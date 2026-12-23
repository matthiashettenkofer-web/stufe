import 'fake-indexeddb/auto';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { db, requestPersistence } from './db';

afterEach(() => vi.unstubAllGlobals());

test('probe speichert Einträge mit fortlaufender id', async () => {
  const id = await db.probe.add({ createdAt: '2026-01-02T10:00:00.000Z' });
  expect(await db.probe.get(id!)).toEqual({ id, createdAt: '2026-01-02T10:00:00.000Z' });
});

describe('requestPersistence', () => {
  const storage = (persist: () => Promise<boolean>) => vi.stubGlobal('navigator', { storage: { persist } });

  test.each([true, false])('gibt die Antwort des Browsers weiter: %s', async (granted) => {
    storage(async () => granted);
    expect(await requestPersistence()).toBe(granted);
  });

  test('ist false, wenn der Browser keinen Speicherschutz kennt', async () => {
    vi.stubGlobal('navigator', {});
    expect(await requestPersistence()).toBe(false);
  });

  test('ist false, wenn die Anfrage scheitert', async () => {
    storage(async () => { throw new Error('denied'); });
    expect(await requestPersistence()).toBe(false);
  });
});
