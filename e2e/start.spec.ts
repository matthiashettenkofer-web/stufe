import { expect, test, type Page } from '@playwright/test';

/** Makes the page believe it was opened from the home screen icon. */
const asInstalledApp = (page: Page) =>
  page.addInitScript(() => {
    const original = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      query.includes('display-mode: standalone')
        ? Object.assign(new EventTarget(), { matches: true, media: query }) as MediaQueryList
        : original(query);
  });

test('startet offline nach dem ersten Besuch', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Etappe 0' })).toBeVisible();
  await expect(page.getByText('Offline bereit: ja')).toBeVisible();
  await page.getByRole('link', { name: 'Lizenzen' }).click();
  await expect(page.getByText('Copyright (c) Meta Platforms, Inc. and affiliates.').first()).toBeVisible();
});

test('gespeicherter Eintrag bleibt nach Neuladen', async ({ page }) => {
  await page.goto('./#/test/speicher');
  await page.getByRole('button', { name: 'Testeintrag speichern' }).click();
  await expect(page.getByText('1 Eintrag')).toBeVisible();
  await page.reload();
  await expect(page.getByText('1 Eintrag')).toBeVisible();
});

test('Startseite verlinkt alle Seiten und jede führt zurück', async ({ page }) => {
  await page.goto('./');
  const pages = [
    ['Speichertest', '#/test/speicher'],
    ['Barcode-Scan', '#/test/barcode'],
    ['Apple Health', '#/test/health'],
    ['Heute', '#/muster/heute'],
    ['Essen', '#/muster/essen'],
    ['Training', '#/muster/training'],
    ['Übungsbilder', '#/muster/bilder'],
    ['Lizenzen', '#/lizenzen'],
  ];
  for (const [name, hash] of pages) {
    await page.getByRole('link', { name }).click();
    await expect(page).toHaveURL(new RegExp(`${hash}$`));
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await page.getByRole('link', { name: 'Zurück' }).click();
    await expect(page.getByRole('heading', { name: 'Etappe 0' })).toBeVisible();
  }
});

test('ist als App installierbar', async ({ page, request }) => {
  await page.goto('./');
  const manifestUrl = await page.locator('link[rel="manifest"]').evaluate((el: HTMLLinkElement) => el.href);
  const manifest = await (await request.get(manifestUrl)).json();
  expect(manifest).toMatchObject({ display: 'standalone', lang: 'de' });
  expect(manifest.start_url).toBe(new URL('./', page.url()).pathname);

  const touchIcon = await page.locator('link[rel="apple-touch-icon"]').evaluate((el: HTMLLinkElement) => el.href);
  const icons = [
    { url: touchIcon, size: 180 },
    ...[192, 512].map((size) => {
      const icon = manifest.icons.find((i: { sizes: string }) => i.sizes === `${size}x${size}`);
      return { url: new URL(icon.src, manifestUrl).href, size };
    }),
  ];
  for (const { url, size } of icons) {
    const png = await (await request.get(url)).body();
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size]);
  }
});

test('im Browser: Hinweis auf die Installation, auch im Speichertest', async ({ page }) => {
  for (const url of ['./', './#/test/speicher']) {
    await page.goto(url);
    await expect(page.getByText('Installiere die App zuerst')).toBeVisible();
    await expect(page.getByText('eigenen Speicher')).toBeVisible();
  }
  await page.goto('./#/');
  await expect(page.getByText('Geöffnet als: Browser')).toBeVisible();
});

test('als installierte App: kein Hinweis auf die Installation', async ({ page }) => {
  await asInstalledApp(page);
  await page.goto('./');
  await expect(page.getByText('Geöffnet als: installierte App')).toBeVisible();
  await expect(page.getByText('Installiere die App zuerst')).toHaveCount(0);
  await page.getByRole('link', { name: 'Speichertest' }).click();
  await expect(page.getByRole('button', { name: 'Testeintrag speichern' })).toBeVisible();
  await expect(page.getByText('Installiere die App zuerst')).toHaveCount(0);
});

test('zeigt die Fassung mit Zeitpunkt', async ({ page }) => {
  await page.goto('./');
  const commit = process.env.GITHUB_SHA?.slice(0, 7) ?? 'lokal';
  await expect(page.getByText(new RegExp(`^Fassung: ${commit}, \\d\\d\\.\\d\\d\\.\\d{4}, \\d\\d:\\d\\d$`))).toBeVisible();
});

test('Offline-Status: noch nicht, dann Fehler mit Namen', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.serviceWorker.register = () =>
      new Promise((_, reject) => {
        Object.assign(window, { rejectRegister: () => reject(new DOMException('blocked', 'SecurityError')) });
      });
  });
  await page.goto('./');
  await expect(page.getByText('Offline bereit: noch nicht')).toBeVisible();
  await page.evaluate(() => (window as unknown as { rejectRegister: () => void }).rejectRegister());
  await expect(page.getByText('Offline bereit: Fehler: SecurityError')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('Offline-Status: ein Service Worker, der sich nicht installieren lässt, ist ein Fehler', async ({ page, context }) => {
  // One file of the precache is missing.
  await context.route('**/icons/icon-512.png*', (route) => route.fulfill({ status: 404 }));
  await page.goto('./');
  await expect(page.getByText('Offline bereit: Fehler: InstallError')).toBeVisible();
});

test('Speichertest zeigt einen Strich, wenn das Laden scheitert', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
  });
  await page.goto('./#/test/speicher');
  await expect(page.getByRole('alert')).toContainText('Der Speicher ist nicht erreichbar');
  await expect(page.locator('dt:text-is("Gespeichert") + dd')).toHaveText('–');
});

test.describe('Fehler werden sichtbar', () => {
  const panel = (page: Page) => page.getByRole('alert').filter({ hasText: 'Etwas ist schiefgelaufen' });

  test('unbehandelte Fehler und Ablehnungen, Seite bleibt stehen', async ({ page }) => {
    await page.goto('./');
    await page.evaluate(() => { setTimeout(() => { throw new RangeError('kaputt eins'); }); });
    await expect(panel(page)).toContainText('RangeError: kaputt eins');
    await page.evaluate(() => { void Promise.reject(new TypeError('kaputt zwei')); });
    await expect(panel(page)).toContainText('TypeError: kaputt zwei');
    await expect(panel(page)).toHaveCount(1);
    await expect(page.getByRole('heading', { name: 'Etappe 0' })).toBeVisible();
    await page.getByRole('button', { name: 'Neu laden' }).click();
    await expect(panel(page)).toHaveCount(0);
  });

  test('ein Fehler beim Zeichnen lässt keine leere Seite zurück', async ({ page }) => {
    // The figures ask for reduced motion while they are drawn.
    await page.addInitScript(() => {
      const original = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        if (query.includes('reduced-motion')) throw new Error('kein matchMedia');
        return original(query);
      };
    });
    await page.goto('./#/muster/bilder');
    await expect(panel(page)).toContainText('Error: kein matchMedia');
    await expect(page.getByRole('button', { name: 'Neu laden' })).toBeVisible();
  });
});
