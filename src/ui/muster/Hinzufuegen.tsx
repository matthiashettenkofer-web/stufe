import { useState, type FormEvent } from 'react';
import { parseDecimal } from '../../core/healthBridge';
import { LEBENSMITTEL, MAHLZEITEN, ZIEL } from './beispiel';
import { Icon } from './Icon';
import { Blatt } from './Rahmen';
import {
  eintragAus, mengeText, NAEHRWERTE, nurKalorien, summe, werteFuer, zahl,
  type Eintrag, type Lebensmittel, type Liste, type Mahlzeit,
} from './rechnen';
import { aendern, useZustand } from './zustand';

type Ansicht = { art: 'liste' | 'kalorien' | 'neu' | 'barcode' } | { art: 'menge'; food: Lebensmittel };

type Props = { mahlzeit: Mahlzeit; eintrag?: Eintrag; onClose: () => void };

/** Add view. With `eintrag` it changes that entry instead. */
export function Hinzufuegen({ mahlzeit: initialMeal, eintrag, onClose }: Props) {
  const [meal, setMeal] = useState(initialMeal);
  const [view, setView] = useState<Ansicht>(
    eintrag?.lebensmittel ? { art: 'menge', food: eintrag.lebensmittel } : { art: eintrag ? 'kalorien' : 'liste' },
  );
  const [query, setQuery] = useState('');
  const [added, setAdded] = useState<Eintrag[]>([]);

  const add = (entry: Eintrag) => {
    aendern((s) => ({ eintraege: [...s.eintraege, entry] }));
    setAdded((before) => [...before, entry]);
    setQuery('');
    setView({ art: 'liste' });
  };
  const undo = () => {
    aendern((s) => ({ eintraege: s.eintraege.filter((e) => e.id !== added.at(-1)!.id) }));
    setAdded(added.slice(0, -1));
  };

  return (
    <Blatt titel={eintrag ? 'Eintrag ändern' : 'Essen hinzufügen'} gross onClose={onClose}>
      {(close) => {
        // A new entry goes back to the list; a changed one closes the view.
        const save = (entry: Eintrag) => {
          if (!eintrag) return add(entry);
          aendern((s) => ({ eintraege: s.eintraege.map((e) => (e.id === eintrag.id ? { ...entry, id: e.id } : e)) }));
          close();
        };
        const remove = eintrag && (() => {
          aendern((s) => ({ eintraege: s.eintraege.filter((e) => e.id !== eintrag.id) }));
          close();
        });
        const form = { meal, onSave: save, onRemove: remove, saveLabel: eintrag ? 'Änderung speichern' : `Zu ${meal} hinzufügen` };

        return (
          <>
            <div className="blatt-kopf">
              {view.art !== 'liste' && !eintrag && (
                <button type="button" className="symbol" aria-label="Zurück zur Auswahl" onClick={() => setView({ art: 'liste' })}>
                  <Icon name="links" />
                </button>
              )}
              <h2>{eintrag ? 'Eintrag ändern' : 'Essen hinzufügen'}</h2>
              <button type="button" className="text-knopf" onClick={close}>{eintrag ? 'Abbrechen' : 'Fertig'}</button>
            </div>
            <div className="wahl" role="group" aria-label="Mahlzeit">
              {MAHLZEITEN.map((m) => (
                <button key={m} type="button" aria-pressed={m === meal} onClick={() => setMeal(m)}>{m}</button>
              ))}
            </div>
            {view.art === 'liste' && (
              <Auswahl query={query} onQuery={setQuery} meal={meal} added={added} onAdd={add} onUndo={undo} onView={setView} />
            )}
            {view.art === 'menge' && <Menge key={view.food.id} food={view.food} initial={eintrag?.menge} {...form} />}
            {view.art === 'kalorien' && <NurKalorien eintrag={eintrag} {...form} />}
            {view.art === 'neu' && <Neu name={query} onDone={(food) => setView({ art: 'menge', food })} />}
            {view.art === 'barcode' && <Barcode onDone={(food) => setView({ art: 'menge', food })} />}
          </>
        );
      }}
    </Blatt>
  );
}

const LISTEN: Liste[] = ['Zuletzt', 'Favoriten', 'Rezepte', 'Eigene'];

type AuswahlProps = {
  query: string;
  onQuery: (query: string) => void;
  meal: Mahlzeit;
  added: Eintrag[];
  onAdd: (entry: Eintrag) => void;
  onUndo: () => void;
  onView: (view: Ansicht) => void;
};

function Auswahl({ query, onQuery, meal, added, onAdd, onUndo, onView }: AuswahlProps) {
  const [list, setList] = useState<Liste>('Zuletzt');
  const left = ZIEL.kcal - summe(useZustand().eintraege).kcal;
  const wanted = query.trim().toLowerCase();
  const foods = LEBENSMITTEL.filter((f) => (wanted ? f.name.toLowerCase().includes(wanted) : f.listen.includes(list)));
  const last = added.at(-1);

  return (
    <>
      <div className="suchfeld">
        <Icon name="suche" size={20} />
        <input
          type="search"
          aria-label="Lebensmittel suchen"
          placeholder="Lebensmittel suchen"
          autoComplete="off"
          enterKeyHint="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </div>
      {!wanted && (
        <div className="reiter" role="group" aria-label="Liste">
          {LISTEN.map((name) => (
            <button key={name} type="button" aria-pressed={name === list} onClick={() => setList(name)}>{name}</button>
          ))}
        </div>
      )}
      <div className="blatt-mitte">
        {foods.length > 0 ? (
          <ul className="treffer">
            {foods.map((food) => {
              const amount = mengeText(food, food.menge);
              const done = added.some((e) => e.lebensmittel?.id === food.id);
              return (
                <li key={food.id}>
                  <button type="button" className="zeile" onClick={() => onView({ art: 'menge', food })}>
                    <span>
                      {food.name}
                      <small>{amount}</small>
                    </span>
                    <span>{zahl(werteFuer(food, food.menge).kcal)} kcal</span>
                  </button>
                  <button
                    type="button"
                    className={done ? 'rund hell erledigt' : 'rund hell'}
                    aria-label={`${food.name}, ${amount} hinzufügen`}
                    onClick={() => onAdd(eintragAus(food, food.menge, meal))}
                  >
                    <Icon name={done ? 'haken' : 'plus'} />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="leer">Kein Treffer für „{query.trim()}“. Lege es als neues Lebensmittel an.</p>
        )}
      </div>
      <div className="blatt-fuss">
        <div className="fuss-zeile">
          <p role="status">
            {last ? `${last.name} zu ${last.mahlzeit} hinzugefügt. ` : ''}
            {left < 0 ? `${zahl(-left)} kcal über dem Ziel` : `${zahl(left)} kcal übrig`}
          </p>
          {last && <button type="button" className="text-knopf" onClick={onUndo}>Rückgängig</button>}
        </div>
        <button type="button" className="knopf breit" onClick={() => onView({ art: 'barcode' })}>
          <Icon name="barcode" />
          Barcode scannen
        </button>
        <div className="zwei">
          <button type="button" className="text-knopf" onClick={() => onView({ art: 'kalorien' })}>Nur Kalorien</button>
          <button type="button" className="text-knopf" onClick={() => onView({ art: 'neu' })}>Neues Lebensmittel</button>
        </div>
      </div>
    </>
  );
}

type FormProps = {
  meal: Mahlzeit;
  saveLabel: string;
  onSave: (entry: Eintrag) => void;
  onRemove?: () => void;
};

function Knoepfe({ saveLabel, onRemove, disabled }: { saveLabel: string; onRemove?: () => void; disabled: boolean }) {
  return (
    <div className="blatt-fuss">
      <button type="submit" className="knopf breit" disabled={disabled}>{saveLabel}</button>
      {onRemove && <button type="button" className="text-knopf" onClick={onRemove}>Entfernen</button>}
    </div>
  );
}

function Menge({ food, initial = food.menge, meal, saveLabel, onSave, onRemove }: FormProps & { food: Lebensmittel; initial?: number }) {
  const pieces = food.stueck;
  const [inPieces, setInPieces] = useState(!!pieces && (initial / pieces.gramm) % 0.5 === 0);
  const unitSize = inPieces ? pieces!.gramm : 1;
  const [text, setText] = useState(zahl(initial / unitSize, 1).replaceAll('.', ''));
  const count = parseDecimal(text);
  const amount = count ? count * unitSize : null;
  const values = werteFuer(food, amount ?? 0);
  const step = inPieces || food.einheit === 'Portion' ? 0.5 : 10;
  const write = (value: number) => setText(zahl(value, 1).replaceAll('.', ''));
  const unit = inPieces ? (count === 1 ? pieces!.name : pieces!.mehrzahl) : food.einheit;

  function changeUnit(toPieces: boolean) {
    setInPieces(toPieces);
    if (amount) write(toPieces ? amount / pieces!.gramm : amount);
  }

  return (
    <form
      className="formular"
      onSubmit={(event) => {
        event.preventDefault();
        if (amount) onSave(eintragAus(food, amount, meal));
      }}
    >
      <div className="blatt-mitte">
        <h3>{food.name}</h3>
        <div className="steller">
          <button type="button" aria-label="Menge verringern" disabled={!count || count <= step} onClick={() => write(count! - step)}>
            <Icon name="minus" />
          </button>
          <label>
            <input
              inputMode="decimal"
              autoComplete="off"
              aria-label={`Menge in ${unit}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <span aria-hidden="true">{unit}</span>
          </label>
          <button type="button" aria-label="Menge erhöhen" onClick={() => write((count ?? 0) + step)}><Icon name="plus" /></button>
        </div>
        {pieces && (
          <div className="wahl" role="group" aria-label="Einheit">
            <button type="button" aria-pressed={inPieces} onClick={() => changeUnit(true)}>{pieces.name}, {pieces.gramm} g</button>
            <button type="button" aria-pressed={!inPieces} onClick={() => changeUnit(false)}>{food.einheit}</button>
          </div>
        )}
        <p className="menge-kcal" data-testid="amount-kcal"><strong>{amount ? zahl(values.kcal) : '–'}</strong> kcal</p>
        <dl className="werte">
          {NAEHRWERTE.map(([key, name]) => {
            const value = values[key];
            return (
              <div key={key}>
                <dt>{name}</dt>
                {value === null ? <dd className="ohne">keine Angabe</dd> : <dd>{amount ? `${zahl(value, 1)} g` : '–'}</dd>}
              </div>
            );
          })}
        </dl>
      </div>
      <Knoepfe saveLabel={saveLabel} onRemove={onRemove} disabled={!amount} />
    </form>
  );
}

/** Whole calories, with or without a thousands separator. */
function parseKcal(text: string): number | null {
  const s = text.trim();
  return /^(\d+|\d{1,3}(\.\d{3})+)$/.test(s) ? Number(s.replaceAll('.', '')) : null;
}

function NurKalorien({ eintrag, meal, saveLabel, onSave, onRemove }: FormProps & { eintrag?: Eintrag }) {
  const [text, setText] = useState(eintrag ? zahl(eintrag.werte.kcal) : '');
  const [name, setName] = useState(eintrag?.name ?? '');
  const kcal = parseKcal(text);

  return (
    <form
      className="formular"
      onSubmit={(event: FormEvent) => {
        event.preventDefault();
        if (kcal) onSave(nurKalorien(name.trim(), kcal, meal));
      }}
    >
      <div className="blatt-mitte">
        <h3>Nur Kalorien</h3>
        <Feld label="Kalorien (kcal)" value={text} onChange={setText} numeric autoFocus />
        <Feld label="Bezeichnung (freiwillig)" value={name} onChange={setName} />
        <p className="klein-text">Eiweiß, Kohlenhydrate und Fett bleiben für diesen Eintrag ohne Angabe.</p>
      </div>
      <Knoepfe saveLabel={saveLabel} onRemove={onRemove} disabled={!kcal} />
    </form>
  );
}

type FeldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  numeric?: boolean;
  autoFocus?: boolean;
};

function Feld({ label, value, onChange, numeric, autoFocus }: FeldProps) {
  return (
    <label className="feld">
      {label}
      <input
        inputMode={numeric ? 'decimal' : 'text'}
        autoComplete="off"
        autoFocus={autoFocus}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

const NEU_FELDER = [
  ['kcal', 'Kalorien (kcal)'],
  ['eiweiss', 'Eiweiß (g)'],
  ['kohlenhydrate', 'Kohlenhydrate (g)'],
  ['fett', 'Fett (g)'],
] as const;

function Neu({ name: initialName, onDone }: { name: string; onDone: (food: Lebensmittel) => void }) {
  const [name, setName] = useState(initialName);
  const [values, setValues] = useState({ kcal: '', eiweiss: '', kohlenhydrate: '', fett: '' });
  const kcal = parseDecimal(values.kcal);
  const readable = Object.values(values).every((v) => !v.trim() || parseDecimal(v) !== null);

  return (
    <form
      className="formular"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim() || kcal === null || !readable) return;
        onDone({
          id: `neu-${name}`, name: name.trim(), einheit: 'g', menge: 100, listen: [],
          je: {
            kcal,
            eiweiss: parseDecimal(values.eiweiss),
            kohlenhydrate: parseDecimal(values.kohlenhydrate),
            fett: parseDecimal(values.fett),
            zucker: null, gesaettigt: null, ballaststoffe: null, salz: null,
          },
        });
      }}
    >
      <div className="blatt-mitte">
        <h3>Neues Lebensmittel</h3>
        <Feld label="Name" value={name} onChange={setName} />
        <p className="klein-text">Nährwerte je 100 g. Leere Felder gelten als „keine Angabe“.</p>
        <div className="zwei">
          {NEU_FELDER.map(([key, label]) => (
            <Feld key={key} label={label} value={values[key]} onChange={(v) => setValues({ ...values, [key]: v })} numeric />
          ))}
        </div>
      </div>
      <Knoepfe saveLabel="Weiter zur Menge" disabled={!name.trim() || kcal === null || !readable} />
    </form>
  );
}

function Barcode({ onDone }: { onDone: (food: Lebensmittel) => void }) {
  return (
    <div className="formular">
      <div className="blatt-mitte">
        <h3>Barcode scannen</h3>
        <div className="sucher" aria-hidden="true"><Icon name="barcode" size={120} /></div>
        <p>
          Hier erscheint später das Kamerabild. Im Muster steht ein Beispiel bereit, der echte Scan ist
          unter <a href="#/test/barcode">Barcode-Scan</a> zu testen.
        </p>
      </div>
      <div className="blatt-fuss">
        <button type="button" className="knopf breit" onClick={() => onDone(LEBENSMITTEL.find((f) => f.id === 'brot')!)}>
          Beispielprodukt übernehmen
        </button>
      </div>
    </div>
  );
}
