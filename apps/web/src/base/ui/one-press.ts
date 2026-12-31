import { useEffect, useState } from 'react';

const STILL_MS = 1000;

// For a button that an answer turns into its opposite. A press while the answer is on the way, or within a second after
// the button has turned, still belongs to the press before: a double press, or a key held down. Each one of them starts
// the second again.
export function useOnePress(does: string, pending: boolean, stillMs = STILL_MS) {
  const [did, setDid] = useState(does);
  const [extra, setExtra] = useState(0);
  if (did !== does) {
    setDid(does);
    setExtra(extra + 1);
  }
  useEffect(() => {
    if (extra === 0) return undefined;
    const timer = setTimeout(() => setExtra(0), stillMs);
    return () => clearTimeout(timer);
  }, [extra, stillMs]);
  const busy = pending || extra > 0;
  return {
    busy,
    press(act: () => void) {
      if (busy) setExtra((count) => count + 1);
      else act();
    },
  };
}
