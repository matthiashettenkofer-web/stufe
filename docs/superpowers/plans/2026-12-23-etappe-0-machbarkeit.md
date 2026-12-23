# Etappe 0: Machbarkeit und Gestaltung – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine auf dem iPhone installierbare Web-App, mit der der Nutzer Barcode-Scan, Speicher, Health-Kurzbefehle, Design und Bildstil prüft.

**Architecture:** Statische React-App mit Hash-Routen auf GitHub Pages. Fachlogik liegt als reine Funktionen in `src/core/`, Browser-Zugriffe in `src/platform/`, Oberfläche in `src/ui/`. `core` und `platform` werden in Etappe 1 weiterverwendet; `src/ui/muster/` ist Wegwerfcode.

**Tech Stack:** TypeScript (strict), React, Vite, vite-plugin-pwa, Dexie, zxing-wasm, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-fitness-app-design.md`

## Global Constraints

- Oberfläche auf Deutsch. Zahlen mit Dezimalkomma.
- Keine laufenden Kosten, kein eigener Server, kein Tracking.
- Keine persönlichen Daten im Repository, auch nicht in Tests oder Beispielen.
- Keine Texte oder Bilder aus dem Buch, keine Bilder aus free-exercise-db.
- Tippflächen mindestens 44 px. Hell und dunkel nach Systemeinstellung.
- Keine Farbverläufe, keine Emojis als Symbole, eine Akzentfarbe.
- Fehlende Nährwerte sind `null` und erscheinen als „keine Angabe“, nie als 0.
- Alle Dateien, auch WASM und Schriften, werden selbst ausgeliefert, nicht über ein CDN.
- `<repo>` steht für den Namen des GitHub-Repositorys; Vite `base` ist `/<repo>/`.

## Review Focus

1. Kamera verweigert: verständliche Meldung und Handeingabe des Barcodes (Task 2).
2. Produkt gefunden, aber ohne Kalorienangabe: „keine Angabe“ statt 0 (Task 2).
3. Eingefügter Text ist kein Health-Text: Meldung, nichts wird gespeichert (Task 3).
4. Gewicht mit Dezimalkomma aus deutschem iOS: 82,4 bleibt 82,4 (Task 3).
5. App-Start ohne Netz nach der Installation: App lädt vollständig (Task 1).

---

### Task 1: Installierbare App mit Speichertest

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `playwright.config.ts`, `src/main.tsx`, `src/ui/App.tsx`, `src/ui/theme.css`, `src/platform/db.ts`, `src/ui/test/StorageTest.tsx`, `public/icons/`, `.github/workflows/pages.yml`, `.gitignore`
- Test: `e2e/start.spec.ts`

**Interfaces:**
- Produces: `db` (Dexie) mit Tabelle `probe: { id?: number; createdAt: string }`; `requestPersistence(): Promise<boolean>`; Hash-Routen `#/`, `#/test/speicher`, `#/test/barcode`, `#/test/health`, `#/muster/heute`, `#/muster/essen`, `#/muster/training`, `#/muster/bilder`.

- [ ] **Step 1:** Projekt mit den genannten Paketen anlegen. Skripte: `dev`, `build`, `test` (`vitest run`), `e2e` (`playwright test`), `typecheck` (`tsc --noEmit`). Playwright testet den Produktions-Build über `vite preview`.
- [ ] **Step 2:** Fehlschlagende Tests schreiben:

```ts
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
```

- [ ] **Step 3:** `npm run e2e` ausführen. Erwartet: FAIL.
- [ ] **Step 4:** Startseite „Etappe 0“ mit Links zu allen Routen, Speichertest, Manifest (`display: standalone`, `lang: de`), Icons (180, 192, 512 px) und Service Worker mit Precache einschließlich `.wasm` umsetzen. Der Speichertest zeigt Anzahl, ältestes Datum und das Ergebnis von `requestPersistence()`.
- [ ] **Step 5:** `npm run typecheck && npm run build && npm run e2e`. Erwartet: PASS.
- [ ] **Step 6:** Workflow `pages.yml`: bei Push auf `main` Tests, Build, Veröffentlichung über `actions/deploy-pages`.
- [ ] **Step 7:** Commit `feat: installable app shell with storage check`.

### Task 2: Barcode-Scan und Produktabfrage

**Files:**
- Create: `src/core/barcode.ts`, `src/core/product.ts`, `src/platform/openFoodFacts.ts`, `src/platform/scanner.ts`, `src/ui/test/BarcodeTest.tsx`
- Test: `src/core/barcode.test.ts`, `src/platform/openFoodFacts.test.ts`, `e2e/barcode.spec.ts`

**Interfaces:**
- Produces:
  - `normalizeBarcode(raw: string): string | null` – prüft die Prüfziffer von EAN-8, UPC-A, EAN-13; UPC-A wird mit führender 0 zu EAN-13.
  - `type Nutrients = Record<'kcal'|'protein'|'carbs'|'fat'|'sugar'|'saturatedFat'|'fiber'|'salt', number | null>` je 100 g
  - `type Product = { barcode: string; name: string; brand: string | null; per100: Nutrients }`
  - `type LookupResult = { status: 'found'; product: Product } | { status: 'notFound' | 'offline' | 'rateLimited' | 'error' }`
  - `lookupProduct(barcode: string, fetchFn?: typeof fetch): Promise<LookupResult>`
  - `startScanner(video: HTMLVideoElement, onCode: (code: string) => void): Promise<() => void>` – Rückgabe stoppt Kamera und Schleife.

- [ ] **Step 1:** Fehlschlagende Tests schreiben:

```ts
expect(normalizeBarcode('4006381333931')).toBe('4006381333931');
expect(normalizeBarcode('4006381333932')).toBeNull();
expect(normalizeBarcode('036000291452')).toBe('0036000291452');
expect(normalizeBarcode('96385074')).toBe('96385074');
expect(normalizeBarcode('abc')).toBeNull();
```

```ts
const reply = (status: number, body: unknown) =>
  (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;
const hit = (nutriments: object) =>
  reply(200, { status: 1, product: { product_name_de: 'Test', nutriments } });
const kcal = async (n: object) => {
  const r = await lookupProduct('4006381333931', hit(n));
  return r.status === 'found' ? r.product.per100.kcal : 'kein Treffer';
};
expect(await kcal({ 'energy-kcal_100g': 250 })).toBe(250);
expect(await kcal({ energy_100g: 418.4 })).toBeCloseTo(100);
expect(await kcal({})).toBeNull();
expect((await lookupProduct('4006381333931', reply(404, { status: 0 }))).status).toBe('notFound');
expect((await lookupProduct('4006381333931', reply(503, {}))).status).toBe('rateLimited');
expect((await lookupProduct('4006381333931', async () => { throw new TypeError(); })).status).toBe('offline');
```

- [ ] **Step 2:** `npm test`. Erwartet: FAIL.
- [ ] **Step 3:** Funktionen umsetzen. Abfrage: `https://world.openfoodfacts.org/api/v2/product/{barcode}.json` mit `fields=product_name,product_name_de,brands,nutriments`. Name: deutsch, sonst allgemein, sonst „Ohne Namen“.
- [ ] **Step 4:** `npm test`. Erwartet: PASS.
- [ ] **Step 5:** Fehlschlagender Playwright-Test: `getUserMedia` wirft `NotAllowedError`; erwartet werden der Text „Kein Zugriff auf die Kamera“ und ein Eingabefeld „Barcode eingeben“. Zweiter Test: Handeingabe mit abgefangener Antwort ohne Kalorien zeigt „keine Angabe“.
- [ ] **Step 6:** Scanner mit `facingMode: 'environment'`, `playsinline`, etwa 6 Bilder pro Sekunde, zxing-wasm mit selbst ausgelieferter WASM-Datei. Ein Code zählt nach zwei gleichen Treffern in Folge. Seite zeigt Produkt, Quelle und benötigte Zeit.
- [ ] **Step 7:** `npm run typecheck && npm test && npm run e2e`. Erwartet: PASS.
- [ ] **Step 8:** Commit `feat: barcode scan with product lookup`.

### Task 3: Health-Brücke

**Files:**
- Create: `src/core/healthBridge.ts`, `src/ui/test/HealthTest.tsx`, `docs/kurzbefehle.md`
- Test: `src/core/healthBridge.test.ts`, `e2e/health.spec.ts`

**Interfaces:**
- Produces:
  - `type HealthExport = { date: string; kcal?: number; protein?: number; carbs?: number; fat?: number; weightKg?: number }`
  - `buildShortcutUrl(name: string, data: HealthExport): string`
  - `type HealthSample = { kind: 'weight' | 'activeEnergy'; date: string; value: number }`
  - `parseHealthText(text: string): { samples: HealthSample[]; rejected: string[] }`

- [ ] **Step 1:** Fehlschlagende Tests schreiben:

```ts
const url = buildShortcutUrl('Stufe an Health', { date: '2026-01-02', kcal: 640, weightKg: 82.4 });
expect(url.startsWith('shortcuts://run-shortcut?name=Stufe%20an%20Health&input=text&text=')).toBe(true);
expect(JSON.parse(decodeURIComponent(url.split('&text=')[1])))
  .toEqual({ date: '2026-01-02', kcal: 640, weightKg: 82.4 });

expect(parseHealthText('gewicht;2026-01-02;82,4\naktiv;2026-01-02;512')).toEqual({
  samples: [
    { kind: 'weight', date: '2026-01-02', value: 82.4 },
    { kind: 'activeEnergy', date: '2026-01-02', value: 512 },
  ], rejected: [] });
expect(parseHealthText('Hallo Welt')).toEqual({ samples: [], rejected: ['Hallo Welt'] });
expect(parseHealthText('gewicht;2026-01-02;82,4\ngewicht;2026-01-02;82,4').samples).toHaveLength(1);
expect(parseHealthText('gewicht;2026-13-40;82,4').rejected).toHaveLength(1);
```

- [ ] **Step 2:** `npm test`. Erwartet: FAIL.
- [ ] **Step 3:** Funktionen umsetzen. Leerzeilen ignorieren, Werte ≤ 0 ablehnen.
- [ ] **Step 4:** Testseite: „An Health senden“ mit änderbaren Testwerten (Vorgabe 1 kcal, Gewicht leer), danach „Hat es geklappt?“ mit Ja/Nein. „Aus Health einfügen“ über `navigator.clipboard.readText()`, Textfeld als Ausweg, Vorschau vor der Übernahme. Unlesbarer Text zeigt „Das ist kein Text aus dem Health-Kurzbefehl“. Playwright prüft diesen Fall über das Textfeld.
- [ ] **Step 5:** `docs/kurzbefehle.md`: Schritt-für-Schritt-Anleitung für „Stufe an Health“ und „Health an Stufe“ samt Löschen der Testwerte in Health. Als „auf dem iPhone noch zu prüfen“ kennzeichnen, bis Task 6 erledigt ist.
- [ ] **Step 6:** `npm run typecheck && npm test && npm run e2e`. Erwartet: PASS.
- [ ] **Step 7:** Commit `feat: health bridge via shortcuts`.

### Task 4: Vier Übungsbilder als Stilprobe

**Files:**
- Create: `src/core/pose.ts`, `src/ui/figure/ExerciseFigure.tsx`, `src/ui/figure/poses.ts`, `src/ui/muster/Bilder.tsx`
- Test: `src/core/pose.test.ts`, `e2e/bilder.spec.ts`

**Interfaces:**
- Produces:
  - `type Point = readonly [number, number]` im Zeichenfeld 0–200 × 0–200
  - `type Joint = 'head'|'neck'|'hip'|'shoulderL'|'shoulderR'|'elbowL'|'elbowR'|'handL'|'handR'|'hipL'|'hipR'|'kneeL'|'kneeR'|'footL'|'footR'`
  - `type Pose = Record<Joint, Point>`
  - `type Prop = { kind: 'floor' | 'wall' | 'bar'; at: number } | { kind: 'kettlebell'; hand: 'L' | 'R' | 'both' }`
  - `type FigureSpec = { id: string; label: string; start: Pose; end: Pose; props: Prop[] }`
  - `interpolatePose(a: Pose, b: Pose, t: number): Pose` – `t` wird auf 0–1 begrenzt
  - `<ExerciseFigure spec mode="start" | "end" | "both" | "animated" />`

- [ ] **Step 1:** Fehlschlagende Tests: `interpolatePose` liefert bei `t=0` Start, bei `t=1` Ende, bei `t=0.5` den Mittelpunkt, bei `t=2` das Ende. Für alle Einträge in `poses.ts`: alle Punkte liegen im Zeichenfeld, und Ober-/Unterarm sowie Ober-/Unterschenkel weichen zwischen Start und Ende höchstens 15 % in der Länge ab, außer das Gelenk ist in `foreshortened?: Joint[]` der `FigureSpec` genannt.
- [ ] **Step 2:** `npm test`. Erwartet: FAIL.
- [ ] **Step 3:** Zeichenfunktion als SVG: gefüllte, zum Gelenk hin schmaler werdende Gliedmaßen, geschlossener Rumpf, hintere Körperseite heller, Gerät in der Akzentfarbe. Kein Strichmännchen.
- [ ] **Step 4:** Vier Posen: voller Liegestütz, Klimmzug, beidhändiger Kettlebell-Swing, Turkish Get-up (Start und Stand).
- [ ] **Step 5:** Musterseite zeigt jedes Bild klein (Liste) und groß (Bewegung). Bei `prefers-reduced-motion` erscheint `mode="both"`; Playwright prüft das.
- [ ] **Step 6:** Bildschirmfotos hell und dunkel selbst ansehen. Erkennbar sein müssen Übung, Gerät und Bewegungsrichtung ohne Beschriftung. Sonst Posen nachbessern.
- [ ] **Step 7:** Commit `feat: exercise figure style samples`.

### Task 5: Klickbare Designmuster

**Files:**
- Create: `src/ui/muster/Heute.tsx`, `src/ui/muster/Essen.tsx`, `src/ui/muster/Training.tsx`, `src/ui/muster/beispiel.ts`; Modify: `src/ui/theme.css`
- Test: `e2e/muster.spec.ts`

**Interfaces:**
- Consumes: `ExerciseFigure` und `poses.ts` aus Task 4.
- Produces: Farb-, Schrift- und Abstandsvariablen in `theme.css`, die Etappe 1 übernimmt.

- [ ] **Step 1:** Gestaltungsrichtung mit dem Skill `frontend-design:frontend-design` nach Abschnitt 6 der Spec festlegen.
- [ ] **Step 2:** Fehlschlagende Tests für 390 × 844: alle drei Seiten ohne waagerechtes Scrollen, alle Schaltflächen mindestens 44 × 44 px, Tab-Leiste wechselt zwischen Heute, Essen und Training.
- [ ] **Step 3:** Muster mit erfundenen Beispieldaten bauen. Heute: Karten aus Abschnitt 3.1. Essen: vier Mahlzeiten und Hinzufügen-Ansicht. Training: laufende Einheit mit Übungsbild, Satz abhaken, Pausentimer.
- [ ] **Step 4:** `npm run typecheck && npm run e2e`. Erwartet: PASS.
- [ ] **Step 5:** Bildschirmfotos hell und dunkel ansehen und nachbessern.
- [ ] **Step 6:** Commit `feat: clickable design samples`.

### Task 6: Prüfung auf dem iPhone

**Files:**
- Create: `docs/etappe-0-ergebnis.md`; Modify: `docs/kurzbefehle.md`

- [ ] **Step 1:** Nach `main` übernehmen, Veröffentlichung abwarten, Adresse an den Nutzer geben. Einmalig nötig: In den Repository-Einstellungen unter Pages „GitHub Actions“ als Quelle wählen.
- [ ] **Step 2:** Nutzer prüft: Installation über Safari, Start im Flugmodus, Scan von fünf Produkten, Senden an Health, Einfügen aus Health, Speichertest nach mindestens einem Tag, Design, Bildstil.
- [ ] **Step 3:** Ergebnisse je Punkt festhalten, Anleitung und Spec entsprechend korrigieren. Scheitert Health, wird Abschnitt 4 der Spec gestrichen.
- [ ] **Step 4:** Commit `docs: record phase 0 results`. Danach folgt der Plan für Etappe 1.
