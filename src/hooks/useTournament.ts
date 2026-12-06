import { useState, useCallback, useEffect, useMemo } from 'react';
import { Tournament, Match, Team, MatchStatus, MatchEvent, ValorantRoundWinReason, ValorantLoadoutTier, ValorantPlayerMatchState, BroadcastSettings, GameTitle } from '../types/tournament';
import { syncManager } from '../utils/broadcastSync';
import { resolveSidesForScore, getMapWinnerSlot, getValorantPhaseStatus, getWinReasonMeta, buildDefaultPlayerStats, generateVctMatchMarkdownReport } from '../utils/valorantEngine';
import { VALORANT_AGENTS, VALORANT_SERVERS, VALORANT_WEAPONS, ROLE_META, getAgentDef } from '../data/valorantCatalog';
import { sfx } from '../utils/soundEffects';
import confetti from 'canvas-confetti';

interface UseTournamentOptions {
  initialTournament?: Tournament;
  onBroadcastUpdate?: (ticker: string) => void;
  onOverlaySwitch?: (overlay: BroadcastSettings['activeOverlay']) => void;
}

interface UseTournamentReturn {
  tournament: Tournament;
  activeMatch: Match | null;
  team1: Team | undefined;
  team2: Team | undefined;
  currentMapIndex: number;
  currentMap: Match['maps'][0];
  sideState: ReturnType<typeof resolveSidesForScore>;
  phaseStatus: ReturnType<typeof getValorantPhaseStatus>;
  timerSeconds: number;
  timerRunning: boolean;
  setTimerSeconds: (s: number) => void;
  setTimerRunning: (r: boolean) => void;
  hotkeysEnabled: boolean;
  setHotkeysEnabled: (e: boolean) => void;
  techReasonInput: string;
  setTechReasonInput: (s: string) => void;
  subView: 'lineups' | 'radar' | 'telemetry';
  setSubView: (v: 'lineups' | 'radar' | 'telemetry') => void;
  copiedReport: boolean;
  setCopiedReport: (c: boolean) => void;
  customEventText: string;
  setCustomEventText: (t: string) => void;
  allMatches: Match[];
  team1Stats: Record<string, ValorantPlayerMatchState>;
  team2Stats: Record<string, ValorantPlayerMatchState>;
  formatTime: (secs: number) => string;
  clockInitial: number;
  clockPct: number;
  saveTournamentState: (updated: Tournament) => void;
  handleUpdateMatch: (match: Match) => void;
  handleSelectMatch: (matchId: string) => void;
  handleUpdateBroadcast: (ticker: string) => void;
  recordRoundWin: (winnerSlot: 1 | 2, reason?: ValorantRoundWinReason) => void;
  undoLastRound: () => void;
  adjustMapScore: (teamSlot: 1 | 2, delta: number) => void;
  adjustSeriesScore: (teamSlot: 1 | 2, delta: number) => void;
  swapStartingSides: () => void;
  callTacticalTimeout: (slot: 1 | 2) => void;
  setClockPreset: (mode: NonNullable<Match['clockMode']>, seconds: number, autoStart: boolean, label: string, spikePlanted?: boolean, spikeSite?: 'A' | 'B' | 'C') => void;
  toggleTimer: () => void;
  updatePlayerMatchField: (playerId: string, patch: Partial<ValorantPlayerMatchState>) => void;
  setTeamBuyTier: (slot: 1 | 2, tier: ValorantLoadoutTier, defaultCredits: number) => void;
  resetAllAlive: () => void;
  handleCopyMatchReport: () => void;
  handleResetToDefault: () => void;
  DEFAULT_TOURNAMENT: Tournament;
}

export function useTournament({
  initialTournament,
  onBroadcastUpdate,
  onOverlaySwitch,
}: UseTournamentOptions = {}): UseTournamentReturn {
  const [tournament, setTournament] = useState<Tournament>(() => {
    const saved = syncManager.loadTournament();
    return saved || initialTournament || ({} as Tournament);
  });

  const [activeTab, setActiveTab] = useState<string>('command');
  const [subView, setSubView] = useState<'lineups' | 'radar' | 'telemetry'>('lineups');
  const [customEventText, setCustomEventText] = useState('');
  const [timerSeconds, setTimerSeconds] = useState(100);
  const [timerRunning, setTimerRunning] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [hotkeysEnabled, setHotkeysEnabled] = useState(true);
  const [techReasonInput, setTechReasonInput] = useState('Observer / Network Check');

  // Multi-tab synchronization via BroadcastChannel & LocalStorage
  useEffect(() => {
    const unsubscribe = syncManager.subscribe((updated) => {
      setTournament(updated);
    });
    return () => unsubscribe();
  }, []);

  // Save changes to persistent storage and broadcast
  const saveTournamentState = useCallback((updated: Tournament) => {
    setTournament(updated);
    syncManager.saveTournament(updated);
  }, []);

  // Derived state
  const allMatches: Match[] = useMemo(() => tournament.rounds.flatMap((r) => r.matches), [tournament]);
  const activeMatch = useMemo(() => allMatches.find((m) => m.id === tournament.activeMatchId) || allMatches[0], [allMatches, tournament.activeMatchId]);

  const team1: Team | undefined = useMemo(() => tournament.teams.find((t) => t.id === activeMatch?.team1Id), [tournament.teams, activeMatch?.team1Id]);
  const team2: Team | undefined = useMemo(() => tournament.teams.find((t) => t.id === activeMatch?.team2Id), [tournament.teams, activeMatch?.team2Id]);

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

  // Timer sync
  useEffect(() => {
    if (activeMatch) {
      setTimerSeconds(activeMatch.clock.seconds);
      setTimerRunning(activeMatch.clock.running);
      setTechReasonInput(activeMatch.techPauseReason || 'Observer / Network Check');
    }
  }, [activeMatch?.id]);

  // Timer interval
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

  const clockInitial = Math.max(1, activeMatch?.clock.initialSeconds || 100);
  const clockPct =
    activeMatch?.clock.direction === 'up'
      ? 100
      : Math.min(100, Math.max(0, Math.round((timerSeconds / clockInitial) * 100)));

  const appendEvent = useCallback(
    (match: Match, type: MatchEvent['type'], text: string, teamId?: string, pushTicker = true): Match => {
      const newEv: MatchEvent = {
        id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        type,
        text,
        teamId,
      };
      if (pushTicker && onBroadcastUpdate) {
        onBroadcastUpdate(
          `[${match.matchCode}] ${text} // ${tournament.broadcast.tickerText.split('//').slice(-1)[0]?.trim() || 'SRB STUDIOS'}`
        );
      }
      return {
        ...match,
        events: [newEv, ...(match.events || [])].slice(0, 60),
      };
    },
    [onBroadcastUpdate, tournament.broadcast.tickerText]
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
      saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? updated : m) })) });
    },
    [activeMatch, appendEvent, saveTournamentState, tournament]
  );

  const toggleTimer = useCallback(() => {
    if (!activeMatch) return;
    sfx.playClick();
    const nextState = !timerRunning;
    setTimerRunning(nextState);
    const updated = { ...activeMatch, clock: { ...activeMatch.clock, running: nextState, seconds: timerSeconds } };
    saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? updated : m) })) });
  }, [activeMatch, saveTournamentState, tournament, timerRunning, timerSeconds]);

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
      const baseStats = { ...buildDefaultPlayerStats(team1, currentMap.playerStats), ...buildDefaultPlayerStats(team2, currentMap.playerStats) };
      Object.entries(baseStats).forEach(([pid, st]) => {
        nextPlayerStats[pid] = { ...st, alive: true };
      });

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

      saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? nextMatch : m) })) });
    },
    [activeMatch, appendEvent, currentMap, currentMapIndex, saveTournamentState, tournament, team1, team2]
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
    saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? nextMatch : m) })) });
  }, [activeMatch, appendEvent, currentMap, currentMapIndex, saveTournamentState, tournament]);

  const adjustMapScore = useCallback((teamSlot: 1 | 2, delta: number) => {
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
    const nextMatch = { ...activeMatch, maps: updatedMaps };
    saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? nextMatch : m) })) });
  }, [activeMatch, currentMap, currentMapIndex, recordRoundWin, saveTournamentState, tournament]);

  const adjustSeriesScore = useCallback((teamSlot: 1 | 2, delta: number) => {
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

    const nextMatch = { ...activeMatch, score1: newScore1, score2: newScore2, winnerId, status: newStatus };
    saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? nextMatch : m) })) });
  }, [activeMatch, saveTournamentState, tournament]);

  const swapStartingSides = useCallback(() => {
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
    const nextMatch = { ...activeMatch, maps: updatedMaps, team1Side: resolved.team1Side, team2Side: resolved.team2Side };
    saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? nextMatch : m) })) });
  }, [activeMatch, currentMapIndex, saveTournamentState, tournament]);

  const callTacticalTimeout = useCallback((slot: 1 | 2) => {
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
    saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? updated : m) })) });
  }, [activeMatch, appendEvent, saveTournamentState, tournament, team1, team2]);

  const team1Stats = useMemo(
    () => buildDefaultPlayerStats(team1, currentMap.playerStats),
    [team1, currentMap.playerStats]
  );
  const team2Stats = useMemo(
    () => buildDefaultPlayerStats(team2, currentMap.playerStats),
    [team2, currentMap.playerStats]
  );

  const updatePlayerMatchField = useCallback(
    (playerId: string, patch: Partial<ValorantPlayerMatchState>) => {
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
      const nextMatch = { ...activeMatch, maps: updatedMaps };
      saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? nextMatch : m) })) });
    },
    [activeMatch, currentMapIndex, team1Stats, team2Stats, saveTournamentState, tournament]
  );

  const setTeamBuyTier = useCallback(
    (slot: 1 | 2, tier: ValorantLoadoutTier, defaultCredits: number) => {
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
      const nextMatch = { ...activeMatch, maps: updatedMaps };
      saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? nextMatch : m) })) });
    },
    [activeMatch, currentMapIndex, team1Stats, team2Stats, saveTournamentState, tournament, team1, team2]
  );

  const resetAllAlive = useCallback(() => {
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
    const nextMatch = { ...activeMatch, maps: updatedMaps, spikePlanted: false, spikeSite: undefined };
    saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === activeMatch.id ? nextMatch : m) })) });
  }, [activeMatch, currentMapIndex, team1Stats, team2Stats, saveTournamentState, tournament]);

  const handleCopyMatchReport = useCallback(() => {
    if (!activeMatch) return;
    sfx.playClick();
    const md = generateVctMatchMarkdownReport(tournament, activeMatch);
    navigator.clipboard.writeText(md);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  }, [activeMatch, tournament]);

  const handleResetToDefault = useCallback(() => {
    // Would import from defaultTournaments
  }, []);

  const handleUpdateMatch = useCallback((match: Match) => {
    saveTournamentState({ ...tournament, rounds: tournament.rounds.map(r => ({ ...r, matches: r.matches.map(m => m.id === match.id ? match : m) })) });
  }, [saveTournamentState, tournament]);

  const handleSelectMatch = useCallback((matchId: string) => {
    saveTournamentState({ ...tournament, activeMatchId: matchId });
  }, [saveTournamentState, tournament]);

  const handleUpdateBroadcast = useCallback((ticker: string) => {
    saveTournamentState({
      ...tournament,
      broadcast: { ...tournament.broadcast, tickerText: ticker },
    });
  }, [saveTournamentState, tournament]);

  // Load default tournament if needed
  const DEFAULT_TOURNAMENT = useMemo(() => ({
    id: 'default',
    name: 'XMD Valorant Tournament',
    game: 'valorant' as GameTitle,
    format: 'double_elim' as const,
    status: 'active' as const,
    stage: 'Playoffs',
    prizePool: { total: 50000, currency: 'INR', distribution: [] },
    teams: [],
    rounds: [],
    broadcast: {
      activeOverlay: 'scorebug',
      tickerText: 'SRB STUDIOS',
      sponsorName: 'SRB Studios',
      streamTitle: 'XMD Valorant Tournament',
      breakCountdownTarget: undefined,
      breakCountdownSeconds: 300,
      breakTitle: 'INTERMISSION',
      soundEnabled: true,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }), []);

  return {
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
  };
}