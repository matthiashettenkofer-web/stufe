import { useSyncExternalStore } from 'react';
import { buildCommit, buildTime } from '../build';
import { activateUpdate, getAppStatus, subscribeAppStatus } from '../platform/serviceWorker';

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches;

/** How the app was opened, whether it works offline and which version runs. */
export function Status() {
  const { offline, updateReady } = useSyncExternalStore(subscribeAppStatus, getAppStatus);
  const built = new Date(buildTime).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <section className="status" aria-label="Status">
      <p>Geöffnet als: {isInstalled() ? 'installierte App' : 'Browser'}</p>
      <InstallHint />
      <p>Offline bereit: {offline === true ? 'ja' : offline ? `Fehler: ${offline}` : 'noch nicht'}</p>
      <p>Fassung: {buildCommit}, {built}</p>
      <div role="status">
        {updateReady && (
          <>
            <p className="status-update">Neue Fassung verfügbar</p>
            <button type="button" onClick={activateUpdate}>Neue Fassung laden</button>
          </>
        )}
      </div>
    </section>
  );
}

export function InstallHint() {
  if (isInstalled()) return null;
  return (
    <p className="install-hint">
      Installiere die App zuerst: in Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“. Mach die Tests danach über
      das Symbol auf dem Home-Bildschirm, denn die installierte App hat einen eigenen Speicher.
    </p>
  );
}
