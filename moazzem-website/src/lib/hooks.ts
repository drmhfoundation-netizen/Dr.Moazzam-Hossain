import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export function useRows<T = any>(table: string, build: (q: any) => any = q => q, deps: any[] = []) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let ok = true;
    setLoading(true);
    build(supabase.from(table).select('*')).then(({ data }: any) => {
      if (ok) { setData((data || []) as T[]); setLoading(false); }
    });
    return () => { ok = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { data, loading };
}

export const useTitle = (t?: string) =>
  useEffect(() => { if (t) document.title = t; }, [t]);

let cache: any;
export function useSettings() {
  const [s, setS] = useState<any>(cache);
  useEffect(() => {
    if (cache) return;
    supabase.from('site_settings').select('*').eq('id', 1).single().then(({ data }) => { cache = data; setS(data); });
  }, []);
  return s;
}
