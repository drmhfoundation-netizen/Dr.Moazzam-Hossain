import { useEffect, useRef, useState } from 'react';
import { useRows } from '../lib/hooks';
import { useLang } from '../lib/i18n';
import { pub } from '../lib/supabase';

export default function Gallery({ grid = false }: { grid?: boolean }) {
  const { t } = useLang();
  const { data, loading } = useRows('gallery_images', q => q.eq('visible', true).order('sort_order'));
  const [cat, setCat] = useState('');
  const [open, setOpen] = useState(-1);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ on: false, x: 0, l: 0, moved: 0 });

  const cats = [...new Set(data.map((d: any) => d.category).filter(Boolean))] as string[];
  const list = data.filter((d: any) => !cat || d.category === cat);

  useEffect(() => {
    if (open < 0) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen(o => Math.min(o + 1, list.length - 1));
      if (e.key === 'ArrowLeft') setOpen(o => Math.max(o - 1, 0));
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [open, list.length]);

  const down = (e: React.PointerEvent) => { if (grid) return; const d = drag.current; d.on = true; d.x = e.clientX; d.l = ref.current!.scrollLeft; d.moved = 0; };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d.on) return; d.moved = Math.abs(e.clientX - d.x); ref.current!.scrollLeft = d.l - (e.clientX - d.x); };
  const up = () => { drag.current.on = false; };

  if (!loading && !data.length)
    return (
      <div className="galrow">
        {[0, 1, 2, 3].map(i => (
          <div key={i} className="ph empty" style={{ width: 280 + (i % 2) * 120 }}>
            {t('ছবি এখানে প্রদর্শিত হবে', 'Photos will appear here')}
          </div>
        ))}
      </div>
    );

  const cur = list[open];
  return (
    <>
      {cats.length > 0 && (
        <div className="chips">
          <button className={!cat ? 'on' : ''} onClick={() => setCat('')}>{t('সব', 'All')}</button>
          {cats.map(c => <button key={c} className={cat === c ? 'on' : ''} onClick={() => setCat(c)}>{c}</button>)}
        </div>
      )}
      <div ref={ref} className={grid ? 'galgrid' : 'galrow'} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
        onWheel={e => {
          if (grid || !ref.current || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
          const el = ref.current, n = el.scrollLeft + e.deltaY;
          if (n > 0 && n < el.scrollWidth - el.clientWidth) el.scrollLeft = n;
        }}>
        {list.map((g: any, i: number) => (
          <figure key={g.id} className="ph" onClick={() => drag.current.moved < 6 && setOpen(i)}>
            <img loading="lazy" src={pub(g.image_path)} alt={t(g.caption_bn, g.caption_en)} draggable={false} />
            <figcaption><small>{g.category}</small>{t(g.caption_bn, g.caption_en)}</figcaption>
          </figure>
        ))}
      </div>
      {cur && (
        <div className="lb" onClick={e => e.target === e.currentTarget && setOpen(-1)}>
          <button className="pill x" onClick={() => setOpen(-1)} aria-label="Close">✕</button>
          <img src={pub(cur.image_path)} alt={t(cur.caption_bn, cur.caption_en)} />
          <p>{t(cur.caption_bn, cur.caption_en)}</p>
          <p className="dim">{t(cur.description_bn, cur.description_en)}</p>
        </div>
      )}
    </>
  );
}
