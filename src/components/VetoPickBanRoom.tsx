import React, { useState } from 'react';
import {
  Flame,
  RotateCcw,
  Coins,
  CheckCircle,
  Shield,
  FileText,
  Swords,
  Copy,
  Check,
  Ban,
  MapPin,
} from 'lucide-react';
import { Tournament, Match, Team, VetoStep, MapGame, VetoSession } from '../types/tournament';
import { sfx } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import { VALORANT_MAPS, VALORANT_AGENTS, ROLE_META, getMapDef } from '../data/valorantCatalog';

interface VetoPickBanRoomProps {
  tournament: Tournament;
  onUpdateTournament: (tournament: Tournament) => void;
  onSelectMatch: (matchId: string) => void;
}

function buildStepsForFormat(format: 'bo1' | 'bo3' | 'bo5', team1Id: string, team2Id: string): VetoStep[] {
  if (format === 'bo1') {
    return [
      { step: 1, action: 'ban', teamId: team1Id, completed: false },
      { step: 2, action: 'ban', teamId: team2Id, completed: false },
      { step: 3, action: 'ban', teamId: team1Id, completed: false },
      { step: 4, action: 'ban', teamId: team2Id, completed: false },
      { step: 5, action: 'ban', teamId: team1Id, completed: false },
      { step: 6, action: 'ban', teamId: team2Id, completed: false },
      { step: 7, action: 'decider', teamId: '', completed: false },
    ];
  }
  if (format === 'bo5') {
    return [
      { step: 1, action: 'ban', teamId: team1Id, completed: false },
      { step: 2, action: 'ban', teamId: team2Id, completed: false },
      { step: 3, action: 'pick', teamId: team1Id, completed: false },
      { step: 4, action: 'pick', teamId: team2Id, completed: false },
      { step: 5, action: 'pick', teamId: team1Id, completed: false },
      { step: 6, action: 'pick', teamId: team2Id, completed: false },
      { step: 7, action: 'decider', teamId: '', completed: false },
    ];
  }
  // BO3 Standard VCT
  return [
    { step: 1, action: 'ban', teamId: team1Id, completed: false },
    { step: 2, action: 'ban', teamId: team2Id, completed: false },
    { step: 3, action: 'pick', teamId: team1Id, completed: false },
    { step: 4, action: 'pick', teamId: team2Id, completed: false },
    { step: 5, action: 'ban', teamId: team1Id, completed: false },
    { step: 6, action: 'ban', teamId: team2Id, completed: false },
    { step: 7, action: 'decider', teamId: '', completed: false },
  ];
}

export const VetoPickBanRoom: React.FC<VetoPickBanRoomProps> = ({
  tournament,
  onUpdateTournament,
  onSelectMatch,
}) => {
  const allMatches: Match[] = tournament.rounds.flatMap((r) => r.matches);
  const activeMatch = allMatches.find((m) => m.id === tournament.activeMatchId) || allMatches[0];

  const team1 = tournament.teams.find((t) => t.id === activeMatch?.team1Id) || tournament.teams[0];
  const team2 = tournament.teams.find((t) => t.id === activeMatch?.team2Id) || tournament.teams[1];

  const [coinFlipping, setCoinFlipping] = useState(false);
  const [coinWinner, setCoinWinner] = useState<Team | null>(() => {
    return tournament.teams.find((t) => t.id === tournament.vetoSession?.coinTossWinnerId) || null;
  });
  const [copiedVeto, setCopiedVeto] = useState(false);
  const [agentBanTeamSlot, setAgentBanTeamSlot] = useState<1 | 2>(1);

  const [pendingSidePickStep, setPendingSidePickStep] = useState<{
    mapName: string;
    pickingTeam: Team;
    choosingTeam: Team;
    stepIndex: number;
  } | null>(null);

  const defaultFormat: 'bo1' | 'bo3' | 'bo5' =
    activeMatch?.bestOf === 1 ? 'bo1' : activeMatch?.bestOf === 5 ? 'bo5' : 'bo3';

  const vetoSession: VetoSession = tournament.vetoSession || {
    matchId: activeMatch?.id || 'm1',
    active: true,
    format: defaultFormat,
    mapsPool: ['Ascent', 'Bind', 'Haven', 'Lotus', 'Split', 'Sunset', 'Abyss'],
    agentBans: [],
    steps: buildStepsForFormat(defaultFormat, team1?.id || 't1', team2?.id || 't2'),
    currentStepIndex: 0,
  };

  const activeFormat: 'bo1' | 'bo3' | 'bo5' = vetoSession.format || defaultFormat;
  const currentStep: VetoStep | undefined = vetoSession.steps[vetoSession.currentStepIndex];
  const actingTeam = tournament.teams.find((t) => t.id === currentStep?.teamId);

  const switchFormat = (fmt: 'bo1' | 'bo3' | 'bo5') => {
    sfx.playClick();
    onUpdateTournament({
      ...tournament,
      vetoSession: {
        ...vetoSession,
        format: fmt,
        currentStepIndex: 0,
        steps: buildStepsForFormat(fmt, team1?.id || 't1', team2?.id || 't2'),
      },
    });
  };

  const toggleMapInPool = (mapName: string) => {
    sfx.playClick();
    const exists = vetoSession.mapsPool.includes(mapName);
    const nextPool = exists
      ? vetoSession.mapsPool.filter((m) => m !== mapName)
      : [...vetoSession.mapsPool, mapName];

    if (nextPool.length < 7 && exists) return; // keep at least 7 maps for VCT ABBA protocol
    onUpdateTournament({
      ...tournament,
      vetoSession: {
        ...vetoSession,
        mapsPool: nextPool,
      },
    });
  };

  // Coin Toss (Coin winner gets First Ban / Decider Side Choice)
  const flipCoin = () => {
    sfx.playCoinToss();
    setCoinFlipping(true);
    setCoinWinner(null);

    setTimeout(() => {
      setCoinFlipping(false);
      const winner = Math.random() > 0.5 ? team1 : team2;
      setCoinWinner(winner || null);
      sfx.playScoreUp();

      if (winner && team1 && team2) {
        const second = winner.id === team1.id ? team2 : team1;
        onUpdateTournament({
          ...tournament,
          vetoSession: {
            ...vetoSession,
            coinTossWinnerId: winner.id,
            coinTossChoice: 'first_ban',
            currentStepIndex: 0,
            steps: buildStepsForFormat(activeFormat, winner.id, second.id),
          },
        });
      }
    }, 900);
  };

  const handleMapAction = (mapName: string) => {
    if (!currentStep) return;

    if (currentStep.action === 'ban') {
      sfx.playBan();
      finalizeMapStep(mapName);
    } else if (currentStep.action === 'pick' || currentStep.action === 'decider') {
      sfx.playScoreUp();
      const pickingTeam = actingTeam || team1!;
      const choosingTeam = pickingTeam;
      setPendingSidePickStep({
        mapName,
        pickingTeam,
        choosingTeam,
        stepIndex: vetoSession.currentStepIndex,
      });
    }
  };

  const confirmSideSelection = (side: 'attack' | 'defense') => {
    sfx.playClick();
    if (!pendingSidePickStep) return;
    finalizeMapStep(pendingSidePickStep.mapName, side, pendingSidePickStep.choosingTeam);
    setPendingSidePickStep(null);
  };

  const finalizeMapStep = (mapName: string, selectedSide?: 'attack' | 'defense', sideChoosingTeam?: Team) => {
    const updatedSteps = [...vetoSession.steps];
    const stepIdx = vetoSession.currentStepIndex;

    const notes =
      selectedSide && sideChoosingTeam
        ? `${sideChoosingTeam.tag} elected starting side: ${selectedSide.toUpperCase()}`
        : undefined;

    updatedSteps[stepIdx] = {
      ...currentStep!,
      mapName,
      selectedSide,
      notes,
      completed: true,
    };

    let nextStepIndex = stepIdx + 1;
    const chosenMaps = updatedSteps.filter((s) => s.mapName).map((s) => s.mapName);
    const remainingMaps = vetoSession.mapsPool.filter((m) => !chosenMaps.includes(m));

    const newVetoSession: VetoSession = {
      ...vetoSession,
      steps: updatedSteps,
      currentStepIndex: nextStepIndex,
    };

    // Auto-populate active match maps when veto completes
    let updatedRounds = [...tournament.rounds];
    if (nextStepIndex >= updatedSteps.length && activeMatch) {
      sfx.playVictory();
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });

      const picks = updatedSteps.filter((s) => s.action === 'pick' || s.action === 'decider');
      const newMaps: MapGame[] = picks.map((p) => {
        const isTeam2Picker = p.teamId === activeMatch.team2Id;
        const sideTeam1 = p.selectedSide
          ? isTeam2Picker
            ? p.selectedSide === 'attack'
              ? 'defense'
              : 'attack'
            : p.selectedSide
          : 'attack';
        const sideTeam2 = sideTeam1 === 'attack' ? 'defense' : 'attack';

        return {
          mapName: p.mapName || 'Ascent',
          score1: 0,
          score2: 0,
          status: 'pending',
          pickedByTeamId: p.action === 'decider' ? undefined : p.teamId || undefined,
          startingSideTeam1: sideTeam1,
          startingSideTeam2: sideTeam2,
        };
      });

      if (newMaps.length > 0) newMaps[0].status = 'live';
      const firstMap = newMaps[0];

      updatedRounds = updatedRounds.map((r) => ({
        ...r,
        matches: r.matches.map((m) => {
          if (m.id === activeMatch.id) {
            return {
              ...m,
              bestOf: activeFormat === 'bo1' ? 1 : activeFormat === 'bo5' ? 5 : 3,
              maps: newMaps,
              currentMapIndex: 0,
              team1Side: firstMap?.startingSideTeam1 === 'defense' ? 'defense' : 'attack',
              team2Side: firstMap?.startingSideTeam2 === 'attack' ? 'attack' : 'defense',
            };
          }
          return m;
        }),
      }));
    }

    onUpdateTournament({
      ...tournament,
      vetoSession: newVetoSession,
      rounds: updatedRounds,
      updatedAt: new Date().toISOString(),
    });
  };

  const toggleAgentBan = (agentName: string) => {
    sfx.playBan();
    const targetTeam = agentBanTeamSlot === 1 ? team1 : team2;
    if (!targetTeam) return;

    const currentBans = vetoSession.agentBans || [];
    const existingIdx = currentBans.findIndex((b) => b.agentName === agentName);
    const nextBans =
      existingIdx >= 0
        ? currentBans.filter((b) => b.agentName !== agentName)
        : [...currentBans, { teamId: targetTeam.id, agentName }];

    onUpdateTournament({
      ...tournament,
      vetoSession: {
        ...vetoSession,
        agentBans: nextBans,
      },
    });
  };

  const resetVetoSession = () => {
    sfx.playClick();
    if (!window.confirm('Reset Map Veto & Agent Bans for this fixture?')) return;

    onUpdateTournament({
      ...tournament,
      vetoSession: {
        ...vetoSession,
        currentStepIndex: 0,
        coinTossWinnerId: undefined,
        agentBans: [],
        steps: buildStepsForFormat(activeFormat, team1?.id || 't1', team2?.id || 't2'),
      },
    });
  };

  const copyVetoSummary = () => {
    sfx.playClick();
    const lines = [
      `VCT MAP VETO // ${activeMatch?.matchCode || 'MATCH'} (${team1?.tag} vs ${team2?.tag} - ${activeFormat.toUpperCase()})`,
      ...vetoSession.steps.map((s) => {
        const t = tournament.teams.find((tm) => tm.id === s.teamId);
        return `${s.step}. [${t?.tag || 'DECIDER'}] ${s.action.toUpperCase()} -> ${s.mapName || 'TBD'}${s.selectedSide ? ` (${s.selectedSide.toUpperCase()})` : ''}`;
      }),
    ];
    if (vetoSession.agentBans && vetoSession.agentBans.length > 0) {
      lines.push(
        `AGENT BANS: ${vetoSession.agentBans
          .map((b) => `${b.agentName} (${tournament.teams.find((t) => t.id === b.teamId)?.tag || 'TEAM'})`)
          .join(', ')}`
      );
    }
    navigator.clipboard.writeText(lines.join('\n'));
    setCopiedVeto(true);
    setTimeout(() => setCopiedVeto(false), 2000);
  };

  const bannedMaps = vetoSession.steps.filter((s) => s.action === 'ban' && s.completed).map((s) => s.mapName);
  const pickedMaps = vetoSession.steps.filter((s) => (s.action === 'pick' || s.action === 'decider') && s.completed).map((s) => s.mapName);

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#08090d] text-[#ece8e1] font-sans select-none p-3 lg:p-5 space-y-4">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b-2 border-[#ff4655] gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded bg-[#ff4655]/15 border border-[#ff4655]/40 text-[#ff4655]">
            <Flame className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-teko text-3xl sm:text-4xl uppercase tracking-wider text-white leading-none">
              VCT MAP VETO & <span className="text-[#ff4655]">AGENT BAN STAGE</span>
            </h1>
            <div className="text-xs text-[#8b978f] font-rajdhani font-semibold tracking-wider uppercase">
              {team1?.name} vs {team2?.name} • {activeFormat.toUpperCase()} Riot Official Protocol
            </div>
          </div>
        </div>

        {/* Format Switcher, Match Picker, Coin Toss, Reset */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeMatch?.id || ''}
            onChange={(e) => onSelectMatch(e.target.value)}
            className="bg-[#121722] border border-[#272d3f] text-white px-2.5 py-1.5 rounded font-mono text-xs outline-none focus:border-[#ff4655]"
          >
            {allMatches.map((m) => {
              const t1 = tournament.teams.find((t) => t.id === m.team1Id);
              const t2 = tournament.teams.find((t) => t.id === m.team2Id);
              return (
                <option key={m.id} value={m.id}>
                  [{m.matchCode}] {t1?.tag || 'TBD'} vs {t2?.tag || 'TBD'}
                </option>
              );
            })}
          </select>

          <div className="flex items-center rounded border border-[#272d3f] bg-[#0e1117] p-0.5 font-mono text-xs">
            {(['bo1', 'bo3', 'bo5'] as const).map((fmt) => (
              <button
                key={fmt}
                onClick={() => switchFormat(fmt)}
                className={`px-2.5 py-1 rounded uppercase font-bold transition ${
                  activeFormat === fmt ? 'bg-[#ff4655] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <button
            onClick={flipCoin}
            disabled={coinFlipping}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1a2030] hover:bg-[#253047] border border-[#272d3f] text-[#ffbe1a] text-xs font-rajdhani font-bold uppercase tracking-wider transition disabled:opacity-40"
          >
            <Coins className={`h-3.5 w-3.5 ${coinFlipping ? 'animate-spin' : ''}`} />
            <span>{coinFlipping ? 'Flipping...' : coinWinner ? `Coin: ${coinWinner.tag}` : 'Coin Toss'}</span>
          </button>

          <button
            onClick={copyVetoSummary}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#141722] hover:bg-[#1a2030] border border-[#272d3f] text-slate-300 text-xs font-mono font-bold"
          >
            {copiedVeto ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-[#00f0ff]" />}
            <span>{copiedVeto ? 'COPIED' : 'EXPORT'}</span>
          </button>

          <button
            onClick={resetVetoSession}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#141722] hover:bg-[#1a2030] border border-[#272d3f] text-slate-400 hover:text-white text-xs font-rajdhani font-bold uppercase transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Map Pool Selector Strip */}
      <div className="bg-[#0c0f16] border border-[#1e2433] rounded p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] text-slate-400 uppercase mr-1">POOL ({vetoSession.mapsPool.length} MAPS):</span>
          {VALORANT_MAPS.map((m) => {
            const active = vetoSession.mapsPool.includes(m.name);
            return (
              <button
                key={m.name}
                onClick={() => toggleMapInPool(m.name)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold border transition ${
                  active
                    ? 'bg-[#00f0ff]/15 text-[#00f0ff] border-[#00f0ff]/40'
                    : 'bg-[#090b10] text-slate-500 border-[#1e2433] hover:text-slate-300'
                }`}
              >
                {m.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Veto Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1">
        {/* Left Col: Map Cards + Agent Ban Board (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="bg-[#0e1017] border border-[#272d3f] rounded flex flex-col relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-[#ff4655]" />

            {/* Current Step Banner */}
            <div className="p-3.5 sm:p-4 border-b border-[#272d3f] bg-radial from-[#192233] to-[#0e1017] flex items-center justify-between">
              {currentStep && currentStep.completed === false ? (
                <div className="flex items-center gap-3">
                  <span className="flex h-3 w-3 rounded-full bg-[#ff4655] animate-ping" />
                  <div>
                    <span className="text-[10px] font-mono text-[#00f0ff] uppercase block">
                      STEP {currentStep.step} OF {vetoSession.steps.length} • {currentStep.action.toUpperCase()} PHASE
                    </span>
                    <h3 className="font-teko text-2xl sm:text-3xl uppercase tracking-wider text-white leading-none">
                      {actingTeam?.name || 'TEAM'} <span className="text-[#ff4655]">TO {currentStep.action.toUpperCase()} A MAP</span>
                    </h3>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-400 font-rajdhani font-bold text-lg uppercase">
                  <CheckCircle className="h-5 w-5" />
                  <span>VETO CONCLUDED — MAPS & SIDES PUSHED TO LIVE MATCH OPERATIONS</span>
                </div>
              )}

              <div className="hidden sm:flex items-center gap-3 text-xs font-mono text-slate-400">
                <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-[#ff4655]" /> BANNED</span>
                <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-emerald-400" /> PICKED</span>
                <span className="flex items-center gap-1"><i className="w-2 h-2 rounded-full bg-white/20" /> AVAILABLE</span>
              </div>
            </div>

            {/* Tactical Valorant Map Cards Grid */}
            <div className="p-4 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
              {vetoSession.mapsPool.map((mapName) => {
                const isBanned = bannedMaps.includes(mapName);
                const isPicked = pickedMaps.includes(mapName);
                const mapStep = vetoSession.steps.find((s) => s.mapName === mapName);
                const mapData = getMapDef(mapName);
                const teamOwner = tournament.teams.find((t) => t.id === mapStep?.teamId);

                return (
                  <div
                    key={mapName}
                    onClick={() => {
                      if (!isBanned && !isPicked && currentStep && !currentStep.completed) {
                        handleMapAction(mapName);
                      }
                    }}
                    className={`rounded border overflow-hidden relative min-h-[155px] flex flex-col justify-between p-3 transition duration-200 ${
                      isBanned
                        ? 'border-rose-900/60 bg-black/80 opacity-45 cursor-not-allowed'
                        : isPicked
                        ? 'border-emerald-500 bg-emerald-950/35 shadow-lg shadow-emerald-500/15'
                        : 'border-[#272d3f] bg-[#12151e] hover:border-[#ff4655] hover:scale-[1.02] cursor-pointer'
                    }`}
                  >
                    {/* Real Valorant Map Splash Artwork */}
                    <img
                      src={mapData.splash}
                      alt={mapName}
                      className="absolute inset-0 w-full h-full object-cover opacity-35 group-hover:opacity-50 transition-opacity pointer-events-none"
                    />
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: `linear-gradient(180deg, rgba(8,10,16,0.45) 0%, rgba(8,10,16,0.92) 100%)`,
                      }}
                    />

                    {/* Red Ban Overlay */}
                    {isBanned && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/65 z-10">
                        <span className="font-heading font-black text-2xl text-[#ff4655] border-2 border-[#ff4655] px-3 py-1 rotate-12 uppercase tracking-widest">
                          BANNED
                        </span>
                      </div>
                    )}

                    {/* Picked / Decider Stamp */}
                    {isPicked && (
                      <div
                        className={`absolute top-2 right-2 font-heading font-black text-xs px-2 py-0.5 rounded shadow z-10 uppercase ${
                          mapStep?.action === 'decider' ? 'bg-amber-400 text-black' : 'bg-emerald-500 text-black'
                        }`}
                      >
                        {mapStep?.action === 'decider' ? 'DECIDER' : 'PICKED'}
                      </div>
                    )}

                    <div className="relative z-10">
                      <div className="flex items-center gap-1 text-[9px] font-mono text-slate-400 uppercase">
                        <MapPin className="h-2.5 w-2.5" style={{ color: mapData.accent }} />
                        <span className="truncate">{mapData.location}</span>
                      </div>
                      <h4 className="font-teko text-3xl uppercase tracking-wider text-white leading-none mt-1">
                        {mapName}
                      </h4>
                      <span className="text-[10px] font-mono text-slate-400 block mt-0.5 leading-tight">
                        {mapData.calloutTag}
                      </span>
                    </div>

                    <div className="relative z-10 border-t border-white/10 pt-2 text-[10px] font-mono">
                      {isBanned ? (
                        <span className="text-rose-400">Banned by {teamOwner?.tag || 'Team'}</span>
                      ) : isPicked ? (
                        <div className="text-emerald-300 flex items-center justify-between">
                          <span>{mapStep?.action === 'decider' ? 'Decider' : `Pick: ${teamOwner?.tag || 'Team'}`}</span>
                          {mapStep?.selectedSide && (
                            <span className="uppercase font-bold text-white">({mapStep.selectedSide})</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400">Click to {currentStep?.action.toUpperCase() || 'Select'}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Optional Showmatch / Tournament Agent Ban Tray */}
          <div className="bg-[#0e1017] border border-[#272d3f] rounded p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1e2433] pb-2">
              <div className="flex items-center gap-2">
                <Ban className="h-4 w-4 text-[#ff4655]" />
                <span className="font-teko text-2xl uppercase tracking-wide text-white leading-none">
                  SHOWMATCH / CUSTOM AGENT BAN BOARD
                </span>
              </div>

              <div className="flex items-center gap-1.5 font-mono text-xs">
                <span className="text-[10px] text-slate-400">BANNING TEAM:</span>
                <button
                  onClick={() => setAgentBanTeamSlot(1)}
                  className={`px-2 py-0.5 rounded border font-bold ${
                    agentBanTeamSlot === 1
                      ? 'bg-[#ff4655] text-white border-[#ff4655]'
                      : 'bg-[#121620] text-slate-400 border-[#272d3f]'
                  }`}
                >
                  {team1?.tag || 'T1'}
                </button>
                <button
                  onClick={() => setAgentBanTeamSlot(2)}
                  className={`px-2 py-0.5 rounded border font-bold ${
                    agentBanTeamSlot === 2
                      ? 'bg-[#00f0ff] text-black border-[#00f0ff]'
                      : 'bg-[#121620] text-slate-400 border-[#272d3f]'
                  }`}
                >
                  {team2?.tag || 'T2'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {VALORANT_AGENTS.map((ag) => {
                const bannedEntry = (vetoSession.agentBans || []).find((b) => b.agentName === ag.name);
                const bannedByTeam = tournament.teams.find((t) => t.id === bannedEntry?.teamId);
                const roleStyle = ROLE_META[ag.role];

                return (
                  <button
                    key={ag.id}
                    onClick={() => toggleAgentBan(ag.name)}
                    className={`px-2 py-1 rounded border text-[10px] font-mono font-bold transition flex items-center gap-1 ${
                      bannedEntry
                        ? 'bg-rose-950/60 border-[#ff4655] text-rose-300 line-through'
                        : 'bg-[#111520] border-[#232a3b] text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: roleStyle.color }} />
                    <span>{ag.name}</span>
                    {bannedByTeam && <span className="text-[9px] text-amber-300 no-underline">[{bannedByTeam.tag}]</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col: Veto Sequence Timeline & Log (4 cols) */}
        <div className="lg:col-span-4 bg-[#0e1017] border border-[#272d3f] rounded flex flex-col relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-[#ff4655]" />

          <div className="p-3 border-b border-[#272d3f] bg-black/30 flex items-center justify-between font-rajdhani font-bold text-xs uppercase tracking-wider text-slate-300">
            <span className="flex items-center gap-1.5 text-white">
              <FileText className="h-3.5 w-3.5 text-[#ff4655]" />
              VCT VETO SEQUENCE TIMELINE
            </span>
            <span className="text-[10px] font-mono text-[#00f0ff]">
              {activeFormat.toUpperCase()} PROTOCOL
            </span>
          </div>

          <div className="p-3 flex-1 overflow-y-auto space-y-2">
            {vetoSession.steps.map((step, idx) => {
              const team = tournament.teams.find((t) => t.id === step.teamId);
              const isCurrent = vetoSession.currentStepIndex === idx;

              return (
                <div
                  key={idx}
                  className={`p-2.5 rounded border transition font-mono text-xs ${
                    step.completed
                      ? step.action === 'ban'
                        ? 'bg-rose-950/20 border-rose-900/40 text-slate-300'
                        : 'bg-emerald-950/20 border-emerald-500/40 text-white'
                      : isCurrent
                      ? 'bg-[#1a2030] border-[#ff4655] text-white shadow-md shadow-red-500/10'
                      : 'bg-[#121620] border-white/5 text-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] mb-1">
                    <span className="font-bold uppercase text-[#00f0ff]">
                      STEP {step.step}: {step.action.toUpperCase()}
                    </span>
                    <span className="text-slate-400">
                      {step.action === 'decider' ? 'DECIDER MAP' : team ? `[${team.tag}] ${team.name}` : 'TBD'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between font-rajdhani font-bold text-sm">
                    <span className={step.mapName ? 'text-white' : 'text-slate-500'}>
                      {step.mapName || 'Awaiting Selection...'}
                    </span>
                    {step.selectedSide && (
                      <span
                        className={`text-[10px] uppercase px-1.5 py-0.2 rounded border ${
                          step.selectedSide === 'attack'
                            ? 'text-rose-400 border-rose-500/40 bg-rose-500/10'
                            : 'text-[#00f0ff] border-cyan-500/40 bg-cyan-500/10'
                        }`}
                      >
                        {step.selectedSide.toUpperCase()}
                      </span>
                    )}
                  </div>

                  {step.notes && (
                    <div className="text-[10px] text-slate-400 mt-1 italic font-sans">{step.notes}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Side Selection Modal */}
      {pendingSidePickStep && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-gradient-to-br from-[#171c23] to-[#0d1015] border-2 border-[#00f0ff] w-full max-w-lg p-6 rounded relative shadow-2xl text-center space-y-4">
            <span className="text-[10px] font-mono text-[#00f0ff] uppercase tracking-widest block">
              STARTING SIDE PROTOCOL // {pendingSidePickStep.mapName.toUpperCase()}
            </span>

            <h2 className="font-heading font-black text-3xl uppercase text-white leading-none">
              [{pendingSidePickStep.choosingTeam.tag}] {pendingSidePickStep.choosingTeam.name}
            </h2>
            <p className="text-xs text-slate-400 font-mono">
              Because [{pendingSidePickStep.pickingTeam.tag}] picked <b>{pendingSidePickStep.mapName}</b>, {pendingSidePickStep.choosingTeam.name} elects starting side:
            </p>

            <div className="grid grid-cols-2 gap-4 pt-3">
              <button
                onClick={() => confirmSideSelection('attack')}
                className="p-5 rounded bg-rose-950/40 hover:bg-rose-900/60 border-2 border-rose-500 text-center transition group cursor-pointer"
              >
                <Swords className="h-8 w-8 text-rose-400 mx-auto mb-2 group-hover:scale-110 transition" />
                <span className="font-heading font-black text-2xl text-white block uppercase">START ATTACK</span>
                <span className="text-[10px] font-mono text-rose-300">Offensive Red Protocol</span>
              </button>

              <button
                onClick={() => confirmSideSelection('defense')}
                className="p-5 rounded bg-cyan-950/40 hover:bg-cyan-900/60 border-2 border-cyan-400 text-center transition group cursor-pointer"
              >
                <Shield className="h-8 w-8 text-[#00f0ff] mx-auto mb-2 group-hover:scale-110 transition" />
                <span className="font-heading font-black text-2xl text-white block uppercase">START DEFENSE</span>
                <span className="text-[10px] font-mono text-cyan-300">Defensive Blue Protocol</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
