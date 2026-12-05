import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DOMPurify from 'dompurify';
import PdfReader from '../components/PdfReader';
import Card from '../components/Card';
import { supabase, pub } from '../lib/supabase';
import { useLang } from '../lib/i18n';
import { useRows, useSettings, useTitle } from '../lib/hooks';
import { CFG, pubFilter } from '../lib/content';
import { NotFound } from './Lists';

function useBySlug(table: string, slug?: string) {
  const [row, setRow] = useState<any>(undefined);
  useEffect(() => {
    setRow(undefined);
    pubFilter(supabase.from(table).select('*').eq('slug', slug)).maybeSingle().then(({ data }: any) => setRow(data));
  }, [table, slug]);
  return row;
}
const Html = ({ h }: { h?: string | null }) => h ? <div className="rich" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(h) }} /> : null;

export function BookDetail() {
  const { slug } = useParams();
  const { t } = useLang();
  const s = useSettings();
  const b = useBySlug('books', slug);
  const { data: cats } = useRows('book_categories');
  useTitle(b ? t(b.title_bn, b.title_en) : undefined);
  if (b === undefined) return <p className="em">…</p>;
  if (!b) return <NotFound />;
  const cat: any = cats.find((c: any) => c.id === b.category_id);
  const meta: [string, string, any][] = [['লেখক', 'Author', b.author], ['প্রকাশক', 'Publisher', b.publisher], ['প্রকাশকাল', 'Year', b.publication_year], ['বিভাগ', 'Category', cat && t(cat.name_bn, cat.name_en)], ['আইএসবিএন', 'ISBN', b.isbn]];
  return (
    <section className="sec pad">
      <p><Link to="/books">← {t('সব বই', 'All books')}</Link></p>
      <div className="bookhead">
        {b.cover_path ? <img className="cover" src={pub(b.cover_path)} alt="" /> : <div className="cover noimg" />}
        <div>
          <h1>{t(b.title_bn, b.title_en)}</h1>
          {meta.filter(m => m[2]).map(m => <p key={m[1]}><b>{t(m[0], m[1])}:</b> {m[2]}</p>)}
          <p>{t(b.short_desc_bn, b.short_desc_en)}</p>
        </div>
      </div>
      <Html h={t(b.full_desc_bn, b.full_desc_en)} />
      {b.pdf_path && <><h2>{t('বইটি পড়ুন', 'Read this book')}</h2><PdfReader path={b.pdf_path} allowDownload={!!s?.allow_pdf_download} /></>}
    </section>
  );
}

export function OrgDetail({ table }: { table: 'institutions' | 'foundations' }) {
  const { slug } = useParams();
  const { t } = useLang();
  const o = useBySlug(table, slug);
  const col = table === 'institutions' ? 'institution_id' : 'foundation_id';
  const { data: imgs } = useRows('org_images', q => q.eq(col, o?.id || '00000000-0000-0000-0000-000000000000').order('sort_order'), [o?.id]);
  useTitle(o ? t(o.name_bn, o.name_en) : undefined);
  if (o === undefined) return <p className="em">…</p>;
  if (!o) return <NotFound />;
  const lines = (a: any) => (Array.isArray(a) ? a : []);
  const links = Object.entries(o.links || {}).filter(([, v]) => v);
  return (
    <>
      <header className="orghero" style={o.cover_path ? { backgroundImage: `linear-gradient(transparent 30%,var(--bg)),url(${pub(o.cover_path)})` } : undefined}>
        {o.logo_path && <img src={pub(o.logo_path)} alt="" height={72} />}
        <h1>{t(o.name_bn, o.name_en)}</h1>
        <p>{[t(o.designation_bn, o.designation_en), o.established_on || o.established_note].filter(Boolean).join(' · ')}</p>
      </header>
      <section className="sec">
        <Html h={t(o.intro_bn, o.intro_en)} />
        {(o.history_bn || o.history_en) && <><h2>{t('ইতিহাস', 'History')}</h2><Html h={t(o.history_bn, o.history_en)} /></>}
        {(o.mission_bn || o.mission_en) && <><h2>{t('লক্ষ্য', 'Mission')}</h2><Html h={t(o.mission_bn, o.mission_en)} /></>}
        {(o.vision_bn || o.vision_en) && <><h2>{t('রূপকল্প', 'Vision')}</h2><Html h={t(o.vision_bn, o.vision_en)} /></>}
        {lines(o.activities).length > 0 && <><h2>{t('কার্যক্রম', 'Activities')}</h2><ul>{lines(o.activities).map((a: string, i: number) => <li key={i}>{a}</li>)}</ul></>}
        {lines(o.achievements).length > 0 && <><h2>{t('অর্জন', 'Achievements')}</h2><ul>{lines(o.achievements).map((a: string, i: number) => <li key={i}>{a}</li>)}</ul></>}
        {imgs.length > 0 && <><h2>{t('ছবি', 'Photos')}</h2><div className="galgrid">{imgs.map((i: any) => <figure className="ph" key={i.id}><img loading="lazy" src={pub(i.image_path)} alt={t(i.caption_bn, i.caption_en)} /></figure>)}</div></>}
        <h2>{t('যোগাযোগ', 'Contact')}</h2>
        {o.location && <p>{o.location}</p>}
        {Object.entries(o.contact || {}).map(([k, v]) => <p key={k}>{k}: {String(v)}</p>)}
        {links.map(([k, v]) => <p key={k}><a href={String(v)} target="_blank" rel="noopener noreferrer">{k}</a></p>)}
      </section>
    </>
  );
}

export function NewsDetail() {
  const { slug } = useParams();
  const { t } = useLang();
  const a = useBySlug('news', slug);
  const { data: rel } = useRows('news', q => pubFilter(q).eq('category', a?.category || '').neq('id', a?.id || '00000000-0000-0000-0000-000000000000').limit(3), [a?.id]);
  useTitle(a ? a.seo_title || t(a.title_bn, a.title_en) : undefined);
  useEffect(() => {
    if (!a) return;
    const d = a.seo_description;
    if (d) { let m = document.querySelector('meta[name=description]'); if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'description'); document.head.appendChild(m); } m.setAttribute('content', d); }
  }, [a]);
  if (a === undefined) return <p className="em">…</p>;
  if (!a) return <NotFound />;
  const url = encodeURIComponent(location.href);
  const title = encodeURIComponent(t(a.title_bn, a.title_en));
  return (
    <article className="sec pad news">
      <p><Link to="/news">← {t('সব সংবাদ', 'All news')}</Link></p>
      <small>{[a.published_on, a.category, a.author_name && `${t('লেখক', 'By')}: ${a.author_name}`].filter(Boolean).join(' · ')}</small>
      <h1>{t(a.title_bn, a.title_en)}</h1>
      {a.cover_path && <img className="ncover" src={pub(a.cover_path)} alt="" />}
      <Html h={t(a.body_bn, a.body_en)} />
      {(a.photo_paths || []).length > 0 && <div className="galgrid">{a.photo_paths.map((p: string) => <figure className="ph" key={p}><img loading="lazy" src={pub(p)} alt="" /></figure>)}</div>}
      <p className="share">
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${url}`} target="_blank" rel="noopener noreferrer">Facebook</a>
        <a href={`https://wa.me/?text=${title}%20${url}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
        <button className="pill" onClick={() => navigator.clipboard.writeText(location.href)}>{t('লিংক কপি', 'Copy link')}</button>
      </p>
      {rel.length > 0 && <><h2>{t('সম্পর্কিত সংবাদ', 'Related news')}</h2><div className="cards">{rel.map((r: any) => <Card key={r.id} r={r} cfg={CFG.news} />)}</div></>}
    </article>
  );
}
