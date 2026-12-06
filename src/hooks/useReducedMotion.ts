import { useEffect, useState } from 'react';
export function useReducedMotion(): boolean {
  const [r, setR] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)'); if (!m) return;
    const f = () => setR(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f);
  }, []);
  return r;
}
export function useInView<T extends Element>(rootMargin = '200px') {
  const [seen, setSeen] = useState(false), [el, setEl] = useState<T | null>(null);
  useEffect(() => {
    if (!el) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); } }, { rootMargin });
    io.observe(el); return () => io.disconnect();
  }, [el, rootMargin]);
  return [setEl, seen] as const;
}
export const isSmallScreen = () => typeof window !== 'undefined' && (window.matchMedia?.('(max-width: 760px)').matches ?? false);
export const defaultQuality = (): 'low' | 'balanced' | 'high' => (isSmallScreen() ? 'low' : (navigator.hardwareConcurrency ?? 8) <= 4 ? 'balanced' : 'high');
