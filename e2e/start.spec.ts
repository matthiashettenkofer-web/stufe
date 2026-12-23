import { expect, test } from '@playwright/test';

test('startet offline nach dem ersten Besuch', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Etappe 0' })).toBeVisible();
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
