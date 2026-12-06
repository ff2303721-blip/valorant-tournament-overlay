import React, { useState, useMemo } from 'react';
import { Tournament, Match, Team, MatchStatus } from '../../types/tournament';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Modal } from '../ui/Modal';
import { sfx } from '../../utils/soundEffects';

interface SwissBracketProps {
  tournament: Tournament;
  onUpdateMatch: (match: Match) => void;
  onUpdateTournament: (tournament: Tournament) => void;
}

interface SwissRound {
  roundNumber: number;
  matches: Match[];
  isComplete: boolean;
}

export const SwissBracket: React.FC<SwissBracketProps> = ({
  tournament,
  onUpdateMatch,
  onUpdateTournament,
}) => {
  const [numRounds, setNumRounds] = useState(5);
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);

  // Generate Swiss pairings
  const generateSwissPairings = useCallback((teams: Team[], rounds: number): Match[] => {
    const matches: Match[] = [];
    let matchId = 0;

    // Sort teams by points, then buchholz, then rounds won
    const sortedTeams = [...teams].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if ((b.buchholz || 0) !== (a.buchholz || 0)) return (b.buchholz || 0) - (a.buchholz || 0);
      return b.roundsWon - a.roundsWon;
    });

    // For each round, pair adjacent teams
    for (let round = 1; round <= rounds; round++) {
      const roundTeams = [...sortedTeams];
      for (let i = 0; i < roundTeams.length; i += 2) {
        if (i + 1 < roundTeams.length) {
          matches.push({
            id: `swiss_r${round}_m${Math.floor(i/2)+1}`,
            matchCode: `R${round}-M${Math.floor(i/2)+1}`,
            roundId: `swiss_round_${round}`,
            bracketType: 'swiss',
            team1Id: roundTeams[i].id,
            team2Id: roundTeams[i+1].id,
            score1: 0,
            score2: 0,
            bestOf: 1,
            status: 'scheduled',
            currentMapIndex: 0,
            maps: [{ mapName: 'TBD', score1: 0, score2: 0, status: 'pending' }],
            clock: { running: false, seconds: 0, initialSeconds: 0, direction: 'up', label: 'SWISS' },
            station: `Table ${Math.floor(i/2)+1}`,
            events: [],
          });
        }
      }
      // After each round, re-sort based on results
      // In real implementation, this would be dynamic
    }
    return matches;
  }, []);

  const handleGenerate = () => {
    sfx.playClick();
    const swissMatches = generateSwissPairings(tournament.teams, numRounds);
    const rounds = [];
    for (let i = 1; i <= numRounds; i++) {
      const roundMatches = swissMatches.filter(m => m.matchCode.startsWith(`R${i}-`));
      rounds.push({
        id: `swiss_round_${i}`,
        name: `Round ${i}`,
        stageNumber: i,
        bracketType: 'swiss' as const,
        matches: roundMatches,
      });
    }
    onUpdateTournament({
      ...tournament,
      format: 'swiss',
      rounds: [...tournament.rounds.filter(r => r.bracketType !== 'swiss'), ...rounds],
      updatedAt: new Date().toISOString(),
    });
    setShowGenerateModal(false);
  };

  // Group matches by round
  const swissRounds = useMemo((): SwissRound[] => {
    const swissRoundData = tournament.rounds.filter(r => r.bracketType === 'swiss');
    return swissRoundData.map(round => ({
      roundNumber: round.stageNumber,
      matches: round.matches,
      isComplete: round.matches.every(m => m.status === 'completed'),
    })).sort((a, b) => a.roundNumber - b.roundNumber);
  }, [tournament.rounds]);

  const standings = useMemo(() => {
    return [...tournament.teams].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if ((b.buchholz || 0) !== (a.buchholz || 0)) return (b.buchholz || 0) - (a.buchholz || 0);
      return b.roundsWon - a.roundsWon;
    });
  }, [tournament.teams]);

  return (
    <div className="flex flex-col h-full p-4 lg:p-6 space-y-5 bg-bg-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-brand-violet/15 border border-brand-violet/40 flex items-center justify-center text-brand-violet">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
          </div>
          <div>
            <h1 className="font-teko text-3xl uppercase tracking-wider text-white leading-none">
              SWISS STAGE <span className="text-brand-violet">MANAGEMENT</span>
            </h1>
            <p className="text-xs font-mono text-slate-400">
              {tournament.teams.length} Teams • {numRounds} Rounds • Click match to edit
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={numRounds}
            onChange={(e) => setNumRounds(Number(e.target.value))}
            className="select w-auto mono"
          >
            {[3, 4, 5, 6, 7, 8, 9].map(n => <option key={n} value={n}>{n} Rounds</option>)}
          </select>
          <Button variant="primary" onClick={() => setShowGenerateModal(true)} leftIcon={<svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M3 21h18"/></svg>}>
            Generate Pairings
          </Button>
        </div>
      </div>

      {/* Standings Table */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-teko text-xl uppercase tracking-wide text-white">CURRENT STANDINGS</h3>
          <Badge variant="cyan">{standings.length} Teams</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-black/30 text-xs font-mono uppercase text-slate-400">
                <th className="p-3 w-10 text-center">#</th>
                <th className="p-3 w-10 text-center">SEED</th>
                <th className="p-3">TEAM</th>
                <th className="p-3 w-20 text-center">W-L</th>
                <th className="p-3 w-20 text-center">RW-RL</th>
                <th className="p-3 w-20 text-center">PTS</th>
                <th className="p-3 w-24 text-center">BUCHHOLZ</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((team, index) => (
                <tr key={team.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                  <td className="p-3 text-center font-mono font-bold text-brand-gold">{index + 1}</td>
                  <td className="p-3 text-center font-mono text-slate-400">#{team.seed}</td>
                  <td className="p-3 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg border-2 flex items-center justify-center font-black text-sm text-white overflow-hidden shrink-0" style={{ borderColor: team.color }}>
                      {team.logo ? <img src={team.logo} alt="" className="w-full h-full object-cover" /> : team.tag}
                    </div>
                    <div>
                      <div className="font-bold text-white">{team.name}</div>
                      <div className="text-xs text-slate-400">{team.tag}</div>
                    </div>
                  </td>
                  <td className="p-3 text-center font-mono tabular-nums">
                    <span className="text-emerald-400">{team.matchesWon}</span>-<span className="text-rose-400">{team.matchesLost}</span>
                  </td>
                  <td className="p-3 text-center font-mono tabular-nums">
                    <span className="text-emerald-400">{team.roundsWon}</span>-<span className="text-rose-400">{team.roundsLost}</span>
                  </td>
                  <td className="p-3 text-center font-mono font-bold text-brand-gold tabular-nums">{team.points}</td>
                  <td className="p-3 text-center font-mono text-slate-300 tabular-nums">{team.buchholz || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Swiss Rounds */}
      <div className="flex-1 overflow-y-auto space-y-4">
        {swissRounds.length === 0 ? (
          <Card className="text-center py-12">
            <svg className="h-16 w-16 mx-auto text-slate-600 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
            <h3 className="font-teko text-2xl uppercase tracking-wide text-white mb-2">NO SWISS ROUNDS GENERATED</h3>
            <p className="text-slate-400 mb-4">Set number of rounds and click "Generate Pairings" to create the Swiss bracket</p>
            <Button variant="primary" onClick={() => setShowGenerateModal(true)} leftIcon={<svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M3 21h18"/></svg>}>
              Generate Swiss Bracket
            </Button>
          </Card>
        ) : (
          swissRounds.map((round) => (
            <Card key={round.roundNumber} className="overflow-hidden">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Badge variant={round.isComplete ? 'completed' : 'live'} className="px-2.5 py-1">
                    ROUND {round.roundNumber}
                  </Badge>
                  <span className="text-xs font-mono text-slate-400">
                    {round.matches.filter(m => m.status === 'completed').length}/{round.matches.length} Complete
                  </span>
                </div>
                <Badge variant="custom" customColor="#a855f7" customBg="#a855f720" customBorder="#a855f740">
                  SWISS
                </Badge>
              </div>
              <div className="p-4">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {round.matches.map((match) => {
                    const t1 = tournament.teams.find(team => team.id === match.team1Id);
                    const t2 = tournament.teams.find(team => team.id === match.team2Id);
                    return (
                      <Button
                        key={match.id}
                        variant="secondary"
                        size="sm"
                        className="w-full justify-start p-3 h-auto text-left gap-3"
                        onClick={() => {
                          sfx.playClick();
                          setEditingMatch(match);
                        }}
                      >
                        <div className="flex items-center gap-2 w-10">
                          <Badge variant={match.status === 'completed' ? 'completed' : match.status === 'live' ? 'live' : 'scheduled'} className="text-[10px]">
                            {match.status.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="flex-1 min-w-0 flex items-center gap-3">
                          <div className="text-center w-20">
                            <div className="font-bold text-white" style={{ color: t1?.color }}>{t1?.tag || 'TBD'}</div>
                            <div className="text-xs text-slate-400 truncate">{t1?.name}</div>
                          </div>
                          <div className="font-mono text-lg font-bold text-brand-gold tabular-nums px-2">{match.score1} - {match.score2}</div>
                          <div className="text-center w-20 text-right">
                            <div className="font-bold text-white" style={{ color: t2?.color }}>{t2?.tag || 'TBD'}</div>
                            <div className="text-xs text-slate-400 truncate">{t2?.name}</div>
                          </div>
                        </div>
                        <div className="text-xs text-slate-500 font-mono">{match.station}</div>
                      </Button>
                    );
                  })}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      {/* Generate Modal */}
      <Modal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        title="Generate Swiss Pairings"
        subtitle={`Will create ${numRounds} rounds for ${tournament.teams.length} teams using Swiss system`}
        icon={<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M3 21h18"/></svg>}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowGenerateModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleGenerate}>Generate Bracket</Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-slate-300">
          <p>This will:</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Clear existing Swiss rounds</li>
            <li>Generate {numRounds} rounds of pairings</li>
            <li>Pair teams by points → Buchholz → Round differential</li>
            <li>Create BO1 matches for each pairing</li>
          </ul>
          <p className="text-xs text-slate-500 pt-2">
            Note: After each round, you should update team points and regenerate pairings for the next round.
          </p>
        </div>
      </Modal>

      {/* Match Editor Modal */}
      {editingMatch && (
        <Modal
          isOpen={true}
          onClose={() => setEditingMatch(null)}
          title={`Edit Match: ${editingMatch.matchCode}`}
          subtitle={`${editingMatch.team1Id ? tournament.teams.find(t => t.id === editingMatch.team1Id)?.name : 'TBD'} vs ${editingMatch.team2Id ? tournament.teams.find(t => t.id === editingMatch.team2Id)?.name : 'TBD'}`}
          size="md"
          footer={
            <>
              <Button variant="ghost" onClick={() => setEditingMatch(null)}>Cancel</Button>
              <Button variant="primary" onClick={() => {
                onUpdateMatch(editingMatch);
                setEditingMatch(null);
              }}>Save</Button>
            </>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <select
                value={editingMatch.team1Id || ''}
                onChange={(e) => setEditingMatch({ ...editingMatch, team1Id: e.target.value || undefined })}
                className="select"
              >
                <option value="">TBD</option>
                {tournament.teams.map(t => <option key={t.id} value={t.id}>#{t.seed} {t.name} ({t.tag})</option>)}
              </select>
              <select
                value={editingMatch.team2Id || ''}
                onChange={(e) => setEditingMatch({ ...editingMatch, team2Id: e.target.value || undefined })}
                className="select"
              >
                <option value="">TBD</option>
                {tournament.teams.map(t => <option key={t.id} value={t.id}>#{t.seed} {t.name} ({t.tag})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3 items-end">
              <div>
                <label className="text-xs text-slate-400 block mb-1">SCORE 1</label>
                <input
                  type="number"
                  value={editingMatch.score1}
                  onChange={(e) => setEditingMatch({ ...editingMatch, score1: Number(e.target.value) })}
                  className="input input-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">SCORE 2</label>
                <input
                  type="number"
                  value={editingMatch.score2}
                  onChange={(e) => setEditingMatch({ ...editingMatch, score2: Number(e.target.value) })}
                  className="input input-mono"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">STATUS</label>
                <select
                  value={editingMatch.status}
                  onChange={(e) => setEditingMatch({ ...editingMatch, status: e.target.value as MatchStatus })}
                  className="select"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="live">Live</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};