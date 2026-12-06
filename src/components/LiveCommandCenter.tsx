import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Plus,
  Minus,
  Radio,
  Send,
  Swords,
  ArrowRightLeft,
  Bomb,
  Target,
  Undo2,
  Skull,
  Copy,
  Check,
  Server,
  KeyRound,
  Keyboard,
  Clock,
  AlertTriangle,
  RefreshCw,
  Users,
  Map as MapIcon,
  Sliders,
} from 'lucide-react';
import {
  Tournament,
  Match,
  Team,
  MatchStatus,
  MatchEvent,
  ValorantRoundWinReason,
  ValorantLoadoutTier,
  ValorantPlayerMatchState,
  ValorantRoundLog,
  BroadcastSettings,
} from '../types/tournament';
import { sfx } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import {
  VALORANT_AGENTS,
  VALORANT_SERVERS,
  VALORANT_WEAPONS,
  ROLE_META,
  getAgentDef,
  getMapDef,
} from '../data/valorantCatalog';
import {
  resolveSidesForScore,
  getMapWinnerSlot,
  getValorantPhaseStatus,
  getWinReasonMeta,
  buildDefaultPlayerStats,
  generateVctMatchMarkdownReport,
} from '../utils/valorantEngine';
import { TacticalMapRadar } from './TacticalMapRadar';
import { ProgramOutputMonitor } from './ProgramOutputMonitor';

interface LiveCommandCenterProps {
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

export const LiveCommandCenter: React.FC<LiveCommandCenterProps> = ({
  tournament,
  onUpdateMatch,
  onSelectMatch,
  onUpdateBroadcast,
  onSwitchOverlay,
}) => {
  const allMatches: Match[] = tournament.rounds.flatMap((r) => r.matches);
  const activeMatch = allMatches.find((m) => m.id === tournament.activeMatchId) || allMatches[0];

  const team1: Team | undefined = tournament.teams.find((t) => t.id === activeMatch?.team1Id);
  const team2: Team | undefined = tournament.teams.find((t) => t.id === activeMatch?.team2Id);

  const [subView, setSubView] = useState<'lineups' | 'radar' | 'telemetry'>('lineups');
  const [customEventText, setCustomEventText] = useState('');
  const [timerSeconds, setTimerSeconds] = useState(activeMatch?.clock.seconds ?? 100);
  const savedRoundSecondsRef = React.useRef<number | null>(null);
  const [timerRunning, setTimerRunning] = useState(activeMatch?.clock.running ?? false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [hotkeysEnabled, setHotkeysEnabled] = useState(true);
  const [techReasonInput, setTechReasonInput] = useState(activeMatch?.techPauseReason || 'Observer / Network Check');

  useEffect(() => {
    if (activeMatch) {
      setTimerSeconds(activeMatch.clock.seconds);
      setTimerRunning(activeMatch.clock.running);
      setTechReasonInput(activeMatch.techPauseReason || 'Observer / Network Check');
    }
  }, [activeMatch?.id]);

  const currentMapIndex = activeMatch?.currentMapIndex ?? 0;
  const currentMap = useMemo(
    () =>
      activeMatch?.maps[currentMapIndex] || {
        mapName: 'Ascent',
        score1: 0,
        score2: 0,
        status: 'live' as const,
        startingSideTeam1: 'attack' as const,
        startingSideTeam2: 'defense' as const,
      },
    [activeMatch, currentMapIndex]
  );

  const mapDef = getMapDef(currentMap.mapName);

  const sideState = useMemo(
    () => resolveSidesForScore(currentMap.startingSideTeam1, currentMap.score1, currentMap.score2),
    [currentMap.startingSideTeam1, currentMap.score1, currentMap.score2]
  );

  const phaseStatus = useMemo(
    () =>
      activeMatch
        ? getValorantPhaseStatus(activeMatch, currentMap)
        : { label: 'READY', isAlert: false, accent: 'cyan' as const },
    [activeMatch, currentMap]
  );

  useEffect(() => {
    if (!timerRunning || !activeMatch) return;
    const isCountUp = activeMatch.clock.direction === 'up' || activeMatch.clockMode === 'tech_pause';

    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (isCountUp) return prev + 1;
        if (prev <= 1) {
          sfx.playBuzzer();
          setTimerRunning(false);
          onUpdateMatch({
            ...activeMatch,
            clock: { ...activeMatch.clock, running: false, seconds: 0 },
          });
          return 0;
        }
        if (prev <= 5) sfx.playCountdownBeep(prev === 1);
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerRunning, activeMatch?.id, activeMatch?.clock.direction, activeMatch?.clockMode]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const appendEvent = useCallback(
    (match: Match, type: MatchEvent['type'], text: string, teamId?: string, pushTicker = true): Match => {
      const newEv: MatchEvent = {
        id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        type,
        text,
        teamId,
      };
      if (pushTicker) {
        onUpdateBroadcast(
          `[${match.matchCode}] ${text} // ${tournament.broadcast.tickerText.split('//').slice(-1)[0]?.trim() || 'SRB STUDIOS'}`
        );
      }
      return {
        ...match,
        events: [newEv, ...(match.events || [])].slice(0, 60),
      };
    },
    [onUpdateBroadcast, tournament.broadcast.tickerText]
  );

  const setClockPreset = useCallback(
    (
      mode: NonNullable<Match['clockMode']>,
      seconds: number,
      autoStart: boolean,
      label: string,
      spikePlanted = false,
      spikeSite?: 'A' | 'B' | 'C'
    ) => {
      if (!activeMatch) return;
      if (mode === 'spike') sfx.playSpikePlant();
      else sfx.playClick();

      const direction = mode === 'tech_pause' ? 'up' : 'down';
      setTimerSeconds(seconds);
      setTimerRunning(autoStart);

      let updated: Match = {
        ...activeMatch,
        clockMode: mode,
        spikePlanted,
        spikeSite: spikePlanted ? spikeSite || activeMatch.spikeSite || 'A' : undefined,
        status: mode === 'tech_pause' ? 'paused' : activeMatch.status === 'scheduled' ? 'live' : activeMatch.status,
        clock: {
          running: autoStart,
          seconds,
          initialSeconds: seconds,
          direction,
          label,
        },
      };

      if (mode === 'spike') {
        updated = appendEvent(updated, 'general', `SPIKE PLANTED ON SITE ${spikeSite || 'A'} — 45s DETONATION`, undefined, true);
      }
      onUpdateMatch(updated);
    },
    [activeMatch, appendEvent, onUpdateMatch]
  );

  const toggleTimer = useCallback(() => {
    if (!activeMatch) return;
    sfx.playClick();
    const nextState = !timerRunning;
    setTimerRunning(nextState);
    onUpdateMatch({
      ...activeMatch,
      clock: { ...activeMatch.clock, running: nextState, seconds: timerSeconds },
    });
  }, [activeMatch, onUpdateMatch, timerRunning, timerSeconds]);

  const recordRoundWin = useCallback(
    (winnerSlot: 1 | 2, reason: ValorantRoundWinReason = 'elim') => {
      if (!activeMatch) return;
      if (reason === 'spike_defused') sfx.playSpikeDefuse();
      else sfx.playScoreUp();

      const updatedMaps = [...activeMatch.maps];
      const baseMap = updatedMaps[currentMapIndex] || currentMap;

      const prevScore1 = baseMap.score1;
      const prevScore2 = baseMap.score2;
      const nextScore1 = winnerSlot === 1 ? prevScore1 + 1 : prevScore1;
      const nextScore2 = winnerSlot === 2 ? prevScore2 + 1 : prevScore2;
      const roundNumber = prevScore1 + prevScore2 + 1;

      const preRoundSides = resolveSidesForScore(baseMap.startingSideTeam1, prevScore1, prevScore2);
      const winnerSide = winnerSlot === 1 ? preRoundSides.team1Side : preRoundSides.team2Side;

      const roundLog: ValorantRoundLog = {
        round: roundNumber,
        winnerSlot,
        winnerSide,
        reason,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const nextPlayerStats: Record<string, ValorantPlayerMatchState> = {};
      if (baseMap.playerStats) {
        Object.entries(baseMap.playerStats).forEach(([pid, st]) => {
          nextPlayerStats[pid] = { ...st, alive: true };
        });
      }

      const mapWinnerSlot = getMapWinnerSlot(nextScore1, nextScore2);
      const nextMapStatus = mapWinnerSlot ? 'completed' : 'live';
      const mapWinnerTeamId =
        mapWinnerSlot === 1 ? activeMatch.team1Id : mapWinnerSlot === 2 ? activeMatch.team2Id : undefined;

      updatedMaps[currentMapIndex] = {
        ...baseMap,
        score1: nextScore1,
        score2: nextScore2,
        status: nextMapStatus,
        winnerTeamId: mapWinnerTeamId,
        roundHistory: [...(baseMap.roundHistory || []), roundLog],
        playerStats: Object.keys(nextPlayerStats).length > 0 ? nextPlayerStats : baseMap.playerStats,
      };

      let series1 = activeMatch.score1;
      let series2 = activeMatch.score2;
      let matchWinnerId = activeMatch.winnerId;
      let matchStatus: MatchStatus = activeMatch.status === 'scheduled' ? 'live' : activeMatch.status;

      if (mapWinnerSlot && baseMap.status !== 'completed') {
        if (mapWinnerSlot === 1) series1 += 1;
        else series2 += 1;

        const mapsToWin = Math.ceil(activeMatch.bestOf / 2);
        if (series1 >= mapsToWin) {
          matchWinnerId = activeMatch.team1Id;
          matchStatus = 'completed';
          sfx.playVictory();
          confetti({ particleCount: 140, spread: 85, origin: { y: 0.6 } });
        } else if (series2 >= mapsToWin) {
          matchWinnerId = activeMatch.team2Id;
          matchStatus = 'completed';
          sfx.playVictory();
          confetti({ particleCount: 140, spread: 85, origin: { y: 0.6 } });
        }
      }

      const postRoundSides = resolveSidesForScore(baseMap.startingSideTeam1, nextScore1, nextScore2);
      const winnerTeam = winnerSlot === 1 ? team1 : team2;
      const reasonText = getWinReasonMeta(reason).label;

      const nextClockSeconds = mapWinnerSlot ? 0 : 30;
      setTimerSeconds(nextClockSeconds);
      setTimerRunning(false);

      let nextMatch: Match = {
        ...activeMatch,
        maps: updatedMaps,
        score1: series1,
        score2: series2,
        winnerId: matchWinnerId,
        status: matchStatus,
        spikePlanted: false,
        spikeSite: undefined,
        team1Side: postRoundSides.team1Side,
        team2Side: postRoundSides.team2Side,
        clockMode: mapWinnerSlot ? 'round' : 'buy',
        clock: {
          running: false,
          seconds: nextClockSeconds,
          initialSeconds: nextClockSeconds,
          direction: 'down',
          label: mapWinnerSlot ? 'MAP FINAL' : 'BUY PHASE',
        },
      };

      nextMatch = appendEvent(
        nextMatch,
        'round_win',
        `R${roundNumber}: ${winnerTeam?.tag || `T${winnerSlot}`} won via ${reasonText} (${nextScore1}-${nextScore2} on ${baseMap.mapName})`,
        winnerTeam?.id,
        true
      );

      onUpdateMatch(nextMatch);
    },
    [activeMatch, appendEvent, currentMap, currentMapIndex, onUpdateMatch, team1, team2]
  );

  const undoLastRound = useCallback(() => {
    if (!activeMatch) return;
    const history = currentMap.roundHistory || [];
    if (history.length === 0 && currentMap.score1 === 0 && currentMap.score2 === 0) return;

    sfx.playClick();
    const updatedMaps = [...activeMatch.maps];
    const lastRound = history[history.length - 1];

    let nextS1 = currentMap.score1;
    let nextS2 = currentMap.score2;
    if (lastRound) {
      if (lastRound.winnerSlot === 1) nextS1 = Math.max(0, nextS1 - 1);
      else nextS2 = Math.max(0, nextS2 - 1);
    }

    const wasCompleted = currentMap.status === 'completed';
    let series1 = activeMatch.score1;
    let series2 = activeMatch.score2;
    if (wasCompleted) {
      if (currentMap.winnerTeamId === activeMatch.team1Id) series1 = Math.max(0, series1 - 1);
      else if (currentMap.winnerTeamId === activeMatch.team2Id) series2 = Math.max(0, series2 - 1);
    }

    updatedMaps[currentMapIndex] = {
      ...currentMap,
      score1: nextS1,
      score2: nextS2,
      status: 'live',
      winnerTeamId: undefined,
      roundHistory: history.slice(0, -1),
    };

    const sides = resolveSidesForScore(currentMap.startingSideTeam1, nextS1, nextS2);
    const nextMatch = appendEvent(
      {
        ...activeMatch,
        maps: updatedMaps,
        score1: series1,
        score2: series2,
        winnerId: undefined,
        status: 'live',
        team1Side: sides.team1Side,
        team2Side: sides.team2Side,
      },
      'general',
      `Operator reverted last round on ${currentMap.mapName} (${nextS1}-${nextS2})`,
      undefined,
      false
    );
    onUpdateMatch(nextMatch);
  }, [activeMatch, appendEvent, currentMap, currentMapIndex, onUpdateMatch]);

  const adjustMapScore = (teamSlot: 1 | 2, delta: number) => {
    if (!activeMatch) return;
    if (delta > 0) {
      recordRoundWin(teamSlot, 'elim');
      return;
    }
    sfx.playClick();
    const updatedMaps = [...activeMatch.maps];
    const target = { ...(updatedMaps[currentMapIndex] || currentMap) };
    if (teamSlot === 1) target.score1 = Math.max(0, target.score1 - 1);
    else target.score2 = Math.max(0, target.score2 - 1);
    target.status = 'live';
    target.winnerTeamId = undefined;
    updatedMaps[currentMapIndex] = target;
    onUpdateMatch({ ...activeMatch, maps: updatedMaps });
  };

  const adjustSeriesScore = (teamSlot: 1 | 2, delta: number) => {
    if (!activeMatch) return;
    if (delta > 0) sfx.playScoreUp();
    else sfx.playClick();

    const newScore1 = teamSlot === 1 ? Math.max(0, activeMatch.score1 + delta) : activeMatch.score1;
    const newScore2 = teamSlot === 2 ? Math.max(0, activeMatch.score2 + delta) : activeMatch.score2;
    const mapsToWin = Math.ceil(activeMatch.bestOf / 2);
    let winnerId: string | undefined = undefined;
    let newStatus: MatchStatus = activeMatch.status === 'completed' ? 'live' : activeMatch.status;

    if (newScore1 >= mapsToWin) {
      winnerId = activeMatch.team1Id;
      newStatus = 'completed';
      sfx.playVictory();
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
    } else if (newScore2 >= mapsToWin) {
      winnerId = activeMatch.team2Id;
      newStatus = 'completed';
      sfx.playVictory();
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
    }

    onUpdateMatch({
      ...activeMatch,
      score1: newScore1,
      score2: newScore2,
      winnerId,
      status: newStatus,
    });
  };

  const resetSeries = () => {
    sfx.playClick();
    onUpdateMatch({
      ...activeMatch,
      score1: 0,
      score2: 0,
      winnerId: undefined,
      status: 'scheduled',
      currentMapIndex: 0,
      maps: activeMatch.maps.map((m) => ({
        ...m,
        score1: 0,
        score2: 0,
        status: 'pending',
        roundHistory: [],
      })),
    });
  };

  const swapStartingSides = () => {
    if (!activeMatch) return;
    sfx.playClick();
    const updatedMaps = [...activeMatch.maps];
    const target = { ...(updatedMaps[currentMapIndex] || currentMap) };
    const nextStart1 = target.startingSideTeam1 === 'defense' ? 'attack' : 'defense';
    const nextStart2 = nextStart1 === 'attack' ? 'defense' : 'attack';
    target.startingSideTeam1 = nextStart1;
    target.startingSideTeam2 = nextStart2;
    updatedMaps[currentMapIndex] = target;

    const resolved = resolveSidesForScore(nextStart1, target.score1, target.score2);
    onUpdateMatch({
      ...activeMatch,
      maps: updatedMaps,
      team1Side: resolved.team1Side,
      team2Side: resolved.team2Side,
    });
  };

  const callTacticalTimeout = (slot: 1 | 2) => {
    if (!activeMatch) return;
    const team = slot === 1 ? team1 : team2;
    const currentLeft = slot === 1 ? activeMatch.team1TimeoutsLeft ?? 2 : activeMatch.team2TimeoutsLeft ?? 2;
    const nextLeft = Math.max(0, currentLeft - 1);

    sfx.playBuzzer();
    setTimerSeconds(60);
    setTimerRunning(true);

    let updated: Match = {
      ...activeMatch,
      clockMode: 'timeout',
      team1TimeoutsLeft: slot === 1 ? nextLeft : activeMatch.team1TimeoutsLeft ?? 2,
      team2TimeoutsLeft: slot === 2 ? nextLeft : activeMatch.team2TimeoutsLeft ?? 2,
      clock: {
        running: true,
        seconds: 60,
        initialSeconds: 60,
        direction: 'down',
        label: `TIMEOUT [${team?.tag || `T${slot}`}]`,
      },
    };
    updated = appendEvent(
      updated,
      'timeout',
      `${team?.name || `Team ${slot}`} called a 60s Tactical Timeout (${nextLeft} remaining)`,
      team?.id,
      true
    );
    onUpdateMatch(updated);
  };

  const team1Stats = useMemo(
    () => buildDefaultPlayerStats(team1, currentMap.playerStats),
    [team1, currentMap.playerStats]
  );
  const team2Stats = useMemo(
    () => buildDefaultPlayerStats(team2, currentMap.playerStats),
    [team2, currentMap.playerStats]
  );

  const updatePlayerMatchField = (playerId: string, patch: Partial<ValorantPlayerMatchState>) => {
    if (!activeMatch) return;
    const updatedMaps = [...activeMatch.maps];
    const baseMap = updatedMaps[currentMapIndex] || currentMap;
    const mergedAll: Record<string, ValorantPlayerMatchState> = {
      ...team1Stats,
      ...team2Stats,
      ...(baseMap.playerStats || {}),
    };
    const existing = mergedAll[playerId] || {
      playerId,
      agent: 'Jett',
      kills: 0,
      deaths: 0,
      assists: 0,
      ultPoints: 0,
      alive: true,
      credits: 3900,
      loadout: 'full' as ValorantLoadoutTier,
      weapon: 'Vandal',
      shield: 'heavy' as const,
    };
    mergedAll[playerId] = { ...existing, ...patch };
    updatedMaps[currentMapIndex] = { ...baseMap, playerStats: mergedAll };
    onUpdateMatch({ ...activeMatch, maps: updatedMaps });
  };

  const setTeamBuyTier = (slot: 1 | 2, tier: ValorantLoadoutTier, defaultCredits: number) => {
    if (!activeMatch) return;
    sfx.playClick();
    const targetTeam = slot === 1 ? team1 : team2;
    const updatedMaps = [...activeMatch.maps];
    const baseMap = updatedMaps[currentMapIndex] || currentMap;
    const mergedAll: Record<string, ValorantPlayerMatchState> = {
      ...team1Stats,
      ...team2Stats,
      ...(baseMap.playerStats || {}),
    };
    targetTeam?.roster.slice(0, 5).forEach((p) => {
      if (mergedAll[p.id]) {
        mergedAll[p.id] = {
          ...mergedAll[p.id],
          loadout: tier,
          credits: defaultCredits,
          weapon: tier === 'eco' ? 'Classic' : tier === 'half' ? 'Spectre' : 'Vandal',
          shield: tier === 'eco' ? 'none' : tier === 'half' ? 'light' : 'heavy',
        };
      }
    });
    updatedMaps[currentMapIndex] = {
      ...baseMap,
      team1BuyTier: slot === 1 ? tier : baseMap.team1BuyTier,
      team2BuyTier: slot === 2 ? tier : baseMap.team2BuyTier,
      playerStats: mergedAll,
    };
    onUpdateMatch({ ...activeMatch, maps: updatedMaps });
  };

  const resetAllAlive = () => {
    if (!activeMatch) return;
    sfx.playClick();
    const updatedMaps = [...activeMatch.maps];
    const baseMap = updatedMaps[currentMapIndex] || currentMap;
    const merged: Record<string, ValorantPlayerMatchState> = {
      ...team1Stats,
      ...team2Stats,
      ...(baseMap.playerStats || {}),
    };
    Object.keys(merged).forEach((pid) => {
      merged[pid] = { ...merged[pid], alive: true };
    });
    updatedMaps[currentMapIndex] = { ...baseMap, playerStats: merged };
    onUpdateMatch({ ...activeMatch, maps: updatedMaps, spikePlanted: false, spikeSite: undefined });
  };

  const handleCopyMatchReport = () => {
    if (!activeMatch) return;
    sfx.playClick();
    const md = generateVctMatchMarkdownReport(tournament, activeMatch);
    navigator.clipboard.writeText(md);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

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
      <div className="p-12 text-center text-slate-500 font-mono text-sm">
        NO ACTIVE MATCH CONFIGURED IN BRACKET
      </div>
    );
  }

  const clockInitial = Math.max(1, activeMatch.clock.initialSeconds || 100);
  const clockPct =
    activeMatch.clock.direction === 'up'
      ? 100
      : Math.min(100, Math.max(0, Math.round((timerSeconds / clockInitial) * 100)));

  const renderTeamRosterMatrix = (
    team: Team | undefined,
    slot: 1 | 2,
    statsMap: Record<string, ValorantPlayerMatchState>
  ) => {
    const side = slot === 1 ? sideState.team1Side : sideState.team2Side;
    const starters = team?.roster.slice(0, 5) || [];
    const buyTier = slot === 1 ? currentMap.team1BuyTier || 'full' : currentMap.team2BuyTier || 'full';

    return (
      <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/90 backdrop-blur-xl p-4 space-y-3 relative overflow-hidden">
        <div
          className="absolute top-0 left-0 right-0 h-1"
          style={{ backgroundColor: side === 'attack' ? '#ff4655' : '#00f0ff' }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
          <div className="flex items-center gap-2.5">
            <span
              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-black uppercase ${
                side === 'attack' ? 'bg-[#ff4655]/20 text-[#ff4655]' : 'bg-[#00f0ff]/15 text-[#00f0ff]'
              }`}
            >
              {side === 'attack' ? 'ATK' : 'DEF'}
            </span>
            <h3 className="font-teko text-2xl uppercase tracking-wide text-white leading-none">
              {team?.name || `Team ${slot}`}
            </h3>
          </div>

          <div className="flex items-center gap-1">
            {LOADOUT_TIERS.map((tier) => (
              <button
                key={tier.id}
                onClick={() => setTeamBuyTier(slot, tier.id, tier.credits)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border transition ${
                  buyTier === tier.id ? tier.color : 'text-slate-500 border-white/10 hover:text-slate-200'
                }`}
              >
                {tier.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {starters.map((p) => {
            const st = statsMap[p.id];
            const agentDef = getAgentDef(st?.agent) || VALORANT_AGENTS[0];
            const roleStyle = ROLE_META[agentDef.role];
            const ultPoints = st?.ultPoints || 0;
            const ultReady = ultPoints >= agentDef.ultCost;

            return (
              <div
                key={p.id}
                className={`rounded-xl border p-2.5 transition ${
                  st?.alive
                    ? 'bg-white/[0.03] border-white/10 hover:border-white/20'
                    : 'bg-black/40 border-rose-950/50 opacity-50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  {/* Real Agent Portrait + IGN + Weapon */}
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      onClick={() => updatePlayerMatchField(p.id, { alive: !st?.alive })}
                      title={st?.alive ? 'Mark Eliminated' : 'Revive Player'}
                      className="relative h-11 w-11 rounded-xl overflow-hidden border shrink-0 bg-[#07090f] transition"
                      style={{
                        borderColor: st?.alive ? agentDef.accent : '#881337',
                      }}
                    >
                      <img
                        src={agentDef.icon}
                        alt={agentDef.name}
                        className={`h-full w-full object-cover ${st?.alive ? '' : 'grayscale opacity-40'}`}
                      />
                      {!st?.alive && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                          <Skull className="h-4 w-4 text-rose-400" />
                        </div>
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-white truncate">{p.ign}</span>
                        <span
                          className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded border"
                          style={{ color: roleStyle.color, backgroundColor: roleStyle.bg, borderColor: roleStyle.border }}
                        >
                          {roleStyle.abbr}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-1">
                        <select
                          value={agentDef.name}
                          onChange={(e) => {
                            sfx.playClick();
                            updatePlayerMatchField(p.id, { agent: e.target.value, ultPoints: 0 });
                          }}
                          className="bg-[#07090f] border border-white/10 text-[11px] font-medium text-slate-200 rounded-md px-1.5 py-0.5 outline-none focus:border-[#ff4655]"
                        >
                          {VALORANT_AGENTS.map((ag) => (
                            <option key={ag.id} value={ag.name}>
                              {ag.name}
                            </option>
                          ))}
                        </select>

                        <select
                          value={st?.weapon || 'Vandal'}
                          onChange={(e) => updatePlayerMatchField(p.id, { weapon: e.target.value })}
                          className="bg-[#07090f] border border-white/10 text-[11px] font-mono text-[#00f0ff] rounded-md px-1.5 py-0.5 outline-none"
                        >
                          {VALORANT_WEAPONS.map((w) => (
                            <option key={w} value={w}>{w}</option>
                          ))}
                        </select>

                        <button
                          onClick={() => {
                            const nextShield = st?.shield === 'heavy' ? 'light' : st?.shield === 'light' ? 'none' : 'heavy';
                            updatePlayerMatchField(p.id, { shield: nextShield });
                          }}
                          className="px-1.5 py-0.5 rounded-md bg-[#07090f] border border-white/10 text-[10px] font-mono text-amber-300"
                        >
                          {st?.shield === 'none' ? '0' : st?.shield === 'light' ? '25' : '50'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* K / D / A */}
                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    {(['kills', 'deaths', 'assists'] as const).map((statKey) => (
                      <div key={statKey} className="flex items-center bg-black/50 border border-white/10 rounded-lg px-1.5 py-1 gap-1">
                        <span className="text-slate-500 uppercase text-[10px]">{statKey[0]}</span>
                        <button
                          onClick={() => updatePlayerMatchField(p.id, { [statKey]: Math.max(0, (st?.[statKey] || 0) - 1) })}
                          className="text-slate-400 hover:text-white"
                        >
                          -
                        </button>
                        <span className="text-white font-bold w-4 text-center tabular-nums">{st?.[statKey] || 0}</span>
                        <button
                          onClick={() => updatePlayerMatchField(p.id, { [statKey]: (st?.[statKey] || 0) + 1 })}
                          className="text-slate-400 hover:text-[#00f0ff]"
                        >
                          +
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ult Pips + Credits */}
                <div className="mt-2 pt-2 border-t border-white/[0.05] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[9px] font-mono text-slate-500">ULT</span>
                    {Array.from({ length: agentDef.ultCost }).map((_, orbIdx) => {
                      const filled = orbIdx < ultPoints;
                      return (
                        <button
                          key={orbIdx}
                          onClick={() => {
                            const nextVal = orbIdx + 1 === ultPoints ? orbIdx : orbIdx + 1;
                            updatePlayerMatchField(p.id, { ultPoints: nextVal });
                          }}
                          className={`h-2.5 w-2.5 rotate-45 border transition ${
                            ultReady
                              ? 'bg-amber-400 border-amber-200 shadow-[0_0_8px_#f59e0b]'
                              : filled
                              ? 'bg-[#00f0ff] border-cyan-200'
                              : 'bg-black/60 border-slate-600 hover:border-slate-400'
                          }`}
                        />
                      );
                    })}
                    {ultReady && (
                      <span className="ml-1 text-[9px] font-mono font-black text-amber-300 animate-pulse">
                        READY
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 font-mono text-[11px]">
                    <span className="text-emerald-400 font-bold">$</span>
                    <input
                      type="number"
                      step={100}
                      min={0}
                      max={9000}
                      value={st?.credits ?? 3900}
                      onChange={(e) =>
                        updatePlayerMatchField(p.id, { credits: Math.max(0, Math.min(9000, Number(e.target.value))) })
                      }
                      className="w-16 bg-black/50 border border-white/10 rounded-md px-1.5 py-0.5 text-right text-emerald-300 font-bold outline-none"
                    />
                  </div>
                </div>
              </div>
            );
          })}
          {starters.length === 0 && (
            <div className="text-center py-6 text-xs font-mono text-slate-500">
              Assign roster athletes in Rosters & Athletes tab
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col p-4 lg:p-6 space-y-5 max-w-[1680px] mx-auto">
      {/* Top Fixture Selector & Quick Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#ff4655]/15 border border-[#ff4655]/40 flex items-center justify-center text-[#ff4655]">
            <Swords className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-teko text-3xl uppercase tracking-wider text-white leading-none">
              LIVE ARENA <span className="text-[#ff4655]">DIRECTOR CONSOLE</span>
            </h2>
            <p className="text-xs font-mono text-slate-400">
              {activeMatch.matchCode} · {activeMatch.station || 'Main Stage'} · BO{activeMatch.bestOf}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeMatch.id}
            onChange={(e) => onSelectMatch(e.target.value)}
            className="bg-[#0d111b] border border-white/10 text-white px-3 py-2 rounded-xl font-mono text-xs outline-none focus:border-[#ff4655]"
          >
            {allMatches.map((m) => {
              const t1 = tournament.teams.find((t) => t.id === m.team1Id);
              const t2 = tournament.teams.find((t) => t.id === m.team2Id);
              return (
                <option key={m.id} value={m.id}>
                  [{m.matchCode}] {t1?.tag || 'TBD'} vs {t2?.tag || 'TBD'} ({m.status.toUpperCase()})
                </option>
              );
            })}
          </select>

          <select
            value={activeMatch.status}
            onChange={(e) => {
              sfx.playClick();
              const nextStatus = e.target.value as MatchStatus;
              if (nextStatus === 'live' && (activeMatch.clockMode === 'tech_pause' || activeMatch.clockMode === 'timeout')) {
                const resumeSecs = savedRoundSecondsRef.current ?? 100;
                savedRoundSecondsRef.current = null;
                setTimerSeconds(resumeSecs);
                setTimerRunning(true);
                onUpdateMatch({
                  ...activeMatch,
                  status: nextStatus,
                  clockMode: 'round',
                  techPauseReason: undefined,
                  clock: { running: true, seconds: resumeSecs, initialSeconds: 100, direction: 'down', label: 'ROUND' },
                });
              } else if (nextStatus === 'paused') {
                if (activeMatch.clockMode !== 'tech_pause') {
                  savedRoundSecondsRef.current = timerSeconds;
                }
                setTimerSeconds(0);
                setTimerRunning(true);
                onUpdateMatch({
                  ...activeMatch,
                  status: nextStatus,
                  clockMode: 'tech_pause',
                  techPauseReason: techReasonInput,
                  clock: { running: true, seconds: 0, initialSeconds: 0, direction: 'up', label: 'TECH PAUSE' },
                });
              } else {
                onUpdateMatch({ ...activeMatch, status: nextStatus });
              }
            }}
            className="bg-[#0d111b] border border-white/10 text-amber-300 px-3 py-2 rounded-xl font-mono text-xs font-bold uppercase outline-none focus:border-[#ff4655]"
          >
            <option value="scheduled">SCHEDULED</option>
            <option value="veto">VETO</option>
            <option value="warmup">WARMUP</option>
            <option value="live">LIVE</option>
            <option value="paused">TECH PAUSE</option>
            <option value="completed">COMPLETED</option>
          </select>

          <button
            onClick={handleCopyMatchReport}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/10 bg-[#0d111b] hover:border-[#ff4655] text-xs font-mono font-bold text-slate-200 transition"
          >
            {copiedReport ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-[#ff4655]" />}
            <span>{copiedReport ? 'COPIED' : 'EXPORT MD'}</span>
          </button>
        </div>
      </div>

      {/* Main 12-Col Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left 8 Columns: Cinematic Hero + Clean Sub-Views */}
        <div className="xl:col-span-8 flex flex-col gap-5">
          {/* CINEMATIC MATCH HERO STAGE */}
          <div className="rounded-2xl border border-white/10 bg-[#0b0e17] overflow-hidden relative shadow-2xl">
            {/* Background Valorant Map Splash Art */}
            <img
              src={mapDef.splash}
              alt={mapDef.name}
              className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(circle at 12% 50%, ${team1?.color || '#ff4655'}28, transparent 42%), radial-gradient(circle at 88% 50%, ${team2?.color || '#00f0ff'}28, transparent 42%), linear-gradient(180deg, rgba(8,10,16,0.72) 0%, rgba(8,10,16,0.96) 100%)`,
              }}
            />

            <div className="relative z-10 p-5 sm:p-6 space-y-5">
              {/* Top Meta Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-full bg-black/50 border border-white/10 text-white font-bold">
                    MAP {currentMapIndex + 1}/{activeMatch.bestOf} · {currentMap.mapName.toUpperCase()}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full border font-bold ${
                      phaseStatus.accent === 'red'
                        ? 'bg-[#ff4655]/25 text-rose-200 border-[#ff4655]/60 animate-pulse'
                        : phaseStatus.accent === 'amber'
                        ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                        : 'bg-[#00f0ff]/15 text-cyan-200 border-[#00f0ff]/40'
                    }`}
                  >
                    {phaseStatus.label}
                  </span>
                </div>

                {activeMatch.spikePlanted && (
                  <span className="px-3 py-1 rounded-full bg-[#ff4655] text-white font-mono text-xs font-black animate-pulse flex items-center gap-1.5 shadow-[0_0_24px_rgba(255,70,85,0.7)]">
                    <Bomb className="h-3.5 w-3.5" />
                    SPIKE PLANTED — SITE {activeMatch.spikeSite || 'A'}
                  </span>
                )}
              </div>

              {/* Dual Team Arena */}
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
                {/* Team 1 */}
                <div className="sm:col-span-5 flex flex-col items-center sm:items-end text-center sm:text-right">
                  <div className="flex items-center gap-3.5">
                    <div>
                      <span
                        className={`text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded-full border ${
                          sideState.team1Side === 'attack'
                            ? 'bg-[#ff4655]/20 text-[#ff4655] border-[#ff4655]/40'
                            : 'bg-[#00f0ff]/15 text-[#00f0ff] border-[#00f0ff]/40'
                        }`}
                      >
                        {sideState.team1Side === 'attack' ? 'ATTACK' : 'DEFENSE'}
                      </span>
                      <h3 className="font-teko text-4xl text-white uppercase tracking-wide leading-none mt-1">
                        {team1?.name || 'TEAM 1'}
                      </h3>
                      <div className="flex items-center justify-center sm:justify-end gap-1.5 mt-1">
                        <span className="text-[10px] font-mono text-slate-400">TO</span>
                        {[0, 1].map((pip) => (
                          <button
                            key={pip}
                            onClick={() => callTacticalTimeout(1)}
                            className={`h-2 w-5 rounded-full transition ${
                              pip < (activeMatch.team1TimeoutsLeft ?? 2) ? 'bg-amber-400' : 'bg-white/10'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center font-black text-xl text-white border-2 shrink-0 shadow-2xl overflow-hidden bg-black/50"
                      style={{ borderColor: team1?.color || '#ff4655' }}
                    >
                      {team1?.logo ? <img src={team1.logo} alt="" className="w-full h-full object-cover" /> : team1?.tag}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-4">
                    <button
                      onClick={() => adjustMapScore(1, -1)}
                      className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-300 flex items-center justify-center"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <div className="font-teko text-7xl font-bold text-white leading-none tabular-nums min-w-[56px] text-center">
                      {currentMap.score1}
                    </div>
                    <button
                      onClick={() => recordRoundWin(1, 'elim')}
                      className="w-10 h-10 rounded-xl bg-[#ff4655] hover:bg-[#ff5a67] text-white flex items-center justify-center shadow-[0_0_20px_rgba(255,70,85,0.4)]"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap justify-center sm:justify-end gap-1.5 mt-2.5">
                    <button
                      onClick={() => recordRoundWin(1, 'elim')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-300"
                    >
                      +ELIM
                    </button>
                    {sideState.team1Side === 'attack' ? (
                      <button
                        onClick={() => recordRoundWin(1, 'spike_detonated')}
                        className="px-2.5 py-1 rounded-lg bg-[#ff4655]/15 hover:bg-[#ff4655]/25 border border-[#ff4655]/40 text-[10px] font-mono font-bold text-[#ff4655]"
                      >
                        +DETONATE
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => recordRoundWin(1, 'spike_defused')}
                          className="px-2.5 py-1 rounded-lg bg-[#00f0ff]/15 hover:bg-[#00f0ff]/25 border border-[#00f0ff]/40 text-[10px] font-mono font-bold text-[#00f0ff]"
                        >
                          +DEFUSE
                        </button>
                        <button
                          onClick={() => recordRoundWin(1, 'time')}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-[10px] font-mono font-bold text-amber-300"
                        >
                          +TIME
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Center Chronometer & Series */}
                <div className="sm:col-span-2 flex flex-col items-center justify-center">
                  <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">SERIES</div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => adjustSeriesScore(1, -1)} className="text-xs text-slate-500 hover:text-white">-</button>
                    <div className="font-teko text-4xl text-[#ffbe1a] font-bold leading-none tabular-nums">
                      {activeMatch.score1} - {activeMatch.score2}
                    </div>
                    <button onClick={() => adjustSeriesScore(2, -1)} className="text-xs text-slate-500 hover:text-white">-</button>
                  </div>
                  <div className="flex items-center gap-2 text-[9px] font-mono text-slate-500 mb-3">
                    <button onClick={() => adjustSeriesScore(1, 1)} className="hover:text-white">+T1</button>
                    <span>•</span>
                    <button onClick={() => adjustSeriesScore(2, 1)} className="hover:text-white">+T2</button>
                    <span>•</span>
                    <button onClick={resetSeries} className="text-rose-400 hover:text-rose-300">RESET</button>
                  </div>

                  <div
                    className={`w-full max-w-[152px] rounded-2xl px-3 py-2.5 border flex flex-col items-center backdrop-blur-md ${
                      activeMatch.spikePlanted
                        ? 'bg-rose-950/70 border-[#ff4655] shadow-[0_0_24px_rgba(255,70,85,0.45)]'
                        : 'bg-black/60 border-white/15'
                    }`}
                  >
                    <span className="text-[9px] font-mono uppercase tracking-wider text-slate-300">
                      {activeMatch.clock.label || 'ROUND CLOCK'}
                    </span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span
                        className={`font-mono text-2xl font-black tabular-nums ${
                          activeMatch.spikePlanted ? 'text-[#ff4655]' : timerRunning ? 'text-[#00f0ff]' : 'text-white'
                        }`}
                      >
                        {formatTime(timerSeconds)}
                      </span>
                      <button onClick={toggleTimer} className="text-slate-200 hover:text-white">
                        {timerRunning ? <Pause className="h-4 w-4 text-amber-400" /> : <Play className="h-4 w-4 text-emerald-400" />}
                      </button>
                    </div>
                    <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-2">
                      <div
                        className={`h-full transition-all duration-300 ${
                          activeMatch.spikePlanted ? 'bg-[#ff4655]' : 'bg-[#00f0ff]'
                        }`}
                        style={{ width: `${clockPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Team 2 */}
                <div className="sm:col-span-5 flex flex-col items-center sm:items-start text-center sm:text-left">
                  <div className="flex items-center gap-3.5 flex-row-reverse sm:flex-row">
                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center font-black text-xl text-white border-2 shrink-0 shadow-2xl overflow-hidden bg-black/50"
                      style={{ borderColor: team2?.color || '#00f0ff' }}
                    >
                      {team2?.logo ? <img src={team2.logo} alt="" className="w-full h-full object-cover" /> : team2?.tag}
                    </div>

                    <div>
                      <span
                        className={`text-[10px] font-mono font-black uppercase px-2 py-0.5 rounded-full border ${
                          sideState.team2Side === 'attack'
                            ? 'bg-[#ff4655]/20 text-[#ff4655] border-[#ff4655]/40'
                            : 'bg-[#00f0ff]/15 text-[#00f0ff] border-[#00f0ff]/40'
                        }`}
                      >
                        {sideState.team2Side === 'attack' ? 'ATTACK' : 'DEFENSE'}
                      </span>
                      <h3 className="font-teko text-4xl text-white uppercase tracking-wide leading-none mt-1">
                        {team2?.name || 'TEAM 2'}
                      </h3>
                      <div className="flex items-center justify-center sm:justify-start gap-1.5 mt-1">
                        {[0, 1].map((pip) => (
                          <button
                            key={pip}
                            onClick={() => callTacticalTimeout(2)}
                            className={`h-2 w-5 rounded-full transition ${
                              pip < (activeMatch.team2TimeoutsLeft ?? 2) ? 'bg-amber-400' : 'bg-white/10'
                            }`}
                          />
                        ))}
                        <span className="text-[10px] font-mono text-slate-400">TO</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-4">
                    <button
                      onClick={() => recordRoundWin(2, 'elim')}
                      className="w-10 h-10 rounded-xl bg-[#ff4655] hover:bg-[#ff5a67] text-white flex items-center justify-center shadow-[0_0_20px_rgba(255,70,85,0.4)]"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                    <div className="font-teko text-7xl font-bold text-white leading-none tabular-nums min-w-[56px] text-center">
                      {currentMap.score2}
                    </div>
                    <button
                      onClick={() => adjustMapScore(2, -1)}
                      className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-300 flex items-center justify-center"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 mt-2.5">
                    <button
                      onClick={() => recordRoundWin(2, 'elim')}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[10px] font-mono font-bold text-emerald-300"
                    >
                      +ELIM
                    </button>
                    {sideState.team2Side === 'attack' ? (
                      <button
                        onClick={() => recordRoundWin(2, 'spike_detonated')}
                        className="px-2.5 py-1 rounded-lg bg-[#ff4655]/15 hover:bg-[#ff4655]/25 border border-[#ff4655]/40 text-[10px] font-mono font-bold text-[#ff4655]"
                      >
                        +DETONATE
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => recordRoundWin(2, 'spike_defused')}
                          className="px-2.5 py-1 rounded-lg bg-[#00f0ff]/15 hover:bg-[#00f0ff]/25 border border-[#00f0ff]/40 text-[10px] font-mono font-bold text-[#00f0ff]"
                        >
                          +DEFUSE
                        </button>
                        <button
                          onClick={() => recordRoundWin(2, 'time')}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-[10px] font-mono font-bold text-amber-300"
                        >
                          +TIME
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Clock Presets + Map Switcher + Round History Strip */}
              <div className="pt-4 border-t border-white/10 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setClockPreset('buy', 30, true, 'BUY PHASE')}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-amber-300 font-bold"
                    >
                      BUY 0:30
                    </button>
                    <button
                      onClick={() => setClockPreset('round', 100, true, 'ROUND LIVE')}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[#00f0ff] font-bold"
                    >
                      ROUND 1:40
                    </button>
                    {(['A', 'B', ...(mapDef.sites === 3 ? ['C'] : [])] as ('A' | 'B' | 'C')[]).map((site) => (
                      <button
                        key={site}
                        onClick={() => setClockPreset('spike', 45, true, `SPIKE ${site}`, true, site)}
                        className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                          activeMatch.spikePlanted && activeMatch.spikeSite === site
                            ? 'bg-[#ff4655] text-white border-[#ff4655]'
                            : 'bg-[#ff4655]/15 hover:bg-[#ff4655]/30 text-[#ff4655] border-[#ff4655]/40'
                        }`}
                      >
                        PLANT {site}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {activeMatch.maps.map((m, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          sfx.playClick();
                          onUpdateMatch({ ...activeMatch, currentMapIndex: idx });
                        }}
                        className={`px-2.5 py-1 rounded-lg font-bold border transition ${
                          currentMapIndex === idx
                            ? 'bg-[#ff4655] text-white border-[#ff4655]'
                            : 'bg-white/[0.04] text-slate-300 border-white/10 hover:text-white'
                        }`}
                      >
                        {m.mapName} ({m.score1}-{m.score2})
                      </button>
                    ))}
                    <button
                      onClick={() => {
                        sfx.playClick();
                        onUpdateMatch({
                          ...activeMatch,
                          team1Id: activeMatch.team2Id,
                          team2Id: activeMatch.team1Id,
                          score1: activeMatch.score2,
                          score2: activeMatch.score1,
                          maps: activeMatch.maps.map((m) => ({
                            ...m,
                            score1: m.score2,
                            score2: m.score1,
                            startingSideTeam1:
                              m.startingSideTeam1 === 'attack'
                                ? 'defense'
                                : m.startingSideTeam1 === 'defense'
                                  ? 'attack'
                                  : undefined,
                            startingSideTeam2:
                              m.startingSideTeam2 === 'attack'
                                ? 'defense'
                                : m.startingSideTeam2 === 'defense'
                                  ? 'attack'
                                  : undefined,
                          })),
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-amber-300 flex items-center gap-1"
                    >
                      <ArrowRightLeft className="h-3 w-3" />
                      <span>SWAP TEAMS</span>
                    </button>
                    <button
                      onClick={swapStartingSides}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-slate-200 flex items-center gap-1"
                    >
                      <ArrowRightLeft className="h-3 w-3 text-[#00f0ff]" />
                      <span>SIDES</span>
                    </button>
                    <button
                      onClick={undoLastRound}
                      disabled={!currentMap.roundHistory?.length}
                      className="px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 border border-white/10 text-amber-300 disabled:opacity-35 flex items-center gap-1"
                    >
                      <Undo2 className="h-3 w-3" />
                      <span>UNDO</span>
                    </button>
                  </div>
                </div>

                {/* Round History Ribbon */}
                {currentMap.roundHistory && currentMap.roundHistory.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {currentMap.roundHistory.map((r, i) => {
                      const meta = getWinReasonMeta(r.reason);
                      const isHalfBoundary = r.round === 12 || r.round === 24;
                      const winnerTag = r.winnerSlot === 1 ? team1?.tag || 'T1' : team2?.tag || 'T2';
                      return (
                        <React.Fragment key={`${r.round}-${i}`}>
                          <div
                            className={`flex flex-col items-center justify-center px-1.5 py-1 rounded-lg border text-[9px] font-mono min-w-[38px] ${
                              r.winnerSide === 'attack'
                                ? 'bg-[#ff4655]/15 border-[#ff4655]/40 text-rose-200'
                                : 'bg-[#00f0ff]/15 border-[#00f0ff]/40 text-cyan-200'
                            }`}
                          >
                            <span className="text-[8px] opacity-70">R{r.round}</span>
                            <span className="font-black leading-tight">{winnerTag}</span>
                            <span className="text-[8px]" style={{ color: meta.color }}>
                              {meta.short}
                            </span>
                          </div>
                          {isHalfBoundary && (
                            <div className="flex items-center px-1.5 text-[9px] font-mono font-bold text-amber-400">
                              {r.round === 12 ? 'HALF' : 'OT'}
                            </div>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Clean Sub-View Segmented Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-white/10 bg-[#0b0e17] p-1">
              {[
                { id: 'lineups', label: '5v5 Agent Lineups', icon: Users },
                { id: 'radar', label: 'Map Radar & Economy', icon: MapIcon },
                { id: 'telemetry', label: 'Lobby & Telemetry', icon: Sliders },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = subView === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      sfx.playClick();
                      setSubView(tab.id as 'lineups' | 'radar' | 'telemetry');
                    }}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      active
                        ? 'bg-[#ff4655] text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={resetAllAlive}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 bg-[#0b0e17] hover:border-emerald-400/50 text-xs font-mono text-emerald-300 transition"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>REVIVE ALL 10</span>
            </button>
          </div>

          {/* Sub-View 1: 5v5 Lineup Cards */}
          {subView === 'lineups' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {renderTeamRosterMatrix(team1, 1, team1Stats)}
              {renderTeamRosterMatrix(team2, 2, team2Stats)}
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
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/90 backdrop-blur-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
              <div className="space-y-2">
                <label className="text-[10px] text-slate-400 uppercase flex items-center gap-1.5">
                  <Server className="h-3.5 w-3.5 text-[#00f0ff]" /> RIOT SERVER REGION
                </label>
                <select
                  value={activeMatch.serverRegion || VALORANT_SERVERS[0]}
                  onChange={(e) => onUpdateMatch({ ...activeMatch, serverRegion: e.target.value })}
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-[#00f0ff]"
                >
                  {VALORANT_SERVERS.map((srv) => (
                    <option key={srv} value={srv}>{srv}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] text-slate-400 uppercase flex items-center gap-1.5">
                  <KeyRound className="h-3.5 w-3.5 text-amber-400" /> CUSTOM LOBBY CODE
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. VCT-4829"
                    value={activeMatch.lobbyCode || ''}
                    onChange={(e) => onUpdateMatch({ ...activeMatch, lobbyCode: e.target.value.toUpperCase() })}
                    className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-amber-300 font-bold outline-none focus:border-amber-400"
                  />
                  <button
                    onClick={() => {
                      sfx.playClick();
                      const code = `VCT-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
                      onUpdateMatch({ ...activeMatch, lobbyCode: code });
                    }}
                    className="px-3 py-2 rounded-xl bg-white/[0.06] border border-white/10 text-white hover:bg-white/10"
                  >
                    GENERATE
                  </button>
                </div>
              </div>

              <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                <button
                  onClick={() => setHotkeysEnabled(!hotkeysEnabled)}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-bold transition ${
                    hotkeysEnabled
                      ? 'bg-[#00f0ff]/15 border-[#00f0ff]/40 text-[#00f0ff]'
                      : 'bg-white/[0.04] border-white/10 text-slate-500'
                  }`}
                >
                  <Keyboard className="h-3.5 w-3.5" />
                  <span>OPERATOR HOTKEYS {hotkeysEnabled ? 'ENABLED' : 'DISABLED'}</span>
                </button>
                <div className="text-[11px] text-slate-400 flex items-center gap-3">
                  <span><strong className="text-white">[1]/[2]</strong> Round Win</span>
                  <span><strong className="text-[#ff4655]">[S]</strong> Plant Spike</span>
                  <span><strong className="text-[#00f0ff]">[Space]</strong> Clock</span>
                  <span><strong className="text-amber-300">[Z]</strong> Undo</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right 4 Columns: Studio Dock */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          <ProgramOutputMonitor tournament={tournament} onSwitchScene={onSwitchOverlay} />

          {/* Timeouts & Tech Pause Card */}
          <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/90 backdrop-blur-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
                Timeouts & Tech Pause
              </span>
              <Clock className="h-3.5 w-3.5 text-slate-500" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => callTacticalTimeout(1)}
                className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition"
              >
                <div className="text-[10px] font-mono text-amber-400 font-bold">TIMEOUT [{team1?.tag || 'T1'}]</div>
                <div className="text-xs font-bold text-white mt-0.5">{activeMatch.team1TimeoutsLeft ?? 2} Left · 60s</div>
              </button>

              <button
                onClick={() => callTacticalTimeout(2)}
                className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left transition"
              >
                <div className="text-[10px] font-mono text-amber-400 font-bold">TIMEOUT [{team2?.tag || 'T2'}]</div>
                <div className="text-xs font-bold text-white mt-0.5">{activeMatch.team2TimeoutsLeft ?? 2} Left · 60s</div>
              </button>
            </div>

            <div className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={techReasonInput}
                onChange={(e) => setTechReasonInput(e.target.value)}
                className="flex-1 bg-black/50 border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-400"
              />
              <button
                onClick={() => {
                  sfx.playBuzzer();
                  if (activeMatch.clockMode !== 'tech_pause') {
                    savedRoundSecondsRef.current = timerSeconds;
                  }
                  setTimerSeconds(0);
                  setTimerRunning(true);
                  let next: Match = {
                    ...activeMatch,
                    clockMode: 'tech_pause',
                    status: 'paused',
                    techPauseReason: techReasonInput,
                    clock: { running: true, seconds: 0, initialSeconds: 0, direction: 'up', label: 'TECH PAUSE' },
                  };
                  next = appendEvent(next, 'tech_pause', `TECH PAUSE: ${techReasonInput}`, undefined, true);
                  onUpdateMatch(next);
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold"
              >
                PAUSE
              </button>
              <button
                onClick={() => {
                  sfx.playClick();
                  setTimerSeconds(600);
                  setTimerRunning(true);
                  let next: Match = {
                    ...activeMatch,
                    clockMode: 'break' as any,
                    status: 'paused',
                    clock: { running: true, seconds: 600, initialSeconds: 600, direction: 'down', label: 'BREAK' },
                  };
                  next = appendEvent(next, 'general', 'MATCH BREAK STARTED (10:00)', undefined, true);
                  onUpdateMatch(next);
                }}
                className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold"
              >
                BREAK 10M
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <button
                onClick={() => {
                  sfx.playGavel();
                  onUpdateMatch(appendEvent(activeMatch, 'ace', 'ACE PLAY RECORDED!', undefined, true));
                }}
                className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left"
              >
                <span className="text-[9px] font-mono text-[#00f0ff] block">SFX + LOG</span>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <Target className="h-3.5 w-3.5 text-[#00f0ff]" /> ACE
                </span>
              </button>

              <button
                onClick={() => {
                  sfx.playGavel();
                  onUpdateMatch(appendEvent(activeMatch, 'clutch', 'CLUTCH PLAY RECORDED!', undefined, true));
                }}
                className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left"
              >
                <span className="text-[9px] font-mono text-amber-400 block">SFX + LOG</span>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <Target className="h-3.5 w-3.5 text-amber-400" /> CLUTCH
                </span>
              </button>

              <button
                onClick={() => {
                  sfx.playVictory();
                  confetti({ particleCount: 110, spread: 75, origin: { y: 0.6 } });
                  onUpdateMatch(appendEvent(activeMatch, 'general', 'CHAMPIONSHIP VICTORY CEREMONY', undefined, true));
                }}
                className="p-2.5 rounded-xl bg-[#ff4655]/15 hover:bg-[#ff4655]/25 border border-[#ff4655]/40 text-left"
              >
                <span className="text-[9px] font-mono text-[#ff4655] block">CEREMONY</span>
                <span className="text-xs font-bold text-white flex items-center gap-1">
                  <RotateCcw className="h-3.5 w-3.5 text-[#ff4655]" /> VICTORY FX
                </span>
              </button>
            </div>
          </div>

          {/* Live Match Timeline & Ticker Push */}
          <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/90 backdrop-blur-xl flex flex-col flex-1 min-h-[260px] overflow-hidden">
            <div className="p-3.5 border-b border-white/[0.06] flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white">
              <span className="flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 text-[#ff4655]" />
                Broadcast Ticker & Feed
              </span>
              <span className="text-[10px] font-mono text-[#00f0ff]">LIVE</span>
            </div>

            <div className="p-3 border-b border-white/[0.06]">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Push ticker to OBS Scorebug..."
                  value={customEventText}
                  onChange={(e) => setCustomEventText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customEventText.trim()) {
                      onUpdateMatch(appendEvent(activeMatch, 'general', customEventText.trim(), undefined, true));
                      setCustomEventText('');
                    }
                  }}
                  className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-[#ff4655]"
                />
                <button
                  onClick={() => {
                    if (customEventText.trim()) {
                      onUpdateMatch(appendEvent(activeMatch, 'general', customEventText.trim(), undefined, true));
                      setCustomEventText('');
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#ff4655] hover:bg-[#ff5a67] text-white text-xs font-bold transition"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[320px]">
              {activeMatch.events && activeMatch.events.length > 0 ? (
                activeMatch.events.map((ev) => (
                  <div key={ev.id} className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] font-mono text-xs">
                    <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                      <span className="text-[#00f0ff] uppercase font-bold">{ev.type}</span>
                      <span>{ev.timestamp}</span>
                    </div>
                    <div className="text-white font-sans font-medium text-xs">{ev.text}</div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-slate-500 font-mono text-xs">
                  NO EVENTS RECORDED YET
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
