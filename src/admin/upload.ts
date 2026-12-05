import { supabase } from '../lib/supabase';
import type { Resource } from './resources';

export type Ref = { bucket: string; path: string };
const IMG = ['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'];

/** Validates type and size on the client; the buckets enforce the same limits on the server. */
export async function upload(file: File, kind: 'image' | 'pdf', folder: string): Promise<string> {
  if (kind === 'pdf' ? file.type !== 'application/pdf' : !IMG.includes(file.type)) throw new Error('Unsupported file type');
  if (file.size > (kind === 'pdf' ? 100 : 10) * 1024 * 1024) throw new Error(kind === 'pdf' ? 'PDF must be under 100 MB' : 'Image must be under 10 MB');
  const bucket = kind === 'pdf' ? 'book-pdfs' : 'public-media';
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase();
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) throw error;
  await supabase.from('media_files').insert({ bucket, path, mime_type: file.type, size_bytes: file.size, folder });
  return path;
}

export function fileRefs(res: Resource, row: any): Ref[] {
  const out: Ref[] = [];
  for (const f of res.fields) {
    const v = row?.[f.name];
    if (f.type === 'image' && v) out.push({ bucket: 'public-media', path: v });
    if (f.type === 'pdf' && v) out.push({ bucket: 'book-pdfs', path: v });
    if (f.type === 'images' && Array.isArray(v)) v.forEach((p: string) => out.push({ bucket: 'public-media', path: p }));
  }
  return out;
}

export async function removeRefs(refs: Ref[]) {
  for (const bucket of [...new Set(refs.map(r => r.bucket))]) {
    const paths = refs.filter(r => r.bucket === bucket).map(r => r.path);
    if (!paths.length) continue;
    await supabase.storage.from(bucket).remove(paths);
    await supabase.from('media_files').delete().eq('bucket', bucket).in('path', paths);
  }
}

/** After a successful save, delete files that the row no longer references (replaced or removed). */
export async function cleanupOrphans(res: Resource, oldRow: any, newRow: any) {
  const keep = new Set(fileRefs(res, newRow).map(r => r.bucket + '|' + r.path));
  await removeRefs(fileRefs(res, oldRow).filter(r => !keep.has(r.bucket + '|' + r.path)));
}
