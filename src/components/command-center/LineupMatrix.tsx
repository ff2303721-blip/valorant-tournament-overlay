import React from 'react';
import { Skull, RefreshCw } from 'lucide-react';
import { Team, ValorantPlayerMatchState, ValorantLoadoutTier } from '../../types/tournament';
import { VALORANT_AGENTS, VALORANT_WEAPONS, ROLE_META, getAgentDef } from '../../data/valorantCatalog';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

interface LineupMatrixProps {
  team: Team | undefined;
  slot: 1 | 2;
  side: 'attack' | 'defense';
  statsMap: Record<string, ValorantPlayerMatchState>;
  teamStats: Record<string, ValorantPlayerMatchState>;
  buyTier: ValorantLoadoutTier;
  timeoutsLeft: number;
  onUpdatePlayerField: (playerId: string, patch: Partial<ValorantPlayerMatchState>) => void;
  onSetTeamBuyTier: (slot: 1 | 2, tier: ValorantLoadoutTier, defaultCredits: number) => void;
  onCallTacticalTimeout: (slot: 1 | 2) => void;
  onReviveAll: () => void;
  disabled?: boolean;
}

const LOADOUT_TIERS: { id: ValorantLoadoutTier; label: string; credits: number; color: string }[] = [
  { id: 'eco', label: 'ECO', credits: 800, color: 'text-slate-200 border-white/25 bg-white/10' },
  { id: 'half', label: 'HALF', credits: 2200, color: 'text-amber-300 border-amber-400/50 bg-amber-500/15' },
  { id: 'bonus', label: 'BONUS', credits: 3100, color: 'text-cyan-300 border-cyan-400/50 bg-cyan-500/15' },
  { id: 'full', label: 'FULL', credits: 4500, color: 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15' },
];

export const LineupMatrix: React.FC<LineupMatrixProps> = ({
  team,
  slot,
  side,
  statsMap,
  teamStats,
  buyTier,
  timeoutsLeft,
  onUpdatePlayerField,
  onSetTeamBuyTier,
  onCallTacticalTimeout,
  onReviveAll,
  disabled = false,
}) => {
  const starters = team?.roster.slice(0, 5) || [];

  return (
    <Card className="relative overflow-hidden">
      <div
        className="absolute top-0 left-0 right-0 h-1"
        style={{ backgroundColor: side === 'attack' ? '#ff4655' : '#00f0ff' }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <Badge
            variant={side === 'attack' ? 'live' : 'custom'}
            customColor={side === 'attack' ? '#ff4655' : '#00f0ff'}
            customBg={side === 'attack' ? '#ff465520' : '#00f0ff15'}
            customBorder={side === 'attack' ? '#ff465540' : '#00f0ff40'}
            className="px-2 py-0.5 rounded-md text-[10px] font-mono font-black uppercase"
          >
            {side === 'attack' ? 'ATK' : 'DEF'}
          </Badge>
          <h3 className="font-teko text-2xl uppercase tracking-wide text-white leading-none">
            {team?.name || `Team ${slot}`}
          </h3>
        </div>

        <div className="flex items-center gap-1">
          {LOADOUT_TIERS.map((tier) => (
            <Button
              key={tier.id}
              variant={buyTier === tier.id ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => onSetTeamBuyTier(slot, tier.id, tier.credits)}
              disabled={disabled}
              className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border transition ${
                buyTier === tier.id ? tier.color : 'text-slate-500 border-white/10 hover:text-slate-200'
              }`}
            >
              {tier.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-3">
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
                  ? 'bg-white/3 border-white/10 hover:border-white/20'
                  : 'bg-black/40 border-rose-950/50 opacity-50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                {/* Real Agent Portrait + IGN + Weapon */}
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => onUpdatePlayerField(p.id, { alive: !st?.alive })}
                    title={st?.alive ? 'Mark Eliminated' : 'Revive Player'}
                    className="relative h-11 w-11 rounded-xl overflow-hidden border shrink-0 bg-bg-0 transition"
                    disabled={disabled}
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
                      <Badge
                        variant="custom"
                        customColor={roleStyle.color}
                        customBg={roleStyle.bg}
                        customBorder={roleStyle.border}
                        className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded border"
                      >
                        {roleStyle.abbr}
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1.5 mt-1">
                      <select
                        value={agentDef.name}
                        onChange={(e) => {
                          onUpdatePlayerField(p.id, { agent: e.target.value, ultPoints: 0 });
                        }}
                        disabled={disabled}
                        className="bg-bg-0 border border-white/10 text-[11px] font-medium text-slate-200 rounded-md px-1.5 py-0.5 outline-none focus:border-brand-primary"
                      >
                        {VALORANT_AGENTS.map((ag) => (
                          <option key={ag.id} value={ag.name}>
                            {ag.name}
                          </option>
                        ))}
                      </select>

                      <select
                        value={st?.weapon || 'Vandal'}
                        onChange={(e) => onUpdatePlayerField(p.id, { weapon: e.target.value })}
                        disabled={disabled}
                        className="bg-bg-0 border border-white/10 text-[11px] font-mono text-brand-secondary rounded-md px-1.5 py-0.5 outline-none"
                      >
                        {VALORANT_WEAPONS.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                      </select>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="px-1.5 py-0.5 text-[10px] font-mono text-amber-300"
                        onClick={() => {
                          const nextShield = st?.shield === 'heavy' ? 'light' : st?.shield === 'light' ? 'none' : 'heavy';
                          onUpdatePlayerField(p.id, { shield: nextShield });
                        }}
                        disabled={disabled}
                      >
                        {st?.shield === 'none' ? '0' : st?.shield === 'light' ? '25' : '50'}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* K / D / A */}
                <div className="flex items-center gap-1 font-mono text-[11px]">
                  {(['kills', 'deaths', 'assists'] as const).map((statKey) => (
                    <div key={statKey} className="flex items-center bg-black/50 border border-white/10 rounded-lg px-1.5 py-1 gap-1">
                      <span className="text-slate-500 uppercase text-[10px]">{statKey[0]}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-0.5 text-slate-400 hover:text-white"
                        onClick={() => onUpdatePlayerField(p.id, { [statKey]: Math.max(0, (st?.[statKey] || 0) - 1) })}
                        disabled={disabled}
                      >
                        −
                      </Button>
                      <span className="text-white font-bold w-4 text-center tabular-nums">{st?.[statKey] || 0}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="p-0.5 text-slate-400 hover:text-brand-secondary"
                        onClick={() => onUpdatePlayerField(p.id, { [statKey]: (st?.[statKey] || 0) + 1 })}
                        disabled={disabled}
                      >
                        +
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Ult Pips + Credits */}
              <div className="mt-2 pt-2 border-t border-white/5 flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9px] font-mono text-slate-500">ULT</span>
                  {Array.from({ length: agentDef.ultCost }).map((_, orbIdx) => {
                    const filled = orbIdx < ultPoints;
                    return (
                      <Button
                        key={orbIdx}
                        variant="ghost"
                        size="sm"
                        className={`h-2.5 w-2.5 rotate-45 border p-0 transition ${
                          ultReady
                            ? 'bg-amber-400 border-amber-200 shadow-[0_0_8px_#f59e0b]'
                            : filled
                            ? 'bg-brand-secondary border-cyan-200'
                            : 'bg-black/60 border-slate-600 hover:border-slate-400'
                        }`}
                        onClick={() => {
                          const nextVal = orbIdx + 1 === ultPoints ? orbIdx : orbIdx + 1;
                          onUpdatePlayerField(p.id, { ultPoints: nextVal });
                        }}
                        disabled={disabled}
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
                      onUpdatePlayerField(p.id, { credits: Math.max(0, Math.min(9000, Number(e.target.value))) })
                    }
                    disabled={disabled}
                    className="w-16 bg-black/50 border border-white/10 rounded-md px-1.5 py-0.5 text-right text-emerald-300 font-bold outline-none focus:border-brand-secondary"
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
    </Card>
  );
};