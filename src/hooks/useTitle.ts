import { useEffect } from 'react';
export function useTitle(t: string) { useEffect(() => { document.title = t === 'Home' ? 'PETALOGIC — Where Mathematics Meets Nature' : `${t} · PETALOGIC`; }, [t]); }
