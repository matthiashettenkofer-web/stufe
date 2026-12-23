import { useEffect, useSyncExternalStore, type ComponentType } from 'react';
import { Lizenzen } from './Lizenzen';
import { Bilder } from './muster/Bilder';
import { Essen } from './muster/Essen';
import { Heute } from './muster/Heute';
import { Training } from './muster/Training';
import { Status } from './Status';
import { BarcodeTest } from './test/BarcodeTest';
import { HealthTest } from './test/HealthTest';
import { StorageTest } from './test/StorageTest';

/** `full` pages draw the whole screen themselves, including the heading. */
type Route = { hash: string; title: string; Page: ComponentType; full?: boolean };

const groups: { title: string; routes: Route[] }[] = [
  {
    title: 'Tests',
    routes: [
      { hash: '#/test/speicher', title: 'Speichertest', Page: StorageTest },
      { hash: '#/test/barcode', title: 'Barcode-Scan', Page: BarcodeTest },
      { hash: '#/test/health', title: 'Apple Health', Page: HealthTest },
    ],
  },
  {
    title: 'Muster',
    routes: [
      { hash: '#/muster/heute', title: 'Heute', Page: Heute, full: true },
      { hash: '#/muster/essen', title: 'Essen', Page: Essen, full: true },
      { hash: '#/muster/training', title: 'Training', Page: Training, full: true },
      { hash: '#/muster/bilder', title: 'Übungsbilder', Page: Bilder },
    ],
  },
];

const licences: Route = { hash: '#/lizenzen', title: 'Lizenzen', Page: Lizenzen };

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const route = [...groups.flatMap((g) => g.routes), licences].find((r) => r.hash === hash);

  // Braces matter: scrollTo may return a Promise, which React would take for a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);

  if (!route) return <Start />;
  if (route.full) return <route.Page />;
  return (
    <main className="page">
      <a className="back" href="#/">Zurück</a>
      <h1>{route.title}</h1>
      <route.Page />
    </main>
  );
}

function Start() {
  return (
    <main className="page">
      <h1>Etappe 0</h1>
      <Status />
      {groups.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <ul className="list">
            {group.routes.map((r) => (
              <li key={r.hash}>
                <a href={r.hash}>{r.title}</a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <a className="footnote" href={licences.hash}>{licences.title}</a>
    </main>
  );
}
