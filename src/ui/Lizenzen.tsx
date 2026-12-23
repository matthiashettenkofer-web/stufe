import { useEffect, useState } from 'react';

/** Shown inside the app, because an installed app has no way back from a plain text file. */
export function Lizenzen() {
  const [text, setText] = useState<string>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}lizenzen.txt`)
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
      .then(setText)
      .catch(() => setFailed(true));
  }, []);

  if (failed) return <p role="alert">Die Lizenzen ließen sich nicht laden. Prüfe die Internetverbindung.</p>;
  return <pre className="lizenzen">{text}</pre>;
}
