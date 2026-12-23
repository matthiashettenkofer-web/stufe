import { MAHLZEITEN, ZIEL } from './beispiel';
import { Icon } from './Icon';
import { ohneMakros, summe, zahl, type Eintrag } from './rechnen';

type Props = { eintraege: Eintrag[]; klein?: boolean; onAdd: () => void };

/** What is left to eat, with one bar segment per meal. */
export function Restkalorien({ eintraege, klein, onAdd }: Props) {
  const { kcal } = summe(eintraege);
  const left = ZIEL.kcal - kcal;
  const scale = Math.max(kcal, ZIEL.kcal);
  const parts = MAHLZEITEN.map((meal) => ({ meal, kcal: summe(eintraege.filter((e) => e.mahlzeit === meal)).kcal })).filter(
    (part) => part.kcal > 0,
  );

  return (
    <div className={klein ? 'rest klein' : 'rest'}>
      <div className="rest-zeile">
        <p data-testid="kcal">
          <strong>{zahl(Math.abs(left))}</strong> <span>{left < 0 ? 'kcal über dem Ziel' : 'kcal übrig'}</span>
        </p>
        <button type="button" className="rund" aria-label="Essen hinzufügen" onClick={onAdd}>
          <Icon name="plus" size={28} />
        </button>
      </div>
      <div className="kcal-balken" aria-hidden="true">
        {parts.map((part) => <i key={part.meal} style={{ width: `${(part.kcal / scale) * 100}%` }} />)}
        {left < 0 && <b style={{ left: `${(ZIEL.kcal / scale) * 100}%` }} />}
      </div>
      <p className="skala">
        <span>{zahl(kcal)} gegessen</span>
        <span style={{ marginRight: `${(1 - ZIEL.kcal / scale) * 100}%` }}>Ziel {zahl(ZIEL.kcal)}</span>
      </p>
      {parts.length > 0 && <p className="legende">Abschnitte: {parts.map((part) => part.meal).join(', ')}</p>}
    </div>
  );
}

const MAKROS = [
  ['eiweiss', 'Eiweiß'],
  ['kohlenhydrate', 'Kohlenhydrate'],
  ['fett', 'Fett'],
] as const;

export function Makros({ eintraege }: { eintraege: Eintrag[] }) {
  const total = summe(eintraege);
  const incomplete = ohneMakros(eintraege);
  return (
    <>
      <dl className="makros">
        {MAKROS.map(([key, name]) => {
          const { wert } = total[key];
          return (
            <div key={key}>
              <dt>{name}</dt>
              <dd>
                {wert === null ? 'keine Angabe' : <><strong>{zahl(wert)}</strong> von {ZIEL[key]} g</>}
              </dd>
              <dd className="balken" aria-hidden="true">
                <i style={{ width: `${Math.min(100, ((wert ?? 0) / ZIEL[key]) * 100)}%` }} />
              </dd>
            </div>
          );
        })}
      </dl>
      {incomplete > 0 && (
        <p className="klein-text">
          {incomplete} {incomplete === 1 ? 'Eintrag' : 'Einträge'} ohne vollständige Nährwerte
        </p>
      )}
    </>
  );
}
