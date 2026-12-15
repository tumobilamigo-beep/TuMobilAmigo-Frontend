// ==========================================
// SERVICIO: API (src/services/api.js) — instancia única
// ==========================================
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// JWT actual (memoria) — se hidrata desde localStorage al cargar el módulo
let currentJwt = null;
try { currentJwt = localStorage.getItem('tma_jwt'); } catch { /* ignore */ }

// Una sola instancia; el accessToken callback inyecta el JWT cuando existe.
// Cuando currentJwt es null, la librería cae al comportamiento anon key (RLS por rol anon).
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  accessToken: async () => currentJwt,
});

export const setAuthJwt = (jwt) => {
  currentJwt = jwt ?? null;
  try {
    if (jwt) localStorage.setItem('tma_jwt', jwt);
    else localStorage.removeItem('tma_jwt');
  } catch { /* ignore */ }
};

export const getAuthedClient = () => supabase; // compatibilidad; ya es una sola instancia

export const getStoredJwt = () => currentJwt;

export const callEdgeFunction = async (functionName, body) => {
  const { data, error } = await supabase.functions.invoke(functionName, { body });
  if (error) {
    let detail = '';
    try { detail = (await error.context?.text?.()) ?? ''; } catch { /* ignore */ }
    const err = new Error(detail || error.message || 'Error invocando función');
    err.status = error.status;
    throw err;
  }
  return data;
};