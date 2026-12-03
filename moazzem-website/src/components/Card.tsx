import { Link } from 'react-router-dom';
import { pub } from '../lib/supabase';
import { useLang } from '../lib/i18n';
import { Cfg } from '../lib/content';

export default function Card({ r, cfg }: { r: any; cfg: Cfg }) {
  const { t } = useLang();
  const href = cfg.href(r);
  const img = cfg.img(r);
  const body = (
    <>
      {img ? <img loading="lazy" src={pub(img)} alt="" /> : <div className="noimg" />}
      <div className="cb">
        <small>{cfg.sub?.(r, t)}</small>
        <h3>{cfg.title(r, t)}</h3>
        {cfg.desc && <p>{cfg.desc(r, t)}</p>}
      </div>
    </>
  );
  return href.startsWith('http')
    ? <a className="card" href={href} target="_blank" rel="noopener noreferrer">{body}</a>
    : <Link className="card" to={href}>{body}</Link>;
}
