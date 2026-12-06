import { Tournament } from '../types/tournament';
import { supabaseService } from './supabaseClient';

const SYNC_CHANNEL_NAME = 'ndl_tournament_sync_v8';
const STORAGE_KEY = 'ndl_tournament_data_v8';

export class BroadcastSyncManager {
  private channel: BroadcastChannel | null = null;
  private listeners: ((tournament: Tournament) => void)[] = [];

  constructor() {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        this.channel.onmessage = (event) => {
          if (event.data && event.data.type === 'TOURNAMENT_UPDATED') {
            const updated = event.data.payload as Tournament;
            this.notifyListeners(updated);
          }
        };
      } catch (e) {
        console.warn('BroadcastChannel error:', e);
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (event) => {
        if (event.key === STORAGE_KEY && event.newValue) {
          try {
            const parsed = JSON.parse(event.newValue) as Tournament;
            this.notifyListeners(parsed);
          } catch {
            // ignore
          }
        }
      });
    }
  }

  public saveTournament(tournament: Tournament) {
    const serialized = JSON.stringify(tournament);
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch (e) {
      console.error('Failed to write to localStorage:', e);
    }

    if (this.channel) {
      try {
        this.channel.postMessage({
          type: 'TOURNAMENT_UPDATED',
          payload: tournament,
          timestamp: Date.now(),
        });
      } catch (e) {
        console.error('Failed to broadcast tournament:', e);
      }
    }

    // Auto-sync to Supabase in background if configured
    if (supabaseService.isConfigured()) {
      supabaseService.syncTournamentState(tournament).catch(() => {});
    }
  }

  public loadTournament(): Tournament | null {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data) as Tournament;
        if (
          parsed.id &&
          parsed.teams?.length &&
          parsed.rounds?.length
        ) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to read tournament from localStorage:', e);
    }
    return null;
  }

  public subscribe(cb: (tournament: Tournament) => void) {
    this.listeners.push(cb);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== cb);
    };
  }

  private notifyListeners(tournament: Tournament) {
    this.listeners.forEach((listener) => {
      try {
        listener(tournament);
      } catch (e) {
        console.error('Listener callback error:', e);
      }
    });
  }
}

export const syncManager = new BroadcastSyncManager();
