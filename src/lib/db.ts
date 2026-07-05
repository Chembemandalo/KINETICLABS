import { supabase } from './supabase';

export async function checkConnection(): Promise<{ connected: boolean; message: string }> {
  try {
    const { error } = await supabase.from('profiles').select('count', { count: 'exact', head: true });
    if (error) {
      // Try vehicles table as fallback
      const { error: vErr } = await supabase.from('vehicles').select('count', { count: 'exact', head: true });
      if (vErr) {
        return { connected: false, message: `Cannot reach tables: ${vErr.message}` };
      }
    }
    return { connected: true, message: 'Connected to Supabase' };
  } catch (e: any) {
    return { connected: false, message: e.message };
  }
}

export async function initializeSchema(): Promise<{ success: boolean; message: string }> {
  try {
    const { error } = await supabase.rpc('create_schema_tables');
    if (error) {
      if (error.message.includes('function "create_schema_tables" does not exist') ||
          error.message.includes('function create_schema_tables does not exist')) {
        return { success: false, message: 'NEED_MIGRATION' };
      }
      return { success: false, message: error.message };
    }
    return { success: true, message: 'All tables created successfully' };
  } catch (e: any) {
    return { success: false, message: e.message };
  }
}
