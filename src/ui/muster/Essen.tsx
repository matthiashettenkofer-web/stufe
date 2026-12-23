import { useState } from 'react';
import { ESSENSZEITEN, GESTERN_ABEND, MAHLZEITEN } from './beispiel';
import { Hinzufuegen } from './Hinzufuegen';
import { Icon } from './Icon';
import { Makros, Restkalorien } from './Kalorien';
import { Rahmen } from './Rahmen';
import { eintragAus, mengeText, NAEHRWERTE, summe, uhrzeit, zahl, type Eintrag, type Mahlzeit } from './rechnen';
import { aendern, useZustand } from './zustand';

export function Essen() {
  const { eintraege } = useZustand();
  const [open, setOpen] = useState<{ mahlzeit: Mahlzeit; eintrag?: Eintrag } | null>(null);

  return (
    <Rahmen titel="Essen">
      <section className="karte">
        <h2 className="nur-vorlesen">Übersicht</h2>
        <Restkalorien klein eintraege={eintraege} onAdd={() => setOpen({ mahlzeit: 'Abend' })} />
        <Makros eintraege={eintraege} />
        <WeitereNaehrwerte eintraege={eintraege} />
      </section>
      {MAHLZEITEN.map((meal) => (
        <Mahlzeitliste
          key={meal}
          mahlzeit={meal}
          eintraege={eintraege.filter((e) => e.mahlzeit === meal)}
          onOpen={(eintrag) => setOpen({ mahlzeit: meal, eintrag })}
        />
      ))}
      {open && <Hinzufuegen {...open} onClose={() => setOpen(null)} />}
    </Rahmen>
  );
}

type ListeProps = { mahlzeit: Mahlzeit; eintraege: Eintrag[]; onOpen: (entry?: Eintrag) => void };

function Mahlzeitliste({ mahlzeit, eintraege, onOpen }: ListeProps) {
  const time = ESSENSZEITEN[mahlzeit];
  return (
    <section className="mahlzeit">
      <header>
        <h2>{mahlzeit}</h2>
        {eintraege.length > 0 && time && <span>{uhrzeit(time)}</span>}
        {eintraege.length > 0 && <strong>{zahl(summe(eintraege).kcal)} kcal</strong>}
        <button type="button" className="rund hell" aria-label={`Zu ${mahlzeit} hinzufügen`} onClick={() => onOpen()}>
          <Icon name="plus" />
        </button>
      </header>
      {eintraege.length > 0 ? (
        <ul>
          {eintraege.map((entry) => (
            <li key={entry.id}>
              <button type="button" className="zeile" onClick={() => onOpen(entry)}>
                <span>
                  {entry.name}
                  {entry.lebensmittel && <small>{mengeText(entry.lebensmittel, entry.menge!)}</small>}
                </span>
                <span>{zahl(entry.werte.kcal)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : mahlzeit === 'Abend' ? (
        <Gestern />
      ) : (
        <p className="klein-text">Noch nichts eingetragen</p>
      )}
    </section>
  );
}

function Gestern() {
  const copy = () =>
    aendern((s) => ({
      eintraege: [...s.eintraege, ...GESTERN_ABEND.map((e) => eintragAus(e.lebensmittel!, e.menge!, 'Abend'))],
    }));
  return (
    <button type="button" className="zeile vorschlag" onClick={copy}>
      <span>
        Von gestern übernehmen
        <small>{GESTERN_ABEND.map((e) => e.name).join(', ')}</small>
      </span>
      <span>{zahl(summe(GESTERN_ABEND).kcal)}</span>
    </button>
  );
}

function WeitereNaehrwerte({ eintraege }: { eintraege: Eintrag[] }) {
  const total = summe(eintraege);
  return (
    <details className="weitere">
      <summary>
        Weitere Nährwerte
        <Icon name="runter" size={20} />
      </summary>
      <dl className="werte">
        {NAEHRWERTE.slice(3).map(([key, name]) => {
          const { wert, ohneAngabe } = total[key];
          return (
            <div key={key}>
              <dt>{name}</dt>
              {wert === null ? (
                <dd className="ohne">keine Angabe</dd>
              ) : (
                <dd>
                  {ohneAngabe > 0 && <small>{ohneAngabe} ohne Angabe </small>}
                  {zahl(wert, 1)} g
                </dd>
              )}
            </div>
          );
        })}
      </dl>
    </details>
  );
}
