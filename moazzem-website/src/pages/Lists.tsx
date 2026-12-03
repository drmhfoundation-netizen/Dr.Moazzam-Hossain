import { useState } from 'react';
import { Link } from 'react-router-dom';
import DOMPurify from 'dompurify';
import Card from '../components/Card';
import Gallery from '../components/Gallery';
import { useRows, useSettings, useTitle } from '../lib/hooks';
import { useLang } from '../lib/i18n';
import { CFG, pubFilter } from '../lib/content';

const PAGE = 12;

export function ListPage({ k }: { k: string }) {
  const { t } = useLang();
  const cfg = CFG[k];
  useTitle(t(cfg.label[0], cfg.label[1]));
  const { data, loading } = useRows(cfg.table, q => pubFilter(q).order(cfg.order[0], { ascending: cfg.order[1] }), [k]);
  const [q, setQ] = useState('');
  const [n, setN] = useState(PAGE);
  const list = data.filter((r: any) => !q || cfg.title(r, t).toLowerCase().includes(q.toLowerCase()));
  return (
    <section className="sec pad">
      <h1>{t(cfg.label[0], cfg.label[1])}</h1>
      <input className="search" placeholder={t('অনুসন্ধান…', 'Search…')} value={q} onChange={e => { setQ(e.target.value); setN(PAGE); }} />
      {!loading && !list.length && <p className="em">{t('এখনো কিছু যোগ করা হয়নি।', 'Nothing has been published yet.')}</p>}
      <div className="cards">{list.slice(0, n).map((r: any) => <Card key={r.id} r={r} cfg={cfg} />)}</div>
      {n < list.length && <p><button className="pill" onClick={() => setN(n + PAGE)}>{t('আরও', 'Load more')}</button></p>}
    </section>
  );
}

export function NewsList() {
  const { t } = useLang();
  useTitle(t('সংবাদ ও হালনাগাদ', 'News & Updates'));
  const cfg = CFG.news;
  const { data, loading } = useRows('news', q => pubFilter(q).order('published_on', { ascending: false }));
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [n, setN] = useState(PAGE);
  const cats = [...new Set(data.map((r: any) => r.category).filter(Boolean))] as string[];
  const list = data.filter((r: any) => (!cat || r.category === cat) && (!q || cfg.title(r, t).toLowerCase().includes(q.toLowerCase())));
  const feat = list.find((r: any) => r.featured);
  return (
    <section className="sec pad">
      <h1>{t('সংবাদ ও হালনাগাদ', 'News & Updates')}</h1>
      <input className="search" placeholder={t('অনুসন্ধান…', 'Search…')} value={q} onChange={e => setQ(e.target.value)} />
      <div className="chips">
        <button className={!cat ? 'on' : ''} onClick={() => setCat('')}>{t('সব', 'All')}</button>
        {cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}
      </div>
      {!loading && !list.length && <p className="em">{t('এখনো কোনো সংবাদ নেই।', 'No news yet.')}</p>}
      {feat && <div className="featured"><Card r={feat} cfg={cfg} /></div>}
      <div className="cards">{list.filter((r: any) => r !== feat).slice(0, n).map((r: any) => <Card key={r.id} r={r} cfg={cfg} />)}</div>
      {n < list.length && <p><button className="pill" onClick={() => setN(n + PAGE)}>{t('আরও', 'Load more')}</button></p>}
    </section>
  );
}

export function GalleryPage() {
  const { t } = useLang();
  useTitle(t('ফটো গ্যালারি', 'Photo Gallery'));
  return <section className="sec pad"><h1>{t('ফটো গ্যালারি', 'Photo Gallery')}</h1><Gallery grid /></section>;
}

const KINDS: [string, string, string][] = [['biography', 'জীবনী', 'Biography'], ['education', 'শিক্ষাগত যোগ্যতা', 'Education'], ['career', 'পেশাগত জীবন', 'Career'], ['timeline', 'জীবনপঞ্জি', 'Timeline']];

export function About() {
  const { t } = useLang();
  useTitle(t('জীবনী', 'Biography'));
  const { data } = useRows('bio_entries', q => pubFilter(q).neq('kind', 'vision').order('sort_order'));
  return (
    <section className="sec pad">
      <h1>{t('জীবনী', 'Biography')}</h1>
      {KINDS.map(([k, bn, en]) => {
        const items = data.filter((d: any) => d.kind === k);
        if (!items.length) return null;
        return (
          <div key={k} className="bio">
            <h2>{t(bn, en)}</h2>
            {items.map((d: any) => (
              <div key={d.id} className="entry">
                {d.year_label && <b className="yr">{d.year_label}</b>}
                <div>
                  <h3>{t(d.title_bn, d.title_en)}</h3>
                  <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(t(d.body_bn, d.body_en)) }} />
                </div>
              </div>
            ))}
          </div>
        );
      })}
      {!data.length && <p className="em">{t('এখনো তথ্য যোগ করা হয়নি।', 'No biography entries yet.')}</p>}
    </section>
  );
}

export function Vision() {
  const { t } = useLang();
  useTitle(t('দর্শন', 'Vision'));
  const { data } = useRows('bio_entries', q => pubFilter(q.eq('kind', 'vision')).order('sort_order'));
  return (
    <section className="sec pad">
      <h1>{t('দর্শন ও চিন্তা', 'Vision & Philosophy')}</h1>
      {data.map((d: any) => <div key={d.id} className="entry"><div><h3>{t(d.title_bn, d.title_en)}</h3><div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(t(d.body_bn, d.body_en)) }} /></div></div>)}
      {!data.length && <p className="em">{t('এখনো কিছু যোগ করা হয়নি।', 'Nothing added yet.')}</p>}
    </section>
  );
}

export function Contact() {
  const { t } = useLang();
  const s = useSettings();
  useTitle(t('যোগাযোগ', 'Contact'));
  const c = s?.contact || {};
  const rows: [string, string, string?][] = [['পেশাগত ঠিকানা', 'Professional address', c.address_professional], ['বর্তমান ঠিকানা', 'Present address', c.address_present], ['স্থায়ী ঠিকানা', 'Permanent address', c.address_permanent], ['ফোন', 'Phone', c.phone], ['ইমেইল', 'Email', c.email]];
  return (
    <section className="sec pad">
      <h1>{t('যোগাযোগ', 'Contact')}</h1>
      {rows.filter(r => r[2]).map(r => <div key={r[1]} className="entry"><div><h3>{t(r[0], r[1])}</h3><p>{r[2]}</p></div></div>)}
    </section>
  );
}

export const NotFound = () => <section className="sec pad"><h1>404</h1><p><Link to="/">Home</Link></p></section>;
