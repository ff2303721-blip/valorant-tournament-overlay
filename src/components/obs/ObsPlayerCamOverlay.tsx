import React from 'react';
import { Tournament, Team, Player } from '../../types/tournament';

interface ObsPlayerCamOverlayProps {
  tournament: Tournament;
  activeTeam?: 1 | 2;
}

export const ObsPlayerCamOverlay: React.FC<ObsPlayerCamOverlayProps> = ({ tournament, activeTeam = 1 }) => {
  const allMatches = tournament.rounds.flatMap((r) => r.matches);
  const activeMatch = allMatches.find((m) => m.id === tournament.activeMatchId) || allMatches[0];

  if (!activeMatch) return <div className="w-full h-full flex items-center justify-center text-slate-500">No Active Match</div>;

  const team1 = tournament.teams.find((t) => t.id === activeMatch.team1Id);
  const team2 = tournament.teams.find((t) => t.id === activeMatch.team2Id);

  const team = activeTeam === 1 ? team1 : team2;
  const players = team?.roster.slice(0, 5) || [];

  return (
    <div className="w-full h-full bg-black p-4 overflow-hidden">
      <div className="h-full flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl border-2 flex items-center justify-center font-black text-lg text-white overflow-hidden"
              style={{ borderColor: team?.color || '#ff4655' }}>
              {team?.logo ? <img src={team.logo} alt="" className="w-full h-full object-cover" /> : team?.tag}
            </div>
            <div>
              <div className="font-teko text-2xl uppercase tracking-wide text-white">{team?.name || 'TEAM'}</div>
              <div className="text-xs font-mono text-slate-400">PLAYER CAMERAS · {activeMatch.matchCode}</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-mono text-slate-500">LIVE</div>
            <div className="font-mono text-sm tabular-nums text-brand-secondary" id="cam-clock">00:00</div>
          </div>
        </div>

        {/* Player Camera Grid */}
        <div className="flex-1 grid grid-cols-2 gap-3 overflow-y-auto">
          {players.map((player, index) => (
            <div key={player.id} className="relative bg-black/50 border border-white/10 rounded-xl overflow-hidden flex flex-col">
              {/* Camera Feed Placeholder */}
              <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
                {/* In production, this would be a video stream */}
                <div className="absolute inset-0 bg-gradient-to-br from-brand-primary/10 via-transparent to-brand-secondary/10" />
                <div className="relative z-10 text-center">
                  <div className="w-16 h-16 mx-auto mb-2 rounded-full border-2 flex items-center justify-center text-2xl font-black text-white"
                    style={{ borderColor: team?.color || '#ff4655' }}>
                    {player.avatar ? <img src={player.avatar} alt="" className="w-full h-full object-cover rounded-full" /> : player.ign.charAt(0)}
                  </div>
                  <div className="font-teko text-lg uppercase tracking-wide text-white">{player.ign}</div>
                  <div className="text-xs text-slate-400">{player.role || 'Player'}</div>
                </div>

                {/* Live indicator */}
                <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-1 bg-black/70 backdrop-blur rounded-full border border-brand-primary/50">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-primary animate-pulse" />
                  <span className="text-[10px] font-mono font-bold text-brand-primary">LIVE</span>
                </div>

                {/* Stats overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/90 to-transparent">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="font-mono text-xl font-bold text-white" id={`kills-${player.id}`}>0</div>
                      <div className="text-[10px] text-slate-400">K</div>
                    </div>
                    <div>
                      <div className="font-mono text-xl font-bold text-white" id={`deaths-${player.id}`}>0</div>
                      <div className="text-[10px] text-slate-400">D</div>
                    </div>
                    <div>
                      <div className="font-mono text-xl font-bold text-white" id={`assists-${player.id}`}>0</div>
                      <div className="text-[10px] text-slate-400">A</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Player Info Bar */}
              <div className="p-2 bg-black/50 border-t border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded border flex items-center justify-center text-xs font-bold"
                    style={{ borderColor: team?.color || '#ff4655' }}>
                    {index + 1}
                  </div>
                  <span className="text-xs font-medium text-slate-300">{player.name}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] font-mono">
                  <span className="text-brand-gold">${player.auctionPrice || 0}</span>
                  <span className="text-slate-500">ACS: <span id={`acs-${player.id}`} className="text-white">0</span></span>
                </div>
              </div>
            </div>
          ))}

          {/* Empty slots if less than 5 players */}
          {players.length < 5 && Array.from({ length: 5 - players.length }).map((_, i) => (
            <div key={`empty-${i}`} className="relative bg-black/30 border border-white/5 rounded-xl flex items-center justify-center">
              <div className="text-center text-slate-600">
                <div className="w-12 h-12 mx-auto mb-2 rounded-full border-2 border-dashed border-white/10 flex items-center justify-center">
                  <span className="text-2xl">+</span>
                </div>
                <div className="font-teko text-lg uppercase tracking-wide">EMPTY SLOT</div>
                <div className="text-xs text-slate-500">No player assigned</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        .animate-pulse { animation: pulse 1.5s ease-in-out infinite; }
      `}</style>
    </div>
  );
};