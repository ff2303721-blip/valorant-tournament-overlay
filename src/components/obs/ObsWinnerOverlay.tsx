import React, { useEffect } from 'react';
import { Tournament, Team } from '../../types/tournament';
import { Trophy, Crown, Sparkles, Award } from 'lucide-react';
import confetti from 'canvas-confetti';

interface ObsWinnerProps {
  tournament: Tournament;
  isPreview?: boolean;
}

export const ObsWinnerOverlay: React.FC<ObsWinnerProps> = ({
  tournament,
  isPreview = false,
}) => {
  // Find Grand Finals winner or top seed
  const gfMatch = tournament.rounds.find((r) => r.bracketType === 'grand')?.matches[0];
  const champion: Team = tournament.teams.find((t) => t.id === gfMatch?.winnerId) || tournament.teams[0];

  useEffect(() => {
    if (!isPreview) {
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.6 },
        colors: ['#ffb703', '#00f0ff', '#ffffff', '#ff2a5f'],
      });
    }
  }, [isPreview]);

  const topPrize = tournament.prizePool?.distribution[0]?.amount || 350000;

  return (
    <div className={`w-full h-full flex flex-col justify-between items-center text-center ${isPreview ? 'p-6' : 'p-16 min-h-screen'} bg-gradient-to-b from-[#0e0c05]/95 via-[#141005]/98 to-[#060502]/95 backdrop-blur-xl text-white select-none`}>
      {/* Top Banner */}
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-2 rounded-full bg-yellow-500/20 px-4 py-1 border border-yellow-500/40 text-yellow-300 font-mono text-xs font-bold uppercase tracking-widest mb-2">
          <Sparkles className="h-4 w-4 text-yellow-400" /> TOURNAMENT CHAMPIONS CROWNED
        </div>
        <h1 className="text-xl sm:text-3xl font-black uppercase tracking-tight text-slate-200">
          {tournament.name}
        </h1>
      </div>

      {/* Main Champion Card */}
      <div className="my-auto flex flex-col items-center justify-center space-y-4">
        {/* Golden Trophy Icon */}
        <div className="relative flex h-28 w-28 sm:h-36 sm:w-36 items-center justify-center rounded-3xl bg-gradient-to-br from-yellow-400 via-amber-500 to-yellow-600 p-1 shadow-[0_0_50px_rgba(255,183,3,0.5)]">
          <div className="flex h-full w-full items-center justify-center rounded-3xl bg-[#0e0c04]">
            <Trophy className="h-16 w-16 sm:h-20 sm:w-20 text-yellow-400 animate-bounce" />
          </div>
          <Crown className="h-10 w-10 text-yellow-300 absolute -top-5 fill-current" />
        </div>

        {/* Team Name */}
        <div>
          <span className="font-mono text-sm font-bold uppercase tracking-widest text-yellow-400">
            GRAND FINALS VICTOR // #{champion.tag}
          </span>
          <h2 className="text-4xl sm:text-6xl font-black text-white tracking-tight uppercase mt-1">
            {champion.name}
          </h2>
        </div>

        {/* Prize Money Banner */}
        <div className="rounded-2xl border border-yellow-500/50 bg-yellow-500/10 px-8 py-3 text-center backdrop-blur-md">
          <div className="text-[11px] font-mono text-yellow-300 font-bold uppercase tracking-widest">
            FIRST PLACE PRIZE EARNED
          </div>
          <div className="font-mono text-3xl sm:text-4xl font-black text-yellow-400">
            ${topPrize.toLocaleString()} {tournament.prizePool.currency}
          </div>
        </div>

        {/* Roster Showcase */}
        <div className="pt-2">
          <div className="flex flex-wrap justify-center gap-2">
            {champion.roster?.slice(0, 5).map((p) => (
              <div key={p.id} className="rounded-xl border border-yellow-500/30 bg-black/50 px-3 py-1.5 text-center">
                <div className="font-black text-sm text-white">{p.ign}</div>
                <div className="text-[10px] font-mono text-yellow-400/80">{p.role}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="text-xs font-mono text-slate-500 uppercase tracking-widest">
        BROADCAST CONCLUDED // THANK YOU FOR WATCHING • PRODUCTION BY NEXUS
      </div>
    </div>
  );
};
