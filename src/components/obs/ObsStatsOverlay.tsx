import React from 'react';
import { Tournament, Match, Team, ValorantRoundLog } from '../../types/tournament';
import { getMapDef } from '../../data/valorantCatalog';

interface ObsStatsOverlayProps {
  tournament: Tournament;
}

export const ObsStatsOverlay: React.FC<ObsStatsOverlayProps> = ({ tournament }) => {
  const allMatches = tournament.rounds.flatMap((r) => r.matches);
  const activeMatch = allMatches.find((m) => m.id === tournament.activeMatchId) || allMatches[0];

  if (!activeMatch) return <div className="w-full h-full flex items-center justify-center text-slate-500">No Active Match</div>;

  const team1 = tournament.teams.find((t) => t.id === activeMatch.team1Id);
  const team2 = tournament.teams.find((t) => t.id === activeMatch.team2Id);
  const currentMapIndex = activeMatch.currentMapIndex ?? 0;
  const currentMap = activeMatch.maps[currentMapIndex];
  const mapDef = getMapDef(currentMap.mapName);

  const roundHistory = currentMap.roundHistory || [];

  return (
    <div className="w-full h-full bg-black p-4 overflow-hidden">
      <div className="h-full flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <img src={mapDef.icon} alt={mapDef.name} className="w-8 h-8 rounded" />
            <div>
              <div className="font-teko text-xl uppercase tracking-wide text-white">{currentMap.mapName.toUpperCase()}</div>
              <div className="text-xs font-mono text-slate-400">{activeMatch.matchCode} · BO{activeMatch.bestOf}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-mono text-slate-500">ROUND HISTORY</div>
            <div className="font-mono text-sm tabular-nums text-brand-secondary">{roundHistory.length} Rounds</div>
          </div>
        </div>

        {/* Score Summary */}
        <div className="grid grid-cols-2 gap-3 bg-black/50 border border-white/10 rounded-xl p-3">
          <div className="text-center" style={{ borderRightColor: team1?.color || '#ff4655' }}>
            <div className="font-teko text-3xl font-bold text-white" style={{ color: team1?.color }}>{currentMap.score1}</div>
            <div className="text-xs text-slate-400 uppercase">{team1?.tag || 'TEAM 1'}</div>
          </div>
          <div className="text-center" style={{ borderLeftColor: team2?.color || '#00f0ff' }}>
            <div className="font-teko text-3xl font-bold text-white" style={{ color: team2?.color }}>{currentMap.score2}</div>
            <div className="text-xs text-slate-400 uppercase">{team2?.tag || 'TEAM 2'}</div>
          </div>
        </div>

        {/* Round History Table */}
        <div className="flex-1 overflow-y-auto bg-black/50 border border-white/10 rounded-xl">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-black/30 text-xs font-mono uppercase text-slate-400 sticky top-0">
                <th className="p-2 w-12">ROUND</th>
                <th className="p-2">WINNER</th>
                <th className="p-2 w-24">SIDE</th>
                <th className="p-2 w-28">REASON</th>
                <th className="p-2 w-24">SCORE</th>
              </tr>
            </thead>
            <tbody>
              {roundHistory.map((r, i) => {
                const winnerTag = r.winnerSlot === 1 ? team1?.tag || 'T1' : team2?.tag || 'T2';
                const winnerColor = r.winnerSlot === 1 ? (team1?.color || '#ff4655') : (team2?.color || '#00f0ff');
                const sideColor = r.winnerSide === 'attack' ? '#ff4655' : '#00f0ff';

                return (
                  <tr key={r.round} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                    <td className="p-2 font-mono font-bold text-brand-secondary text-center">{r.round}</td>
                    <td className="p-2 font-bold text-white" style={{ color: winnerColor }}>{winnerTag}</td>
                    <td className="p-2 text-center">
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold" style={{ backgroundColor: `${sideColor}20`, color: sideColor, borderColor: sideColor }}>
                        {r.winnerSide.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-2 text-[11px] text-slate-300">{r.reason.replace('_', ' ').toUpperCase()}</td>
                    <td className="p-2 font-mono text-center tabular-nums text-brand-gold">{currentMap.score1}-{currentMap.score2}</td>
                  </tr>
                );
              })}
              {roundHistory.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500 font-mono">No rounds played yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Economy Summary */}
        {currentMap.team1BuyTier || currentMap.team2BuyTier ? (
          <div className="grid grid-cols-2 gap-3 bg-black/50 border border-white/10 rounded-xl p-3">
            <div className="text-center">
              <div className="text-xs text-slate-400 uppercase mb-1">{team1?.tag || 'T1'} ECONOMY</div>
              <div className="font-mono text-lg font-bold text-brand-gold">${currentMap.team1BuyTier?.toUpperCase() || 'FULL'}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-slate-400 uppercase mb-1">{team2?.tag || 'T2'} ECONOMY</div>
              <div className="font-mono text-lg font-bold text-brand-gold">${currentMap.team2BuyTier?.toUpperCase() || 'FULL'}</div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
};