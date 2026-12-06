import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Swords, Copy, Check, Play, Pause, Radio, ArrowRightLeft, Bomb, Target, Undo2, Skull, RefreshCw, Users, Map as MapIcon, Sliders, Plus, Minus, Clock, AlertTriangle, Send, Server, KeyRound, Keyboard, RotateCcw, Volume2, VolumeX, Settings, ExternalLink, Globe, Database, Menu, X, ChevronLeft, ChevronRight, Search, Trophy, Flame, Layers, Gavel, Table, Crosshair, Tv } from 'lucide-react';
import { Tournament, Match, Team, MatchStatus, MatchEvent, ValorantRoundWinReason, ValorantLoadoutTier, ValorantPlayerMatchState, BroadcastSettings, GameTitle, MapGame } from '../../types/tournament';
import { sfx } from '../../utils/soundEffects';
import confetti from 'canvas-confetti';
import { useTournament } from '../../hooks/useTournament';
import { VALORANT_AGENTS, VALORANT_SERVERS, VALORANT_WEAPONS, ROLE_META, getAgentDef, getMapDef } from '../../data/valorantCatalog';
import { generateVctMatchMarkdownReport } from '../../utils/valorantEngine';
import { TacticalMapRadar } from '../TacticalMapRadar';
import { ProgramOutputMonitor } from '../ProgramOutputMonitor';
import { MatchHero } from './MatchHero';
import { LineupMatrix } from './LineupMatrix';
import { TelemetryPanel } from './TelemetryPanel';
import { TimeoutsPanel } from './TimeoutsPanel';
import { EventTimeline } from './EventTimeline';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Modal } from '../ui/Modal';
import { Input } from '../ui/Input';

interface LiveCommandCenterRefactoredProps {
  tournament: Tournament;
  onUpdateMatch: (match: Match) => void;
  onSelectMatch: (matchId: string) => void;
  onUpdateBroadcast: (ticker: string) => void;
  onSwitchOverlay?: (overlay: BroadcastSettings['activeOverlay']) => void;
}

const LOADOUT_TIERS: { id: ValorantLoadoutTier; label: string; credits: number; color: string }[] = [
  { id: 'eco', label: 'ECO', credits: 800, color: 'text-slate-200 border-white/25 bg-white/10' },
  { id: 'half', label: 'HALF', credits: 2200, color: 'text-amber-300 border-amber-400/50 bg-amber-500/15' },
  { id: 'bonus', label: 'BONUS', credits: 3100, color: 'text-cyan-300 border-cyan-400/50 bg-cyan-500/15' },
  { id: 'full', label: 'FULL', credits: 4500, color: 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15' },
];

export const LiveCommandCenterRefactored: React.FC<LiveCommandCenterRefactoredProps> = ({
  tournament: initialTournament,
  onUpdateMatch: onUpdateMatchProp,
  onSelectMatch: onSelectMatchProp,
  onUpdateBroadcast: onUpdateBroadcastProp,
  onSwitchOverlay,
}) => {
  const {
    tournament,
    activeMatch,
    team1,
    team2,
    currentMapIndex,
    currentMap,
    sideState,
    phaseStatus,
    timerSeconds,
    timerRunning,
    setTimerSeconds,
    setTimerRunning,
    hotkeysEnabled,
    setHotkeysEnabled,
    techReasonInput,
    setTechReasonInput,
    subView,
    setSubView,
    copiedReport,
    setCopiedReport,
    customEventText,
    setCustomEventText,
    allMatches,
    team1Stats,
    team2Stats,
    formatTime,
    clockInitial,
    clockPct,
    saveTournamentState,
    handleUpdateMatch,
    handleSelectMatch,
    handleUpdateBroadcast,
    recordRoundWin,
    undoLastRound,
    adjustMapScore,
    adjustSeriesScore,
    swapStartingSides,
    callTacticalTimeout,
    setClockPreset,
    toggleTimer,
    updatePlayerMatchField,
    setTeamBuyTier,
    resetAllAlive,
    handleCopyMatchReport,
    handleResetToDefault,
    DEFAULT_TOURNAMENT,
  } = useTournament({
    initialTournament,
    onBroadcastUpdate: onUpdateBroadcastProp,
    onOverlaySwitch,
  });

  // Wrap callbacks to call both local and prop handlers
  const onUpdateMatch = useCallback((match: Match) => {
    handleUpdateMatch(match);
    onUpdateMatchProp(match);
  }, [handleUpdateMatch, onUpdateMatchProp]);

  const onSelectMatch = useCallback((matchId: string) => {
    handleSelectMatch(matchId);
    onSelectMatchProp(matchId);
  }, [handleSelectMatch, onSelectMatchProp]);

  const onUpdateBroadcast = useCallback((ticker: string) => {
    handleUpdateBroadcast(ticker);
    onUpdateBroadcastProp(ticker);
  }, [handleUpdateBroadcast, onUpdateBroadcastProp]);

  const onSwitchMap = useCallback((index: number) => {
    if (!activeMatch) return;
    sfx.playClick();
    onUpdateMatch({ ...activeMatch, currentMapIndex: index });
  }, [activeMatch, onUpdateMatch]);

  const onPushEvent = useCallback((type: MatchEvent['type'], text: string) => {
    if (!activeMatch) return;
    const newEv: MatchEvent = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      type,
      text,
    };
    onUpdateMatch({
      ...activeMatch,
      events: [newEv, ...(activeMatch.events || [])].slice(0, 60),
    });
    onUpdateBroadcast(`[${activeMatch.matchCode}] ${text} // ${tournament.broadcast.tickerText.split('//').slice(-1)[0]?.trim() || 'SRB STUDIOS'}`);
  }, [activeMatch, onUpdateMatch, onUpdateBroadcast, tournament.broadcast.tickerText]);

  const onStartTechPause = useCallback((reason: string) => {
    if (!activeMatch) return;
    sfx.playBuzzer();
    setTimerSeconds(0);
    setTimerRunning(true);
    let next: Match = {
      ...activeMatch,
      clockMode: 'tech_pause',
      status: 'paused',
      techPauseReason: reason,
      clock: { running: true, seconds: 0, initialSeconds: 0, direction: 'up', label: 'TECH PAUSE' },
    };
    const newEv: MatchEvent = {
      id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      type: 'tech_pause',
      text: `TECH PAUSE: ${reason}`,
    };
    next = { ...next, events: [newEv, ...(next.events || [])].slice(0, 60) };
    onUpdateMatch(next);
    onUpdateBroadcast(`[${activeMatch.matchCode}] TECH PAUSE: ${reason} // ${tournament.broadcast.tickerText.split('//').slice(-1)[0]?.trim() || 'SRB STUDIOS'}`);
  }, [activeMatch, onUpdateMatch, onUpdateBroadcast, setTimerSeconds, setTimerRunning, tournament.broadcast.tickerText]);

  const onLogAceClutch = useCallback(() => {
    if (!activeMatch) return;
    sfx.playGavel();
    onPushEvent('ace', 'ACE / CLUTCH PLAY RECORDED!');
  }, [activeMatch, onPushEvent]);

  const onTriggerVictory = useCallback(() => {
    if (!activeMatch) return;
    sfx.playVictory();
    confetti({ particleCount: 110, spread: 75, origin: { y: 0.6 } });
    onPushEvent('general', 'CHAMPIONSHIP VICTORY CEREMONY');
  }, [activeMatch, onPushEvent]);

  const onSetServerRegion = useCallback((region: string) => {
    if (!activeMatch) return;
    onUpdateMatch({ ...activeMatch, serverRegion: region });
  }, [activeMatch, onUpdateMatch]);

  const onSetLobbyCode = useCallback((code: string) => {
    if (!activeMatch) return;
    onUpdateMatch({ ...activeMatch, lobbyCode: code });
  }, [activeMatch, onUpdateMatch]);

  const onGenerateLobbyCode = useCallback(() => {
    if (!activeMatch) return;
    sfx.playClick();
    const code = `VCT-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    onUpdateMatch({ ...activeMatch, lobbyCode: code });
  }, [activeMatch, onUpdateMatch]);

  const onSetCustomEventText = useCallback((text: string) => {
    setCustomEventText(text);
  }, [setCustomEventText]);

  // Hotkeys
  useEffect(() => {
    if (!hotkeysEnabled || !activeMatch) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '1') {
        e.preventDefault();
        recordRoundWin(1, 'elim');
      } else if (e.key === '2') {
        e.preventDefault();
        recordRoundWin(2, 'elim');
      } else if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        setClockPreset('spike', 45, true, 'SPIKE PLANTED', true, activeMatch.spikeSite || 'A');
      } else if (e.key === ' ') {
        e.preventDefault();
        toggleTimer();
      } else if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undoLastRound();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMatch, hotkeysEnabled, recordRoundWin, setClockPreset, toggleTimer, undoLastRound]);

  if (!activeMatch) {
    return (
      <div className="flex flex-col p-4 lg:p-6 space-y-5 max-w-[1680px] mx-auto">
        <Card className="text-center py-12">
          <Swords className="h-12 w-12 mx-auto text-brand-primary/50 mb-4" />
          <h2 className="font-teko text-3xl uppercase tracking-wider text-white mb-2">NO ACTIVE MATCH</h2>
          <p className="text-slate-500 font-mono text-sm">Configure a match in the Bracket tab to begin</p>
        </Card>
      </div>
    );
  }

  const mapDef = getMapDef(currentMap.mapName);

  return (
    <div className="flex flex-col p-4 lg:p-6 space-y-5 max-w-[1680px] mx-auto">
      {/* Top Fixture Selector & Quick Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-brand-primary/15 border border-brand-primary/40 flex items-center justify-center text-brand-primary">
            <Swords className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-teko text-3xl uppercase tracking-wider text-white leading-none">
              LIVE ARENA <span className="text-brand-primary">DIRECTOR CONSOLE</span>
            </h2>
            <p className="text-xs font-mono text-slate-400">
              {activeMatch.matchCode} · {activeMatch.station || 'Main Stage'} · BO{activeMatch.bestOf}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={activeMatch.id}
            onChange={(e) => onSelectMatch(e.target.value)}
            options={allMatches.map((m) => {
              const t1 = tournament.teams.find((t) => t.id === m.team1Id);
              const t2 = tournament.teams.find((t) => t.id === m.team2Id);
              return {
                value: m.id,
                label: `[${m.matchCode}] ${t1?.tag || 'TBD'} vs ${t2?.tag || 'TBD'} (${m.status.toUpperCase()})`,
              };
            })}
            className="w-auto min-w-[280px]"
            mono
          />

          <Select
            value={activeMatch.status}
            onChange={(e) => {
              sfx.playClick();
              onUpdateMatch({ ...activeMatch, status: e.target.value as MatchStatus });
            }}
            options={[
              { value: 'scheduled', label: 'SCHEDULED' },
              { value: 'veto', label: 'VETO' },
              { value: 'warmup', label: 'WARMUP' },
              { value: 'live', label: 'LIVE' },
              { value: 'paused', label: 'TECH PAUSE' },
              { value: 'completed', label: 'COMPLETED' },
            ]}
            mono
            className="w-auto"
          />

          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopyMatchReport}
            className="flex items-center gap-1.5"
            leftIcon={copiedReport ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-brand-primary" />}
          >
            {copiedReport ? 'COPIED' : 'EXPORT MD'}
          </Button>
        </div>
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left 8 Columns: Cinematic Hero + Clean Sub-Views */}
        <div className="xl:col-span-8 flex flex-col gap-5">
          {/* CINEMATIC MATCH HERO STAGE */}
          <MatchHero
            match={activeMatch}
            team1={team1}
            team2={team2}
            currentMapIndex={currentMapIndex}
            currentMap={currentMap}
            sideState={sideState}
            phaseStatus={phaseStatus}
            timerSeconds={timerSeconds}
            timerRunning={timerRunning}
            clockInitial={clockInitial}
            clockPct={clockPct}
            formatTime={formatTime}
            onRecordRoundWin={recordRoundWin}
            onAdjustMapScore={adjustMapScore}
            onAdjustSeriesScore={adjustSeriesScore}
            onSwapStartingSides={swapStartingSides}
            onCallTacticalTimeout={callTacticalTimeout}
            onSetClockPreset={setClockPreset}
            onToggleTimer={toggleTimer}
            onUndoLastRound={undoLastRound}
            onSwitchMap={onSwitchMap}
            maps={activeMatch.maps}
          />

          {/* Clean Sub-View Segmented Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-white/10 bg-bg-1 p-1">
              {[
                { id: 'lineups', label: '5v5 Agent Lineups', icon: Users },
                { id: 'radar', label: 'Map Radar & Economy', icon: MapIcon },
                { id: 'telemetry', label: 'Lobby & Telemetry', icon: Sliders },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = subView === tab.id;
                return (
                  <Button
                    key={tab.id}
                    variant={active ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => {
                      sfx.playClick();
                      setSubView(tab.id as 'lineups' | 'radar' | 'telemetry');
                    }}
                    leftIcon={<Icon className="h-3.5 w-3.5" />}
                    className="flex items-center gap-2 px-3.5 py-1.5"
                  >
                    {tab.label}
                  </Button>
                );
              })}
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={resetAllAlive}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              REVIVE ALL 10
            </Button>
          </div>

          {/* Sub-View 1: 5v5 Lineup Cards */}
          {subView === 'lineups' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <LineupMatrix
                team={team1}
                slot={1}
                side={sideState.team1Side}
                statsMap={activeMatch.maps[currentMapIndex]?.playerStats || {}}
                teamStats={team1Stats}
                buyTier={currentMap.team1BuyTier || 'full'}
                timeoutsLeft={activeMatch.team1TimeoutsLeft ?? 2}
                onUpdatePlayerField={updatePlayerMatchField}
                onSetTeamBuyTier={setTeamBuyTier}
                onCallTacticalTimeout={callTacticalTimeout}
                onReviveAll={resetAllAlive}
              />
              <LineupMatrix
                team={team2}
                slot={2}
                side={sideState.team2Side}
                statsMap={activeMatch.maps[currentMapIndex]?.playerStats || {}}
                teamStats={team2Stats}
                buyTier={currentMap.team2BuyTier || 'full'}
                timeoutsLeft={activeMatch.team2TimeoutsLeft ?? 2}
                onUpdatePlayerField={updatePlayerMatchField}
                onSetTeamBuyTier={setTeamBuyTier}
                onCallTacticalTimeout={callTacticalTimeout}
                onReviveAll={resetAllAlive}
              />
            </div>
          )}

          {/* Sub-View 2: Real Map Minimap Radar & Economy */}
          {subView === 'radar' && (
            <TacticalMapRadar
              match={activeMatch}
              map={currentMap}
              team1={team1}
              team2={team2}
              team1Side={sideState.team1Side}
              team2Side={sideState.team2Side}
              team1Stats={team1Stats}
              team2Stats={team2Stats}
              onPlantSpikeSite={(site) => setClockPreset('spike', 45, true, `SPIKE ${site}`, true, site)}
            />
          )}

          {/* Sub-View 3: Lobby, Riot Server & Hotkeys */}
          {subView === 'telemetry' && (
            <TelemetryPanel
              match={activeMatch}
              team1={team1}
              team2={team2}
              hotkeysEnabled={hotkeysEnabled}
              onSetHotkeysEnabled={setHotkeysEnabled}
              onSetServerRegion={onSetServerRegion}
              onSetLobbyCode={onSetLobbyCode}
              onGenerateLobbyCode={onGenerateLobbyCode}
              onPushTicker={onSetCustomEventText}
              tickerText={customEventText}
            />
          )}
        </div>

        {/* Right 4 Columns: Studio Dock */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          <ProgramOutputMonitor tournament={tournament} onSwitchScene={onSwitchOverlay} />

          {/* Timeouts & Tech Pause Card */}
          <TimeoutsPanel
            match={activeMatch}
            team1={team1}
            team2={team2}
            techReasonInput={techReasonInput}
            onSetTechReasonInput={setTechReasonInput}
            onCallTacticalTimeout={callTacticalTimeout}
            onStartTechPause={onStartTechPause}
            onLogAceClutch={onLogAceClutch}
            onTriggerVictory={onTriggerVictory}
          />

          {/* Live Match Timeline & Ticker Push */}
          <EventTimeline
            events={activeMatch.events || []}
            matchCode={activeMatch.matchCode}
            onPushEvent={onPushEvent}
            customEventText={customEventText}
            onSetCustomEventText={onSetCustomEventText}
          />
        </div>
      </div>
    </div>
  );
};