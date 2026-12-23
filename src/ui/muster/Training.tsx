import { useEffect, useState } from 'react';
import { ExerciseFigure } from '../figure/ExerciseFigure';
import { poses } from '../figure/poses';
import { EINHEIT, KUGELN, type Satz, type Uebung } from './beispiel';
import { Icon } from './Icon';
import { Rahmen } from './Rahmen';
import { dauer } from './rechnen';
import { aendern, jetzt, useJetzt, useZustand } from './zustand';

const satzText = ({ wdh, kg }: Satz) => (kg === null ? `${wdh} Wdh.` : `${wdh} × ${kg} kg`);

export function Training() {
  const { saetze, uebung, trainingSeit, trainingBis } = useZustand();

  useEffect(() => {
    aendern((s) => (s.trainingSeit === null ? { trainingSeit: jetzt() } : {}));
  }, []);

  if (trainingBis !== null) return <Rahmen titel="Training"><Ergebnis /></Rahmen>;

  const exercise = EINHEIT.uebungen[uebung]!;
  return (
    <Rahmen titel="Training" unter={<>{EINHEIT.name}, <Laufzeit seit={trainingSeit} /></>}>
      <nav className="folge" aria-label="Übungen">
        {EINHEIT.uebungen.map((u, i) => {
          const done = saetze[i]!.filter((set) => set.fertig).length;
          return (
            <button key={u.figur} type="button" aria-current={i === uebung ? 'step' : undefined} onClick={() => aendern(() => ({ uebung: i }))}>
              <span>{u.kurz}</span>
              <span className="striche" aria-hidden="true">
                {saetze[i]!.map((set, n) => <i key={n} data-voll={set.fertig} />)}
              </span>
              <span className="nur-vorlesen">, {done} von {u.saetze} Sätzen</span>
            </button>
          );
        })}
      </nav>
      <UebungAnsicht key={uebung} index={uebung} exercise={exercise} sets={saetze[uebung]!} />
    </Rahmen>
  );
}

function Laufzeit({ seit }: { seit: number | null }) {
  const now = useJetzt();
  return <span className="ziffern">Dauer {dauer(seit === null ? 0 : now - seit)}</span>;
}

function UebungAnsicht({ index, exercise, sets }: { index: number; exercise: Uebung; sets: Satz[] }) {
  const { pause, saetze } = useZustand();
  const [selected, setSelected] = useState<number | null>(null);
  const firstOpen = sets.findIndex((set) => !set.fertig);
  const allDone = firstOpen < 0;
  const satz = selected ?? (allDone ? sets.length - 1 : firstOpen);
  const current = sets[satz]!;
  const spec = poses.find((p) => p.id === exercise.figur)!;
  const nextExercise = saetze.findIndex((list) => list.some((set) => !set.fertig));

  // A changed value also applies to the open sets that follow.
  const write = (change: Partial<Satz>) =>
    aendern((s) => ({
      saetze: s.saetze.map((list, i) =>
        i !== index ? list : list.map((set, n) => (n === satz || (n > satz && !set.fertig) ? { ...set, ...change } : set)),
      ),
    }));

  const mark = (fertig: boolean) => {
    setSelected(fertig ? null : satz);
    aendern((s) => ({
      saetze: s.saetze.map((list, i) => (i !== index ? list : list.map((set, n) => (n === satz ? { ...set, fertig } : set)))),
      pause: fertig ? { dauer: exercise.pause, endet: jetzt() + exercise.pause, rest: exercise.pause } : null,
    }));
  };

  const bell = current.kg === null ? -1 : KUGELN.indexOf(current.kg);

  return (
    <section className="uebung">
      <div className="buehne"><ExerciseFigure spec={spec} mode="animated" /></div>
      <h2>{exercise.name}</h2>
      {exercise.stufe && <Stufe {...exercise.stufe} />}
      <p className="klein-text">Letztes Mal {exercise.zuletzt}</p>

      <div className="saetze" role="group" aria-label="Sätze">
        {sets.map((set, n) => (
          <button
            key={n}
            type="button"
            aria-pressed={n === satz}
            aria-label={`Satz ${n + 1}, ${satzText(set)}, ${set.fertig ? 'erledigt' : 'offen'}`}
            onClick={() => setSelected(n)}
          >
            <span>{set.fertig ? <Icon name="haken" size={18} /> : n + 1}</span>
            <strong>{set.wdh}{set.kg !== null && <small> × {set.kg}</small>}</strong>
          </button>
        ))}
      </div>

      <div className="regler">
        <div className="steller">
          <button type="button" aria-label="Eine Wiederholung weniger" disabled={current.wdh <= 1} onClick={() => write({ wdh: current.wdh - 1 })}>
            <Icon name="minus" />
          </button>
          <output><strong>{current.wdh}</strong> Wdh.</output>
          <button type="button" aria-label="Eine Wiederholung mehr" onClick={() => write({ wdh: current.wdh + 1 })}><Icon name="plus" /></button>
        </div>
        {current.kg !== null && (
          <div className="steller">
            <button type="button" aria-label="Leichtere Kugel" disabled={bell <= 0} onClick={() => write({ kg: KUGELN[bell - 1]! })}>
              <Icon name="minus" />
            </button>
            <output><strong>{current.kg}</strong> kg</output>
            <button type="button" aria-label="Schwerere Kugel" disabled={bell >= KUGELN.length - 1} onClick={() => write({ kg: KUGELN[bell + 1]! })}>
              <Icon name="plus" />
            </button>
          </div>
        )}
      </div>

      <div className="aktion">
        {pause ? (
          <Pause />
        ) : allDone && selected === null ? (
          <button
            type="button"
            className="knopf breit"
            onClick={() => aendern(() => (nextExercise < 0 ? { trainingBis: jetzt() } : { uebung: nextExercise }))}
          >
            {nextExercise < 0 ? 'Training beenden' : `Weiter zu ${EINHEIT.uebungen[nextExercise]!.kurz}`}
          </button>
        ) : current.fertig ? (
          <button type="button" className="ruhig breit" onClick={() => mark(false)}>Satz {satz + 1} wieder öffnen</button>
        ) : (
          <button type="button" className="knopf breit" onClick={() => mark(true)}>Satz {satz + 1} abschließen</button>
        )}
      </div>
    </section>
  );
}

function Pause() {
  const { dauer: total, endet, rest } = useZustand().pause!;
  const now = useJetzt(endet !== null);
  const left = endet === null ? rest : Math.ceil(endet - now);
  const over = left <= 0;

  useEffect(() => {
    if (over) aendern(() => ({ pause: null }));
  }, [over]);

  const toggle = () =>
    aendern(() => ({
      pause: endet === null ? { dauer: total, endet: jetzt() + rest, rest } : { dauer: total, endet: null, rest: left },
    }));

  return (
    <div className="pause">
      <div className="balken" aria-hidden="true"><i style={{ width: `${Math.max(0, left / total) * 100}%` }} /></div>
      <p>
        <span>Pause</span>
        <strong role="timer" aria-label="Pause">{dauer(Math.min(left, total))}</strong>
      </p>
      <button type="button" className="ruhig" aria-label={endet === null ? 'Pause fortsetzen' : 'Pause anhalten'} onClick={toggle}>
        {endet === null ? 'Fortsetzen' : 'Anhalten'}
      </button>
      <button type="button" className="knopf" onClick={() => aendern(() => ({ pause: null }))}>Überspringen</button>
    </div>
  );
}

function Stufe({ nummer, name, aufstieg }: NonNullable<Uebung['stufe']>) {
  return (
    <div className="stufe">
      <div className="treppe" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <i key={i} data-stand={i + 1 < nummer ? 'geschafft' : i + 1 === nummer ? 'aktuell' : 'offen'} style={{ height: `${10 * (i + 1)}%` }} />
        ))}
      </div>
      <p>
        <strong>Stufe {nummer} von 10: {name}</strong>
        <span>Aufstieg nach zweimal {aufstieg}</span>
      </p>
    </div>
  );
}

/** Names the weight once when it was the same in every set. */
function ergebnisText(sets: Satz[]): string {
  const kg = sets[0]!.kg;
  if (sets.some((set) => set.kg !== kg)) return sets.map(satzText).join(', ');
  return sets.map((set) => set.wdh).join(', ') + (kg === null ? '' : ` mit ${kg} kg`);
}

function Ergebnis() {
  const { saetze, trainingSeit, trainingBis } = useZustand();
  return (
    <section className="ergebnis">
      <h2>{EINHEIT.name} beendet</h2>
      <p>Dauer {dauer(trainingBis! - trainingSeit!)}, {saetze.flat().length} Sätze</p>
      <dl className="werte">
        {EINHEIT.uebungen.map((u, i) => (
          <div key={u.figur}>
            <dt>{u.kurz}</dt>
            <dd>{ergebnisText(saetze[i]!)}</dd>
          </div>
        ))}
      </dl>
      <a className="knopf breit" href="#/muster/heute">Zu Heute</a>
    </section>
  );
}
