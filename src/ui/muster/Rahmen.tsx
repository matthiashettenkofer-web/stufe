import { useEffect, useRef, useState, type ReactNode } from 'react';
import { DATUM } from './beispiel';
import { Icon, type IconName } from './Icon';
import './muster.css';

const tabs: { name: string; icon: IconName; hash?: string }[] = [
  { name: 'Heute', icon: 'heute', hash: '#/muster/heute' },
  { name: 'Essen', icon: 'essen', hash: '#/muster/essen' },
  { name: 'Fasten', icon: 'fasten' },
  { name: 'Training', icon: 'training', hash: '#/muster/training' },
  { name: 'Verlauf', icon: 'verlauf' },
];

/** Screen frame of the samples: heading, tab bar and a note about what is not built yet. */
export function Rahmen({ titel, unter = DATUM, children }: { titel: string; unter?: ReactNode; children: ReactNode }) {
  const [missing, setMissing] = useState('');

  useEffect(() => {
    if (!missing) return;
    const id = setTimeout(() => setMissing(''), 4000);
    return () => clearTimeout(id);
  }, [missing]);

  const later = (name: string) => ({
    type: 'button' as const,
    'aria-disabled': true,
    'aria-label': `${name}, folgt später`,
    onClick: () => setMissing(name),
  });

  return (
    <div className="app">
      <header className="kopf">
        <div>
          <h1>{titel}</h1>
          <p>{unter}</p>
        </div>
        <button {...later('Einstellungen')} className="einstellungen">
          <small>folgt</small>
          <Icon name="einstellungen" />
        </button>
      </header>
      <main>{children}</main>
      <footer className="hinweis">
        <p>Muster mit erfundenen Daten. Angenommen wird ein Tag um 15:40 Uhr. Nichts wird gespeichert.</p>
        <a href="#/">Zurück zur Übersicht</a>
      </footer>
      <div role="status" className="meldung">
        {missing && <p>{missing} ist noch nicht Teil des Musters.</p>}
      </div>
      <nav className="tabs" aria-label="Bereiche">
        {tabs.map(({ name, icon, hash }) =>
          hash ? (
            <a key={name} href={hash} aria-current={name === titel ? 'page' : undefined}>
              <Icon name={icon} />
              <span>{name}</span>
            </a>
          ) : (
            <button key={name} {...later(name)}>
              <Icon name={icon} />
              <span>{name}</span>
              <small>folgt</small>
            </button>
          ),
        )}
      </nav>
    </div>
  );
}

type BlattProps = {
  titel: string;
  /** Fills the screen instead of only the lower part. */
  gross?: boolean;
  onClose: () => void;
  children: (close: () => void) => ReactNode;
};

/** Always closes through the dialog itself, so the focus returns to the button that opened it. */
export function Blatt({ titel, gross, onClose, children }: BlattProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  useEffect(() => {
    if (!ref.current!.open) ref.current!.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={gross ? 'app blatt gross' : 'app blatt'}
      aria-label={titel}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && close()}
    >
      <div className="blatt-inhalt">{children(close)}</div>
    </dialog>
  );
}
