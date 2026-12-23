import { useEffect, useState } from 'react';
import { InstallHint } from '../Status';
import { db, requestPersistence, type Probe } from '../../platform/db';

export function StorageTest() {
  const [entries, setEntries] = useState<Probe[]>();
  const [persisted, setPersisted] = useState<boolean>();
  const [failed, setFailed] = useState(false);

  const load = async () => setEntries(await db.probe.toArray());

  useEffect(() => {
    load().catch(() => setFailed(true));
    requestPersistence().then(setPersisted);
  }, []);

  async function save() {
    try {
      await db.probe.add({ createdAt: new Date().toISOString() });
      await load();
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  const oldest = entries?.[0];

  return (
    <>
      <InstallHint />
      <dl className="list">
        <div>
          <dt>Gespeichert</dt>
          <dd>{entries ? `${entries.length} ${entries.length === 1 ? 'Eintrag' : 'Einträge'}` : failed ? '–' : '…'}</dd>
        </div>
        <div>
          <dt>Ältester Eintrag</dt>
          <dd>
            {oldest
              ? new Date(oldest.createdAt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })
              : '–'}
          </dd>
        </div>
        <div>
          <dt>Dauerhafter Speicher</dt>
          <dd>{persisted === undefined ? '…' : persisted ? 'zugesagt' : 'nicht zugesagt'}</dd>
        </div>
      </dl>
      <button type="button" onClick={save}>Testeintrag speichern</button>
      {failed && (
        <p role="alert">Der Speicher ist nicht erreichbar. Prüfe, ob privates Surfen aus und genug Platz frei ist.</p>
      )}
      <p className="muted">
        Speichere einen Eintrag, schließe die App und öffne sie frühestens morgen wieder. Ist er noch da, hält der
        Speicher.
      </p>
    </>
  );
}
