import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Tournament, Match, BroadcastSettings, WebsiteSyncConfig } from './types/tournament';
import { DEFAULT_TOURNAMENT } from './data/defaultTournaments';
import { syncManager } from './utils/broadcastSync';
import { supabaseService } from './utils/supabaseClient';
import {
  DEFAULT_WEBSITE_SYNC_CONFIG,
  applyScheduledActivation,
  fetchWebsiteSchedule,
  mergeWebsiteScheduleIntoTournament,
} from './utils/websiteSync';
import { Header } from './components/Header';
import { StudioSidebar } from './components/StudioSidebar';
import { LiveCommandCenter } from './components/LiveCommandCenter';
import { BracketViewer } from './components/BracketViewer';
import { GroupAndSwissStage } from './components/GroupAndSwissStage';
import { VetoPickBanRoom } from './components/VetoPickBanRoom';
import { BattleRoyaleTracker } from './components/BattleRoyaleTracker';
import { BroadcastStudio } from './components/BroadcastStudio';
import { RosterManager } from './components/RosterManager';
import { PlayerAuctionRoom } from './components/PlayerAuctionRoom';
import { PublicTournamentPortal } from './components/PublicTournamentPortal';
import { TournamentSettingsModal } from './components/TournamentSettingsModal';
import { CommandPaletteModal } from './components/CommandPaletteModal';

// OBS Standalone Overlays
import { ObsScorebugOverlay } from './components/obs/ObsScorebugOverlay';
import { ObsMatchupOverlay } from './components/obs/ObsMatchupOverlay';
import { ObsVetoOverlay } from './components/obs/ObsVetoOverlay';
import { ObsBreakOverlay } from './components/obs/ObsBreakOverlay';
import { ObsWinnerOverlay } from './components/obs/ObsWinnerOverlay';
import { ObsAuctionOverlay } from './components/obs/ObsAuctionOverlay';
import { ObsBracketOverlay } from './components/obs/ObsBracketOverlay';

export function App() {
  const [tournament, setTournament] = useState<Tournament>(() => {
    const saved = syncManager.loadTournament();
    return saved || DEFAULT_TOURNAMENT;
  });

  const [activeTab, setActiveTab] = useState<string>('command');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  // Check URL query parameters for OBS Browser Source mode
  const urlParams = new URLSearchParams(window.location.search);
  const overlayParam = urlParams.get('overlay');
  const feedParam = urlParams.get('feed');
  const pollParam = Number(urlParams.get('poll') || 15);

  useEffect(() => {
    if (!overlayParam) return;
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    document.body.classList.remove('bg-[#08090d]');
  }, [overlayParam]);

  const tournamentRef = useRef<Tournament>(tournament);
  useEffect(() => {
    tournamentRef.current = tournament;
  }, [tournament]);

  // Multi-tab synchronization via BroadcastChannel & LocalStorage
  useEffect(() => {
    const unsubscribe = syncManager.subscribe((updated) => {
      setTournament(updated);
    });
    return () => unsubscribe();
  }, []);

  // Multi-device live synchronization via Supabase (initial load + Realtime + 3s poll)
  useEffect(() => {
    if (!supabaseService.isConfigured()) return;
    const unsubscribe = supabaseService.subscribeToTournament(tournament.id, (remote) => {
      const localTs = Date.parse(tournamentRef.current.updatedAt || '0') || 0;
      const remoteTs = Date.parse(remote.updatedAt || '0') || 0;
      if (remoteTs > localTs) {
        tournamentRef.current = remote;
        setTournament(remote);
      }
    });
    return () => unsubscribe();
  }, [tournament.id]);

  // Save changes to persistent storage and broadcast
  const saveTournamentState = useCallback((updated: Tournament) => {
    const stamped: Tournament = {
      ...updated,
      updatedAt: new Date().toISOString(),
    };
    tournamentRef.current = stamped;
    setTournament(stamped);
    syncManager.saveTournament(stamped);
  }, []);

  // Fetch schedule JSON from live website REST endpoint and auto-activate due matches
  const runWebsiteSync = useCallback(
    async (overrideConfig?: WebsiteSyncConfig): Promise<{ ok: boolean; message: string }> => {
      const current = tournamentRef.current;
      const baseConfig = overrideConfig || current.websiteSync || DEFAULT_WEBSITE_SYNC_CONFIG;
      const effectiveConfig: WebsiteSyncConfig = feedParam
        ? {
            ...baseConfig,
            enabled: true,
            endpointUrl: feedParam,
            pollIntervalSeconds: Number.isFinite(pollParam) && pollParam >= 5 ? pollParam : 15,
            autoActivateScheduled: true,
          }
        : baseConfig;

      if (!effectiveConfig.endpointUrl?.trim()) {
        return { ok: false, message: 'Website schedule URL is empty.' };
      }

      try {
        const payload = await fetchWebsiteSchedule(effectiveConfig);
        const merged = mergeWebsiteScheduleIntoTournament(current, payload);
        const { tournament: afterSchedule } = applyScheduledActivation(merged.tournament);
        const finalState: Tournament = {
          ...afterSchedule,
          websiteSync: {
            ...effectiveConfig,
            lastSyncAt: merged.tournament.websiteSync?.lastSyncAt,
            lastSyncStatus: 'ok',
            lastSyncMessage: `Synced ${merged.syncedCount} match${merged.syncedCount === 1 ? '' : 'es'}`,
            syncedMatchCount: merged.syncedCount,
          },
        };

        if (overlayParam) {
          tournamentRef.current = finalState;
          setTournament(finalState);
        } else {
          saveTournamentState(finalState);
        }
        return { ok: true, message: finalState.websiteSync?.lastSyncMessage || 'Synced' };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch website schedule';
        if (!overlayParam) {
          saveTournamentState({
            ...tournamentRef.current,
            websiteSync: {
              ...effectiveConfig,
              lastSyncAt: new Date().toISOString(),
              lastSyncStatus: 'error',
              lastSyncMessage: msg,
            },
          });
        }
        return { ok: false, message: msg };
      }
    },
    [feedParam, overlayParam, pollParam, saveTournamentState]
  );

  // Poll website REST feed when enabled (Control Room or ?overlay=...&feed=... OBS source)
  const syncEnabled = Boolean(
    feedParam || (tournament.websiteSync?.enabled && tournament.websiteSync?.endpointUrl?.trim())
  );
  const syncEndpoint = feedParam || tournament.websiteSync?.endpointUrl || '';
  const syncPollSecs = Math.max(
    5,
    feedParam
      ? Number.isFinite(pollParam)
        ? pollParam
        : 15
      : tournament.websiteSync?.pollIntervalSeconds || 15
  );

  useEffect(() => {
    if (!syncEnabled || !syncEndpoint) return;
    runWebsiteSync();
    const interval = setInterval(() => {
      runWebsiteSync();
    }, syncPollSecs * 1000);
    return () => clearInterval(interval);
  }, [syncEnabled, syncEndpoint, syncPollSecs, runWebsiteSync]);

  // Scheduled time watcher (activates due scheduled matches every 5s in Control Room)
  useEffect(() => {
    if (overlayParam) return;
    const interval = setInterval(() => {
      const current = tournamentRef.current;
      if (!current.websiteSync?.autoActivateScheduled) return;
      const { tournament: nextTournament, activatedMatch } = applyScheduledActivation(current);
      if (activatedMatch) {
        saveTournamentState(nextTournament);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [overlayParam, saveTournamentState]);

  // Global Ctrl+K / Cmd+K Command Palette Shortcut
  useEffect(() => {
    if (overlayParam) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlayParam]);

  // Update a single match
  const handleUpdateMatch = (updatedMatch: Match) => {
    const updatedRounds = tournament.rounds.map((round) => ({
      ...round,
      matches: round.matches.map((m) => (m.id === updatedMatch.id ? updatedMatch : m)),
    }));

    // Auto-advance winner & drop loser in double elimination when match is completed
    if (updatedMatch.status === 'completed' && updatedMatch.winnerId) {
      const winnerId = updatedMatch.winnerId;
      const loserId =
        updatedMatch.team1Id === winnerId
          ? updatedMatch.team2Id
          : updatedMatch.team2Id === winnerId
          ? updatedMatch.team1Id
          : undefined;

      if (updatedMatch.nextMatchId) {
        const nextMatchId = updatedMatch.nextMatchId;
        const slot = updatedMatch.nextMatchSlot || 1;
        updatedRounds.forEach((round) => {
          round.matches.forEach((m) => {
            if (m.id === nextMatchId) {
              if (slot === 1) m.team1Id = winnerId;
              else m.team2Id = winnerId;
            }
          });
        });
      }

      if (updatedMatch.loserMatchId && loserId) {
        const loserMatchId = updatedMatch.loserMatchId;
        const loserSlot = updatedMatch.loserMatchSlot || 1;
        updatedRounds.forEach((round) => {
          round.matches.forEach((m) => {
            if (m.id === loserMatchId) {
              if (loserSlot === 1) m.team1Id = loserId;
              else m.team2Id = loserId;
            }
          });
        });
      }
    }

    saveTournamentState({
      ...tournament,
      rounds: updatedRounds,
      updatedAt: new Date().toISOString(),
    });
  };

  // Switch selected active live match
  const handleSelectMatch = (matchId: string) => {
    saveTournamentState({
      ...tournament,
      activeMatchId: matchId,
    });
  };

  // Update Broadcast settings (ticker, title, active overlay)
  const handleUpdateBroadcast = (settings: Partial<BroadcastSettings>) => {
    saveTournamentState({
      ...tournament,
      broadcast: {
        ...tournament.broadcast,
        ...settings,
      },
    });
  };

  // Update broadcast ticker text specifically
  const handleUpdateTicker = (ticker: string) => {
    handleUpdateBroadcast({ tickerText: ticker });
  };

  // Reset to default XMD tournament
  const handleResetToDefault = () => {
    if (window.confirm('Reset tournament control panel to default XMD Valorant Tournament (SRB STUDIOS) setup?')) {
      saveTournamentState(DEFAULT_TOURNAMENT);
    }
  };

  // RENDER DEDICATED OBS TRANSPARENT OVERLAY (IF OPENED AS OBS SOURCE)
  if (overlayParam) {
    return (
      <div className="min-h-screen w-full bg-transparent overflow-hidden">
        {overlayParam === 'scorebug' &&
          (tournament.broadcast.activeOverlay === 'brb' ? (
            <ObsBreakOverlay tournament={tournament} />
          ) : tournament.broadcast.activeOverlay === 'matchup' ? (
            <ObsMatchupOverlay tournament={tournament} />
          ) : (
            <ObsScorebugOverlay tournament={tournament} />
          ))}
        {overlayParam === 'matchup' && <ObsMatchupOverlay tournament={tournament} />}
        {overlayParam === 'veto' && <ObsVetoOverlay tournament={tournament} />}
        {overlayParam === 'bracket' && <ObsBracketOverlay tournament={tournament} />}
        {overlayParam === 'auction' && <ObsAuctionOverlay tournament={tournament} />}
        {overlayParam === 'brb' && <ObsBreakOverlay tournament={tournament} />}
        {overlayParam === 'winner' && <ObsWinnerOverlay tournament={tournament} />}
      </div>
    );
  }

  // RENDER COMPLETE MASTER CONTROL ROOM APPLICATION
  return (
    <div className="h-screen w-screen bg-[#06070b] text-slate-100 flex overflow-hidden font-sans select-none antialiased">
      {/* Left VCT Studio Navigation Rail */}
      <StudioSidebar
        tournament={tournament}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenCommandPalette={() => setIsPaletteOpen(true)}
      />

      {/* Right Master Column: Top Bar + Main Workstation + Status Footer */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          tournament={tournament}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onResetToDefault={handleResetToDefault}
          onTriggerConfetti={() => {}}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenCommandPalette={() => setIsPaletteOpen(true)}
        />

        <main className="flex-1 min-h-0 overflow-hidden relative">
          <div className="h-full w-full overflow-y-auto">
          {activeTab === 'command' && (
            <LiveCommandCenter
              tournament={tournament}
              onUpdateMatch={handleUpdateMatch}
              onSelectMatch={handleSelectMatch}
              onUpdateBroadcast={handleUpdateTicker}
              onSwitchOverlay={(ov) => handleUpdateBroadcast({ activeOverlay: ov })}
            />
          )}

          {activeTab === 'auction' && (
            <PlayerAuctionRoom
              tournament={tournament}
              onUpdateTournament={saveTournamentState}
              onUpdateBroadcastTicker={handleUpdateTicker}
            />
          )}

          {activeTab === 'bracket' && (
            <BracketViewer
              tournament={tournament}
              onSelectMatch={handleSelectMatch}
              onUpdateMatch={handleUpdateMatch}
              onUpdateTournament={saveTournamentState}
              onSwitchToLive={() => setActiveTab('command')}
            />
          )}

          {activeTab === 'groups' && (
            <GroupAndSwissStage
              tournament={tournament}
              onUpdateTournament={saveTournamentState}
            />
          )}

          {activeTab === 'veto' && (
            <VetoPickBanRoom
              tournament={tournament}
              onUpdateTournament={saveTournamentState}
              onSelectMatch={handleSelectMatch}
            />
          )}

          {activeTab === 'battleroyale' && (
            <BattleRoyaleTracker
              tournament={tournament}
              onUpdateTournament={saveTournamentState}
            />
          )}

          {activeTab === 'broadcast' && (
            <BroadcastStudio
              tournament={tournament}
              onUpdateBroadcast={handleUpdateBroadcast}
              onUpdateTournament={saveTournamentState}
              onSyncWebsiteNow={runWebsiteSync}
            />
          )}

          {activeTab === 'teams' && (
            <RosterManager
              tournament={tournament}
              onUpdateTournament={saveTournamentState}
            />
          )}

          {activeTab === 'public_portal' && (
            <PublicTournamentPortal
              tournament={tournament}
              onUpdateTournament={saveTournamentState}
              onSwitchToTab={(tabId) => setActiveTab(tabId)}
            />
          )}
        </div>
      </main>

      {/* Settings Modal */}
      <TournamentSettingsModal
        tournament={tournament}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={(updated) => saveTournamentState(updated)}
        onLoadPreset={(preset) => saveTournamentState(preset)}
      />

      {/* Global Operator Command Palette */}
      <CommandPaletteModal
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        tournament={tournament}
        onSelectTab={setActiveTab}
        onSelectMatch={handleSelectMatch}
        onSwitchOverlay={(ov) => handleUpdateBroadcast({ activeOverlay: ov })}
      />

      {/* Global Bottom Status Bar */}
      <footer className="h-7 shrink-0 border-t border-[#1c202a] bg-[#07080b] px-4 flex items-center justify-between text-[11px] font-mono text-slate-400 select-none z-40">
        <div className="flex items-center gap-2 truncate">
          <span className="flex h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-bold text-slate-300">XMD REALM OPERATIONAL</span>
          <span className="text-slate-600">|</span>
          <span className="truncate text-rose-400 font-semibold">SRB STUDIOS PRODUCTION SUITE</span>
        </div>

        <div className="hidden sm:flex items-center gap-3">
          <span>ORGANIZER: <strong className="text-white">SRB STUDIOS</strong></span>
          <span className="text-slate-600">|</span>
          <span>FORMAT: <strong className="text-rose-400">VALORANT VCT RULES</strong></span>
          <span className="text-slate-600">|</span>
          <span>PRIZE: <strong className="text-yellow-400">₹{tournament.prizePool.total.toLocaleString()} + 1,475 VP</strong></span>
        </div>
      </footer>
      </div>
    </div>
  );
}

export default App;
