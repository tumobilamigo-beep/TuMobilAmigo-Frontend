// ==========================================
// COMPONENTE: SERVICIO DE API (src/services/api.js)
// ==========================================
import { createClient } from '@supabase/supabase-js';

// Reemplaza con tus datos reales del dashboard de Supabase
const SUPABASE_URL = 'https://dlokwiqheyuanegshzkd.supabase.co';
const SUPABASE_ANON_KEY = 'TU_ANON_KEY_AQUI'; 

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Función para llamar a nuestras Edge Functions
export const callEdgeFunction = async (functionName, body) => {
  const { data, error } = await supabase.functions.invoke(functionName, {
    body: body,
  });
  if (error) throw error;
  return data;
};