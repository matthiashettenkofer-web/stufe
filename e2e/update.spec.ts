import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';

const base = process.env.BASE_PATH ?? '/';
const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.webmanifest': 'application/manifest+json',
};

/** Serves what is in the folder right now; `vite preview` only knows the files from its start. */
function serve(dir: string) {
  return createServer((request, response) => {
    const path = new URL(request.url!, 'http://localhost').pathname.slice(base.length) || 'index.html';
    try {
      const body = readFileSync(join(dir, path));
      response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' }).end(body);
    } catch {
      response.writeHead(404).end();
    }
  });
}

/** Publishes a build of the current sources under another commit, as a new deployment would. */
const publish = (outDir: string, commit: string) =>
  execFileSync('npx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir'], { env: { ...process.env, GITHUB_SHA: commit } });

for (const visit of ['beim ersten Besuch', 'bei späteren Besuchen'] as const) {
  test(`eine neue Fassung wird ${visit} gemeldet und auf Knopfdruck mit einem Neuladen aktiv`, async ({ page }) => {
    test.setTimeout(60_000);
    const outDir = mkdtempSync(join(tmpdir(), 'stufe-'));
    publish(outDir, '1111111aaaa');
    const server = serve(outDir).listen(0);
    try {
      await page.goto(`http://localhost:${(server.address() as AddressInfo).port}${base}`);
      await expect(page.getByText(/^Fassung: 1111111, /)).toBeVisible();
      await expect(page.getByText('Offline bereit: ja')).toBeVisible();
      // Only now the service worker controls the page.
      if (visit === 'bei späteren Besuchen') await page.reload();
      await expect(page.getByText('Offline bereit: ja')).toBeVisible();
      await expect(page.getByText('Neue Fassung verfügbar')).toHaveCount(0);

      publish(outDir, '2222222bbbb');
      // The app comes back to the front.
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
      await expect(page.getByText('Neue Fassung verfügbar')).toBeVisible();
      await expect(page.getByText(/^Fassung: 1111111, /)).toBeVisible();
      if (visit === 'bei späteren Besuchen') {
        // Until someone taps the button the old version stays, also after a reload.
        await page.reload();
        await expect(page.getByText(/^Fassung: 1111111, /)).toBeVisible();
      }

      let loads = 0;
      page.on('load', () => loads++);
      await page.getByRole('button', { name: 'Neue Fassung laden' }).click();
      await expect(page.getByText(/^Fassung: 2222222, /)).toBeVisible();
      await expect(page.getByText('Neue Fassung verfügbar')).toHaveCount(0);
      await page.waitForTimeout(500);
      expect(loads).toBe(1);
    } finally {
      server.closeAllConnections();
      server.close();
      rmSync(outDir, { recursive: true, force: true });
    }
  });
}
