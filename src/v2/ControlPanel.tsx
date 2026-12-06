import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Check,
  RotateCcw,
  Play,
  Pause,
  Monitor,
  Tv,
  Swords,
  Shield,
  Plus,
  Minus,
} from 'lucide-react';
import { TournamentState, Match, OverlayType } from './types';
import { ObsScorebugOverlay, ObsBreakOverlay, ObsMatchupOverlay } from './ObsOverlays';

const MAPS = [
  'Split',
  'Lotus',
  'Haven',
  'Ascent',
  'Bind',
  'Icebox',
  'Sunset',
  'Abyss',
  'Pearl',
  'Fracture',
  'Breeze',
];

interface ControlPanelProps {
  state: TournamentState;
  onUpdate: (next: TournamentState) => void;
  onReset: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({ state, onUpdate, onReset }) => {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const activeMatch =
    state.matches.find((m) => m.id === state.activeMatchId) || state.matches[0];
  const team1 = state.teams.find((t) => t.id === activeMatch.team1Id) || state.teams[0];
  const team2 = state.teams.find((t) => t.id === activeMatch.team2Id) || state.teams[1];
  const currentMap = activeMatch.maps[activeMatch.currentMapIndex] || activeMatch.maps[0];

  const updateMatch = (patch: Partial<Match>) => {
    onUpdate({
      ...state,
      matches: state.matches.map((m) =>
        m.id === activeMatch.id ? { ...m, ...patch } : m
      ),
    });
  };

  const swapTeams = () => {
    const updatedMaps = activeMatch.maps.map((mp) => ({
      ...mp,
      score1: mp.score2,
      score2: mp.score1,
    }));
    updateMatch({
      team1Id: activeMatch.team2Id,
      team2Id: activeMatch.team1Id,
      team1Side: activeMatch.team2Side,
      team2Side: activeMatch.team1Side,
      seriesScore1: activeMatch.seriesScore2,
      seriesScore2: activeMatch.seriesScore1,
      maps: updatedMaps,
    });
  };

  const swapSides = () => {
    updateMatch({
      team1Side: activeMatch.team2Side,
      team2Side: activeMatch.team1Side,
    });
  };

  const adjustRoundScore = (slot: 1 | 2, delta: number) => {
    const updatedMaps = activeMatch.maps.map((mp, idx) => {
      if (idx !== activeMatch.currentMapIndex) return mp;
      return {
        ...mp,
        score1: slot === 1 ? Math.max(0, mp.score1 + delta) : mp.score1,
        score2: slot === 2 ? Math.max(0, mp.score2 + delta) : mp.score2,
      };
    });
    updateMatch({ maps: updatedMaps });
  };

  const adjustSeriesScore = (slot: 1 | 2, delta: number) => {
    updateMatch({
      seriesScore1: slot === 1 ? Math.max(0, activeMatch.seriesScore1 + delta) : activeMatch.seriesScore1,
      seriesScore2: slot === 2 ? Math.max(0, activeMatch.seriesScore2 + delta) : activeMatch.seriesScore2,
    });
  };

  const setMapName = (mapName: string) => {
    const updatedMaps = activeMatch.maps.map((mp, idx) =>
      idx === activeMatch.currentMapIndex ? { ...mp, mapName } : mp
    );
    updateMatch({ maps: updatedMaps });
  };

  const copyOverlayLink = (overlay: string) => {
    const url = `${window.location.origin}/?overlay=${overlay}`;
    navigator.clipboard.writeText(url);
    setCopiedUrl(overlay);
    setTimeout(() => setCopiedUrl(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#070B12] text-slate-100 font-sans">
      {/* Top Header */}
      <header className="border-b border-slate-800 bg-[#0B111E] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img src="/ndl-logo.gif" alt="NDL" className="h-9 w-9 object-contain" />
          <div>
            <h1 className="text-sm sm:text-base font-black tracking-wide uppercase text-white">
              {state.name}
            </h1>
            <p className="text-[11px] font-mono text-cyan-400 uppercase tracking-widest">
              {state.subtitle} // CONTROL ROOM
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['auto', 'scorebug', 'break', 'matchup'] as const).map((ov) => (
            <button
              key={ov}
              onClick={() => copyOverlayLink(ov)}
              className="flex items-center gap-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1.5 text-[11px] font-mono font-bold uppercase text-slate-200 transition"
              title={`Copy OBS ?overlay=${ov} URL`}
            >
              {copiedUrl === ov ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-cyan-400" />
              )}
              OBS: {ov}
            </button>
          ))}
          <button
            onClick={onReset}
            className="flex items-center gap-1.5 rounded bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 px-2.5 py-1.5 text-[11px] font-mono font-bold uppercase text-red-300 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 space-y-4">
        {/* Match Selector & Overlay Switcher */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0D1424] p-4">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <Tv className="h-3.5 w-3.5 text-cyan-400" /> Select Active Match
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {state.matches.map((m) => {
                const t1 = state.teams.find((t) => t.id === m.team1Id);
                const t2 = state.teams.find((t) => t.id === m.team2Id);
                const isActive = m.id === activeMatch.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => onUpdate({ ...state, activeMatchId: m.id })}
                    className={`rounded-lg border p-2.5 text-left transition ${
                      isActive
                        ? 'border-cyan-400 bg-cyan-500/10 shadow-[0_0_15px_rgba(34,211,238,0.15)]'
                        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-400">
                      <span>{m.matchCode}</span>
                      <span
                        className={
                          m.status === 'live'
                            ? 'text-emerald-400'
                            : m.status === 'completed'
                            ? 'text-slate-500'
                            : 'text-amber-400'
                        }
                      >
                        {m.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="mt-1 font-bold text-xs text-white truncate">
                      {t1?.tag} vs {t2?.tag}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0D1424] p-4">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <Monitor className="h-3.5 w-3.5 text-purple-400" /> Active OBS Overlay
            </div>
            <div className="grid grid-cols-4 gap-2">
              {(['scorebug', 'matchup', 'break', 'none'] as OverlayType[]).map((ov) => (
                <button
                  key={ov}
                  onClick={() => onUpdate({ ...state, activeOverlay: ov })}
                  className={`rounded-lg border py-2.5 px-2 font-mono text-xs font-bold uppercase transition ${
                    state.activeOverlay === ov
                      ? 'border-purple-400 bg-purple-500/20 text-purple-200'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white'
                  }`}
                >
                  {ov}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Match Control */}
        <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <span className="rounded bg-cyan-500/20 border border-cyan-500/40 px-2.5 py-1 font-mono text-xs font-bold text-cyan-300">
                {activeMatch.matchCode} · BO{activeMatch.bestOf}
              </span>
              <select
                value={currentMap.mapName}
                onChange={(e) => setMapName(e.target.value)}
                className="rounded bg-slate-900 border border-slate-700 px-2.5 py-1 text-xs font-mono font-bold text-white"
              >
                {MAPS.map((mp) => (
                  <option key={mp} value={mp}>
                    {mp}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1">
                {activeMatch.maps.map((mp, idx) => (
                  <button
                    key={idx}
                    onClick={() => updateMatch({ currentMapIndex: idx })}
                    className={`rounded px-2 py-1 text-[11px] font-mono font-bold ${
                      activeMatch.currentMapIndex === idx
                        ? 'bg-cyan-500 text-slate-950'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    M{idx + 1}: {mp.mapName}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={swapTeams}
                className="flex items-center gap-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 px-3 py-1.5 text-xs font-mono font-bold text-amber-300 transition"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                SWAP TEAMS
              </button>
              <button
                onClick={swapSides}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/40 px-3 py-1.5 text-xs font-mono font-bold text-indigo-300 transition"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                SWAP SIDES
              </button>
            </div>
          </div>

          {/* Team 1 vs Team 2 Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Team 1 */}
            <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <select
                  value={activeMatch.team1Id}
                  onChange={(e) => updateMatch({ team1Id: e.target.value })}
                  className="rounded bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm font-bold text-white"
                >
                  {state.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.tag})
                    </option>
                  ))}
                </select>
                <span
                  className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-mono font-bold uppercase ${
                    activeMatch.team1Side === 'attack'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                  }`}
                >
                  {activeMatch.team1Side === 'attack' ? (
                    <Swords className="h-3.5 w-3.5" />
                  ) : (
                    <Shield className="h-3.5 w-3.5" />
                  )}
                  {activeMatch.team1Side}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Round Score</div>
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      onClick={() => adjustRoundScore(1, -1)}
                      className="rounded bg-slate-800 hover:bg-slate-700 p-2"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-12 text-center font-mono text-3xl font-black text-white">
                      {currentMap.score1}
                    </span>
                    <button
                      onClick={() => adjustRoundScore(1, 1)}
                      className="rounded bg-cyan-600 hover:bg-cyan-500 p-2 text-white"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Series Score</div>
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      onClick={() => adjustSeriesScore(1, -1)}
                      className="rounded bg-slate-800 hover:bg-slate-700 p-1.5"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono text-xl font-black text-amber-300">
                      {activeMatch.seriesScore1}
                    </span>
                    <button
                      onClick={() => adjustSeriesScore(1, 1)}
                      className="rounded bg-slate-800 hover:bg-slate-700 p-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Team 2 */}
            <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <select
                  value={activeMatch.team2Id}
                  onChange={(e) => updateMatch({ team2Id: e.target.value })}
                  className="rounded bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm font-bold text-white"
                >
                  {state.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.tag})
                    </option>
                  ))}
                </select>
                <span
                  className={`flex items-center gap-1 rounded px-2.5 py-1 text-xs font-mono font-bold uppercase ${
                    activeMatch.team2Side === 'attack'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                      : 'bg-teal-500/20 text-teal-300 border border-teal-500/40'
                  }`}
                >
                  {activeMatch.team2Side === 'attack' ? (
                    <Swords className="h-3.5 w-3.5" />
                  ) : (
                    <Shield className="h-3.5 w-3.5" />
                  )}
                  {activeMatch.team2Side}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Round Score</div>
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      onClick={() => adjustRoundScore(2, -1)}
                      className="rounded bg-slate-800 hover:bg-slate-700 p-2"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-12 text-center font-mono text-3xl font-black text-white">
                      {currentMap.score2}
                    </span>
                    <button
                      onClick={() => adjustRoundScore(2, 1)}
                      className="rounded bg-cyan-600 hover:bg-cyan-500 p-2 text-white"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-mono text-slate-400 uppercase">Series Score</div>
                  <div className="flex items-center gap-2 mt-1">
                    <button
                      onClick={() => adjustSeriesScore(2, -1)}
                      className="rounded bg-slate-800 hover:bg-slate-700 p-1.5"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono text-xl font-black text-amber-300">
                      {activeMatch.seriesScore2}
                    </span>
                    <button
                      onClick={() => adjustSeriesScore(2, 1)}
                      className="rounded bg-slate-800 hover:bg-slate-700 p-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Break Timer Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase">
                Break Timer:
              </span>
              <button
                onClick={() => onUpdate({ ...state, timerRunning: !state.timerRunning })}
                className={`flex items-center gap-1 rounded px-3 py-1 text-xs font-mono font-bold ${
                  state.timerRunning
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}
              >
                {state.timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {state.timerRunning ? 'PAUSE' : 'START'}
              </button>
              <button
                onClick={() => onUpdate({ ...state, breakSeconds: 600, timerRunning: false })}
                className="rounded bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-mono text-slate-300"
              >
                10:00
              </button>
              <button
                onClick={() => onUpdate({ ...state, breakSeconds: 300, timerRunning: false })}
                className="rounded bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs font-mono text-slate-300"
              >
                05:00
              </button>
            </div>
            <div className="text-xs font-mono text-slate-400">
              Active: <span className="text-white font-bold">{team1.name}</span> vs{' '}
              <span className="text-white font-bold">{team2.name}</span>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div className="rounded-xl border border-slate-800 bg-[#0D1424] p-4">
          <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-3">
            PGM Live Preview ({state.activeOverlay.toUpperCase()})
          </div>
          <div className="relative h-64 w-full overflow-hidden rounded-lg border border-slate-800 bg-black/80">
            {state.activeOverlay === 'scorebug' && <ObsScorebugOverlay state={state} />}
            {state.activeOverlay === 'break' && <ObsBreakOverlay state={state} />}
            {state.activeOverlay === 'matchup' && <ObsMatchupOverlay state={state} />}
            {state.activeOverlay === 'none' && (
              <div className="flex h-full items-center justify-center font-mono text-xs text-slate-500">
                OVERLAY HIDDEN (NONE)
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
