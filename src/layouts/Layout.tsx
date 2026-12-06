import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ErrorBoundary } from '../components/ErrorBoundary';

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <>
      <a className="skip" href="#content" onClick={(e) => { e.preventDefault(); document.getElementById('content')?.focus(); }}>Skip to content</a>
      <Navbar />
      <div id="content" tabIndex={-1} style={{ outline: 'none' }} key={pathname}>
        <ErrorBoundary><Suspense fallback={<div className="page"><div className="empty"><div className="display">Growing…</div></div></div>}><Outlet /></Suspense></ErrorBoundary>
      </div>
      <Footer />
    </>
  );
}
