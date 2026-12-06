import { Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import Hero from '../components/Hero';
import Gallery from '../components/Gallery';
import Card from '../components/Card';
import Reveal from '../components/Reveal';
import { useRows, useTitle } from '../lib/hooks';
import { useLang } from '../lib/i18n';
import { CFG, pubFilter } from '../lib/content';

function Head({ s, fallback }: { s: any; fallback?: [string, string] }) {
  const { t } = useLang();
  const title = t(s.title_bn, s.title_en) || (fallback ? t(fallback[0], fallback[1]) : '');
  return <><h2>{title}</h2>{(s.description_bn || s.description_en) && <p className="subt">{t(s.description_bn, s.description_en)}</p>}</>;
}

function Strip({ s }: { s: any }) {
  const { t } = useLang();
  const cfg = CFG[s.key];
  const { data } = useRows(cfg.table, q => pubFilter(q).order(cfg.order[0], { ascending: cfg.order[1] }).limit(6), [s.key]);
  if (!data.length) return null;
  return (
    <section className="sec" id={s.key}>
      <Head s={s} fallback={cfg.label} />
      <div className="cards">{data.map((r: any) => <Card key={r.id} r={r} cfg={cfg} />)}</div>
      <p><Link className="more" to={cfg.to}>{t('সব দেখুন', 'View all')} →</Link></p>
    </section>
  );
}

function VisionBlock({ s }: { s: any }) {
  const { t } = useLang();
  const { data } = useRows('bio_entries', q => pubFilter(q.eq('kind', 'vision')).order('sort_order').limit(1));
  if (!data[0]) return null;
  return <section className="vis" id="vision"><p>{t(data[0].title_bn || data[0].body_bn, data[0].title_en || data[0].body_en)}</p><Link className="more" to="/vision">{t('আরও পড়ুন', 'Read more')} →</Link></section>;
}

function BioBlock({ s }: { s: any }) {
  const { t } = useLang();
  const { data } = useRows('bio_entries', q => pubFilter(q).in('kind', ['timeline', 'biography']).order('sort_order').limit(4));
  if (!data.length) return null;
  return (
    <section className="sec" id="biography">
      <Head s={s} fallback={['জীবনী', 'Biography']} />
      <div className="bio">
        {data.map((d: any) => (
          <div className="entry" key={d.id}>
            {d.year_label && <b className="yr">{d.year_label}</b>}
            <div>
              <h3>{t(d.title_bn, d.title_en)}</h3>
              <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(t(d.body_bn, d.body_en)) }} />
            </div>
          </div>
        ))}
      </div>
      <p><Link className="more" to="/about">{t('পূর্ণ জীবনী পড়ুন', 'Read the full biography')} →</Link></p>
    </section>
  );
}

export default function Home() {
  useTitle('Dr. Md. Moazzam Hossain');
  const { data: secs } = useRows('home_sections', q => q.eq('visible', true).order('sort_order'));
  return (
    <>
      <Hero />
      {secs.map((s: any) => (
        <Reveal key={s.id}>
          {s.key === 'gallery' ? <section className="sec" id="gallery"><Head s={s} /><Gallery /></section>
            : s.key === 'biography' ? <BioBlock s={s} />
            : s.key === 'vision' ? <VisionBlock s={s} />
            : CFG[s.key] ? <Strip s={s} /> : null}
        </Reveal>
      ))}
    </>
  );
}
