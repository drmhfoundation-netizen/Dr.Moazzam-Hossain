import { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { supabase } from '../lib/supabase';

pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;

export default function PdfReader({ path, allowDownload }: { path: string; allowDownload: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const task = useRef<any>(null);
  const [doc, setDoc] = useState<any>(null);
  const [n, setN] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [err, setErr] = useState('');
  const [dl, setDl] = useState('');

  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const { data, error } = await supabase.storage.from('book-pdfs').createSignedUrl(path, 3600);
        if (error || !data) throw error || new Error('PDF unavailable');
        setDl(data.signedUrl);
        const buf = await (await fetch(data.signedUrl)).arrayBuffer();
        const d = await pdfjs.getDocument({ data: buf }).promise;
        if (!dead) setDoc(d);
      } catch (e: any) { if (!dead) setErr(e.message || 'Could not load PDF'); }
    })();
    return () => { dead = true; };
  }, [path]);

  useEffect(() => {
    if (!doc || !canvas.current || !wrap.current) return;
    let dead = false;
    (async () => {
      const page = await doc.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const scale = ((wrap.current!.clientWidth - 16) / base.width) * zoom;
      const vp = page.getViewport({ scale });
      const dpr = window.devicePixelRatio || 1;
      const c = canvas.current!;
      c.width = vp.width * dpr; c.height = vp.height * dpr;
      c.style.width = vp.width + 'px'; c.style.height = vp.height + 'px';
      const ctx = c.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      task.current?.cancel();
      task.current = page.render({ canvasContext: ctx, viewport: vp });
      try { await task.current.promise; } catch { /* cancelled */ }
      if (dead) task.current?.cancel();
    })();
    return () => { dead = true; };
  }, [doc, n, zoom]);

  if (err) return <p className="em">{err}</p>;
  return (
    <div className="pdf" ref={wrap}>
      <div className="bar">
        <button onClick={() => setN(Math.max(1, n - 1))} disabled={n <= 1}>‹</button>
        <span>{n} / {doc?.numPages || '…'}</span>
        <button onClick={() => setN(Math.min(doc?.numPages || 1, n + 1))} disabled={!doc || n >= doc.numPages}>›</button>
        <button onClick={() => setZoom(Math.max(0.5, zoom - 0.2))}>−</button>
        <button onClick={() => setZoom(Math.min(3, zoom + 0.2))}>+</button>
        <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : wrap.current?.requestFullscreen())}>⛶</button>
        {allowDownload && dl && <a href={dl} download>↓</a>}
      </div>
      <div className="cv"><canvas ref={canvas} /></div>
    </div>
  );
}
