import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { Wordmark } from './Logo';
import { GithubIcon, InstagramIcon, LinkedinIcon, WhatsappIcon } from './Icons';
import { LINKS, brandCopyrightLine, copyrightLine } from '../utils/site';

/** Shared footer: the single place the (always-current) copyright year is rendered. */
export function Copyright() {
  return (
    <div className="footer-bottom" data-testid="copyright">
      <div><div>{copyrightLine()}</div><div className="mono">{brandCopyrightLine()}</div></div>
      <div className="mono">Built with React · Vite · TypeScript · p5.js — all artwork generated procedurally.</div>
    </div>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Wordmark />
            <div className="tag">Where Mathematics Meets Nature.</div>
            <p style={{ maxWidth: 380, fontSize: 14 }}>An exploration of computational botany, generative art and digital nature.</p>
            <div className="socials">
              <a className="social" href={LINKS.github} target="_blank" rel="noopener noreferrer" aria-label="GitHub"><GithubIcon /></a>
              <a className="social" href={LINKS.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn"><LinkedinIcon /></a>
              <a className="social" href={LINKS.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><InstagramIcon /></a>
              <a className="social" href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><WhatsappIcon /></a>
              <a className="social" href={LINKS.emailHref} aria-label="Email"><Mail size={18} /></a>
            </div>
          </div>
          <div><h4>Explore</h4><ul><li><Link to="/">Home</Link></li><li><Link to="/explore">Gallery</Link></li><li><Link to="/studio">Creative Studio</Link></li></ul></div>
          <div><h4>Create</h4><ul><li><Link to="/lifecycle">Lifecycle</Link></li><li><Link to="/poster-lab">Poster Lab</Link></li><li><Link to="/about">About</Link></li></ul></div>
          <div><h4>Contact</h4><ul><li><a href={LINKS.emailHref}>{LINKS.email}</a></li><li><a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer">{LINKS.phone}</a></li><li><a href={LINKS.portfolio} target="_blank" rel="noopener noreferrer">Main portfolio ↗</a></li></ul></div>
        </div>
        <Copyright />
      </div>
    </footer>
  );
}
