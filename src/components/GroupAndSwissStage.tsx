import React, { useState } from 'react';
import { 
  Table, 
  Trophy, 
  ShieldCheck, 
  ChevronRight, 
  CheckCircle2, 
  Zap, 
  RotateCcw,
  Plus,
  Minus,
  Award,
  Layers
} from 'lucide-react';
import { Tournament, Team } from '../types/tournament';
import { sfx } from '../utils/soundEffects';

interface GroupAndSwissStageProps {
  tournament: Tournament;
  onUpdateTournament: (tournament: Tournament) => void;
}

export const GroupAndSwissStage: React.FC<GroupAndSwissStageProps> = ({
  tournament,
  onUpdateTournament,
}) => {
  const [activeView, setActiveView] = useState<'groups' | 'swiss'>('groups');

  // Split teams into Group A and Group B
  const half = Math.ceil(tournament.teams.length / 2);
  const groupA = [...tournament.teams.slice(0, half)].sort((a, b) => b.points - a.points || (b.roundsWon - b.roundsLost) - (a.roundsWon - a.roundsLost));
  const groupB = [...tournament.teams.slice(half)].sort((a, b) => b.points - a.points || (b.roundsWon - b.roundsLost) - (a.roundsWon - a.roundsLost));

  // Swiss Standings
  const swissStandings = [...tournament.teams].sort((a, b) => {
    if (b.matchesWon !== a.matchesWon) return b.matchesWon - a.matchesWon;
    const diffB = b.roundsWon - b.roundsLost;
    const diffA = a.roundsWon - a.roundsLost;
    return diffB - diffA;
  });

  const adjustTeamStat = (teamId: string, stat: 'matchesWon' | 'roundsWon' | 'points', delta: number) => {
    if (delta > 0) sfx.playScoreUp();
    else sfx.playClick();

    const updatedTeams = tournament.teams.map((t) => {
      if (t.id === teamId) {
        const val = Math.max(0, (t[stat] || 0) + delta);
        return {
          ...t,
          [stat]: val,
          ...(stat === 'matchesWon' ? { matchesPlayed: Math.max(0, t.matchesPlayed + delta) } : {}),
        };
      }
      return t;
    });

    onUpdateTournament({
      ...tournament,
      teams: updatedTeams,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#08090d] text-[#ece8e1] font-sans select-none overflow-hidden p-3 lg:p-5">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b-2 border-[#ff4655] mb-4 gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded bg-[#ff4655]/15 border border-[#ff4655]/40 text-[#ff4655]">
            <Table className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-teko text-3xl sm:text-4xl uppercase tracking-wider text-white leading-none">
              GROUP STAGE & <span className="text-[#ff4655]">SWISS LEADERBOARDS</span>
            </h1>
            <div className="text-xs text-[#8b978f] font-rajdhani font-semibold tracking-wider uppercase">
              Official Standings Matrix • Round Differential (RD) • Seeding Into Playoffs
            </div>
          </div>
        </div>

        {/* View Switcher */}
        <div className="flex items-center gap-1.5 rounded border border-[#272d3f] bg-[#0e1117] p-1 font-rajdhani text-xs font-bold uppercase">
          <button
            onClick={() => {
              sfx.playClick();
              setActiveView('groups');
            }}
            className={`px-3 py-1 rounded transition ${
              activeView === 'groups' ? 'bg-[#ff4655] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Dual Groups (A & B)
          </button>
          <button
            onClick={() => {
              sfx.playClick();
              setActiveView('swiss');
            }}
            className={`px-3 py-1 rounded transition ${
              activeView === 'swiss' ? 'bg-[#ff4655] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Swiss Format Ladder
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto space-y-4">
        {activeView === 'groups' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Group A */}
            <div className="bg-[#0e1017] border border-[#272d3f] rounded flex flex-col relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-[#00f0ff]"></div>
              
              <div className="p-3.5 border-b border-[#272d3f] bg-black/30 flex items-center justify-between font-rajdhani font-bold text-sm uppercase tracking-wider">
                <span className="flex items-center gap-2 text-white">
                  <span className="w-2 h-2 rounded-full bg-[#00f0ff]" />
                  GROUP ALPHA (A)
                </span>
                <span className="text-xs text-slate-400 font-mono">TOP 2 ADVANCE</span>
              </div>

              <div className="divide-y divide-[#272d3f] p-1">
                {groupA.map((t, idx) => (
                  <div key={t.id} className="p-3 flex items-center justify-between font-mono text-xs hover:bg-[#141920] transition">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`font-heading font-black text-lg w-5 ${idx < 2 ? 'text-[#00f0ff]' : 'text-slate-500'}`}>
                        {idx + 1}
                      </span>
                      <div className="w-7 h-7 rounded bg-[#303843] border border-[#46505c] flex items-center justify-center text-[10px] font-heading font-bold text-white shrink-0">
                        {t.tag.slice(0, 2)}
                      </div>
                      <div className="truncate">
                        <span className="font-rajdhani font-bold text-sm text-white block truncate">{t.name}</span>
                        <small className="text-slate-500">[{t.tag}] • Seed #{t.seed}</small>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-emerald-400 font-bold">{t.matchesWon}W - {t.matchesLost}L</div>
                        <small className="text-slate-500">Diff: {t.roundsWon - t.roundsLost}</small>
                      </div>

                      <div className="text-right pl-2 border-l border-white/10">
                        <span className="font-teko text-2xl text-white font-bold block leading-none">{t.points}</span>
                        <small className="text-[9px] text-[#00f0ff]">PTS</small>
                      </div>

                      <div className="flex gap-1">
                        <button
                          onClick={() => adjustTeamStat(t.id, 'points', 1)}
                          className="w-6 h-6 rounded bg-black/40 border border-[#272d3f] hover:border-[#ff4655] flex items-center justify-center text-slate-300"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Group B */}
            <div className="bg-[#0e1017] border border-[#272d3f] rounded flex flex-col relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-[#ff4655]"></div>
              
              <div className="p-3.5 border-b border-[#272d3f] bg-black/30 flex items-center justify-between font-rajdhani font-bold text-sm uppercase tracking-wider">
                <span className="flex items-center gap-2 text-white">
                  <span className="w-2 h-2 rounded-full bg-[#ff4655]" />
                  GROUP OMEGA (B)
                </span>
                <span className="text-xs text-slate-400 font-mono">TOP 2 ADVANCE</span>
              </div>

              <div className="divide-y divide-[#272d3f] p-1">
                {groupB.map((t, idx) => (
                  <div key={t.id} className="p-3 flex items-center justify-between font-mono text-xs hover:bg-[#141920] transition">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`font-heading font-black text-lg w-5 ${idx < 2 ? 'text-[#ff4655]' : 'text-slate-500'}`}>
                        {idx + 1}
                      </span>
                      <div className="w-7 h-7 rounded bg-[#303843] border border-[#46505c] flex items-center justify-center text-[10px] font-heading font-bold text-white shrink-0">
                        {t.tag.slice(0, 2)}
                      </div>
                      <div className="truncate">
                        <span className="font-rajdhani font-bold text-sm text-white block truncate">{t.name}</span>
                        <small className="text-slate-500">[{t.tag}] • Seed #{t.seed}</small>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-emerald-400 font-bold">{t.matchesWon}W - {t.matchesLost}L</div>
                        <small className="text-slate-500">Diff: {t.roundsWon - t.roundsLost}</small>
                      </div>

                      <div className="text-right pl-2 border-l border-white/10">
                        <span className="font-teko text-2xl text-white font-bold block leading-none">{t.points}</span>
                        <small className="text-[9px] text-[#ffbe1a]">PTS</small>
                      </div>

                      <div className="flex gap-1">
                        <button
                          onClick={() => adjustTeamStat(t.id, 'points', 1)}
                          className="w-6 h-6 rounded bg-black/40 border border-[#272d3f] hover:border-[#ff4655] flex items-center justify-center text-slate-300"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Swiss Ladder Matrix */
          <div className="bg-[#0e1017] border border-[#272d3f] rounded flex flex-col relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-[#ff4655]"></div>

            <div className="p-3.5 border-b border-[#272d3f] bg-black/30 flex items-center justify-between font-rajdhani font-bold text-sm uppercase tracking-wider">
              <span className="flex items-center gap-2 text-white">
                <Layers className="h-4 w-4 text-[#ff4655]" />
                SWISS STAGE STANDINGS LADDER
              </span>
              <span className="text-xs text-[#85e4a2] font-mono">3 WINS QUALIFIES • 3 LOSSES ELIMINATES</span>
            </div>

            <div className="divide-y divide-[#272d3f] p-1 font-mono text-xs">
              <div className="grid grid-cols-12 bg-[#151a21] p-3 text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                <span className="col-span-5">FRANCHISE / SEED</span>
                <span className="col-span-2 text-center">MATCH SCORE</span>
                <span className="col-span-2 text-center">ROUND DIFF</span>
                <span className="col-span-2 text-center">POINTS</span>
                <span className="col-span-1 text-right">STATUS</span>
              </div>

              {swissStandings.map((t, idx) => {
                const diff = t.roundsWon - t.roundsLost;
                const isAdvancing = t.matchesWon >= 3 || idx < 4;

                return (
                  <div key={t.id} className="grid grid-cols-12 items-center p-3 hover:bg-[#141920] transition">
                    <div className="col-span-5 flex items-center gap-3">
                      <span className={`font-heading font-black text-xl w-6 ${idx < 4 ? 'text-[#ff4655]' : 'text-slate-500'}`}>
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="w-8 h-8 rounded bg-[#303843] border border-[#46505c] flex items-center justify-center text-xs font-heading font-bold text-white shrink-0">
                        {t.tag.slice(0, 2)}
                      </div>
                      <div>
                        <span className="font-rajdhani font-bold text-sm text-white block">{t.name}</span>
                        <small className="text-slate-500 font-mono">[{t.tag}] • Seed #{t.seed}</small>
                      </div>
                    </div>

                    <div className="col-span-2 text-center font-bold text-emerald-400">
                      {t.matchesWon} - {t.matchesLost}
                    </div>

                    <div className={`col-span-2 text-center font-bold ${diff >= 0 ? 'text-slate-200' : 'text-rose-400'}`}>
                      {diff >= 0 ? `+${diff}` : diff}
                    </div>

                    <div className="col-span-2 text-center font-teko text-2xl font-bold text-white leading-none">
                      {t.points}
                    </div>

                    <div className="col-span-1 text-right">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                        isAdvancing
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      }`}>
                        {isAdvancing ? '2-0 POOL' : '1-1 POOL'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
