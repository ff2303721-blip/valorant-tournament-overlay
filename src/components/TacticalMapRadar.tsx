import React from 'react';
import { Bomb, Coins, Shield, Swords, TrendingUp } from 'lucide-react';
import { MapGame, Match, Team, ValorantPlayerMatchState } from '../types/tournament';
import { getMapDef } from '../data/valorantCatalog';
import { ValorantSide } from '../utils/valorantEngine';

interface TacticalMapRadarProps {
  match: Match;
  map: MapGame;
  team1?: Team;
  team2?: Team;
  team1Side: ValorantSide;
  team2Side: ValorantSide;
  team1Stats: Record<string, ValorantPlayerMatchState>;
  team2Stats: Record<string, ValorantPlayerMatchState>;
  onPlantSpikeSite: (site: 'A' | 'B' | 'C') => void;
}

export const TacticalMapRadar: React.FC<TacticalMapRadarProps> = ({
  match,
  map,
  team1,
  team2,
  team1Side,
  team2Side,
  team1Stats,
  team2Stats,
  onPlantSpikeSite,
}) => {
  const mapDef = getMapDef(map.mapName);

  const calcCredits = (team: Team | undefined, stats: Record<string, ValorantPlayerMatchState>) => {
    if (!team) return 0;
    return team.roster.slice(0, 5).reduce((sum, p) => sum + (stats[p.id]?.credits ?? 3900), 0);
  };

  const t1Credits = calcCredits(team1, team1Stats);
  const t2Credits = calcCredits(team2, team2Stats);
  const totalCredits = Math.max(1, t1Credits + t2Credits);
  const t1Share = Math.round((t1Credits / totalCredits) * 100);

  const history = map.roundHistory || [];
  const t1Streak = (() => {
    let s = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].winnerSlot === 1) s++;
      else break;
    }
    return s;
  })();
  const t2Streak = (() => {
    let s = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].winnerSlot === 2) s++;
      else break;
    }
    return s;
  })();

  const sites: { id: 'A' | 'B' | 'C'; x: string; y: string }[] =
    mapDef.sites === 3
      ? [
          { id: 'A', x: '20%', y: '34%' },
          { id: 'B', x: '50%', y: '26%' },
          { id: 'C', x: '80%', y: '34%' },
        ]
      : [
          { id: 'A', x: '25%', y: '34%' },
          { id: 'B', x: '75%', y: '34%' },
        ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
      {/* Real Valorant Map Minimap Radar */}
      <div className="md:col-span-7 rounded-2xl border border-white/10 bg-[#0b0e17]/90 backdrop-blur-xl p-4 relative overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#00f0ff] block">
              TACTICAL MINIMAP // CLICK SITE TO PLANT SPIKE
            </span>
            <h3 className="font-teko text-3xl uppercase tracking-wider text-white leading-none mt-0.5">
              {mapDef.name} <span className="text-slate-400 text-xl">· {mapDef.location}</span>
            </h3>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[10px] font-mono text-slate-300">
            {mapDef.sites} SITES
          </span>
        </div>

        <div className="relative h-64 rounded-xl border border-white/10 bg-[#06080d] overflow-hidden flex items-center justify-center">
          <img
            src={mapDef.splash}
            alt={mapDef.name}
            className="absolute inset-0 w-full h-full object-cover opacity-15 pointer-events-none"
          />
          <img
            src={mapDef.minimap}
            alt={`${mapDef.name} minimap`}
            className="relative z-10 h-[92%] w-auto object-contain opacity-90 drop-shadow-[0_0_24px_rgba(0,240,255,0.2)] pointer-events-none"
          />

          {/* Clickable Bomb Sites */}
          {sites.map((site) => {
            const isPlantedHere = match.spikePlanted && (match.spikeSite || 'A') === site.id;
            return (
              <button
                key={site.id}
                onClick={() => onPlantSpikeSite(site.id)}
                style={{ left: site.x, top: site.y }}
                className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-mono text-xs font-black transition cursor-pointer backdrop-blur-md ${
                  isPlantedHere
                    ? 'bg-[#ff4655] border-white text-white shadow-[0_0_28px_#ff4655] scale-110 animate-pulse'
                    : 'bg-[#090d16]/85 border-white/25 text-white hover:border-[#ff4655] hover:bg-[#ff4655]/30'
                }`}
              >
                {isPlantedHere && <Bomb className="h-3.5 w-3.5" />}
                <span>SITE {site.id}</span>
              </button>
            );
          })}

          <div className="absolute z-20 bottom-2.5 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/70 border border-[#ff4655]/30 text-[10px] font-mono text-[#ff4655] font-bold">
            <Swords className="h-3 w-3" />
            <span>ATK: {team1Side === 'attack' ? team1?.tag || 'T1' : team2?.tag || 'T2'}</span>
          </div>
          <div className="absolute z-20 bottom-2.5 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-black/70 border border-[#00f0ff]/30 text-[10px] font-mono text-[#00f0ff] font-bold">
            <Shield className="h-3 w-3" />
            <span>DEF: {team2Side === 'defense' ? team2?.tag || 'T2' : team1?.tag || 'T1'}</span>
          </div>
        </div>
      </div>

      {/* Team Economy & Momentum Analytics */}
      <div className="md:col-span-5 rounded-2xl border border-white/10 bg-[#0b0e17]/90 backdrop-blur-xl p-4 flex flex-col justify-between space-y-4">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
          <span className="text-xs font-mono font-bold uppercase text-slate-200 flex items-center gap-2">
            <Coins className="h-4 w-4 text-amber-400" />
            ECONOMY & MOMENTUM
          </span>
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-mono text-emerald-300 font-bold">
            {t1Credits >= t2Credits ? `${team1?.tag || 'T1'} ECO ADV` : `${team2?.tag || 'T2'} ECO ADV`}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-mono font-bold">
            <span className="text-[#ff4655]">
              {team1?.tag || 'T1'}: ${t1Credits.toLocaleString()}
            </span>
            <span className="text-[#00f0ff]">
              ${t2Credits.toLocaleString()} :{team2?.tag || 'T2'}
            </span>
          </div>
          <div className="h-3 w-full rounded-full bg-black/60 border border-white/10 overflow-hidden flex">
            <div
              className="h-full bg-gradient-to-r from-[#ff4655] to-rose-400 transition-all duration-300"
              style={{ width: `${t1Share}%` }}
            />
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-[#00f0ff] transition-all duration-300"
              style={{ width: `${100 - t1Share}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 font-mono">
          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
            <div className="text-[10px] text-slate-400 uppercase">{team1?.tag || 'T1'} ALIVE</div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-lg font-black text-white">
                {Object.values(team1Stats).filter((s) => s.alive).length}/5 UP
              </span>
              {t1Streak >= 2 && (
                <span className="flex items-center gap-0.5 text-xs font-bold text-amber-400">
                  <TrendingUp className="h-3.5 w-3.5" /> {t1Streak}W
                </span>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3">
            <div className="text-[10px] text-slate-400 uppercase">{team2?.tag || 'T2'} ALIVE</div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-lg font-black text-white">
                {Object.values(team2Stats).filter((s) => s.alive).length}/5 UP
              </span>
              {t2Streak >= 2 && (
                <span className="flex items-center gap-0.5 text-xs font-bold text-amber-400">
                  <TrendingUp className="h-3.5 w-3.5" /> {t2Streak}W
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
