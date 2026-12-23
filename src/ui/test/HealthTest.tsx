import { useRef, useState, type FormEvent } from 'react';
import {
  buildShortcutUrl,
  parseDecimal,
  parseHealthText,
  type HealthExport,
  type HealthSample,
} from '../../core/healthBridge';
import { guideUrl } from '../../build';

const FIELDS = [
  ['kcal', 'Kalorien (kcal)'],
  ['protein', 'Eiweiß (g)'],
  ['carbs', 'Kohlenhydrate (g)'],
  ['fat', 'Fett (g)'],
  ['weightKg', 'Gewicht (kg)'],
] as const;

const KIND = {
  weight: { label: 'Gewicht', unit: 'kg' },
  activeEnergy: { label: 'Aktivkalorien', unit: 'kcal' },
} satisfies Record<HealthSample['kind'], { label: string; unit: string }>;

// iOS may unload the app while Kurzbefehle is open, so the open question is stored.
const PENDING = 'stufe.healthPending';

function loadPending(): HealthExport | null {
  try {
    return JSON.parse(localStorage.getItem(PENDING) ?? 'null');
  } catch {
    return null;
  }
}

/** Storing is only a help; without it sending must still work. */
function storePending(data: HealthExport | null) {
  try {
    if (data) localStorage.setItem(PENDING, JSON.stringify(data));
    else localStorage.removeItem(PENDING);
  } catch {
    // Storage is full or blocked.
  }
}

const germanDate = (date: string) => date.split('-').reverse().join('.');
const germanNumber = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 3 });

export function HealthTest() {
  return (
    <>
      <Send />
      <Paste />
      <Help />
    </>
  );
}

function Send() {
  const [values, setValues] = useState<Record<string, string>>({ kcal: '1' });
  const [pending, setPending] = useState(loadPending);
  const [problem, setProblem] = useState('');
  const [answer, setAnswer] = useState<'yes' | 'no'>();

  function send(event: FormEvent) {
    event.preventDefault();
    // The local day as YYYY-MM-DD.
    const data: HealthExport = { date: new Date().toLocaleDateString('sv-SE') };
    let count = 0;
    for (const [key, label] of FIELDS) {
      const text = values[key]?.trim();
      if (!text) continue;
      const value = parseDecimal(text);
      if (!value) {
        setProblem(`„${label}“: Gib eine Zahl größer als 0 ein, ohne Tausenderpunkt, zum Beispiel 82,4.`);
        return;
      }
      data[key] = value;
      count++;
    }
    if (!count) {
      setProblem('Trage mindestens einen Wert ein.');
      return;
    }
    setProblem('');
    setAnswer(undefined);
    storePending(data);
    setPending(data);
    window.location.assign(buildShortcutUrl('Stufe an Health', data));
  }

  function reply(yes: boolean) {
    storePending(null);
    setPending(null);
    setAnswer(yes ? 'yes' : 'no');
  }

  return (
    <section>
      <h2>Stufe an Health</h2>
      {pending ? (
        <>
          <p>Hat es geklappt?</p>
          <p className="muted">
            Gesendet für den {germanDate(pending.date)}:{' '}
            {FIELDS.filter(([key]) => pending[key] !== undefined)
              .map(([key, label]) => `${label} ${germanNumber(pending[key]!)}`)
              .join(', ')}
          </p>
          <button type="button" onClick={() => reply(true)}>Ja</button>
          <button type="button" onClick={() => reply(false)}>Nein</button>
        </>
      ) : (
        <form onSubmit={send}>
          {FIELDS.map(([key, label]) => (
            <div key={key} className="field">
              <label htmlFor={key}>{label}</label>
              <input
                id={key}
                inputMode="decimal"
                autoComplete="off"
                value={values[key] ?? ''}
                onChange={(e) => setValues({ ...values, [key]: e.target.value })}
              />
            </div>
          ))}
          <button type="submit">An Health senden</button>
        </form>
      )}
      {problem && <p role="alert">{problem}</p>}
      <div aria-live="polite">
        {answer === 'yes' && <p>Als gesendet markiert.</p>}
        {answer === 'no' && (
          <p>
            Nicht als gesendet markiert. Der Kurzbefehl muss genau „Stufe an Health“ heißen und in Health schreiben
            dürfen. Sieh vor dem nächsten Senden in Health nach, ob schon ein Teil der Werte dort steht.
          </p>
        )}
      </div>
    </section>
  );
}

type Preview = ReturnType<typeof parseHealthText> & { accepted?: boolean };

function Paste() {
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<Preview>();
  const [problem, setProblem] = useState('');

  function check(input: string) {
    const result = parseHealthText(input);
    setPreview(result);
    setProblem(result.samples.length ? '' : 'Das ist kein Text aus dem Health-Kurzbefehl');
  }

  async function paste() {
    try {
      const clip = await navigator.clipboard.readText();
      setText(clip);
      check(clip);
    } catch {
      setPreview(undefined);
      setProblem('Die Zwischenablage lässt sich nicht lesen. Füge den Text in das Feld ein und tippe auf „Text prüfen“.');
      field.current?.focus();
    }
  }

  return (
    <section>
      <h2>Health an Stufe</h2>
      <p className="muted">Führe zuerst den Kurzbefehl „Health an Stufe“ aus.</p>
      <button type="button" onClick={paste}>Aus Health einfügen</button>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          check(text);
        }}
      >
        <label htmlFor="health-text">Text aus dem Kurzbefehl</label>
        <textarea
          id="health-text"
          ref={field}
          rows={4}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPreview(undefined);
            setProblem('');
          }}
        />
        <button type="submit">Text prüfen</button>
      </form>
      {problem && <p role="alert">{problem}</p>}
      <div aria-live="polite">
        {preview && <Result preview={preview} onAccept={() => setPreview({ ...preview, accepted: true })} />}
      </div>
    </section>
  );
}

function Result({ preview: { samples, rejected, accepted }, onAccept }: { preview: Preview; onAccept: () => void }) {
  return (
    <>
      {samples.length > 0 && (
        <>
          <h2>{accepted ? 'Übernommen' : 'Vorschau'}</h2>
          <dl className="list">
            {samples.map(({ kind, date, value }) => (
              <div key={`${kind};${date};${value}`}>
                <dt>{`${KIND[kind].label} am ${germanDate(date)}`}</dt>
                <dd>{`${germanNumber(value)} ${KIND[kind].unit}`}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {rejected.length > 0 && (
        <>
          <h2>Nicht lesbare Zeilen</h2>
          <ul className="list rejected">
            {rejected.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </>
      )}
      {samples.length > 0 &&
        (accepted ? (
          <p>
            Übernommen: {samples.length === 1 ? '1 Wert' : `${samples.length} Werte`}. In dieser Testphase wird nichts
            gespeichert.
          </p>
        ) : (
          <button type="button" onClick={onAccept}>Übernehmen</button>
        ))}
    </>
  );
}

function Help() {
  return (
    <details>
      <summary>Kurzbefehle einrichten</summary>
      <p>
        Lege beide in der App „Kurzbefehle“ an. Die Namen der Aktionen können je nach iOS-Version leicht abweichen. Noch
        nicht auf dem iPhone geprüft.
      </p>
      <p>
        Die Namen müssen genau stimmen, mit denselben Groß- und Kleinbuchstaben: „Stufe an Health“ und „Health an
        Stufe“.
      </p>
      {guideUrl ? (
        <a className="external" href={guideUrl} target="_blank" rel="noreferrer">Ausführliche Anleitung</a>
      ) : (
        <p>Die ausführliche Anleitung liegt im Projekt auf GitHub unter docs/kurzbefehle.md.</p>
      )}
      <h2>Stufe an Health</h2>
      <ol>
        <li>„Wörterbuch aus Eingabe abrufen“ mit der Kurzbefehleingabe.</li>
        <li>„Wörterbuchwert abrufen“ für den Schlüssel date, danach „Daten aus Eingabe abrufen“.</li>
        <li>
          Für jeden Schlüssel kcal, protein, carbs, fat und weightKg: „Wörterbuchwert abrufen“ aus dem Wörterbuch, dann
          „Wenn“ der Wert einen beliebigen Wert hat, darin „Health-Messung protokollieren“ mit dem Datum aus Schritt 2,
          dann „Ende Wenn“.
        </li>
        <li>Messarten: Nahrungsenergie (kcal), Protein (g), Kohlenhydrate (g), Gesamtfett (g), Gewicht (kg).</li>
      </ol>
      <h2>Health an Stufe</h2>
      <ol>
        <li>„Health-Messungen suchen“: Gewicht, letzte 7 Tage.</li>
        <li>
          Für jede Messung: Startdatum als yyyy-MM-dd formatieren, Wert auf Zehntel runden, „Text“ in der Form
          gewicht;Datum;Wert. Danach die Zeilen mit „Text kombinieren“ verbinden.
        </li>
        <li>Dasselbe für Aktivenergie, gruppiert nach Tag, mit aktiv am Zeilenanfang.</li>
        <li>Beide Blöcke in ein „Text“-Feld untereinander setzen.</li>
        <li>
          „Text ersetzen“ mit regulärem Ausdruck: <code>{'\\.(?=\\d{3}(?!\\d))'}</code> durch nichts. Das entfernt
          Tausenderpunkte.
        </li>
        <li>„In die Zwischenablage kopieren“.</li>
      </ol>
      <h2>Testwerte wieder löschen</h2>
      <p>
        In Health die Messart öffnen (zum Beispiel Nahrungsenergie), „Alle Daten anzeigen“, den Testeintrag nach links
        wischen und löschen.
      </p>
    </details>
  );
}
