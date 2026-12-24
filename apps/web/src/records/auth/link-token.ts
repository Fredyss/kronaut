import { useLocation, useRouter } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

function tokenFrom(hash: string): string | null {
  const token = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash).get('token');
  return token === null || token === '' ? null : token;
}

export function useLinkToken(): string | null {
  const location = useLocation();
  const router = useRouter();
  const [token, setToken] = useState(() => tokenFrom(location.hash));
  useEffect(() => {
    if (location.hash === '') return;
    setToken((current) => tokenFrom(location.hash) ?? current);
    router.history.replace(location.pathname);
  }, [location.hash, location.pathname, router]);
  return token;
}
