import React from 'react';
import { Tournament } from '../../types/tournament';
import { DoubleElimBracketTree } from '../DoubleElimBracketTree';
import { Trophy } from 'lucide-react';

interface ObsBracketProps {
  tournament: Tournament;
  isPreview?: boolean;
}

export const ObsBracketOverlay: React.FC<ObsBracketProps> = ({
  tournament,
  isPreview = false,
}) => {
  return (
    <div
      className={`w-full h-full flex flex-col justify-between ${
        isPreview ? 'p-3' : 'p-8 min-h-screen'
      } bg-gradient-to-b from-[#07090f]/95 via-[#0b0e18]/98 to-[#06070c]/95 backdrop-blur-xl text-white select-none`}
    >
      {/* Top Broadcast Header */}
      <div className="flex items-center justify-between border-b border-[#ff4655]/40 pb-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded bg-[#ff4655]/15 border border-[#ff4655]/50 flex items-center justify-center text-[#ff4655]">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#00f0ff]">
              {tournament.name} // {tournament.stage}
            </span>
            <h2 className="font-teko text-3xl uppercase tracking-wider leading-none text-white">
              OFFICIAL PLAYOFF BRACKET TREE
            </h2>
          </div>
        </div>

        <div className="text-right font-mono">
          <div className="text-xs font-bold text-[#ffbe1a]">
            PRIZE POOL: ₹{tournament.prizePool.total.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400">
            {tournament.broadcast.sponsorName}
          </div>
        </div>
      </div>

      {/* Bracket Canvas */}
      <div className="my-auto overflow-auto py-3">
        <DoubleElimBracketTree
          tournament={tournament}
          filter="all"
          editable={false}
          selectedMatchId={tournament.activeMatchId}
        />
      </div>

      {/* Footer Ticker */}
      <div className="border-t border-[#1e2433] pt-2 flex items-center justify-between text-[11px] font-mono text-slate-400">
        <span className="text-[#ff4655] font-bold uppercase">VALORANT VCT DOUBLE ELIMINATION</span>
        <span className="truncate max-w-xl">{tournament.broadcast.tickerText}</span>
      </div>
    </div>
  );
};
