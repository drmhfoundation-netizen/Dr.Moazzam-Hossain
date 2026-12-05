import { useState } from 'react';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import { pub } from '../lib/supabase';
import { upload, Ref } from './upload';
import { useAdmin } from './ctx';
import type { Field } from './resources';

const toLocal = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function JsonField({ v, set }: { v: any; set: (x: any) => void }) {
  const [txt, setTxt] = useState(JSON.stringify(v ?? {}, null, 2));
  const [bad, setBad] = useState(false);
  return (
    <>
      <textarea rows={6} value={txt} style={bad ? { borderColor: '#ef4444' } : undefined}
        onChange={e => { setTxt(e.target.value); try { set(JSON.parse(e.target.value || '{}')); setBad(false); } catch { set('__invalid__'); setBad(true); } }} />
      {bad && <small style={{ color: '#ef4444' }}>Invalid JSON</small>}
    </>
  );
}

interface P { f: Field; v: any; set: (x: any) => void; rels: any[]; folder: string; track: (r: Ref) => void }

export default function FieldInput({ f, v, set, rels, folder, track }: P) {
  const { toast } = useAdmin();
  const [busy, setBusy] = useState(false);
  const up = async (file: File, kind: 'image' | 'pdf') => {
    setBusy(true);
    try { const path = await upload(file, kind, folder); track({ bucket: kind === 'pdf' ? 'book-pdfs' : 'public-media', path }); return path; }
    catch (e: any) { toast(e.message || 'Upload failed', 'err'); }
    finally { setBusy(false); }
  };
  switch (f.type) {
    case 'textarea': return <textarea rows={3} value={v ?? ''} onChange={e => set(e.target.value)} />;
    case 'rich': return <ReactQuill theme="snow" value={v ?? ''} onChange={set} />;
    case 'number': return <input type="number" value={v ?? ''} onChange={e => set(e.target.value)} />;
    case 'date': return <input type="date" value={v ?? ''} onChange={e => set(e.target.value)} />;
    case 'datetime': return <input type="datetime-local" value={toLocal(v)} onChange={e => set(e.target.value ? new Date(e.target.value).toISOString() : null)} />;
    case 'color': return <input type="color" value={v || '#000000'} onChange={e => set(e.target.value)} style={{ height: 40 }} />;
    case 'bool': return <input type="checkbox" checked={!!v} onChange={e => set(e.target.checked)} style={{ width: 'auto' }} />;
    case 'select': return <select value={v ?? ''} onChange={e => set(e.target.value)}><option value="">—</option>{f.options!.map(o => <option key={o}>{o}</option>)}</select>;
    case 'rel': return <select value={v ?? ''} onChange={e => set(e.target.value || null)}><option value="">—</option>{rels.map((r: any) => <option key={r.id} value={r.id}>{r[f.rel!.label] || r.id}</option>)}</select>;
    case 'json': return <JsonField v={v} set={set} />;
    case 'lines': return <textarea rows={4} value={(v || []).join('\n')} onChange={e => set(e.target.value.split('\n').map((s: string) => s.trim()).filter(Boolean))} />;
    case 'image': return (
      <>
        {v && <img key={v} className="thumb" src={pub(v)} alt="⚠ File missing in storage. Upload it again." />}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" disabled={busy}
          onChange={async e => { const file = e.target.files?.[0]; if (file) { const p = await up(file, 'image'); if (p) set(p); } e.target.value = ''; }} />
        {v && <button type="button" className="btn ghost" onClick={() => set(null)}>Remove</button>}
        {busy && <small>Uploading…</small>}
      </>
    );
    case 'pdf': return (
      <>
        {v && <small>Current file: {v.split('/').pop()}</small>}
        <input type="file" accept="application/pdf" disabled={busy}
          onChange={async e => { const file = e.target.files?.[0]; if (file) { const p = await up(file, 'pdf'); if (p) set(p); } e.target.value = ''; }} />
        {v && <button type="button" className="btn ghost" onClick={() => set(null)}>Remove</button>}
        {busy && <small>Uploading…</small>}
      </>
    );
    case 'images': {
      const list: string[] = v || [];
      return (
        <>
          <div className="bar">{list.map(p => (
            <div key={p}><img className="thumb" src={pub(p)} alt="" /><button type="button" className="btn ghost" onClick={() => set(list.filter(x => x !== p))}>Remove</button></div>
          ))}</div>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy}
            onChange={async e => {
              const out = [...list];
              for (const file of Array.from(e.target.files || [])) { const p = await up(file, 'image'); if (p) out.push(p); }
              set(out); e.target.value = '';
            }} />
          {busy && <small>Uploading…</small>}
        </>
      );
    }
    default: return <input value={v ?? ''} onChange={e => set(e.target.value)} />;
  }
}
