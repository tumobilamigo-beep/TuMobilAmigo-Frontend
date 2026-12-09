// ==========================================
// COMPONENTE: SERVICIO DE API (src/services/api.js)
// ==========================================
import { createClient } from '@supabase/supabase-js';

// Vite usa import.meta.env para leer las variables del archivo .env
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Función para llamar a nuestras Edge Functions
export const callEdgeFunction = async (functionName, body) => {
  const { data, error } = await supabase.functions.invoke(functionName, {
    body: body,
  });
  if (error) throw error;
  return data;
};