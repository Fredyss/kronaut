import { useEffect, useRef } from 'react';

// Aborted once the component is gone, so nothing it started goes on waiting for it.
export function useWhileOpen(): () => AbortSignal {
  const open = useRef(new AbortController());
  useEffect(() => {
    if (open.current.signal.aborted) open.current = new AbortController();
    const { current } = open;
    return () => current.abort();
  }, []);
  return () => open.current.signal;
}
