import { expect, test } from '@playwright/test';

const names = ['Voller Liegestütz', 'Klimmzug', 'Kettlebell-Swing, beidhändig', 'Turkish Get-up'];

test('shows every sample small with both positions and large in motion', async ({ page }) => {
  await page.goto('#/muster/bilder');
  for (const name of names) {
    await expect(page.getByRole('img', { name: `${name}, Startposition` })).toBeVisible();
    await expect(page.getByRole('img', { name: `${name}, Endposition` })).toBeVisible();

    const large = page.getByRole('img', { name: `${name}, Bewegung` });
    await expect(large).toHaveAttribute('data-mode', 'animated');
    const before = await large.innerHTML();
    await expect.poll(() => large.innerHTML()).not.toBe(before);
  }
});

test('shows start and end side by side when motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('#/muster/bilder');
  for (const name of names) {
    const large = page.getByRole('img', { name: `${name}, Start und Ende` });
    await expect(large).toHaveAttribute('data-mode', 'both');
    await expect(large.locator('svg')).toHaveCount(2);
    await expect(large).toContainText(/Start.*Ende/);
    const [start, end] = await Promise.all([large.locator('svg').first().boundingBox(), large.locator('svg').last().boundingBox()]);
    expect(start!.y).toBe(end!.y);
    expect(start!.x + start!.width).toBeLessThanOrEqual(end!.x);

    const before = await large.innerHTML();
    await page.waitForTimeout(300);
    expect(await large.innerHTML()).toBe(before);
  }
});
