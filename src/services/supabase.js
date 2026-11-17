import { createClient } from '@supabase/supabase-js';
const storage = {
  getItem: (k) => sessionStorage.getItem(k) || localStorage.getItem(k),
  setItem: (k, v) => {
    (localStorage.getItem('turf.remember') === 'false' ? sessionStorage : localStorage).setItem(
      k,
      v,
    );
  },
  removeItem: (k) => {
    sessionStorage.removeItem(k);
    localStorage.removeItem(k);
  },
};
export const db = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ? createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  {
    auth: { storage },
    global: {
      fetch: (input, init = {}) => fetch(input, {
        ...init,
        signal: init.signal
          ? AbortSignal.any([init.signal, AbortSignal.timeout(20000)])
          : AbortSignal.timeout(20000),
      }),
    },
  },
) : null;
export async function result(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}
export async function access() {
  if (!db) return null;
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return null;
  return result(db.rpc('my_access'));
}
export async function rows(table, query = (q) => q) {
  const all = [];
  for (let offset = 0; ; offset += 1000) {
    const page = await result(query(db.from(table).select('*')).range(offset, offset + 999));
    all.push(...page);
    if (page.length < 1000) return all;
  }
}
export const save = (table, data) => result(db.from(table).upsert(data).select());
export const remove = (table, id) => result(db.from(table).delete().eq('id', id));
export async function upload(bucket, file, userId) {
  if (!file) throw new Error('Choose a photo first.');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw new Error('Choose a JPG, PNG or WebP image.');
  const path = userId + '/' + crypto.randomUUID() + '.' + file.name.split('.').at(-1);
  await result(db.storage.from(bucket).upload(path, file));
  return path;
}
export async function imageUrl(bucket, path) {
  if (!path) return '';
  const d = await result(db.storage.from(bucket).createSignedUrl(path, 3600));
  return d.signedUrl;
}
