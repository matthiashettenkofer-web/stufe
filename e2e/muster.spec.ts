import { expect, test, type Page } from '@playwright/test';

const pages = ['heute', 'essen', 'training'] as const;
const tab = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Bereiche' }).getByRole('link', { name, exact: true });
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });

/** No sideways scrolling, and every control that can be tapped is at least 44 × 44 px. */
async function expectSoundLayout(page: Page) {
  const problems = await page.evaluate(() => {
    const found: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth) found.push(`page is ${root.scrollWidth} px wide`);
    const scope = document.querySelector('dialog[open]') ?? document;
    if (scope instanceof HTMLElement && scope.scrollWidth > scope.clientWidth) found.push('dialog scrolls sideways');
    for (const el of scope.querySelectorAll<HTMLElement>('button, a[href], input, summary')) {
      const { width, height, left, right } = el.getBoundingClientRect();
      if (!width) continue;
      const name = el.getAttribute('aria-label') ?? el.textContent ?? el.id;
      if (width < 43.99 || height < 43.99) found.push(`${name}: ${width} × ${height}`);
      if (el.tagName !== 'INPUT' && el.scrollWidth > el.clientWidth + 1) found.push(`${name}: text does not fit`);
      if (left < -0.5 || right > root.clientWidth + 0.5) found.push(`${name} is cut off`);
    }
    return found;
  });
  expect(problems).toEqual([]);
}

for (const [width, height] of [[390, 844], [375, 667], [430, 932]] as const) {
  test(`all samples fit ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const name of pages) {
      await page.goto(`#/muster/${name}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectSoundLayout(page);
    }
    await page.goto('#/muster/essen');
    await button(page, 'Essen hinzufügen').click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectSoundLayout(page);
    await page.getByRole('dialog').getByRole('button', { name: /^Magerquark/ }).first().click();
    await expectSoundLayout(page);
  });
}

test('samples stay usable with larger text', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  for (const name of pages) {
    await page.goto(`#/muster/${name}`);
    await page.evaluate(() => { document.documentElement.style.fontSize = '24px'; });
    await expectSoundLayout(page);
  }
  await button(page, 'Satz 1 abschließen').click();
  await expect(page.getByRole('timer', { name: 'Pause' })).toBeVisible();
  await expectSoundLayout(page);

  await tab(page, 'Essen').click();
  await button(page, 'Zu Snacks hinzufügen').click();
  await expectSoundLayout(page);
});

test('tab bar switches between the samples and marks what is missing', async ({ page }) => {
  await page.goto('#/muster/heute');
  for (const name of ['Essen', 'Training', 'Heute']) {
    await tab(page, name).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(tab(page, name)).toHaveAttribute('aria-current', 'page');
  }
  for (const name of ['Fasten', 'Verlauf', 'Einstellungen']) {
    const missing = page.getByRole('button', { name: `${name}, folgt später` });
    await expect(missing).toHaveAttribute('aria-disabled', 'true');
    await expect(missing.getByText('folgt', { exact: true })).toBeVisible();
    await missing.click({ force: true });
    await expect(page.getByRole('status')).toContainText(name);
  }
});

test('adding food changes the totals on Essen and Heute and can be undone', async ({ page }) => {
  await page.goto('#/muster/essen');
  const left = page.getByTestId('kcal');
  await expect(left).toHaveText('914 kcal übrig');

  await button(page, 'Zu Snacks hinzufügen').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: 'Snacks' })).toHaveAttribute('aria-pressed', 'true');
  for (const name of ['Barcode scannen', 'Zuletzt', 'Favoriten', 'Rezepte', 'Eigene', 'Nur Kalorien', 'Neues Lebensmittel']) {
    await expect(dialog.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await expect(dialog.getByRole('searchbox', { name: 'Lebensmittel suchen' })).toBeVisible();

  // 250 g with 67 kcal per 100 g.
  await dialog.getByRole('button', { name: 'Magerquark, 250 g hinzufügen' }).click();
  await expect(dialog.getByRole('status')).toContainText('Magerquark');
  await dialog.getByRole('button', { name: 'Fertig' }).click();
  await expect(dialog).toBeHidden();
  await expect(left).toHaveText('746 kcal übrig');

  await tab(page, 'Heute').click();
  await expect(page.getByTestId('kcal')).toHaveText('746 kcal übrig');

  await tab(page, 'Essen').click();
  await page.getByRole('button', { name: /^Magerquark/ }).click();
  await dialog.getByRole('button', { name: 'Entfernen' }).click();
  await expect(left).toHaveText('914 kcal übrig');
});

test('amount, missing nutrients, search and going over the goal', async ({ page }) => {
  await page.goto('#/muster/essen');
  await button(page, 'Zu Abend hinzufügen').click();
  const dialog = page.getByRole('dialog');

  await dialog.getByRole('searchbox').fill('vollkorn');
  await dialog.getByRole('button', { name: /^Vollkornbrot/ }).first().click();
  await expect(dialog.getByRole('definition').filter({ hasText: 'keine Angabe' })).toHaveCount(1);
  const amount = dialog.getByRole('textbox', { name: /^Menge/ });
  const before = await dialog.getByTestId('amount-kcal').textContent();
  await dialog.getByRole('button', { name: 'Menge erhöhen' }).click();
  await expect(dialog.getByTestId('amount-kcal')).not.toHaveText(before!);
  await amount.fill('abc');
  await expect(dialog.getByRole('button', { name: 'Zu Abend hinzufügen' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Zurück zur Auswahl' }).click();

  await dialog.getByRole('button', { name: 'Nur Kalorien' }).click();
  await dialog.getByRole('textbox', { name: 'Kalorien (kcal)' }).fill('1.040');
  await dialog.getByRole('button', { name: 'Zu Abend hinzufügen' }).click();
  await dialog.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByTestId('kcal')).toHaveText('126 kcal über dem Ziel');
  await expect(page.getByText('1 Eintrag ohne vollständige Nährwerte')).toBeVisible();
});

test('today: fasting, water, weight and cards respond', async ({ page }) => {
  await page.goto('#/muster/heute');
  const timer = page.getByTestId('fasting');
  const shown = await timer.textContent();
  await expect.poll(() => timer.textContent()).not.toBe(shown);
  await button(page, 'Jetzt fasten').click();
  await expect(timer).toHaveText(/^0:00:0\d$/);
  await button(page, 'Fasten beenden').click();
  await expect(timer).toHaveText(/^4:\d\d:\d\d$/);

  await expect(page.getByTestId('water')).toHaveText('1,25 l');
  await button(page, '250 ml Wasser hinzufügen').click();
  await expect(page.getByTestId('water')).toHaveText('1,5 l');

  await button(page, 'Gewicht eintragen').click();
  await page.getByRole('button', { name: '0,1 kg weniger' }).click();
  await button(page, 'Gewicht speichern').click();
  await expect(page.getByTestId('weight')).toHaveText('74,5 kg');

  await button(page, 'Karten anpassen').click();
  await page.getByRole('checkbox', { name: 'Wasser' }).uncheck();
  await page.getByRole('button', { name: 'Gewicht nach oben' }).click();
  await button(page, 'Fertig').click();
  await expect(page.getByTestId('water')).toBeHidden();
  const order = await page.getByRole('main').getByRole('heading', { level: 2 }).allTextContents();
  expect(order.indexOf('Gewicht')).toBeLessThan(order.indexOf('Training'));
});

test('ticking off a set starts the rest timer', async ({ page }) => {
  await page.goto('#/muster/training');
  await page.getByRole('button', { name: 'Eine Wiederholung mehr' }).click();
  await page.getByRole('button', { name: 'Schwerere Kugel' }).click();
  await button(page, 'Satz 1 abschließen').click();
  await expect(page.getByRole('button', { name: 'Satz 1, 16 × 20 kg, erledigt' })).toBeVisible();

  const rest = page.getByRole('timer', { name: 'Pause' });
  await expect(rest).toHaveText('1:30');
  await expect.poll(() => rest.textContent()).not.toBe('1:30');
  await button(page, 'Pause anhalten').click();
  const stopped = await rest.textContent();
  await page.waitForTimeout(1300);
  await expect(rest).toHaveText(stopped!);
  await button(page, 'Pause fortsetzen').click();
  await expect.poll(() => rest.textContent()).not.toBe(stopped);
  await button(page, 'Überspringen').click();
  await expect(rest).toBeHidden();
  // The last values are carried over.
  await expect(page.getByRole('button', { name: 'Satz 2, 16 × 20 kg, offen' })).toHaveAttribute('aria-pressed', 'true');

  await tab(page, 'Heute').click();
  await expect(page.getByText('1 von 13 Sätzen erledigt')).toBeVisible();
});

test('a set can be reopened and the whole unit finished', async ({ page }) => {
  await page.goto('#/muster/training');
  await button(page, 'Satz 1 abschließen').click();
  await button(page, 'Überspringen').click();
  await page.getByRole('button', { name: 'Satz 1, 15 × 16 kg, erledigt' }).click();
  await button(page, 'Satz 1 wieder öffnen').click();
  await expect(page.getByRole('button', { name: 'Satz 1, 15 × 16 kg, offen' })).toBeVisible();

  for (const [sets, next] of [[4, 'Weiter zu Liegestütz'], [3, 'Weiter zu Klimmzug'], [3, 'Weiter zu Get-up'], [3, 'Training beenden']] as const) {
    for (let n = 1; n <= sets; n++) {
      await button(page, `Satz ${n} abschließen`).click();
      await button(page, 'Überspringen').click();
    }
    await button(page, next).click();
  }
  await expect(page.getByRole('heading', { name: 'Ganzkörper B beendet' })).toBeVisible();
  await page.getByRole('link', { name: 'Zu Heute' }).click();
  await expect(page.getByText('13 von 13 Sätzen erledigt')).toBeVisible();
});

test('a food with only some macros is named as incomplete', async ({ page }) => {
  await page.goto('#/muster/essen');
  await expect(page.getByText(/ohne vollständige Nährwerte/)).toBeHidden();
  await button(page, 'Zu Abend hinzufügen').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Neues Lebensmittel' }).click();
  await dialog.getByRole('textbox', { name: 'Name' }).fill('Eintopf');
  await dialog.getByRole('textbox', { name: 'Kalorien (kcal)' }).fill('90');
  await dialog.getByRole('textbox', { name: 'Eiweiß (g)' }).fill('6');
  await dialog.getByRole('button', { name: 'Weiter zur Menge' }).click();
  await dialog.getByRole('button', { name: 'Zu Abend hinzufügen' }).click();
  await dialog.getByRole('button', { name: 'Fertig' }).click();

  await expect(page.getByTestId('kcal')).toHaveText('824 kcal übrig');
  await expect(page.getByText('1 Eintrag ohne vollständige Nährwerte')).toBeVisible();
  await tab(page, 'Heute').click();
  await expect(page.getByText('1 Eintrag ohne vollständige Nährwerte')).toBeVisible();
});

test('totals say "keine Angabe" when no entry has the value, and 0 on an empty day', async ({ page }) => {
  await page.goto('#/muster/essen');
  const dialog = page.getByRole('dialog');
  for (const name of ['Haferflocken', 'Milch', 'Banane', 'Linsen-Bolognese', 'Gemischter Salat', 'Haselnüsse']) {
    await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await dialog.getByRole('button', { name: 'Entfernen' }).click();
    await expect(dialog).toBeHidden();
  }
  await page.getByText('Weitere Nährwerte').click();
  await expect(page.getByText('0 von 120 g')).toBeVisible();
  await expect(page.getByText('keine Angabe')).toHaveCount(0);

  await button(page, 'Zu Mittag hinzufügen').click();
  await dialog.getByRole('button', { name: 'Nur Kalorien' }).click();
  await dialog.getByRole('textbox', { name: 'Kalorien (kcal)' }).fill('500');
  await dialog.getByRole('button', { name: 'Zu Mittag hinzufügen' }).click();
  await dialog.getByRole('button', { name: 'Fertig' }).click();

  // Three macros and four further nutrients.
  await expect(page.getByRole('definition').filter({ hasText: 'keine Angabe' })).toHaveCount(7);
  await expect(page.getByRole('definition').filter({ hasText: /\b0( von \d+)? g/ })).toHaveCount(0);
  await expectSoundLayout(page);
});

test('bars and running time say what they show', async ({ page }) => {
  await page.goto('#/muster/heute');
  await expect(page.getByText('Abschnitte: Frühstück, Mittag, Snacks')).toBeVisible();
  await expect(page.getByText('Mahlzeit', { exact: true })).toBeVisible();
  await tab(page, 'Essen').click();
  await expect(page.getByText('Abschnitte: Frühstück, Mittag, Snacks')).toBeVisible();
  await tab(page, 'Training').click();
  await expect(page.getByText(/^Ganzkörper B, Dauer 0:0\d$/)).toBeVisible();
});

test('resuming a rest never shows a longer time', async ({ page }) => {
  await page.goto('#/muster/training');
  await button(page, 'Satz 1 abschließen').click();
  const rest = page.getByRole('timer', { name: 'Pause' });
  await expect(rest).toHaveText('1:26', { timeout: 8000 });
  await button(page, 'Pause anhalten').click();
  await expect(button(page, 'Pause fortsetzen')).toBeVisible();
  const stopped = await rest.textContent();
  await page.waitForTimeout(2500);
  // Records every text the timer had, also one that is replaced before the next picture.
  await rest.evaluate((el) => {
    const texts: string[] = [];
    Object.assign(window, { texts });
    new MutationObserver((records) => {
      for (const r of records) texts.push(r.oldValue ?? '');
      texts.push(el.textContent!);
    }).observe(el, { characterData: true, characterDataOldValue: true, subtree: true });
  });
  await button(page, 'Pause fortsetzen').click();
  await expect.poll(() => rest.textContent()).not.toBe(stopped);
  const texts = await page.evaluate(() => (window as unknown as { texts: string[] }).texts);
  expect(texts.filter((text) => text > stopped!)).toEqual([]);
});
