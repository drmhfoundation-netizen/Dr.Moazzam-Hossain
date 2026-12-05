import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase, pub } from '../lib/supabase';
import { slugify } from '../lib/content';
import FieldInput from './Fields';
import { useAdmin } from './ctx';
import { cleanupOrphans, removeRefs, fileRefs, Ref } from './upload';
import type { Resource } from './resources';

const PER = 20;
const pkOf = (res: Resource) => res.pk || 'id';

function defaults(res: Resource) {
  const d: any = {};
  for (const f of res.fields) {
    if (f.type === 'bool') d[f.name] = f.name === 'visible';
    if (f.name === 'status') d.status = 'draft';
  }
  return d;
}

export function FormBody({ res, row, onDone, onCancel }: { res: Resource; row: any; onDone: () => void; onCancel?: () => void }) {
  const { toast } = useAdmin();
  const pk = pkOf(res);
  const isNew = !row?.[pk];
  const [v, setV] = useState<any>(() => ({ ...defaults(res), ...row }));
  const [rels, setRels] = useState<Record<string, any[]>>({});
  const [saving, setSaving] = useState(false);
  const fresh = useRef<Ref[]>([]);

  useEffect(() => {
    res.fields.filter(f => f.type === 'rel').forEach(async f => {
      const { data } = await supabase.from(f.rel!.table).select('*').order(f.rel!.label);
      setRels(r => ({ ...r, [f.name]: (data || []).filter((x: any) => x.id !== row?.id) }));
    });
  }, [res.key]);

  const save = async () => {
    for (const f of res.fields) {
      const x = v[f.name];
      if (f.required && (x === undefined || x === null || x === '')) return toast(`${f.label} is required`, 'err');
      if (f.type === 'json' && typeof x === 'string') return toast(`${f.label}: invalid JSON`, 'err');
    }
    const p: any = {};
    for (const f of res.fields) {
      let x = v[f.name];
      if (x === '' || x === undefined) x = null;
      if (f.type === 'number' && x !== null) x = Number(x);
      if (f.type === 'bool') x = !!x;
      if (f.type === 'images' || f.type === 'lines') x = x || [];
      if (f.type === 'json') x = x ?? {};
      p[f.name] = x;
    }
    if (res.fields.some(f => f.type === 'slug')) {
      p.slug = slugify(p.slug || p.name_en || p.title_en || p.headline || '') || 'item-' + Math.random().toString(36).slice(2, 8);
    }
    if (p.status === 'scheduled' && !p.publish_at) return toast('Choose a publish date for scheduled content', 'err');
    if (res.fields.some(f => f.name === 'published_on') && !p.published_on && p.status !== 'draft') p.published_on = (p.publish_at || new Date().toISOString()).slice(0, 10);
    setSaving(true);
    // Always compare against the CURRENT database row, never a possibly stale copy held by the form.
    let before = row;
    if (!isNew) {
      const { data: latest } = await supabase.from(res.key).select('*').eq(res.singleton ? 'id' : pk, res.singleton ? 1 : row[pk]).maybeSingle();
      if (latest) before = latest;
    }
    const q = res.singleton ? supabase.from(res.key).update(p).eq('id', 1)
      : isNew ? supabase.from(res.key).insert(p)
      : supabase.from(res.key).update(p).eq(pk, row[pk]);
    const { error } = await q;
    setSaving(false);
    if (error) return toast(error.message.includes('duplicate') ? 'That slug is already used. Change the slug.' : error.message, 'err');
    if (!isNew) await cleanupOrphans(res, before, p);
    const kept = new Set(fileRefs(res, p).map(r => r.bucket + '|' + r.path));
    await removeRefs(fresh.current.filter(r => !kept.has(r.bucket + '|' + r.path)));
    toast('Saved');
    onDone();
  };

  const cancel = async () => { await removeRefs(fresh.current); onCancel?.(); };

  return (
    <>
      {res.fields.map(f => (
        <div key={f.name}>
          {f.type === 'bool'
            ? <label><input type="checkbox" style={{ width: 'auto', marginRight: 8 }} checked={!!v[f.name]} onChange={e => setV({ ...v, [f.name]: e.target.checked })} />{f.label}</label>
            : <>
                <label>{f.label}{f.required && ' *'}</label>
                <FieldInput f={f} v={v[f.name]} set={x => setV((o: any) => ({ ...o, [f.name]: x }))} rels={rels[f.name] || []} folder={res.key} track={r => fresh.current.push(r)} />
              </>}
        </div>
      ))}
      <div className="actions">
        <button className="btn" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save'}</button>
        {onCancel && <button className="btn ghost" onClick={cancel}>Cancel</button>}
      </div>
    </>
  );
}

export function Singleton({ res }: { res: Resource }) {
  const [row, setRow] = useState<any>(null);
  const [n, setN] = useState(0);
  useEffect(() => { supabase.from(res.key).select('*').eq('id', 1).single().then(({ data }) => setRow(data)); }, [res.key, n]);
  if (!row) return <p>Loading…</p>;
  return <><h1>{res.label}</h1><div style={{ maxWidth: 760 }}><FormBody key={n} res={res} row={row} onDone={() => { setRow(null); setN(n + 1); }} /></div></>;
}

export default function ResourcePage({ res }: { res: Resource }) {
  const { role, toast } = useAdmin();
  const pk = pkOf(res);
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [st, setSt] = useState('all');
  const [page, setPage] = useState(0);
  const [edit, setEdit] = useState<any | null>(null);
  const [sp, setSp] = useSearchParams();
  const dragId = useRef<string | null>(null);

  const load = async () => {
    let qq: any = supabase.from(res.key).select('*');
    qq = res.ordered ? qq.order('sort_order') : qq.order('created_at', { ascending: false });
    const { data, error } = await qq;
    if (error) toast(error.message, 'err');
    setRows(data || []);
  };
  useEffect(() => { load(); }, [res.key]);
  useEffect(() => { if (sp.get('new')) { setEdit({}); setSp({}); } }, [sp]);

  const label = (r: any) => r[res.title] || r.slug || r[pk];
  const filtered = rows.filter(r => (st === 'all' || r.status === st) && (!q || String(label(r)).toLowerCase().includes(q.toLowerCase())));
  const view = filtered.slice(page * PER, page * PER + PER);
  const canDrag = res.ordered && !q && st === 'all';

  const drop = async (targetId: string) => {
    const from = dragId.current;
    if (!from || from === targetId) return;
    const arr = [...rows];
    const i = arr.findIndex(r => r[pk] === from), j = arr.findIndex(r => r[pk] === targetId);
    arr.splice(j, 0, arr.splice(i, 1)[0]);
    const next = arr.map((r, k) => ({ ...r, sort_order: k }));
    setRows(next);
    const res2 = await Promise.all(next.filter((r, k) => rows.find(o => o[pk] === r[pk])?.sort_order !== k || true).map(r => supabase.from(res.key).update({ sort_order: r.sort_order }).eq(pk, r[pk])));
    if (res2.some(r => r.error)) { toast('Reorder failed', 'err'); load(); } else toast('Order saved');
  };

  const remove = async (r: any) => {
    if (!confirm(`Delete "${label(r)}"? This also deletes its uploaded files and cannot be undone.`)) return;
    const { error } = await supabase.from(res.key).delete().eq(pk, r[pk]);
    if (error) return toast(error.message, 'err');
    await removeRefs(fileRefs(res, r));
    toast('Deleted');
    load();
  };

  const setStatus = async (r: any) => {
    const was = r.status === 'published';
    const patch: any = { status: was ? 'draft' : 'published' };
    if (!was && res.fields.some(f => f.name === 'published_on') && !r.published_on) patch.published_on = new Date().toISOString().slice(0, 10);
    const { error } = await supabase.from(res.key).update(patch).eq(pk, r[pk]);
    if (error) toast(error.message, 'err'); else { toast(was ? 'Unpublished' : 'Published'); load(); }
  };

  const toggle = async (r: any, field: string) => {
    const { error } = await supabase.from(res.key).update({ [field]: !r[field] }).eq(pk, r[pk]);
    if (error) toast(error.message, 'err'); else load();
  };

  return (
    <>
      <h1>{res.label}</h1>
      <div className="bar">
        <button className="btn" onClick={() => setEdit({})}>+ New</button>
        <input style={{ maxWidth: 260 }} placeholder="Search…" value={q} onChange={e => { setQ(e.target.value); setPage(0); }} />
        {res.status && <select style={{ maxWidth: 160 }} value={st} onChange={e => { setSt(e.target.value); setPage(0); }}>
          <option value="all">All statuses</option><option>draft</option><option>published</option><option>scheduled</option></select>}
      </div>
      {canDrag && <small>Drag rows to reorder.</small>}
      <table>
        <thead><tr>{res.thumb && <th />}<th>Title</th>{res.status && <th>Status</th>}{res.fields.some(f => f.name === 'visible') && <th>Visible</th>}<th /></tr></thead>
        <tbody>
          {view.map(r => (
            <tr key={r[pk]} draggable={canDrag} onDragStart={() => (dragId.current = r[pk])} onDragOver={e => e.preventDefault()} onDrop={() => drop(r[pk])}>
              {res.thumb && <td>{r[res.thumb] ? <img src={pub(r[res.thumb])} alt="" height={40} /> : null}</td>}
              <td>{label(r)}</td>
              {res.status && <td><span className={'tag ' + r.status}>{r.status}</span>{r.status === 'scheduled' && <small> {new Date(r.publish_at).toLocaleString()}</small>}</td>}
              {res.fields.some(f => f.name === 'visible') && <td><input type="checkbox" style={{ width: 'auto' }} checked={!!r.visible} onChange={() => toggle(r, 'visible')} /></td>}
              <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                {r.slug && res.status && <a className="btn ghost" href={`/${({ books: 'books', institutions: 'institutions', foundations: 'foundations', news: 'news' } as any)[res.key] || ''}/${r.slug}`} target="_blank" rel="noreferrer" style={{ marginRight: 6, padding: '6px 10px' }}>Preview</a>}
                {res.status && <button className="btn ghost" onClick={() => setStatus(r)}>{r.status === 'published' ? 'Unpublish' : 'Publish'}</button>}{' '}<button className="btn ghost" onClick={() => setEdit(r)}>Edit</button>{' '}
                {role !== 'editor' && <button className="btn danger" onClick={() => remove(r)}>Delete</button>}
              </td>
            </tr>
          ))}
          {!view.length && <tr><td colSpan={5}>Nothing here yet.</td></tr>}
        </tbody>
      </table>
      {filtered.length > PER && (
        <div className="bar" style={{ marginTop: 12 }}>
          <button className="btn ghost" disabled={page === 0} onClick={() => setPage(page - 1)}>‹ Prev</button>
          <span>{page + 1} / {Math.ceil(filtered.length / PER)}</span>
          <button className="btn ghost" disabled={(page + 1) * PER >= filtered.length} onClick={() => setPage(page + 1)}>Next ›</button>
        </div>
      )}
      {edit && (
        <div className="modal"><div>
          <h2 style={{ marginTop: 0 }}>{edit[pk] ? 'Edit' : 'New'} — {res.label}</h2>
          <FormBody res={res} row={edit} onCancel={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />
        </div></div>
      )}
    </>
  );
}
