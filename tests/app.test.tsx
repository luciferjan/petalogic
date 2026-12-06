import { describe, expect, it, vi, beforeAll } from 'vitest';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Footer } from '../src/components/Footer';
import { copyrightLine, brandCopyrightLine, getCopyrightYear, LINKS } from '../src/utils/site';

vi.mock('../src/components/FlowerCanvas', () => ({ FlowerCanvas: () => <div data-testid="flower-canvas" /> }));
vi.mock('../src/components/ArtThumb', () => ({ ArtThumb: () => <div data-testid="art-thumb" /> }));
vi.mock('../src/exporters', () => ({ exportGIF: vi.fn(), exportPNG: vi.fn(), exportSVG: vi.fn(), exportWebM: vi.fn(), exportJSON: vi.fn(), idleLoopFrame: vi.fn(), lifecycleFrame: vi.fn(), renderStillEx: () => ({ canvas: document.createElement('canvas'), head: { x: 0, y: 0, r: 0 }, scale: 1 }), renderStill: vi.fn() }));

beforeAll(() => {
  window.scrollTo = vi.fn() as never;
  (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class { observe() {} disconnect() {} unobserve() {} };
  (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
  const stub = (k: string | symbol): unknown => { if (k === 'canvas') return document.createElement('canvas'); if (k === 'measureText') return () => ({ width: 10 }); return () => ({ addColorStop() {} }); };
  HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: (_t, k) => stub(k) })) as never;
});

describe('shared copyright', () => {
  it('uses the current year and updates automatically', () => {
    expect(getCopyrightYear()).toBe(new Date().getFullYear());
    for (const y of [2026, 2027, 2028, 2031]) { expect(copyrightLine(new Date(y, 5, 1))).toBe(`© ${y} Alankar Janawalekar. All Rights Reserved.`); expect(brandCopyrightLine(new Date(y, 5, 1))).toBe(`PETALOGIC © ${y} Alankar Janawalekar.`); }
  });
  it('renders in the footer', () => {
    render(<MemoryRouter><Footer /></MemoryRouter>);
    expect(screen.getByTestId('copyright').textContent).toContain(`© ${new Date().getFullYear()} Alankar Janawalekar. All Rights Reserved.`);
    cleanup();
  });
});

describe('routes', async () => {
  const { default: App } = await import('../src/App');
  const routes: [string, RegExp][] = [['/', /Where mathematics/i], ['/explore', /Explore/], ['/studio', /Species/], ['/lifecycle', /lifecycle/i], ['/poster-lab', /Presets/], ['/about', /About PETALOGIC/]];
  for (const [path, text] of routes) {
    it(`${path} renders with navigation and the copyright footer`, async () => {
      window.location.hash = `#${path}`;
      render(<App />);
      await waitFor(() => expect(screen.getAllByText(text).length).toBeGreaterThan(0), { timeout: 5000 });
      expect(screen.getByTestId('copyright').textContent).toContain(String(new Date().getFullYear()));
      for (const l of ['Home', 'Explore', 'Creative Studio', 'Lifecycle', 'Poster Lab', 'About']) expect(screen.getAllByRole('link', { name: l }).length).toBeGreaterThan(0);
      cleanup();
    });
  }
  it('About page shows verified personal details and correct external links', async () => {
    window.location.hash = '#/about'; render(<App />);
    await waitFor(() => expect(screen.getAllByText(/Alankar/).length).toBeGreaterThan(0));
    const hrefs = Array.from(document.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    for (const h of [LINKS.emailHref, LINKS.whatsapp, LINKS.instagram, LINKS.github, LINKS.linkedin, LINKS.portfolio]) expect(hrefs).toContain(h);
    expect(document.body.textContent).toContain('+91 9152730741'); expect(document.body.textContent).toContain('alankarjan@gmail.com');
    expect(document.body.textContent).toContain('Grok Learning'); expect(document.body.textContent).toContain('Mithibai');
    document.querySelectorAll('a[target=_blank]').forEach((a) => expect(a.getAttribute('rel')).toContain('noopener'));
    cleanup();
  });
});
