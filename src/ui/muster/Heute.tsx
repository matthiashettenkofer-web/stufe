import { Fragment, useState, type ReactNode } from 'react';
import { ExerciseFigure } from '../figure/ExerciseFigure';
import { poses } from '../figure/poses';
import { EINHEIT, ESSENSZEITEN, FENSTER, GEWICHTE, WASSERZIEL } from './beispiel';
import { Hinzufuegen } from './Hinzufuegen';
import { Icon } from './Icon';
import { Makros, Restkalorien } from './Kalorien';
import { Blatt, Rahmen } from './Rahmen';
import { dauer, uhrzeit, zahl, type Mahlzeit } from './rechnen';
import { aendern, KARTEN, useJetzt, useZustand, type KartenId } from './zustand';

type Offen = 'essen' | 'gewicht' | 'karten' | null;

export function Heute() {
  const { eintraege, karten } = useZustand();
  const [open, setOpen] = useState<Offen>(null);
  const close = () => setOpen(null);

  const inhalt: Record<KartenId, ReactNode> = {
    kalorien: <Restkalorien eintraege={eintraege} onAdd={() => setOpen('essen')} />,
    makros: <Makros eintraege={eintraege} />,
    fasten: <Fasten />,
    training: <TrainingHeute />,
    gewicht: <Gewicht onAdd={() => setOpen('gewicht')} />,
    wasser: <Wasser />,
  };

  return (
    <Rahmen titel="Heute">
      {karten.map(({ id, sichtbar }) => (
        <Fragment key={id}>
          {sichtbar && (
            <section className={`karte karte-${id}`}>
              <h2>{KARTEN[id]}</h2>
              {inhalt[id]}
            </section>
          )}
        </Fragment>
      ))}
      <button type="button" className="text-knopf" onClick={() => setOpen('karten')}>Karten anpassen</button>
      {open === 'essen' && <Hinzufuegen mahlzeit="Abend" onClose={close} />}
      {open === 'gewicht' && <GewichtEintragen onClose={close} />}
      {open === 'karten' && <KartenAnpassen onClose={close} />}
    </Rahmen>
  );
}

const HOUR = 3600;

function Fasten() {
  const { fastenSeit, eintraege } = useZustand();
  const now = useJetzt();
  const fasting = fastenSeit !== null;
  const goal = 24 - (FENSTER.bis - FENSTER.von);
  const windowEnd = fasting ? fastenSeit / HOUR : FENSTER.bis;
  const percent = (hours: number) => `${(hours / 24) * 100}%`;
  const meals = (Object.entries(ESSENSZEITEN) as [Mahlzeit, number][]).filter(([meal]) =>
    eintraege.some((e) => e.mahlzeit === meal),
  );

  return (
    <>
      <div className="fasten-zeile">
        <p>
          <strong data-testid="fasting">{dauer(fasting ? now - fastenSeit : FENSTER.bis * HOUR - now, true)}</strong>
          <span>
            {fasting ? `gefastet, Ziel ${goal} h um ${uhrzeit(windowEnd + goal)}` : `bis zum Fasten um ${uhrzeit(FENSTER.bis)}`}
          </span>
        </p>
        <button type="button" className="ruhig" onClick={() => aendern(() => ({ fastenSeit: fasting ? null : now }))}>
          {fasting ? 'Fasten beenden' : 'Jetzt fasten'}
        </button>
      </div>
      <div
        className="tag"
        role="img"
        aria-label={`Tagesverlauf: gefastet bis ${uhrzeit(FENSTER.von)}, Essensfenster bis ${uhrzeit(windowEnd)}, jetzt ${uhrzeit(now / HOUR)}`}
      >
        <i className="gefastet" style={{ left: 0, width: percent(FENSTER.von) }}>Fasten</i>
        <i className="fenster" style={{ left: percent(FENSTER.von), width: percent(windowEnd - FENSTER.von) }} />
        {meals.map(([meal, hours]) => <i key={meal} className="mahl" style={{ left: percent(hours) }} />)}
        <i className="jetzt" style={{ left: percent(now / HOUR) }} />
      </div>
      <p className="skala stunden" aria-hidden="true">
        {[0, 6, 12, 18, 24].map((hour) => <span key={hour} style={{ left: percent(hour) }}>{hour}</span>)}
      </p>
      {meals.length > 0 && <p className="legende"><i />Mahlzeit</p>}
    </>
  );
}

function TrainingHeute() {
  const { saetze, trainingSeit, trainingBis } = useZustand();
  const all = saetze.flat();
  const done = all.filter((set) => set.fertig).length;

  return (
    <>
      <div className="training-zeile">
        <p>
          <strong>{EINHEIT.name}</strong>
          <span>
            {trainingSeit === null
              ? `${all.length} Sätze, etwa ${EINHEIT.minuten} Minuten`
              : `${done} von ${all.length} Sätzen erledigt`}
          </span>
        </p>
        <a className="knopf" href="#/muster/training">
          {trainingSeit === null ? 'Starten' : trainingBis === null ? 'Fortsetzen' : 'Ansehen'}
        </a>
      </div>
      <ul className="uebungen">
        {EINHEIT.uebungen.map((exercise) => (
          <li key={exercise.figur}>
            <ExerciseFigure spec={poses.find((p) => p.id === exercise.figur)!} mode="end" />
            <span>{exercise.kurz}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Gewicht({ onAdd }: { onAdd: () => void }) {
  const { gewicht } = useZustand();
  const values = [...GEWICHTE.slice(0, -1), gewicht];
  const x = (i: number) => 3 + (i / (values.length - 1)) * 144;
  const y = (kg: number) => 3 + ((75.6 - Math.max(74.4, Math.min(75.6, kg))) / 1.2) * 30;
  // Trailing mean of up to five values.
  const trend = values.map((_, i) => {
    const near = values.slice(Math.max(0, i - 4), i + 1);
    return near.reduce((a, b) => a + b, 0) / near.length;
  });

  return (
    <div className="mess-zeile">
      <p>
        <strong data-testid="weight">{zahl(gewicht, 1)} kg</strong>
        <span>Trend {zahl(trend.at(-1)!, 1)} kg</span>
      </p>
      <svg className="verlauf" viewBox="0 0 150 36" aria-hidden="true">
        <path d={`M${trend.map((kg, i) => `${x(i)} ${y(kg)}`).join('L')}`} />
        {values.map((kg, i) => <circle key={i} cx={x(i)} cy={y(kg)} r="1.6" />)}
      </svg>
      <button type="button" className="rund hell" aria-label="Gewicht eintragen" onClick={onAdd}>
        <Icon name="plus" />
      </button>
    </div>
  );
}

const GLASS = 0.25;

function Wasser() {
  const { wasser } = useZustand();
  return (
    <div className="mess-zeile">
      <p>
        <strong data-testid="water">{zahl(wasser, 2)} l</strong>
        <span>von {zahl(WASSERZIEL, 2)} l</span>
      </p>
      <div className="glaeser" aria-hidden="true">
        {Array.from({ length: WASSERZIEL / GLASS }, (_, i) => <i key={i} data-voll={wasser >= (i + 1) * GLASS} />)}
      </div>
      <button
        type="button"
        className="rund hell"
        aria-label="250 ml Wasser hinzufügen"
        onClick={() => aendern((s) => ({ wasser: s.wasser + GLASS }))}
      >
        <Icon name="plus" />
      </button>
    </div>
  );
}

function GewichtEintragen({ onClose }: { onClose: () => void }) {
  const [kg, setKg] = useState(useZustand().gewicht);
  const step = (by: number) => setKg(Math.round((kg + by) * 10) / 10);
  return (
    <Blatt titel="Gewicht eintragen" onClose={onClose}>
      {(close) => (
        <>
          <div className="blatt-kopf">
            <h2>Gewicht</h2>
            <button type="button" className="text-knopf" onClick={close}>Abbrechen</button>
          </div>
          <div className="steller gross">
            <button type="button" aria-label="0,1 kg weniger" onClick={() => step(-0.1)}><Icon name="minus" /></button>
            <output><strong>{kg.toLocaleString('de-DE', { minimumFractionDigits: 1 })}</strong> kg</output>
            <button type="button" aria-label="0,1 kg mehr" onClick={() => step(0.1)}><Icon name="plus" /></button>
          </div>
          <button
            type="button"
            className="knopf breit"
            onClick={() => {
              aendern(() => ({ gewicht: kg }));
              close();
            }}
          >
            Gewicht speichern
          </button>
        </>
      )}
    </Blatt>
  );
}

function KartenAnpassen({ onClose }: { onClose: () => void }) {
  const { karten } = useZustand();

  const move = (index: number, by: number) =>
    aendern(() => {
      const next = [...karten];
      next.splice(index + by, 0, ...next.splice(index, 1));
      return { karten: next };
    });

  return (
    <Blatt titel="Karten anpassen" onClose={onClose}>
      {(close) => (
        <>
          <div className="blatt-kopf">
            <h2>Karten anpassen</h2>
            <button type="button" className="text-knopf" onClick={close}>Fertig</button>
          </div>
          <ul className="karten-liste">
            {karten.map(({ id, sichtbar }, i) => (
              <li key={id}>
                <label>
                  <input
                    type="checkbox"
                    className="schalter"
                    checked={sichtbar}
                    onChange={() =>
                      aendern(() => ({ karten: karten.map((k) => (k.id === id ? { ...k, sichtbar: !sichtbar } : k)) }))
                    }
                  />
                  {KARTEN[id]}
                </label>
                <button type="button" className="symbol" disabled={i === 0} aria-label={`${KARTEN[id]} nach oben`} onClick={() => move(i, -1)}>
                  <Icon name="hoch" />
                </button>
                <button type="button" className="symbol" disabled={i === karten.length - 1} aria-label={`${KARTEN[id]} nach unten`} onClick={() => move(i, 1)}>
                  <Icon name="runter" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Blatt>
  );
}
