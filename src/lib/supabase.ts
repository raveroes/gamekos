// ─── GameKos – Supabase Client & Cloud Save helpers ────────────────
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { GameState } from '../types/game';

const supabaseUrl  = import.meta.env.VITE_SUPABASE_URL  as string;
const supabaseAnon = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnon);

// ── Auth helpers ────────────────────────────────────────────────────
export async function signUp(email: string, password: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Skip email confirmation for instant play
      emailRedirectTo: undefined,
    },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser(): Promise<User | null> {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

// ── Server Time (for offline catch-up) ──────────────────────────────
export async function getServerTime(): Promise<number> {
  try {
    const { data, error } = await supabase.rpc('get_server_time');
    if (error) throw error;
    return new Date(data as string).getTime();
  } catch {
    // Fallback to local time if RPC not available
    console.warn('[GameKos] get_server_time RPC failed, falling back to local time');
    return Date.now();
  }
}

// ── Cloud Save CRUD ─────────────────────────────────────────────────
export async function loadCloudSave(userId: string): Promise<GameState | null> {
  const { data, error } = await supabase
    .from('game_saves')
    .select('game_state')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('[GameKos] loadCloudSave error:', error);
    return null;
  }
  return data?.game_state as GameState | null;
}

export async function saveToCloud(userId: string, state: GameState): Promise<void> {
  const { error } = await supabase
    .from('game_saves')
    .upsert(
      {
        user_id: userId,
        game_state: state,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );

  if (error) {
    console.error('[GameKos] saveToCloud error:', error);
  }
}
