import './errors.css';

/** Shows an error above the page. Plain DOM, so that it also works when React does not. */
export function showError(error: unknown) {
  const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  let panel = document.querySelector<HTMLElement>('.fehler');
  if (!panel) {
    panel = document.createElement('div');
    panel.className = 'fehler';
    panel.setAttribute('role', 'alert');
    const title = document.createElement('strong');
    title.textContent = 'Etwas ist schiefgelaufen';
    const reload = document.createElement('button');
    reload.type = 'button';
    reload.textContent = 'Neu laden';
    reload.onclick = () => window.location.reload();
    panel.append(title, document.createElement('p'), reload);
    document.body.append(panel);
  }
  panel.querySelector('p')!.textContent = text;
}

window.addEventListener('error', (event) => showError(event.error ?? event.message));
window.addEventListener('unhandledrejection', (event) => showError(event.reason));
