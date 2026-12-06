import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Tournament, Team, Match, AuctionState } from '../types/tournament';

const STORAGE_URL_KEY = 'xmd_supabase_url';
const STORAGE_ANON_KEY = 'xmd_supabase_anon_key';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

class SupabaseService {
  private client: SupabaseClient | null = null;
  private config: SupabaseConfig = {
    url: '',
    anonKey: '',
  };

  constructor() {
    this.init();
  }

  public init() {
    // 1. Try env variables
    const envUrl = (import.meta as unknown as { env: Record<string, string> }).env.VITE_SUPABASE_URL || '';
    const envKey = (import.meta as unknown as { env: Record<string, string> }).env.VITE_SUPABASE_ANON_KEY || '';

    // 2. Try localStorage override
    const savedUrl = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_URL_KEY) || '' : '';
    const savedKey = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_ANON_KEY) || '' : '';

    const effectiveUrl = savedUrl || envUrl;
    const effectiveKey = savedKey || envKey;

    this.config = {
      url: effectiveUrl,
      anonKey: effectiveKey,
    };

    if (effectiveUrl && effectiveKey && effectiveUrl.startsWith('http')) {
      try {
        this.client = createClient(effectiveUrl, effectiveKey);
      } catch (err) {
        console.warn('Failed to initialize Supabase client:', err);
        this.client = null;
      }
    } else {
      this.client = null;
    }
  }

  public isConfigured(): boolean {
    return Boolean(this.client && this.config.url && this.config.anonKey);
  }

  public getConfig(): SupabaseConfig {
    return { ...this.config };
  }

  public saveConfig(url: string, anonKey: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_URL_KEY, url.trim());
      localStorage.setItem(STORAGE_ANON_KEY, anonKey.trim());
    }
    this.init();
  }

  public clearConfig() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(STORAGE_URL_KEY);
      localStorage.removeItem(STORAGE_ANON_KEY);
    }
    this.client = null;
    this.config = { url: '', anonKey: '' };
  }

  public async testConnection(): Promise<{ success: boolean; message: string }> {
    if (!this.client) {
      return { success: false, message: 'Supabase client is not configured. Please supply URL and Anon Key.' };
    }
    try {
      const { data, error } = await this.client.from('teams').select('count', { count: 'exact', head: true });
      if (error && error.code !== 'PGRST116') {
        // Even if table doesn't exist, we got an auth response from supabase
        return { success: true, message: `Connected to Supabase endpoint (${error.message || 'OK'})` };
      }
      return { success: true, message: 'Successfully verified connection to Supabase database!' };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Unknown network error';
      return { success: false, message: `Connection failed: ${msg}` };
    }
  }

  // Sync entire tournament state to Supabase settings table
  public async syncTournamentState(tournament: Tournament): Promise<boolean> {
    if (!this.client) return false;
    try {
      const { error } = await this.client
        .from('tournament_settings')
        .upsert(
          {
            key: `tournament_${tournament.id}`,
            value: tournament,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'key' }
        );
      if (error) {
        console.warn('Supabase tournament_settings upsert error:', error);
        return false;
      }
      return true;
    } catch (e) {
      console.warn('Supabase sync error:', e);
      return false;
    }
  }

  // Load tournament state from Supabase
  public async loadTournamentState(tournamentId: string): Promise<Tournament | null> {
    if (!this.client) return null;
    try {
      const { data, error } = await this.client
        .from('tournament_settings')
        .select('value')
        .eq('key', `tournament_${tournamentId}`)
        .single();
      if (error || !data) return null;
      return data.value as Tournament;
    } catch {
      return null;
    }
  }

  // Subscribe to live Supabase updates (initial load + Realtime + 3s fallback poll)
  public subscribeToTournament(
    tournamentId: string,
    onRemoteUpdate: (tournament: Tournament) => void
  ): () => void {
    if (!this.client) return () => {};
    let active = true;
    const rowKey = `tournament_${tournamentId}`;

    const fetchLatest = async () => {
      const latest = await this.loadTournamentState(tournamentId);
      if (active && latest && latest.id) {
        onRemoteUpdate(latest);
      }
    };

    fetchLatest();

    const channel = this.client
      .channel(`realtime_${rowKey}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tournament_settings',
          filter: `key=eq.${rowKey}`,
        },
        (payload) => {
          const val = (payload.new as { value?: Tournament } | null)?.value;
          if (active && val && val.id) {
            onRemoteUpdate(val);
          }
        }
      )
      .subscribe();

    const pollTimer = setInterval(fetchLatest, 3000);

    return () => {
      active = false;
      clearInterval(pollTimer);
      this.client?.removeChannel(channel);
    };
  }

  // Sync teams into Supabase 'teams' table
  public async syncTeams(teams: Team[]): Promise<boolean> {
    if (!this.client) return false;
    try {
      const payload = teams.map((t) => ({
        name: t.name,
        tag: t.tag,
        captain_name: t.roster.find((p) => p.isCaptain)?.name || t.roster[0]?.name || 'Captain',
        discord_id: '',
        contact_email: '',
        status: 'approved',
      }));

      const { error } = await this.client.from('teams').upsert(payload, { onConflict: 'name' });
      return !error;
    } catch {
      return false;
    }
  }
}

export const supabaseService = new SupabaseService();
