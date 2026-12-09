import { useEffect, useState } from 'react';

export type Route = '/' | '/sources' | '/guestbook';

export function navigate(path: string) {
  history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo(0, 0);
}

export function useRoute(): Route {
  const get = () => {
    const p = location.pathname.replace(/\/+$/, '') || '/';
    return (['/sources', '/guestbook'].includes(p) ? p : '/') as Route;
  };
  const [route, setRoute] = useState<Route>(get);
  useEffect(() => {
    const on = () => setRoute(get());
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  return route;
}
