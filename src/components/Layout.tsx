import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useLang } from '../lib/i18n';
import { useRows, useSettings } from '../lib/hooks';
import { pub } from '../lib/supabase';

function NavLink({ n, t }: { n: any; t: any }) {
  const label = t(n.label_bn, n.label_en);
  return n.target.startsWith('http')
    ? <a href={n.target} target="_blank" rel="noopener noreferrer">{label}</a>
    : <Link to={n.target}>{label}</Link>;
}

export default function Layout() {
  const { lang, setLang, t } = useLang();
  const s = useSettings();
  const { data: nav } = useRows('nav_items', q => q.eq('visible', true).order('sort_order'));
  const [open, setOpen] = useState(false);
  const loc = useLocation();

  useEffect(() => {
    setOpen(false);
    if (loc.hash) setTimeout(() => document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 120);
    else window.scrollTo(0, 0);
  }, [loc.pathname, loc.hash]);

  useEffect(() => {
    if (!s) return;
    const root = document.documentElement.style;
    if (s.color_primary) root.setProperty('--blue', s.color_primary);
    if (s.color_bg) root.setProperty('--bg', s.color_bg);
    if (s.color_bg2) root.setProperty('--bg2', s.color_bg2);
    if (s.favicon_path) {
      let l = document.querySelector<HTMLLinkElement>('link[rel=icon]');
      if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); }
      l.href = pub(s.favicon_path);
    }
    for (const f of [s.font_bn, s.font_en]) {
      if (f && !['Hind Siliguri', 'Manrope'].includes(f)) {
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f)}:wght@400;600;700&display=swap`;
        document.head.appendChild(l);
      }
    }
    root.setProperty('--font-bn', `"${s.font_bn || 'Hind Siliguri'}"`);
    root.setProperty('--font-en', `"${s.font_en || 'Manrope'}"`);
  }, [s]);

  const tops = nav.filter(n => !n.parent_id);
  const kids = (id: string) => nav.filter(n => n.parent_id === id);

  return (
    <>
      <nav className="top">
        <Link className="brand" to="/">
          {s?.logo_path && <img src={pub(s.logo_path)} alt="" height={28} />}
          {t(s?.title_bn, s?.title_en)}
        </Link>
        <div className={'links' + (open ? ' o' : '')}>
          {tops.map(n => (
            <div className="dd" key={n.id}>
              <NavLink n={n} t={t} />
              {kids(n.id).length > 0 && <div className="sub">{kids(n.id).map(k => <NavLink key={k.id} n={k} t={t} />)}</div>}
            </div>
          ))}
        </div>
        <div className="ctl">
          <button className="pill" onClick={() => setLang(lang === 'bn' ? 'en' : 'bn')}>{lang === 'bn' ? 'English' : 'বাংলা'}</button>
          <button className="pill bur" aria-label="Menu" onClick={() => setOpen(!open)}>☰</button>
        </div>
      </nav>
      <main><Outlet /></main>
      <footer className="foot">
        <div>
          <h3>{t('যোগাযোগ', 'Contact')}</h3>
          {s?.contact?.address_professional && <p>{s.contact.address_professional}</p>}
          {s?.contact?.phone && <p>{s.contact.phone}</p>}
          {s?.contact?.email && <p>{s.contact.email}</p>}
        </div>
        <div>
          <h3>{t('অনুসরণ করুন', 'Follow')}</h3>
          {Object.entries(s?.social || {}).map(([k, v]) => v ? <p key={k}><a href={String(v)} target="_blank" rel="noopener noreferrer">{k}</a></p> : null)}
        </div>
        <p className="cp">{t(s?.footer_bn, s?.footer_en) || `© ${s?.title_en || ''}`}</p>
      </footer>
    </>
  );
}
