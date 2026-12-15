// ==========================================
// SERVICIO: API (src/services/api.js)
// ==========================================
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let supabaseAuthed = null;

export const setAuthJwt = (jwt) => {
  if (!jwt) {
    supabaseAuthed = null;
    try { localStorage.removeItem('tma_jwt'); } catch { /* ignore */ }
    return;
  }
  try { localStorage.setItem('tma_jwt', jwt); } catch { /* ignore */ }
  supabaseAuthed = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
};

export const getAuthedClient = () => supabaseAuthed;

export const getStoredJwt = () => {
  try { return localStorage.getItem('tma_jwt'); } catch { return null; }
};

export const callEdgeFunction = async (functionName, body) => {
  const { data, error } = await supabase.functions.invoke(functionName, { body });
  if (error) {
    let detail = '';
    try { detail = await error.context?.text?.() ?? ''; } catch { /* ignore */ }
    const err = new Error(detail || error.message || 'Error invocando función');
    err.status = error.status;
    throw err;
  }
  return data;
};