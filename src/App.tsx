import { lazy } from 'react';
import { HashRouter, Route, Routes, Navigate } from 'react-router-dom';
import { Layout } from './layouts/Layout';

const Home = lazy(() => import('./pages/Home/Home'));
const Explore = lazy(() => import('./pages/Explore/Explore'));
const Studio = lazy(() => import('./pages/Studio/Studio'));
const Lifecycle = lazy(() => import('./pages/Lifecycle/Lifecycle'));
const PosterLab = lazy(() => import('./pages/PosterLab/PosterLab'));
const About = lazy(() => import('./pages/About/About'));

export const ROUTES = ['/', '/explore', '/studio', '/lifecycle', '/poster-lab', '/about'] as const;

/** HashRouter keeps every route working on GitHub Pages under /petalogic/ (no server rewrites, refresh-safe). */
export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} /><Route path="explore" element={<Explore />} /><Route path="studio" element={<Studio />} />
          <Route path="lifecycle" element={<Lifecycle />} /><Route path="poster-lab" element={<PosterLab />} /><Route path="about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
