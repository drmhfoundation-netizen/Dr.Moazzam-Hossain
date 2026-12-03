import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) console.error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY (see .env.example)');

export const supabase = createClient(url || 'http://localhost', key || 'missing');
export const pub = (p?: string | null) =>
  p ? supabase.storage.from('public-media').getPublicUrl(p).data.publicUrl : '';
