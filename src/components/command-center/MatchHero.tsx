import React from 'react';
import { Swords, Plus, Minus, Bomb, Target, ArrowRightLeft, Undo2, RefreshCw } from 'lucide-react';
import { Match, Team, ValorantRoundWinReason } from '../../types/tournament';
import { resolveSidesForScore, getMapWinnerSlot, getWinReasonMeta } from '../../utils/valorantEngine';
import { VALORANT_AGENTS, getMapDef } from '../../data/valorantCatalog';
import { sfx } from '../../utils/soundEffects';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';

interface MatchHeroProps {
  match: Match;
  team1: Team | undefined;
  team2: Team | undefined;
  currentMapIndex: number;
  currentMap: Match['maps'][0];
  sideState: ReturnType<typeof resolveSidesForScore>;
  phaseStatus: ReturnType<typeof getValorantPhaseStatus>;
  timerSeconds: number;
  timerRunning: boolean;
  clockInitial: number;
  clockPct: number;
  formatTime: (secs: number) => string;
  onRecordRoundWin: (winnerSlot: 1 | 2, reason?: ValorantRoundWinReason) => void;
  onAdjustMapScore: (teamSlot: 1 | 2, delta: number) => void;
  onAdjustSeriesScore: (teamSlot: 1 | 2, delta: number) => void;
  onSwapStartingSides: () => void;
  onCallTacticalTimeout: (slot: 1 | 2) => void;
  onSetClockPreset: (mode: NonNullable<Match['clockMode']>, seconds: number, autoStart: boolean, label: string, spikePlanted?: boolean, spikeSite?: 'A' | 'B' | 'C') => void;
  onToggleTimer: () => void;
  onUndoLastRound: () => void;
  onSwitchMap: (index: number) => void;
  maps: Match['maps'];
  disabled?: boolean;
}

export const MatchHero: React.FC<MatchHeroProps> = ({
  match,
  team1,
  team2,
  currentMapIndex,
  currentMap,
  sideState,
  phaseStatus,
  timerSeconds,
  timerRunning,
  clockInitial,
  clockPct,
  formatTime,
  onRecordRoundWin,
  onAdjustMapScore,
  onAdjustSeriesScore,
  onSwapStartingSides,
  onCallTacticalTimeout,
  onSetClockPreset,
  onToggleTimer,
  onUndoLastRound,
  onSwitchMap,
  maps,
  disabled = false,
}) => {
  const mapDef = getMapDef(currentMap.mapName);

  const renderRoundButtons = (slot: 1 | 2, side: 'attack' | 'defense', teamTag: string) => {
    const isAttack = side === 'attack';
    const baseWin = () => onRecordRoundWin(slot, 'elim');
    const buttons = [
      <Button
        key="elim"
        variant="secondary"
        size="sm"
        onClick={baseWin}
        disabled={disabled}
        className="px-2.5 py-1 bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/30 text-emerald-300"
      >
        +ELIM
      </Button>,
    ];

    if (isAttack) {
      buttons.push(
        <Button
          key="detonate"
          variant="secondary"
          size="sm"
          onClick={() => onRecordRoundWin(slot, 'spike_detonated')}
          disabled={disabled}
          className="px-2.5 py-1 bg-brand-primary/15 hover:bg-brand-primary/25 border-brand-primary/40 text-brand-primary"
        >
          +DETONATE
        </Button>
      );
    } else {
      buttons.push(
        <Button
          key="defuse"
          variant="secondary"
          size="sm"
          onClick={() => onRecordRoundWin(slot, 'spike_defused')}
          disabled={disabled}
          className="px-2.5 py-1 bg-brand-secondary/15 hover:bg-brand-secondary/25 border-brand-secondary/40 text-brand-secondary"
        >
          +DEFUSE
        </Button>,
        <Button
          key="time"
          variant="secondary"
          size="sm"
          onClick={() => onRecordRoundWin(slot, 'time')}
          disabled={disabled}
          className="px-2.5 py-1 bg-brand-gold/15 hover:bg-brand-gold/25 border-brand-gold/40 text-brand-gold"
        >
          +TIME
        </Button>
      );
    }

    return buttons;
  };

  return (
    <Card className="relative overflow-hidden shadow-xl" padding="none">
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
            <Badge variant="custom" customColor="#fff" customBg="#000" customBorder="#333" className="px-2.5 py-1 rounded-full border font-bold">
              MAP {currentMapIndex + 1}/{match.bestOf} · {currentMap.mapName.toUpperCase()}
            </Badge>
            <Badge
              variant={
                phaseStatus.accent === 'red' ? 'live' :
                phaseStatus.accent === 'amber' ? 'warmup' :
                'custom'
              }
              customColor={phaseStatus.accent === 'cyan' ? '#00f0ff' : undefined}
              customBg={phaseStatus.accent === 'cyan' ? '#00f0ff15' : undefined}
              customBorder={phaseStatus.accent === 'cyan' ? '#00f0ff40' : undefined}
              className="px-2.5 py-1 rounded-full border font-bold"
            >
              {phaseStatus.label}
            </Badge>
          </div>

          {match.spikePlanted && (
            <Badge variant="live" className="px-3 py-1 rounded-full font-mono text-xs font-black animate-pulse flex items-center gap-1.5" leftIcon={<Bomb className="h-3.5 w-3.5" />}>
              SPIKE PLANTED — SITE {match.spikeSite || 'A'}
            </Badge>
          )}
        </div>

        {/* Dual Team Arena */}
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
          {/* Team 1 */}
          <div className="sm:col-span-5 flex flex-col items-center sm:items-end text-center sm:text-right">
            <div className="flex items-center gap-3.5">
              <div>
                <Badge
                  variant={sideState.team1Side === 'attack' ? 'live' : 'custom'}
                  customColor={sideState.team1Side === 'attack' ? '#ff4655' : '#00f0ff'}
                  customBg={sideState.team1Side === 'attack' ? '#ff465520' : '#00f0ff15'}
                  customBorder={sideState.team1Side === 'attack' ? '#ff465540' : '#00f0ff40'}
                  className="px-2 py-0.5 rounded-full border text-[10px] font-mono font-black uppercase"
                >
                  {sideState.team1Side === 'attack' ? 'ATTACK' : 'DEFENSE'}
                </Badge>
                <h3 className="font-teko text-4xl text-white uppercase tracking-wide leading-none mt-1">
                  {team1?.name || 'TEAM 1'}
                </h3>
                <div className="flex items-center justify-center sm:justify-end gap-1.5 mt-1">
                  <span className="text-[10px] font-mono text-slate-400">TO</span>
                  {[0, 1].map((pip) => (
                    <Button
                      key={pip}
                      variant="ghost"
                      size="sm"
                      className="p-1.5 h-2 w-5 rounded-full"
                      onClick={() => onCallTacticalTimeout(1)}
                      disabled={disabled}
                      style={{ backgroundColor: pip < (match.team1TimeoutsLeft ?? 2) ? '#f59e0b' : 'rgba(255,255,255,0.1)' }}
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
              <Button variant="ghost" size="sm" className="w-9 h-9" onClick={() => onAdjustMapScore(1, -1)} disabled={disabled}>
                <Minus className="h-4 w-4" />
              </Button>
              <div className="font-teko text-7xl font-bold text-white leading-none tabular-nums min-w-[56px] text-center">
                {currentMap.score1}
              </div>
              <Button
                variant="primary"
                size="md"
                className="w-10 h-10"
                onClick={() => onRecordRoundWin(1, 'elim')}
                disabled={disabled}
              >
                <Plus className="h-5 w-5" />
              </Button>
            </div>

            <div className="flex flex-wrap justify-center sm:justify-end gap-1.5 mt-2.5">
              {renderRoundButtons(1, sideState.team1Side, team1?.tag || 'T1')}
            </div>
          </div>

          {/* Center Chronometer & Series */}
          <div className="sm:col-span-2 flex flex-col items-center justify-center">
            <div className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">SERIES</div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="p-1" onClick={() => onAdjustSeriesScore(1, -1)} disabled={disabled}>
                <span className="text-xs">−</span>
              </Button>
              <div className="font-teko text-4xl text-brand-gold font-bold leading-none tabular-nums">
                {match.score1} - {match.score2}
              </div>
              <Button variant="ghost" size="sm" className="p-1" onClick={() => onAdjustSeriesScore(2, -1)} disabled={disabled}>
                <span className="text-xs">−</span>
              </Button>
            </div>
            <div className="flex items-center gap-2 text-[9px] font-mono text-slate-500 mb-3">
              <Button variant="ghost" size="sm" className="p-0.5" onClick={() => onAdjustSeriesScore(1, 1)} disabled={disabled}>+T1</Button>
              <span>•</span>
              <Button variant="ghost" size="sm" className="p-0.5" onClick={() => onAdjustSeriesScore(2, 1)} disabled={disabled}>+T2</Button>
            </div>

            <div
              className={`w-full max-w-[152px] rounded-2xl px-3 py-2.5 border flex flex-col items-center backdrop-blur-md ${
                match.spikePlanted
                  ? 'bg-rose-950/70 border-brand-primary shadow-[0_0_24px_rgba(255,70,85,0.45)]'
                  : 'bg-black/60 border-white/15'
              }`}
            >
              <span className="text-[9px] font-mono uppercase tracking-wider text-slate-300">
                {match.clock.label || 'ROUND CLOCK'}
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={`font-mono text-2xl font-black tabular-nums ${
                    match.spikePlanted ? 'text-brand-primary' : timerRunning ? 'text-brand-secondary' : 'text-white'
                  }`}
                >
                  {formatTime(timerSeconds)}
                </span>
                <Button variant="ghost" size="sm" className="p-1" onClick={onToggleTimer} disabled={disabled}>
                  {timerRunning ? <span className="text-amber-400">⏸</span> : <span className="text-emerald-400">▶</span>}
                </Button>
              </div>
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-2">
                <div
                  className={`h-full transition-all duration-300 ${
                    match.spikePlanted ? 'bg-brand-primary' : 'bg-brand-secondary'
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
                <Badge
                  variant={sideState.team2Side === 'attack' ? 'live' : 'custom'}
                  customColor={sideState.team2Side === 'attack' ? '#ff4655' : '#00f0ff'}
                  customBg={sideState.team2Side === 'attack' ? '#ff465520' : '#00f0ff15'}
                  customBorder={sideState.team2Side === 'attack' ? '#ff465540' : '#00f0ff40'}
                  className="px-2 py-0.5 rounded-full border text-[10px] font-mono font-black uppercase"
                >
                  {sideState.team2Side === 'attack' ? 'ATTACK' : 'DEFENSE'}
                </Badge>
                <h3 className="font-teko text-4xl text-white uppercase tracking-wide leading-none mt-1">
                  {team2?.name || 'TEAM 2'}
                </h3>
                <div className="flex items-center justify-center sm:justify-start gap-1.5 mt-1">
                  {[0, 1].map((pip) => (
                    <Button
                      key={pip}
                      variant="ghost"
                      size="sm"
                      className="p-1.5 h-2 w-5 rounded-full"
                      onClick={() => onCallTacticalTimeout(2)}
                      disabled={disabled}
                      style={{ backgroundColor: pip < (match.team2TimeoutsLeft ?? 2) ? '#f59e0b' : 'rgba(255,255,255,0.1)' }}
                    />
                  ))}
                  <span className="text-[10px] font-mono text-slate-400">TO</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-4">
              <Button
                variant="primary"
                size="md"
                className="w-10 h-10"
                onClick={() => onRecordRoundWin(2, 'elim')}
                disabled={disabled}
              >
                <Plus className="h-5 w-5" />
              </Button>
              <div className="font-teko text-7xl font-bold text-white leading-none tabular-nums min-w-[56px] text-center">
                {currentMap.score2}
              </div>
              <Button variant="ghost" size="sm" className="w-9 h-9" onClick={() => onAdjustMapScore(2, -1)} disabled={disabled}>
                <Minus className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex flex-wrap justify-center sm:justify-start gap-1.5 mt-2.5">
              {renderRoundButtons(2, sideState.team2Side, team2?.tag || 'T2')}
            </div>
          </div>
        </div>

        {/* Clock Presets + Map Switcher + Round History Strip */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onSetClockPreset('buy', 30, true, 'BUY PHASE')}
                disabled={disabled}
                className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border-white/10 text-amber-300 font-bold"
              >
                BUY 0:30
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onSetClockPreset('round', 100, true, 'ROUND LIVE')}
                disabled={disabled}
                className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border-white/10 text-brand-secondary font-bold"
              >
                ROUND 1:40
              </Button>
              {(['A', 'B', ...(mapDef.sites === 3 ? ['C'] : [])] as ('A' | 'B' | 'C')[]).map((site) => (
                <Button
                  key={site}
                  variant={match.spikePlanted && match.spikeSite === site ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => onSetClockPreset('spike', 45, true, `SPIKE ${site}`, true, site)}
                  disabled={disabled}
                  className="px-2.5 py-1 font-bold border transition"
                >
                  PLANT {site}
                </Button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {maps.map((m, idx) => (
                <Button
                  key={idx}
                  variant={currentMapIndex === idx ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => onSwitchMap(idx)}
                  disabled={disabled}
                  className="px-2.5 py-1 font-bold border transition"
                >
                  {m.mapName} ({m.score1}-{m.score2})
                </Button>
              ))}
              <Button
                variant="secondary"
                size="sm"
                onClick={onSwapStartingSides}
                disabled={disabled}
                className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border-white/10 text-white flex items-center gap-1"
                leftIcon={<ArrowRightLeft className="h-3 w-3 text-brand-secondary" />}
              >
                SIDES
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onUndoLastRound}
                disabled={disabled || !currentMap.roundHistory?.length}
                className="px-2.5 py-1 bg-white/5 hover:bg-white/10 border-white/10 text-amber-300 flex items-center gap-1"
                leftIcon={<Undo2 className="h-3 w-3" />}
              >
                UNDO
              </Button>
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
                          ? 'bg-brand-primary/15 border-brand-primary/40 text-rose-200'
                          : 'bg-brand-secondary/15 border-brand-secondary/40 text-cyan-200'
                      }`}
                    >
                      <span className="text-[8px] opacity-70">R{r.round}</span>
                      <span className="font-black leading-tight">{winnerTag}</span>
                      <span className="text-[8px]" style={{ color: meta.color }}>
                        {meta.short}
                      </span>
                    </div>
                    {isHalfBoundary && (
                      <div className="flex items-center px-1.5 text-[9px] font-mono font-bold text-brand-gold">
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
    </Card>
  );
};