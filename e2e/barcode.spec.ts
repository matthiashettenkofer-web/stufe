import { expect, test, type BrowserContext, type Page, type Route } from '@playwright/test';

const CODE = '4006381333931';
const OFF = 'https://world.openfoodfacts.org/**';
const offUrl = `https://world.openfoodfacts.org/api/v2/product/${CODE}.json?fields=product_name,product_name_de,brands,nutriments`;
const withoutKcal = { status: 1, product: { product_name_de: 'Testriegel', nutriments: { proteins_100g: 12.5 } } };

/** Replaces the camera by a canvas stream that shows CODE as an EAN-13 barcode. */
async function fakeCamera(page: Page, startDelayMs = 0) {
  await page.addInitScript(
    ({ code, startDelayMs }) => {
      const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
      const R = L.map((p) => [...p].map((b) => (b === '1' ? '0' : '1')).join(''));
      const G = R.map((p) => [...p].reverse().join(''));
      const parity = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
      const digits = [...code].map(Number);
      const bars =
        '101' +
        digits.slice(1, 7).map((d, i) => (parity[digits[0]][i] === 'L' ? L : G)[d]).join('') +
        '01010' +
        digits.slice(7).map((d) => R[d]).join('') +
        '101';
      const tracks: MediaStreamTrack[] = [];
      Object.assign(window, { cameraTracks: tracks });
      navigator.mediaDevices.getUserMedia = async () => {
        Object.assign(window, { cameraRequested: true });
        await new Promise((resolve) => setTimeout(resolve, startDelayMs));
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext('2d')!;
        const draw = () => {
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, 640, 480);
          ctx.fillStyle = '#000';
          [...bars].forEach((b, i) => b === '1' && ctx.fillRect(130 + i * 4, 140, 4, 200));
        };
        draw();
        setInterval(draw, 100);
        const stream = canvas.captureStream(10);
        tracks.push(...stream.getTracks());
        return stream;
      };
    },
    { code: CODE, startDelayMs },
  );
}

const cameraStates = (page: Page) =>
  page.evaluate(() => (window as unknown as { cameraTracks: MediaStreamTrack[] }).cameraTracks.map((t) => t.readyState));

function foreignRequests(context: BrowserContext, baseURL: string) {
  const own = new URL(baseURL).origin;
  const foreign: string[] = [];
  context.on('request', (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith('http') && url.origin !== own) foreign.push(r.url());
  });
  return foreign;
}

const json = (status: number, body: unknown) => (route: Route) =>
  route.fulfill({ status, json: body, headers: { 'access-control-allow-origin': '*' } });

async function enter(page: Page, code: string) {
  await page.getByRole('textbox', { name: 'Barcode eingeben' }).fill(code);
  await page.getByRole('button', { name: 'Nachschlagen' }).click();
}

test.describe('mit abgefangener Produktdatenbank', () => {
  // The service worker would hide requests from page.route.
  test.use({ serviceWorkers: 'block' });

  test('Kamera verweigert: Meldung und Handeingabe', async ({ page }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = async () => {
        throw new DOMException('denied', 'NotAllowedError');
      };
    });
    await page.goto('./#/test/barcode');
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect(page.getByText('Kein Zugriff auf die Kamera')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Barcode eingeben' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kamera starten' })).toBeVisible();
  });

  test('Produkt ohne Kalorienangabe zeigt „keine Angabe“', async ({ page }) => {
    await page.route(OFF, json(200, withoutKcal));
    await page.goto('./#/test/barcode');
    await enter(page, CODE);
    await expect(page.getByRole('heading', { name: 'Testriegel' })).toBeVisible();
    await expect(page.locator('dt:text-is("Kalorien") + dd')).toHaveText('keine Angabe');
    await expect(page.locator('dt:text-is("Eiweiß") + dd')).toHaveText('12,5 g');
    await expect(page.getByText('Quelle: Open Food Facts')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Open Food Facts' })).toHaveAttribute('href', 'https://world.openfoodfacts.org');
    await expect(page.getByRole('link', { name: 'Open Database License' })).toHaveAttribute(
      'href',
      'https://opendatacommons.org/licenses/odbl/1-0/',
    );
    await expect(page.getByText(/^Abfrage \d+,\d s$/)).toBeVisible();
  });

  test('ungültige Eingabe wird nicht abgefragt', async ({ page, context, baseURL }) => {
    const foreign = foreignRequests(context, baseURL!);
    await page.goto('./#/test/barcode');
    await enter(page, '4006381333932');
    await expect(page.getByText('Kein gültiger Barcode')).toBeVisible();
    expect(foreign).toEqual([]);
  });

  test('jeder Fehlerfall hat eine Meldung, erneut versuchen geht', async ({ page }) => {
    await page.goto('./#/test/barcode');
    const cases: [(route: Route) => Promise<void>, string][] = [
      [json(404, { status: 0 }), 'keinen Eintrag'],
      [json(503, {}), 'Zu viele Abfragen'],
      [json(500, {}), 'ließ sich nicht lesen'],
      [(route) => route.abort('internetdisconnected'), 'nicht erreichbar'],
    ];
    for (const [handler, message] of cases) {
      await page.route(OFF, handler);
      await enter(page, CODE);
      await expect(page.getByText(message)).toBeVisible();
    }
    await page.route(OFF, json(200, withoutKcal));
    await page.getByRole('button', { name: 'Erneut versuchen' }).click();
    await expect(page.getByRole('heading', { name: 'Testriegel' })).toBeVisible();
  });

  test('Scan liest den Code, stoppt die Kamera und lädt nichts von fremden Servern', async ({ page, context, baseURL }) => {
    const foreign = foreignRequests(context, baseURL!);
    await fakeCamera(page);
    await page.route(OFF, json(200, withoutKcal));
    await page.goto('./#/test/barcode');
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect(page.getByRole('heading', { name: 'Testriegel' })).toBeVisible();
    await expect(page.getByText(CODE)).toBeVisible();
    await expect(page.getByText('Kamerabild 640 × 480')).toBeVisible();
    await expect(page.getByText(/^Kamerastart \d+,\d s, Erkennung \d+,\d s, Abfrage \d+,\d s$/)).toBeVisible();
    expect(await cameraStates(page)).toEqual(['ended']);
    expect(foreign).toEqual([offUrl]);
  });

  test('Kamera in hoher Auflösung, Hinweis und tatsächliche Größe während des Scans', async ({ page }) => {
    await fakeCamera(page);
    // Blank pictures, so the scan goes on.
    await page.addInitScript(() => {
      CanvasRenderingContext2D.prototype.fillRect = () => {};
      const open = navigator.mediaDevices.getUserMedia;
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        Object.assign(window, { constraints });
        const stream = await open(constraints);
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 480;
        const context = canvas.getContext('2d')!;
        setInterval(() => context.clearRect(0, 0, 640, 480), 100);
        stream.addTrack(canvas.captureStream(10).getTracks()[0]!);
        stream.removeTrack(stream.getTracks()[0]!);
        return stream;
      };
    });
    await page.goto('./#/test/barcode');
    const hint = page.getByText('Code quer über das Bild halten. Bei unscharfem Bild 15 bis 25 cm Abstand.');
    await expect(hint).toHaveCount(0);
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect(hint).toBeVisible();
    await expect(page.getByText('Kamerabild 640 × 480')).toBeVisible();
    const constraints = await page.evaluate(() => (window as unknown as { constraints: MediaStreamConstraints }).constraints);
    expect(constraints.video).toEqual({ facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } });
  });

  test('Abbrechen, während der Decoder lädt, fragt die Kamera nicht an', async ({ page }) => {
    await fakeCamera(page);
    let release = () => {};
    const released = new Promise<void>((resolve) => (release = resolve));
    await page.route('**/*.wasm', async (route) => {
      await released;
      await route.continue();
    });
    await page.goto('./#/test/barcode');
    const loading = page.waitForRequest('**/*.wasm');
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await loading;
    await page.getByRole('button', { name: 'Abbrechen' }).click();
    const loaded = page.waitForResponse('**/*.wasm');
    release();
    await (await loaded).finished();
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => 'cameraRequested' in window)).toBe(false);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('eine abgebrochene, verspätete Kamera nimmt der neuen nicht das Bild', async ({ page }) => {
    await fakeCamera(page);
    await page.addInitScript(() => {
      CanvasRenderingContext2D.prototype.fillRect = () => {};
      const open = navigator.mediaDevices.getUserMedia;
      let calls = 0;
      navigator.mediaDevices.getUserMedia = async (constraints) => {
        const late = calls++ === 0;
        const stream = await open(constraints);
        if (late) await new Promise((resolve) => setTimeout(resolve, 1000));
        return stream;
      };
    });
    await page.goto('./#/test/barcode');
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect.poll(() => cameraStates(page).catch(() => [])).toEqual(['live']);
    await page.getByRole('button', { name: 'Abbrechen' }).click();
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect.poll(() => cameraStates(page)).toEqual(['ended', 'live']);
    const shown = await page.evaluate(() => {
      const stream = document.querySelector('video')!.srcObject as MediaStream | null;
      return stream?.getTracks()[0] === (window as unknown as { cameraTracks: MediaStreamTrack[] }).cameraTracks[1];
    });
    expect(shown).toBe(true);
  });

  for (const [name, startDelayMs] of [['läuft', 0], ['noch startet', 500]] as const) {
    test(`Verlassen der Seite, während die Kamera ${name}, stoppt sie`, async ({ page }) => {
      await fakeCamera(page, startDelayMs);
      // Never answers, so a fast hit cannot end the test before the page is left.
      await page.route(OFF, () => {});
      await page.goto('./#/test/barcode');
      await page.getByRole('button', { name: 'Kamera starten' }).click();
      await page.waitForFunction(() => 'cameraRequested' in window);
      if (!startDelayMs) await expect.poll(() => cameraStates(page)).not.toEqual([]);
      await page.getByRole('link', { name: 'Zurück' }).click();
      await expect.poll(() => cameraStates(page)).toEqual(['ended']);
    });
  }

  test('ein nicht geladener Decoder wird beim nächsten Start neu geholt', async ({ page }) => {
    await fakeCamera(page);
    await page.route(OFF, json(200, withoutKcal));
    // Every request fails, because the loader tries a second way after the first one.
    await page.route('**/*.wasm', (route) => route.abort());
    await page.goto('./#/test/barcode');
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect(page.getByText('Der Scanner ließ sich nicht starten')).toBeVisible();
    await page.unroute('**/*.wasm');
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect(page.getByRole('heading', { name: 'Testriegel' })).toBeVisible();
  });

  const brokenScanner: [string, () => void, RegExp][] = [
    [
      'jedes Bild beim Lesen scheitert',
      () => {
        CanvasRenderingContext2D.prototype.getImageData = () => {
          throw new DOMException('broken', 'SecurityError');
        };
      },
      /Der Scanner ließ sich nicht starten \(SecurityError\)/,
    ],
    [
      'das Video nicht abgespielt werden darf',
      () => {
        HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'));
      },
      /Der Scanner ließ sich nicht starten \(NotAllowedError\)/,
    ],
    [
      'nie ein Kamerabild ankommt',
      // A canvas that is never painted delivers no frames.
      () => {
        CanvasRenderingContext2D.prototype.fillRect = () => {};
      },
      /Der Scanner ließ sich nicht starten \(NoPictureError\)/,
    ],
  ];
  for (const [name, breakIt, message] of brokenScanner) {
    test(`wenn ${name}, stoppt die Kamera mit Meldung`, async ({ page }) => {
      await fakeCamera(page);
      await page.addInitScript(breakIt);
      await page.goto('./#/test/barcode');
      await page.getByRole('button', { name: 'Kamera starten' }).click();
      await expect(page.getByRole('alert')).toHaveText(message, { timeout: 15_000 });
      expect(await cameraStates(page)).toEqual(['ended']);
      await expect(page.getByRole('button', { name: 'Kamera starten' })).toBeVisible();
    });
  }

  test('einzelne unlesbare Bilder brechen den Scan nicht ab', async ({ page }) => {
    await fakeCamera(page);
    await page.addInitScript(() => {
      const read = CanvasRenderingContext2D.prototype.getImageData;
      let failures = 5;
      CanvasRenderingContext2D.prototype.getImageData = function (...args) {
        if (failures-- > 0) throw new DOMException('once', 'SecurityError');
        return read.apply(this, args);
      };
    });
    await page.route(OFF, json(200, withoutKcal));
    await page.goto('./#/test/barcode');
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect(page.getByRole('heading', { name: 'Testriegel' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('nach Abbrechen meldet ein abgebrochenes Abspielen nichts', async ({ page }) => {
    await fakeCamera(page);
    await page.addInitScript(() => {
      HTMLMediaElement.prototype.play = () =>
        new Promise((_, reject) => {
          Object.assign(window, { rejectPlay: () => reject(new DOMException('stopped', 'AbortError')) });
        });
    });
    await page.goto('./#/test/barcode');
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await page.waitForFunction(() => 'rejectPlay' in window);
    await page.getByRole('button', { name: 'Abbrechen' }).click();
    await page.evaluate(() => (window as unknown as { rejectPlay: () => void }).rejectPlay());
    await expect(page.getByRole('button', { name: 'Kamera starten' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('Abbrechen und Handeingabe stoppen die laufende Kamera', async ({ page }) => {
    await fakeCamera(page);
    // A blank picture, so no hit can stop the camera on its own.
    await page.addInitScript(() => {
      CanvasRenderingContext2D.prototype.fillRect = () => {};
    });
    await page.route(OFF, json(200, withoutKcal));
    await page.goto('./#/test/barcode');
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect.poll(() => cameraStates(page)).toEqual(['live']);
    await page.getByRole('button', { name: 'Abbrechen' }).click();
    await expect.poll(() => cameraStates(page)).toEqual(['ended']);
    await page.getByRole('button', { name: 'Kamera starten' }).click();
    await expect.poll(() => cameraStates(page)).toEqual(['ended', 'live']);
    await enter(page, CODE);
    await expect.poll(() => cameraStates(page)).toEqual(['ended', 'ended']);
  });
});

test('liest nach dem ersten Besuch auch offline, mit dem mitgelieferten Decoder', async ({ page, context, baseURL }) => {
  await fakeCamera(page);
  await page.goto('./#/test/barcode');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload();
  const foreign = foreignRequests(context, baseURL!);
  await context.route(OFF, (route) => route.abort('internetdisconnected'));
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Kamera starten' }).click();
  await expect(page.getByText('nicht erreichbar')).toBeVisible();
  await expect(page.getByText(CODE)).toBeVisible();
  expect(await cameraStates(page)).toEqual(['ended']);
  expect(foreign).toEqual([offUrl]);
});
