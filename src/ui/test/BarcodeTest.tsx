import { useEffect, useRef, useState, type FormEvent } from 'react';
import { normalizeBarcode } from '../../core/barcode';
import type { LookupResult, Nutrients } from '../../core/product';
import { lookupProduct } from '../../platform/openFoodFacts';
import { startScanner } from '../../platform/scanner';

const ROWS: [keyof Nutrients, string, string][] = [
  ['kcal', 'Kalorien', 'kcal'],
  ['protein', 'Eiweiß', 'g'],
  ['carbs', 'Kohlenhydrate', 'g'],
  ['sugar', 'davon Zucker', 'g'],
  ['fat', 'Fett', 'g'],
  ['saturatedFat', 'davon gesättigt', 'g'],
  ['fiber', 'Ballaststoffe', 'g'],
  ['salt', 'Salz', 'g'],
];

const MESSAGES: Record<Exclude<LookupResult['status'], 'found'>, string> = {
  notFound: 'Open Food Facts hat zu diesem Barcode keinen Eintrag. Prüfe die Nummer oder nimm ein anderes Produkt.',
  offline: 'Open Food Facts ist nicht erreichbar. Prüfe die Internetverbindung und versuche es erneut.',
  rateLimited: 'Zu viele Abfragen in kurzer Zeit. Warte eine Minute und versuche es erneut.',
  error: 'Die Antwort von Open Food Facts ließ sich nicht lesen. Versuche es später erneut.',
};

function cameraMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : '';
  if (name === 'NotAllowedError') {
    return 'Kein Zugriff auf die Kamera. Erlaube ihn in den Einstellungen und starte erneut, oder gib den Barcode ein.';
  }
  if (name === 'NotFoundError') return 'Keine Kamera gefunden. Gib den Barcode ein.';
  return scannerMessage(error);
}

/** Names the error, so that a failure on the phone can be diagnosed. */
function scannerMessage(error: unknown): string {
  const name = error instanceof Error ? error.name : 'unbekannter Fehler';
  return `Der Scanner ließ sich nicht starten (${name}). Versuche es erneut oder gib den Barcode ein.`;
}

const format = (n: number, digits: number) => n.toLocaleString('de-DE', { maximumFractionDigits: digits });

type Lookup = { barcode: string; result?: LookupResult; seconds?: number };

export function BarcodeTest() {
  const video = useRef<HTMLVideoElement>(null);
  // Stops the current camera session, including one that is still starting.
  const stopCamera = useRef(() => {});
  const latest = useRef(0);
  const [scanning, setScanning] = useState(false);
  const [input, setInput] = useState('');
  const [problem, setProblem] = useState('');
  const [lookup, setLookup] = useState<Lookup>();

  function stop() {
    stopCamera.current();
    setScanning(false);
  }

  useEffect(() => {
    // Also switch the camera off when the app goes into the background.
    const onHidden = () => document.hidden && stop();
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      document.removeEventListener('visibilitychange', onHidden);
      stopCamera.current();
    };
  }, []);

  async function search(barcode: string, since = performance.now()) {
    const id = ++latest.current;
    setLookup({ barcode });
    const result = await lookupProduct(barcode);
    // A slower, older request must not replace a newer one.
    if (id === latest.current) setLookup({ barcode, result, seconds: (performance.now() - since) / 1000 });
  }

  function scan() {
    const since = performance.now();
    let cancelled = false;
    let stopScanner = () => {};
    stopCamera.current = () => {
      cancelled = true;
      stopScanner();
    };
    latest.current++;
    setLookup(undefined);
    setProblem('');
    setScanning(true);
    const fail = (message: string) => {
      if (cancelled) return;
      setScanning(false);
      setProblem(message);
    };
    startScanner(
      video.current!,
      (code) => {
        setScanning(false);
        void search(code, since);
      },
      (error) => fail(scannerMessage(error)),
    ).then(
      (stopFn) => {
        stopScanner = stopFn;
        if (cancelled) stopFn();
      },
      (error) => fail(cameraMessage(error)),
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    stop();
    const barcode = normalizeBarcode(input);
    if (barcode) {
      setProblem('');
      void search(barcode);
    } else {
      latest.current++;
      setLookup(undefined);
      setProblem('Kein gültiger Barcode. Er hat 8, 12 oder 13 Ziffern; prüfe die Zahlen unter den Strichen.');
    }
  }

  return (
    <>
      <video ref={video} className="camera" hidden={!scanning} playsInline muted />
      {scanning ? (
        <button type="button" onClick={stop}>Abbrechen</button>
      ) : (
        <button type="button" onClick={scan}>Kamera starten</button>
      )}
      <form onSubmit={submit}>
        <label htmlFor="barcode">Barcode eingeben</label>
        <input
          id="barcode"
          inputMode="numeric"
          autoComplete="off"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit">Nachschlagen</button>
      </form>
      {problem && <p role="alert">{problem}</p>}
      <div aria-live="polite">
        {lookup && <Result lookup={lookup} onRetry={() => void search(lookup.barcode)} />}
      </div>
    </>
  );
}

function Result({ lookup: { barcode, result, seconds }, onRetry }: { lookup: Lookup; onRetry: () => void }) {
  if (!result) return <p className="muted">Suche {barcode} …</p>;
  const elapsed = seconds!.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const time = <p className="muted">Benötigte Zeit: {elapsed} s</p>;

  if (result.status !== 'found') {
    return (
      <>
        <p>{MESSAGES[result.status]}</p>
        <p className="muted">
          Barcode <span>{barcode}</span>
        </p>
        {result.status !== 'notFound' && <button type="button" onClick={onRetry}>Erneut versuchen</button>}
        {time}
      </>
    );
  }

  const { name, brand, per100 } = result.product;
  return (
    <>
      <h2 className="product">{name}</h2>
      <p className="muted">
        {brand && `${brand} · `}
        <span>{barcode}</span>
      </p>
      <p className="muted">Je 100 g</p>
      <dl className="list">
        {ROWS.map(([key, label, unit]) => {
          const value = per100[key];
          return (
            <div key={key}>
              <dt>{label}</dt>
              <dd>{value === null ? 'keine Angabe' : `${format(value, unit === 'kcal' ? 0 : 2)} ${unit}`}</dd>
            </div>
          );
        })}
      </dl>
      <p className="muted">Quelle: Open Food Facts</p>
      {time}
    </>
  );
}
