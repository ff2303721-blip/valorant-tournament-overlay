import React, { useState } from 'react';
import { 
  Trophy, 
  Flame, 
  Crosshair, 
  Plus, 
  Minus, 
  Crown, 
  Sparkles,
  RotateCcw,
  Target,
  Award
} from 'lucide-react';
import { Tournament, BRMatchLobby, Team } from '../types/tournament';
import { sfx } from '../utils/soundEffects';

interface BattleRoyaleTrackerProps {
  tournament: Tournament;
  onUpdateTournament: (tournament: Tournament) => void;
}

export const BattleRoyaleTracker: React.FC<BattleRoyaleTrackerProps> = ({
  tournament,
  onUpdateTournament,
}) => {
  const lobbies = tournament.brLobbies || [];
  const [selectedLobbyIdx, setSelectedLobbyIdx] = useState(0);

  const activeLobby: BRMatchLobby | undefined = lobbies[selectedLobbyIdx];

  const getPlacementPoints = (rank: number): number => {
    switch (rank) {
      case 1: return 12;
      case 2: return 9;
      case 3: return 7;
      case 4: return 5;
      case 5: return 4;
      case 6:
      case 7: return 3;
      case 8:
      case 9:
      case 10: return 2;
      case 11:
      case 12:
      case 13:
      case 14:
      case 15: return 1;
      default: return 0;
    }
  };

  const leaderboard = tournament.teams.map((team) => {
    let totalKills = 0;
    let totalPlacementPts = 0;
    let totalOverallPts = 0;
    let winsCount = 0;

    lobbies.forEach((lobby) => {
      const score = lobby.teamScores[team.id];
      if (score) {
        totalKills += score.kills;
        const placePts = getPlacementPoints(score.placement);
        totalPlacementPts += placePts;
        totalOverallPts += (score.kills + placePts);
        if (score.placement === 1) winsCount++;
      }
    });

    return {
      team,
      totalKills,
      totalPlacementPts,
      totalOverallPts,
      winsCount,
    };
  }).sort((a, b) => b.totalOverallPts - a.totalOverallPts || b.totalKills - a.totalKills);

  const updateLobbyScore = (teamId: string, field: 'placement' | 'kills', delta: number) => {
    sfx.playClick();
    if (!activeLobby) return;

    const currentScore = activeLobby.teamScores[teamId] || { placement: 10, kills: 0, total: 0 };
    const newPlacement = field === 'placement' ? Math.max(1, currentScore.placement + delta) : currentScore.placement;
    const newKills = field === 'kills' ? Math.max(0, currentScore.kills + delta) : currentScore.kills;
    const newTotal = newKills + getPlacementPoints(newPlacement);

    const updatedLobbies = [...lobbies];
    updatedLobbies[selectedLobbyIdx] = {
      ...activeLobby,
      teamScores: {
        ...activeLobby.teamScores,
        [teamId]: {
          placement: newPlacement,
          kills: newKills,
          total: newTotal,
        },
      },
    };

    onUpdateTournament({
      ...tournament,
      brLobbies: updatedLobbies,
    });
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#08090d] text-[#ece8e1] font-sans select-none overflow-hidden p-3 lg:p-5">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b-2 border-[#ff4655] mb-4 gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded bg-[#ff4655]/15 border border-[#ff4655]/40 text-[#ff4655]">
            <Crosshair className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-teko text-3xl sm:text-4xl uppercase tracking-wider text-white leading-none">
              BATTLE ROYALE // <span className="text-[#ff4655]">LOBBY LEADERBOARD</span>
            </h1>
            <div className="text-xs text-[#8b978f] font-rajdhani font-semibold tracking-wider uppercase">
              {lobbies.length} Lobbies Scheduled • 50 PT Match Point Threshold • 1 PT / Kill Matrix
            </div>
          </div>
        </div>

        {/* Lobby Match Selector */}
        <div className="flex items-center gap-1.5 rounded border border-[#272d3f] bg-[#0e1117] p-1 font-rajdhani text-xs font-bold uppercase">
          {lobbies.map((lobby, idx) => (
            <button
              key={lobby.matchNumber}
              onClick={() => {
                sfx.playClick();
                setSelectedLobbyIdx(idx);
              }}
              className={`rounded px-2.5 py-1 text-xs font-semibold transition-all ${
                selectedLobbyIdx === idx ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Match #{lobby.matchNumber}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-6">
        
        {/* OVERALL LEADERBOARD */}
        <div className="rounded border border-[#1b2336] bg-[#0a0d16] overflow-hidden shadow-sm">
          <div className="flex items-center justify-between border-b border-[#182030] bg-[#0f1422] px-4 py-2.5">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-400" />
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
                CUMULATIVE TOURNAMENT STANDINGS
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-500">SORTED BY TOTAL PTS THEN FRAG TIEBREAKER</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-[#090c14] border-b border-[#182030] text-slate-500 uppercase text-[10px]">
                <tr>
                  <th className="p-3">Rank</th>
                  <th className="p-3">Franchise</th>
                  <th className="p-3 text-center">Wins</th>
                  <th className="p-3 text-center">Total Frags</th>
                  <th className="p-3 text-center">Placement Pts</th>
                  <th className="p-3 text-right">Total Score</th>
                  <th className="p-3 text-center">Match Point Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#131a29]">
                {leaderboard.map((item, idx) => {
                  const isEligible = item.totalOverallPts >= 50;

                  return (
                    <tr key={item.team.id} className="hover:bg-[#0e1320] transition-colors">
                      <td className="p-3">
                        <span className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
                          idx === 0 ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-[#141b2a] text-slate-400'
                        }`}>
                          {idx + 1}
                        </span>
                      </td>
                      <td className="p-3 font-bold text-white flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.team.color }} />
                        <span>[{item.team.tag}]</span>
                        <span className="text-slate-300 font-normal">{item.team.name}</span>
                      </td>
                      <td className="p-3 text-center font-bold text-white">{item.winsCount}</td>
                      <td className="p-3 text-center text-rose-400 font-bold">{item.totalKills}</td>
                      <td className="p-3 text-center text-blue-400 font-bold">{item.totalPlacementPts}</td>
                      <td className="p-3 text-right font-bold text-white text-sm">{item.totalOverallPts}</td>
                      <td className="p-3 text-center">
                        {isEligible ? (
                          <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-400 border border-rose-500/30 animate-pulse">
                            MATCH POINT ELIGIBLE
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500">
                            {50 - item.totalOverallPts} pts needed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* ACTIVE LOBBY ROUND SCORING DESK */}
        {activeLobby && (
          <div className="rounded border border-[#1b2336] bg-[#0a0d16] overflow-hidden shadow-sm">
            <div className="flex items-center justify-between border-b border-[#182030] bg-[#0f1422] px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-rose-400" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-slate-200">
                  MATCH #{activeLobby.matchNumber} SCORING GRID // MAP: {activeLobby.name || "World's Edge"}
                </span>
              </div>
              <span className="text-[10px] font-mono text-slate-500">CLICK +/- TO ADJUST LIVE LOBBY STATS</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-4 gap-3 p-4">
              {tournament.teams.map((team) => {
                const score = activeLobby.teamScores[team.id] || { placement: 10, kills: 0, total: 0 };
                const placePts = getPlacementPoints(score.placement);

                return (
                  <div
                    key={team.id}
                    className="rounded border border-[#182030] bg-[#090c14] p-3 space-y-2 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: team.color }} />
                        <span className="font-mono text-xs font-bold text-white">[{team.tag}]</span>
                        <span className="text-xs text-slate-300 truncate max-w-[100px]">{team.name}</span>
                      </div>
                      <span className="font-mono text-xs font-bold text-rose-400">
                        {score.kills + placePts} PTS
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono border-t border-[#141b2a] pt-2">
                      {/* Placement Stepper */}
                      <div>
                        <div className="text-[9px] text-slate-500 uppercase">PLACEMENT</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <button
                            onClick={() => updateLobbyScore(team.id, 'placement', -1)}
                            className="h-6 w-6 rounded bg-[#131b2c] border border-[#222e46] text-slate-300 hover:text-white flex items-center justify-center font-bold"
                          >
                            -
                          </button>
                          <span className="font-bold text-white text-sm w-6 text-center">#{score.placement}</span>
                          <button
                            onClick={() => updateLobbyScore(team.id, 'placement', 1)}
                            className="h-6 w-6 rounded bg-[#131b2c] border border-[#222e46] text-slate-300 hover:text-white flex items-center justify-center font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {/* Kills Stepper */}
                      <div>
                        <div className="text-[9px] text-slate-500 uppercase">FRAGS / KILLS</div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <button
                            onClick={() => updateLobbyScore(team.id, 'kills', -1)}
                            className="h-6 w-6 rounded bg-[#131b2c] border border-[#222e46] text-slate-300 hover:text-white flex items-center justify-center font-bold"
                          >
                            -
                          </button>
                          <span className="font-bold text-rose-400 text-sm w-6 text-center">{score.kills}</span>
                          <button
                            onClick={() => updateLobbyScore(team.id, 'kills', 1)}
                            className="h-6 w-6 rounded bg-[#131b2c] border border-[#222e46] text-slate-300 hover:text-white flex items-center justify-center font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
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
