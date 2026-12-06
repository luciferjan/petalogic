import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Wordmark } from './Logo';

export const NAV = [
  { to: '/', label: 'Home' }, { to: '/explore', label: 'Explore' }, { to: '/studio', label: 'Creative Studio' },
  { to: '/lifecycle', label: 'Lifecycle' }, { to: '/poster-lab', label: 'Poster Lab' }, { to: '/about', label: 'About' },
];
export function Navbar() {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <div className="wrap">
        <Link to="/" aria-label="PETALOGIC home" onClick={() => setOpen(false)}><Wordmark /></Link>
        <nav className={`nav-links ${open ? 'open' : ''}`} aria-label="Primary">
          {NAV.map((n) => (<NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => (isActive ? 'active' : '')} onClick={() => setOpen(false)}>{n.label}</NavLink>))}
        </nav>
        <button className="btn icon burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={18} /> : <Menu size={18} />}</button>
      </div>
    </header>
  );
}
