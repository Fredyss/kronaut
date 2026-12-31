import { type HistoryState, useLocation } from '@tanstack/react-router';
import { useState } from 'react';

// The state of the history entry of this page. useLocation alone is already at the next page while that one still loads,
// and this one, still on the screen, would lose its state.
export function usePageState(path: string): HistoryState {
  const location = useLocation();
  const [own, setOwn] = useState(location);
  // The router takes /Page/ for /page too.
  const isOwn = location.pathname.toLowerCase().replace(/\/$/, '') === path;
  if (location !== own && isOwn) setOwn(location);
  return own.state;
}
