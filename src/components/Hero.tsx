import { useEffect, useState } from 'react';
import { gsap } from 'gsap';
import { useRows } from '../lib/hooks';
import { useLang } from '../lib/i18n';
import { pub } from '../lib/supabase';

export default function Hero() {
  const { t } = useLang();
  const { data: ps } = useRows('hero_profile', q => q.eq('id', 1));
  const { data: hl } = useRows('career_highlights', q => q.eq('visible', true).order('sort_order'));
  const p = ps[0];
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [p?.portrait_path]);

  useEffect(() => {
    if (!p || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = gsap.from('.hero .row', { opacity: 0, y: 24, stagger: 0.12, duration: 0.8, ease: 'power2.out' });
    const b = gsap.from('.pt img', { opacity: 0, y: 30, duration: 1.3, ease: 'power3.out' });
    const c = gsap.from('.id > *', { opacity: 0, y: 24, stagger: 0.12, duration: 0.9, delay: 0.3 });
    return () => { a.kill(); b.kill(); c.kill(); };
  }, [p?.id, hl.length]);

  const x = ((p?.portrait_pos_x ?? 50) - 50) / 2;
  const sc = (p?.portrait_scale ?? 100) / 100;
  return (
    <>
      <header className="hero" id="home" style={p?.hero_bg_path ? { backgroundImage: `url(${pub(p.hero_bg_path)})`, backgroundSize: 'cover' } : undefined}>
        {/* Career highlights on the LEFT, portrait on the RIGHT, blended into the background (no card) */}
        <div className="hl" id="career">
          <h2>{t('ক্যারিয়ার হাইলাইটস', 'Career Highlights')}</h2>
          {hl.map(h => (
            <div className="row" key={h.id}><b>{h.value}</b><span>{t(h.label_bn, h.label_en)}</span></div>
          ))}
        </div>
        <div className="pt">
          {p?.portrait_path && !broken
            ? <div style={{ height: '100%', transform: `translateX(${x}%) scale(${sc})`, transformOrigin: 'bottom center' }}>
                <img src={pub(p.portrait_path)} alt={t(p.name_bn, p.name_en)} onError={() => setBroken(true)} />
              </div>
            : <p className="hint">{t('অ্যাডমিন প্যানেল থেকে প্রতিকৃতি আপলোড করুন', 'Upload the portrait from Admin > Hero')}</p>}
        </div>
      </header>
      <div className="id">
        <h1 className="bn">{t(p?.name_bn, p?.name_en)}</h1>
        {p?.name_bn && <p className="en">{p.name_en}</p>}
        <p className="ds">{t(p?.role_bn, p?.role_en)}<br />{t(p?.designation_bn, p?.designation_en)}</p>
        <p className="in">{t(p?.intro_bn, p?.intro_en)}</p>
      </div>
    </>
  );
}
