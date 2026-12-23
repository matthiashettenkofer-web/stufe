import { useEffect, useSyncExternalStore, type ComponentType } from 'react';
import { Bilder } from './muster/Bilder';
import { Essen } from './muster/Essen';
import { Heute } from './muster/Heute';
import { Training } from './muster/Training';
import { BarcodeTest } from './test/BarcodeTest';
import { HealthTest } from './test/HealthTest';
import { StorageTest } from './test/StorageTest';

type Route = { hash: string; title: string; Page: ComponentType };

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
      { hash: '#/muster/heute', title: 'Heute', Page: Heute },
      { hash: '#/muster/essen', title: 'Essen', Page: Essen },
      { hash: '#/muster/training', title: 'Training', Page: Training },
      { hash: '#/muster/bilder', title: 'Übungsbilder', Page: Bilder },
    ],
  },
];

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function App() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash);
  const route = groups.flatMap((g) => g.routes).find((r) => r.hash === hash);

  // Braces matter: scrollTo may return a Promise, which React would take for a cleanup function.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [hash]);

  if (!route) return <Start />;
  return (
    <main>
      <a className="back" href="#/">Zurück</a>
      <h1>{route.title}</h1>
      <route.Page />
    </main>
  );
}

function Start() {
  return (
    <main>
      <h1>Etappe 0</h1>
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
    </main>
  );
}
