import { ExerciseFigure } from '../figure/ExerciseFigure';
import { poses } from '../figure/poses';

export function Bilder() {
  return (
    <>
      <h2>In der Liste</h2>
      <ul className="list">
        {poses.map((spec) => (
          <li key={spec.id} className="figure-row">
            <span>{spec.label}</span>
            <ExerciseFigure spec={spec} mode="start" />
            <ExerciseFigure spec={spec} mode="end" />
          </li>
        ))}
      </ul>
      <h2>In der Detailansicht</h2>
      {poses.map((spec) => (
        <section key={spec.id} className="figure-card">
          <h3>{spec.label}</h3>
          <ExerciseFigure spec={spec} mode="animated" />
        </section>
      ))}
    </>
  );
}
