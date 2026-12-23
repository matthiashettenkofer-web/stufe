import { expect, test, type Page } from '@playwright/test';

const NOT_HEALTH = 'Das ist kein Text aus dem Health-Kurzbefehl';

// shortcuts:// cannot open here; the navigation is recorded and cancelled instead.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const opened: string[] = [];
    Object.assign(window, { opened });
    (window as unknown as { navigation: EventTarget }).navigation.addEventListener('navigate', (event) => {
      const { url } = (event as unknown as { destination: { url: string } }).destination;
      if (!url.startsWith('shortcuts:')) return;
      opened.push(url);
      event.preventDefault();
    });
  });
  await page.goto('./#/test/health');
});

const opened = (page: Page) => page.evaluate(() => (window as unknown as { opened: string[] }).opened);
const payload = (url: string) => JSON.parse(decodeURIComponent(url.split('&text=')[1]!));
const send = (page: Page) => page.getByRole('button', { name: 'An Health senden' });
const field = (page: Page, name: string) => page.getByRole('textbox', { name });

async function check(page: Page, text: string) {
  await field(page, 'Text aus dem Kurzbefehl').fill(text);
  await page.getByRole('button', { name: 'Text prüfen' }).click();
}

test('sendet nur die ausgefüllten Felder und nimmt Dezimalkomma', async ({ page }) => {
  await expect(field(page, 'Kalorien (kcal)')).toHaveValue('1');
  await expect(field(page, 'Gewicht (kg)')).toHaveValue('');
  await field(page, 'Gewicht (kg)').fill('82,4');
  await send(page).click();
  const [url, ...more] = await opened(page);
  expect(more).toEqual([]);
  expect(url).toMatch(/^shortcuts:\/\/run-shortcut\?name=Stufe%20an%20Health&input=text&text=/);
  const today = await page.evaluate(() => new Date().toLocaleDateString('sv-SE'));
  expect(payload(url!)).toEqual({ date: today, kcal: 1, weightKg: 82.4 });
});

test('sendet nichts, wenn alle Felder leer oder ein Wert unlesbar ist', async ({ page }) => {
  await field(page, 'Kalorien (kcal)').fill('');
  await send(page).click();
  await expect(page.getByRole('alert')).toHaveText('Trage mindestens einen Wert ein.');
  await field(page, 'Gewicht (kg)').fill('1.234');
  await send(page).click();
  await expect(page.getByRole('alert')).toContainText('Gewicht (kg)');
  expect(await opened(page)).toEqual([]);
  await expect(page.getByText('Hat es geklappt?')).toHaveCount(0);
});

test('die Rückfrage übersteht ein Neuladen, Ja markiert als gesendet', async ({ page }) => {
  await send(page).click();
  await expect(page.getByText('Hat es geklappt?')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Hat es geklappt?')).toBeVisible();
  await expect(send(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Ja', exact: true }).click();
  await expect(page.getByText('Als gesendet markiert')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Hat es geklappt?')).toHaveCount(0);
});

test('Nein zeigt Hilfe und erlaubt erneutes Senden', async ({ page }) => {
  await send(page).click();
  await page.getByRole('button', { name: 'Nein', exact: true }).click();
  await expect(page.getByText('genau „Stufe an Health“ heißen')).toBeVisible();
  await send(page).click();
  expect(await opened(page)).toHaveLength(2);
});

test('fremder Text wird gemeldet und nicht übernommen', async ({ page }) => {
  await check(page, 'Hallo Welt');
  await expect(page.getByRole('alert')).toHaveText(NOT_HEALTH);
  await expect(page.getByRole('listitem').filter({ hasText: 'Hallo Welt' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Übernehmen' })).toHaveCount(0);
});

test('Vorschau mit abgelehnten Zeilen, erst Übernehmen übernimmt', async ({ page }) => {
  await check(page, 'gewicht;2026-01-02;82,4\naktiv;2026-01-02;1234,5\ngewicht;2026-02-30;80');
  await expect(page.locator('dt:text-is("Gewicht am 02.01.2026") + dd')).toHaveText('82,4 kg');
  await expect(page.locator('dt:text-is("Aktivkalorien am 02.01.2026") + dd')).toHaveText('1.234,5 kcal');
  await expect(page.getByRole('listitem').filter({ hasText: 'gewicht;2026-02-30;80' })).toBeVisible();
  await expect(page.getByText('Übernommen')).toHaveCount(0);
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByText('Übernommen: 2 Werte')).toBeVisible();
});

test('fügt aus der Zwischenablage ein', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => navigator.clipboard.writeText('gewicht;2026-01-02;82,4\r\n'));
  await page.getByRole('button', { name: 'Aus Health einfügen' }).click();
  await expect(page.locator('dt:text-is("Gewicht am 02.01.2026") + dd')).toHaveText('82,4 kg');
  await expect(page.getByRole('button', { name: 'Übernehmen' })).toBeVisible();
});

test('verweigerte Zwischenablage führt zum Textfeld', async ({ page }) => {
  await page.evaluate(() => {
    navigator.clipboard.readText = async () => {
      throw new DOMException('denied', 'NotAllowedError');
    };
  });
  await page.getByRole('button', { name: 'Aus Health einfügen' }).click();
  await expect(page.getByRole('alert')).toContainText('Zwischenablage');
  await expect(field(page, 'Text aus dem Kurzbefehl')).toBeFocused();
});

test('sendet auch, wenn sich nichts speichern lässt', async ({ page }) => {
  await page.evaluate(() => {
    Storage.prototype.setItem = Storage.prototype.removeItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await send(page).click();
  expect(await opened(page)).toHaveLength(1);
  await page.getByRole('button', { name: 'Ja', exact: true }).click();
  await expect(page.getByText('Als gesendet markiert')).toBeVisible();
});

test('Überschriften heißen wie die Kurzbefehle, die Hilfe nennt Namen und Anleitung', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 2, name: 'Stufe an Health' })).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 2, name: 'Health an Stufe' })).toHaveCount(1);
  await page.getByText('Kurzbefehle einrichten').click();
  await expect(page.getByText('Die Namen müssen genau stimmen')).toBeVisible();
  const repository = process.env.GITHUB_REPOSITORY;
  const link = page.getByRole('link', { name: 'Ausführliche Anleitung' });
  if (repository) {
    await expect(link).toHaveAttribute('href', `https://github.com/${repository}/blob/main/docs/kurzbefehle.md`);
  } else {
    await expect(link).toHaveCount(0);
    await expect(page.getByText('docs/kurzbefehle.md')).toBeVisible();
  }
});
