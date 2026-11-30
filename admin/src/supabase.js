import { createClient } from '@supabase/supabase-js';
import { supabaseAuthProvider, supabaseDataProvider } from 'ra-supabase';
import { withLifecycleCallbacks } from 'react-admin';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;   // anon key: RLS applies with the admin's JWT

export const supabase = createClient(url, anonKey);

// ---------- Auth: only profiles.role = 'admin' may use this app ----------
const getRole = async (userId) => {
  const { data } = await supabase.from('profiles').select('role').eq('id', userId).single();
  return data?.role;
};

const base = supabaseAuthProvider(supabase, {
  getIdentity: async (user) => ({ id: user.id, fullName: user.email }),
  getPermissions: async (user) => getRole(user.id),
});

export const authProvider = {
  ...base,
  async login(params) {
    await base.login(params);
    const { data } = await supabase.auth.getUser();
    if ((await getRole(data.user?.id)) !== 'admin') {
      await supabase.auth.signOut();
      throw new Error('This account is not an administrator.');
    }
  },
  async checkAuth(params) {
    await base.checkAuth(params);
    const { data } = await supabase.auth.getUser();
    if ((await getRole(data.user?.id)) !== 'admin') {
      await supabase.auth.signOut();
      throw new Error('This account is not an administrator.');
    }
  },
};

// ---------- Data: PostgREST + image upload to Storage ----------
const BUCKET = 'product-images';

const uploadImage = async (data) => {
  const file = data.image_file?.rawFile;
  const { image_file, ...rest } = data;
  if (!(file instanceof File)) return rest;
  const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
  const path = `products/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) throw new Error(`Image upload failed: ${error.message}`);
  const { data: pub } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return { ...rest, image_url: pub.publicUrl };
};

export const dataProvider = withLifecycleCallbacks(
  supabaseDataProvider({ instanceUrl: url, apiKey: anonKey, supabaseClient: supabase }),
  [{ resource: 'products', beforeSave: uploadImage }],
);
