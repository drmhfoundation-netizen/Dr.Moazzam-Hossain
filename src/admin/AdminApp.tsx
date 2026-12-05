import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, Route, Routes, useParams } from 'react-router-dom';
import { supabase, pub } from '../lib/supabase';
import { AdminCtx, useAdmin } from './ctx';
import { RESOURCES } from './resources';
import ResourcePage, { Singleton } from './ResourcePage';
import { upload, removeRefs } from './upload';

function Login() {
  const [email, setE] = useState('');
  const [pw, setP] = useState('');
  const [err, setErr] = useState('');
  return (
    <div className="adm" style={{ display: 'block' }}>
      <form className="login" onSubmit={async e => { e.preventDefault(); const { error } = await supabase.auth.signInWithPassword({ email, password: pw }); if (error) setErr(error.message); }}>
        <h1>Admin login</h1>
        <label>Email</label><input type="email" value={email} onChange={e => setE(e.target.value)} required />
        <label>Password</label><input type="password" value={pw} onChange={e => setP(e.target.value)} required />
        {err && <p style={{ color: '#f87171' }}>{err}</p>}
        <div className="actions"><button className="btn">Sign in</button></div>
      </form>
    </div>
  );
}

const STATS = ['books', 'news', 'institutions', 'foundations', 'awards', 'gallery_images', 'social_activities', 'media_coverage'];

function Dashboard() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [logs, setLogs] = useState<any[]>([]);
  useEffect(() => {
    STATS.forEach(async k => {
      const { count } = await supabase.from(k).select('id', { count: 'exact', head: true });
      setCounts(c => ({ ...c, [k]: count || 0 }));
    });
    supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(12).then(({ data }) => setLogs(data || []));
  }, []);
  return (
    <>
      <h1>Dashboard</h1>
      <div className="grid">{STATS.map(k => <Link key={k} to={`/admin/${k}`} className="stat"><b>{counts[k] ?? '…'}</b>{RESOURCES.find(r => r.key === k)?.label}</Link>)}</div>
      <h2>Quick create</h2>
      <div className="bar">{['news', 'books', 'institutions', 'foundations', 'gallery_images', 'awards'].map(k => <Link key={k} className="btn ghost" to={`/admin/${k}?new=1`}>+ {RESOURCES.find(r => r.key === k)?.label}</Link>)}</div>
      <h2>Recent activity</h2>
      <table><tbody>{logs.map(l => <tr key={l.id}><td>{new Date(l.created_at).toLocaleString()}</td><td>{l.action}</td><td>{l.table_name}</td></tr>)}
        {!logs.length && <tr><td>No activity visible (the audit log is readable by Super Admins only).</td></tr>}</tbody></table>
    </>
  );
}

function MediaPage() {
  const { toast, role } = useAdmin();
  const [rows, setRows] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const load = async () => { const { data } = await supabase.from('media_files').select('*').order('created_at', { ascending: false }).limit(300); setRows(data || []); };
  useEffect(() => { load(); }, []);
  const list = rows.filter(r => !q || r.path.toLowerCase().includes(q.toLowerCase()) || (r.folder || '').includes(q));
  return (
    <>
      <h1>Media library</h1>
      <div className="bar">
        <input style={{ maxWidth: 260 }} placeholder="Search files…" value={q} onChange={e => setQ(e.target.value)} />
        <input type="file" style={{ maxWidth: 300 }} accept="image/jpeg,image/png,image/webp,image/svg+xml,application/pdf"
          onChange={async e => { const f = e.target.files?.[0]; if (!f) return; try { await upload(f, f.type === 'application/pdf' ? 'pdf' : 'image', 'library'); toast('Uploaded'); load(); } catch (er: any) { toast(er.message, 'err'); } e.target.value = ''; }} />
      </div>
      <table><tbody>{list.map(r => (
        <tr key={r.id}>
          <td>{r.bucket === 'public-media' ? <img src={pub(r.path)} height={44} alt="" /> : 'PDF'}</td>
          <td>{r.path}</td><td>{r.folder}</td><td>{r.size_bytes ? (r.size_bytes / 1024).toFixed(0) + ' KB' : ''}</td>
          <td>{role !== 'editor' && <button className="btn danger" onClick={async () => { if (confirm('Delete this file? Content that still uses it will show a broken file.')) { await removeRefs([{ bucket: r.bucket, path: r.path }]); toast('Deleted'); load(); } }}>Delete</button>}</td>
        </tr>))}</tbody></table>
    </>
  );
}

function ResourceRoute() {
  const { key } = useParams();
  const { role } = useAdmin();
  const res = RESOURCES.find(r => r.key === key);
  if (!res) return <p>Not found.</p>;
  if (res.superOnly && role !== 'super_admin') return <p>Only a Super Admin can open this page.</p>;
  return res.singleton ? <Singleton key={res.key} res={res} /> : <ResourcePage key={res.key} res={res} />;
}

function Shell({ session }: { session: any }) {
  const groups = [...new Set(RESOURCES.map(r => r.group))];
  const { role } = useAdmin();
  return (
    <div className="adm">
      <aside>
        <strong>CMS</strong> <small>({role})</small>
        <NavLink to="/admin" end>Dashboard</NavLink>
        {groups.map(g => (
          <div key={g}><h4>{g}</h4>
            {RESOURCES.filter(r => r.group === g && (!r.superOnly || role === 'super_admin') && (role !== 'editor' || ['news', 'gallery_images', 'media_coverage'].includes(r.key))).map(r => <NavLink key={r.key} to={`/admin/${r.key}`}>{r.label}</NavLink>)}
            {g === 'System' && <NavLink to="/admin/media">Media library</NavLink>}
          </div>
        ))}
        <h4>Account</h4>
        <a href="/" target="_blank" rel="noreferrer">View website</a>
        <a href="#" onClick={e => { e.preventDefault(); supabase.auth.signOut(); }}>Sign out ({session.user.email})</a>
      </aside>
      <main><Outlet /></main>
    </div>
  );
}

export default function AdminApp() {
  const [session, setSession] = useState<any>(undefined);
  const [role, setRole] = useState<string | null | undefined>(undefined);
  const [msg, setMsg] = useState<{ m: string; k: string } | null>(null);
  const toast = (m: string, k: 'ok' | 'err' = 'ok') => { setMsg({ m, k }); setTimeout(() => setMsg(null), 3500); };

  useEffect(() => {
    const meta = document.createElement('meta'); meta.name = 'robots'; meta.content = 'noindex'; document.head.appendChild(meta);
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => { sub.subscription.unsubscribe(); meta.remove(); };
  }, []);
  useEffect(() => {
    if (!session) {
      setRole(undefined);
      return;
    }

    let active = true;

    const checkAdmin = async () => {
      const { data, error } = await supabase
        .from('admin_users')
        .select('role')
        .eq('user_id', session.user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        console.error('Admin role check failed:', error);
        setRole(null);
        setMsg({
          m: `Database Error: ${error.message}`,
          k: 'err'
        });
        return;
      }

      console.log('Logged-in user:', session.user.email);
      console.log('Admin role:', data?.role);

      setRole(data?.role ?? null);
    };

    checkAdmin();

    return () => {
      active = false;
    };
  }, [session]);

  if (session === undefined) return null;
  if (!session) return <Login />;
  if (role === undefined) return null;
  if (role === null) return <div className="adm" style={{ display: 'block' }}><div className="login"><h1>No access</h1><p>This account is not an administrator.</p><button className="btn" onClick={() => supabase.auth.signOut()}>Sign out</button></div></div>;

  return (
    <AdminCtx.Provider value={{ role, toast }}>
      <Routes>
        <Route element={<Shell session={session} />}>
          <Route index element={<Dashboard />} />
          <Route path="media" element={<MediaPage />} />
          <Route path=":key" element={<ResourceRoute />} />
        </Route>
      </Routes>
      {msg && <div className={'toast ' + (msg.k === 'err' ? 'err' : '')}>{msg.m}</div>}
    </AdminCtx.Provider>
  );
}
