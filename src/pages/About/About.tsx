import { ArrowUpRight, Mail, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ArtThumb } from '../../components/ArtThumb';
import { GithubIcon, InstagramIcon, LinkedinIcon, WhatsappIcon } from '../../components/Icons';
import { ARTWORKS, artworkParams } from '../../presets/artworks';
import { defaultQuality } from '../../hooks/useReducedMotion';
import { useTitle } from '../../hooks/useTitle';
import { LINKS } from '../../utils/site';

const SKILLS: [string, string[]][] = [
  ['Programming', ['Python', 'Java', 'C', 'C++', 'SQL', 'HTML', 'CSS', 'JavaScript', 'PHP']],
  ['Data science', ['Pandas', 'NumPy', 'Data analysis', 'Statistical analysis', 'Data visualisation']],
  ['AI & machine learning', ['Machine Learning', 'Deep Learning', 'Computer Vision', 'YOLOv8', 'Object Detection', 'TensorFlow Lite', 'Model Quantisation']],
  ['Cloud & software', ['Cloud Computing', 'Streamlit', 'Git', 'GitHub', 'MySQL', 'MongoDB']],
  ['IoT & robotics', ['IoT', 'AIoT', 'Raspberry Pi', 'ESP32', 'Embedded Systems', 'Robotics', 'Edge AI']],
  ['Creative tools', ['Adobe Photoshop', 'Adobe Illustrator', 'Adobe Premiere Pro', 'DaVinci Resolve']],
];
const PROJECTS: { n: string; t: string; d: string; stack: string; href?: string }[] = [
  { n: '01', t: 'Attendance IQ', d: 'A privacy-first attendance analytics platform that turns attendance PDFs into a clear dashboard.', stack: 'Python · Streamlit · Pandas · Plotly · PDFPlumber · ReportLab' },
  { n: '02', t: 'Human & Bird Detection', d: 'A real-time computer vision system for detecting people and birds from a live feed.', stack: 'YOLOv8 · OpenCV · NumPy · Pandas' },
  { n: '03', t: 'YOLOv8 → TFLite INT8', d: 'Edge-AI model optimisation: exporting YOLOv8 to an INT8-quantised TensorFlow Lite model.', stack: 'PyTorch · TensorFlow Lite' },
  { n: '04', t: 'Trackivore', d: 'A web-based health, fitness and nutrition tracker.', stack: 'PHP · MySQL · JavaScript · HTML · CSS' },
  { n: '05', t: 'DoNext & ERA Web Calendar', d: 'Focused productivity web apps built around speed and clarity.', stack: 'HTML · CSS · JavaScript' },
  { n: '06', t: 'DataLens', d: 'A data analysis and machine-learning workspace, open on GitHub.', stack: 'Python · Streamlit', href: LINKS.datalens },
];

export default function About() {
  useTitle('About');
  const q = defaultQuality() === 'high' ? 'balanced' : defaultQuality();
  const art = ARTWORKS.find((a) => a.id === 'a03')!;
  return (
    <div className="page"><main>
      <section className="wrap" aria-labelledby="about-pet">
        <div className="about-hero">
          <div>
            <div className="eyebrow">A · About PETALOGIC</div>
            <h1 id="about-pet" className="display">Mathematics, <em>grown</em> into flowers.</h1>
            <p className="lede">PETALOGIC is a creative coding and generative botanical art project exploring the relationship between mathematics, computational systems and natural structures.</p>
            <p>It uses procedural geometry, particle systems, mathematical models and real-time rendering to transform algorithms into original digital botanical artwork. Nothing here is a photograph or an AI-generated image: every petal, filament and vein is computed in your browser from a seed.</p>
          </div>
          <div className="portrait"><ArtThumb params={artworkParams(art, q)} animated alwaysAnimate={false} /><div className="cap mono">SEED {art.seed} · ABSTRACT COMPUTATIONAL</div></div>
        </div>
        <div className="grid c3" style={{ paddingBottom: 90 }}>
          <div className="card"><span className="num">PURPOSE</span><h3>Make the maths visible</h3><p style={{ fontSize: 14 }}>Golden angles, rose curves and noise fields are easier to understand when you can drag a slider and watch a flower change. The Studio makes the parameters tangible.</p></div>
          <div className="card"><span className="num">PHILOSOPHY</span><h3>Original, seeded, honest</h3><p style={{ fontSize: 14 }}>Every flower is reproducible from its seed. Reference images guided the mood; the artwork itself comes from original algorithms.</p></div>
          <div className="card"><span className="num">TECHNOLOGY</span><h3>The stack</h3><p style={{ fontSize: 14 }}>React, Vite and TypeScript for the app; p5.js hosts the sketch loop and canvas; a custom 3D-lite engine (parametric petals, Perlin noise, particle swarms) draws the plants. No backend, no paid services.</p></div>
        </div>
      </section>

      <section className="section" aria-labelledby="about-me"><div className="wrap">
        <div className="eyebrow">B · About the creator</div>
        <div className="grid c2" style={{ marginTop: 18, gap: 60 }}>
          <div>
            <h2 id="about-me" className="display" style={{ fontSize: 'clamp(40px,5.5vw,72px)', margin: '0 0 22px' }}>Alankar <em>Janawalekar</em></h2>
            <p className="lede">Data Science and AI postgraduate student, developer and technology explorer based in Mumbai, India.</p>
            <p>I enjoy the places where engineering and visual craft overlap — a vision model running on a small board, a dashboard that explains itself, a poster that has to work from ten metres away. I work mostly in Python, with a foot in web development, IoT and graphic design, and I like building things that people can actually click, run and share.</p>
            <p>PETALOGIC is where those interests meet: computer graphics, mathematics and an eye for composition, in a project I can publish and keep improving.</p>
            <div className="tags" style={{ margin: '20px 0 28px' }}>{['Data Science & AI enthusiast', 'Developer', 'Technology explorer', 'Python developer', 'AI & IoT enthusiast', 'Freelance graphic designer'].map((t) => <span key={t}>{t}</span>)}</div>
            <a className="btn primary" href={LINKS.portfolio} target="_blank" rel="noopener noreferrer">Visit my main portfolio <ArrowUpRight size={15} /></a>
          </div>
          <div>
            <div className="eyebrow" style={{ marginBottom: 20 }}>Journey</div>
            <ul className="timeline-list">
              <li><div className="when">2026 – PRESENT</div><h4>M.Sc. Data Science &amp; Artificial Intelligence</h4><p>SVKM’s Mithibai College of Arts, Chauhan Institute of Science and Amrutben Jivanlal College of Commerce and Economics.</p></li>
              <li><div className="when">01 DEC 2025 – 15 MAY 2026</div><h4>Grok Learning Pvt. Ltd.</h4><p>Cloud-based IoT application-building internship on the Grovator platform.</p></li>
              <li><div className="when">FEB 2024 – PRESENT</div><h4>Graphic Designer, BondFire Groups</h4><p>Visual content, social media campaigns, brand identity, UI mockups and motion graphics.</p></li>
              <li><div className="when">2023 – PRESENT</div><h4>Freelance graphic design &amp; web development</h4><p>Independent design and web projects.</p></li>
              <li><div className="when">COMPLETED</div><h4>B.Sc. Computer Science</h4><p>SIES College of Arts, Science and Commerce, Sion, Mumbai.</p></li>
            </ul>
          </div>
        </div>
      </div></section>

      <section className="section" aria-labelledby="proj"><div className="wrap">
        <div className="section-head"><div className="eyebrow">Selected work</div><h2 id="proj" className="display">Featured <em>projects.</em></h2><p className="lede">Details and write-ups live on my main portfolio; only projects with a public repository link out directly.</p></div>
        <div className="grid c3">{PROJECTS.map((p) => (
          <div className="card" key={p.n}><span className="num">{p.n}</span><h3>{p.t}</h3><p style={{ fontSize: 14 }}>{p.d}</p><div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{p.stack}</div>
            {p.href && <p style={{ marginTop: 14 }}><a className="link-arrow" href={p.href} target="_blank" rel="noopener noreferrer">View on GitHub <ArrowUpRight size={14} /></a></p>}</div>))}
        </div>
      </div></section>

      <section className="section" aria-labelledby="skills"><div className="wrap">
        <div className="section-head"><div className="eyebrow">Toolkit</div><h2 id="skills" className="display">Technical <em>skills.</em></h2></div>
        <div className="skillgrid">{SKILLS.map(([t, items]) => (<div key={t}><h4>{t}</h4><div className="tags">{items.map((i) => <span key={i}>{i}</span>)}</div></div>))}</div>
        <p style={{ marginTop: 28 }}>Beyond the code: Director, Creative Head and core team member of the PVD Department at the college fest <em>Visions</em>; involvement with the Leo Club of SIES; technical project development; freelance graphic design.</p>
      </div></section>

      <section className="section" aria-labelledby="contact"><div className="wrap contact">
        <div>
          <div className="eyebrow">Contact</div><h2 id="contact" className="display" style={{ fontSize: 'clamp(40px,5vw,66px)', margin: '14px 0 18px' }}>Contact <em>me.</em></h2>
          <p className="lede">Questions about PETALOGIC, a collaboration, a design project or an internship — I’m happy to hear from you.</p>
          <div className="hero-cta"><a className="btn primary" href={LINKS.emailHref}><Mail size={15} /> Email me</a><a className="btn" href={LINKS.portfolio} target="_blank" rel="noopener noreferrer">Main portfolio <ArrowUpRight size={14} /></a><Link className="btn" to="/studio">Back to the Studio</Link></div>
        </div>
        <div className="contact-list">
          <a href={LINKS.emailHref}><Mail size={18} /><span><small>Email</small>{LINKS.email}</span><ArrowUpRight size={15} /></a>
          <a href={`tel:${LINKS.phone.replace(/\s/g, '')}`}><Phone size={18} /><span><small>Phone</small>{LINKS.phone}</span><ArrowUpRight size={15} /></a>
          <a href={LINKS.whatsapp} target="_blank" rel="noopener noreferrer"><WhatsappIcon /><span><small>WhatsApp</small>wa.me/919152730741</span><ArrowUpRight size={15} /></a>
          <a href={LINKS.instagram} target="_blank" rel="noopener noreferrer"><InstagramIcon /><span><small>Instagram</small>@alankar.jan</span><ArrowUpRight size={15} /></a>
          <a href={LINKS.github} target="_blank" rel="noopener noreferrer"><GithubIcon /><span><small>GitHub</small>github.com/luciferjan</span><ArrowUpRight size={15} /></a>
          <a href={LINKS.linkedin} target="_blank" rel="noopener noreferrer"><LinkedinIcon /><span><small>LinkedIn</small>linkedin.com/in/alankar-jan</span><ArrowUpRight size={15} /></a>
        </div>
      </div></section>
    </main></div>
  );
}
