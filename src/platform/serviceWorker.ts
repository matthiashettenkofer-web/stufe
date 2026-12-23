/** `offline` is true once the app starts without network, or the name of the error that prevents it. */
export type AppStatus = { offline: boolean | string; updateReady: boolean };

let status: AppStatus = { offline: false, updateReady: false };
let registration: ServiceWorkerRegistration | undefined;
/** A newer version is already in charge, but this page still runs the old one. */
let replaced = false;
const listeners = new Set<() => void>();

export const getAppStatus = () => status;

export function subscribeAppStatus(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function set(change: Partial<AppStatus>) {
  status = { ...status, ...change };
  listeners.forEach((listener) => listener());
}

function refresh() {
  const { active, waiting } = registration!;
  // Without an active version the waiting one takes over by itself.
  set({ updateReady: replaced || !!(active && waiting), ...(active && { offline: true }) });
}

function follow(worker: ServiceWorker | null) {
  const first = !registration!.active;
  worker?.addEventListener('statechange', () => {
    // The first installation failed, for example because a file could not be loaded.
    if (worker.state === 'redundant' && !registration!.active) set({ offline: 'InstallError' });
    // Nothing holds a new version back while no page is controlled yet, as on the very first visit.
    if (worker.state === 'activated' && !first) replaced = true;
    refresh();
  });
}

async function register() {
  try {
    const base = import.meta.env.BASE_URL;
    registration = await navigator.serviceWorker.register(`${base}sw.js`, { scope: base });
    follow(registration.installing);
    registration.addEventListener('updatefound', () => follow(registration!.installing));
    refresh();
  } catch (error) {
    set({ offline: error instanceof Error ? error.name : 'unbekannt' });
  }
}

/** Registers the service worker and looks for a new version whenever the app comes to the front. */
export function startServiceWorker() {
  if (!import.meta.env.PROD) return;
  window.addEventListener('load', register);
  document.addEventListener('visibilitychange', () => {
    // Fails without network; then the next time will do.
    if (!document.hidden) registration?.update().catch(() => {});
  });
}

/** Activates the waiting version and reloads the page once it is in charge. */
export function activateUpdate() {
  const waiting = registration?.waiting;
  if (!waiting) return window.location.reload();
  waiting.addEventListener('statechange', () => {
    if (waiting.state === 'activated') window.location.reload();
  });
  waiting.postMessage({ type: 'SKIP_WAITING' });
}
