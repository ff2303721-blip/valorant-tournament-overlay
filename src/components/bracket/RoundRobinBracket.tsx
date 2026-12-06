import React, { useState, useMemo } from 'react';
import { Tournament, Match, Team, MatchStatus } from '../../types/tournament';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Card } from '../ui/Card';
import { Modal } from '../ui/Modal';
import { sfx } from '../../utils/soundEffects';

interface RoundRobinBracketProps {
  tournament: Tournament;
  onUpdateMatch: (match: Match) => void;
  onUpdateTournament: (tournament: Tournament) => void;
}

export const RoundRobinBracket: React.FC<RoundRobinBracketProps> = ({
  tournament,
  onUpdateMatch,
  onUpdateTournament,
}) => {
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [bestOf, setBestOf] = useState<1 | 2 | 3>(1);

  // Generate Round Robin pairings (every team plays every other team once)
  const generateRoundRobinPairings = (teams: Team[], bo: 1 | 2 | 3): Match[] => {
    const matches: Match[] = [];
    let matchIndex = 0;

    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        matchIndex++;
        matches.push({
          id: `rr_m${matchIndex}`,
          matchCode: `RR-${matchIndex}`,
          roundId: 'round_robin',
          bracketType: 'round_robin',
          team1Id: teams[i].id,
          team2Id: teams[j].id,
          score1: 0,
          score2: 0,
          bestOf: bo,
          status: 'scheduled',
          currentMapIndex: 0,
          maps: Array.from({ length: bo }, (_, k) => ({
            mapName: 'TBD',
            score1: 0,
            score2: 0,
            status: 'pending' as const,
          })),
          clock: { running: false, seconds: 0, initialSeconds: 0, direction: 'up', label: 'ROUND ROBIN' },
          station: `Table ${((matchIndex - 1) % 4) + 1}`,
          events: [],
        });
      }
    }
    return matches;
  };

  const handleGenerate = () => {
    sfx.playClick();
    const rrMatches = generateRoundRobinPairings(tournament.teams, bestOf);
    onUpdateTournament({
      ...tournament,
      format: 'round_robin',
      rounds: [{
        id: 'round_robin',
        name: 'Round Robin',
        stageNumber: 1,
        bracketType: 'round_robin' as const,
        matches: rrMatches,
      }],
      updatedAt: new Date().toISOString(),
    });
    setShowGenerateModal(false);
  };

  // Group matches by "round" (teams play one match per round)
  const roundRobinMatches = useMemo(() => {
    return tournament.rounds.find(r => r.bracketType === 'round_robin')?.matches || [];
  }, [tournament.rounds]);

  const standings = useMemo(() => {
    return [...tournament.teams].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      const aDiff = a.roundsWon - a.roundsLost;
      const bDiff = b.roundsWon - b.roundsLost;
      if (bDiff !== aDiff) return bDiff - aDiff;
      return b.roundsWon - a.roundsWon;
    });
  }, [tournament.teams]);

  // Cross table data
  const crossTable = useMemo(() => {
    const teamIds = tournament.teams.map(t => t.id);
    const table: Record<string, Record<string, { score1: number; score2: number; status: MatchStatus }>> = {};

    teamIds.forEach(id => {
      table[id] = {};
      teamIds.forEach(otherId => {
        if (id === otherId) return;
        const match = roundRobinMatches.find(m =>
          (m.team1Id === id && m.team2Id === otherId) ||
          (m.team1Id === otherId && m.team2Id === id)
        );
        if (match) {
          table[id][otherId] = {
            score1: match.team1Id === id ? match.score1 : match.score2,
            score2: match.team1Id === id ? match.score2 : match.score1,
            status: match.status,
          };
        }
      });
    });
    return table;
  }, [roundRobinMatches, tournament.teams]);

  return (
    <div className="flex flex-col h-full p-4 lg:p-6 space-y-5 bg-bg-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-brand-cyan/15 border border-brand-cyan/40 flex items-center justify-center text-brand-cyan">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 2v20M2 12h20" />
              <circle cx="12" cy="12" r="4" />
            </svg>
          </div>
          <div>
            <h1 className="font-teko text-3xl uppercase tracking-wider text-white leading-none">
              ROUND ROBIN <span className="text-brand-cyan">STAGE</span>
            </h1>
            <p className="text-xs font-mono text-slate-400">
              {tournament.teams.length} Teams • {roundRobinMatches.length} Total Matches • BO{bestOf}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={bestOf}
            onChange={(e) => setBestOf(Number(e.target.value) as 1 | 2 | 3)}
            className="select w-auto mono"
          >
            <option value={1}>BO1 (Single)</option>
            <option value={2}>BO2 (Home/Away)</option>
            <option value={3}>BO3</option>
          </select>
          <Button variant="primary" onClick={() => setShowGenerateModal(true)} leftIcon={<svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 3v12"/><path d="m8 11 4 4 4-4"/><path d="M3 21h18"/></svg>}>
            Generate Schedule
          </Button>
        </div>
      </div>

      {/* Standings Table */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-teko text-xl uppercase tracking-wide text-white">STANDINGS</h3>
          <Badge variant="cyan">{standings.length} Teams</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-black/30 text-xs font-mono uppercase text-slate-400">
                <th className="p-3 w-10 text-center">POS</th>
                <th className="p-3">TEAM</th>
                <th className="p-3 w-24 text-center">W-D-L</th>
                <th className="p-3 w-24 text-center">RW-RL</th>
                <th className="p-3 w-20 text-center">RD</th>
                <th className="p-3 w-20 text-center">PTS</th>
              </tr>
            </thead>
            <tbody>
              {standings.map((team, index) => (
                <tr key={team.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                  <td className="p-3 text-center font-mono font-bold text-brand-gold">{index + 1}</td>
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
                    <span className="text-emerald-400">{team.matchesWon}</span>-<span className="text-amber-400">{team.matchesPlayed - team.matchesWon - team.matchesLost}</span>-<span className="text-rose-400">{team.matchesLost}</span>
                  </td>
                  <td className="p-3 text-center font-mono tabular-nums">
                    <span className="text-emerald-400">{team.roundsWon}</span>-<span className="text-rose-400">{team.roundsLost}</span>
                  </td>
                  <td className="p-3 text-center font-mono font-bold tabular-nums" style={{ color: (team.roundsWon - team.roundsLost) >= 0 ? '#10b981' : '#f43f5e' }}>
                    {(team.roundsWon - team.roundsLost) >= 0 ? '+' : ''}{team.roundsWon - team.roundsLost}
                  </td>
                  <td className="p-3 text-center font-mono font-bold text-brand-gold tabular-nums">{team.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Cross Table */}
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-teko text-xl uppercase tracking-wide text-white">CROSS TABLE</h3>
          <Badge variant="brand">Results Matrix</Badge>
        </div>
        <div className="p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-black/30 text-xs font-mono uppercase text-slate-400">
                <th className="p-2 w-24 text-left">TEAM</th>
                {tournament.teams.map(team => (
                  <th key={team.id} className="p-2 w-16 text-center" style={{ color: team.color }}>
                    {team.tag}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tournament.teams.map(team => (
                <tr key={team.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                  <td className="p-2 flex items-center gap-2 font-bold text-white" style={{ color: team.color }}>
                    <div className="w-6 h-6 rounded border-2 flex items-center justify-center font-black text-xs text-white shrink-0" style={{ borderColor: team.color }}>
                      {team.logo ? <img src={team.logo} alt="" className="w-full h-full object-cover" /> : team.tag}
                    </div>
                    <span className="truncate">{team.name}</span>
                  </td>
                  {tournament.teams.map(opponent => {
                    if (team.id === opponent.id) {
                      return <td key={opponent.id} className="p-2 w-16 text-center bg-black/30 text-slate-600 font-mono">—</td>;
                    }
                    const result = crossTable[team.id]?.[opponent.id];
                    if (!result) {
                      return <td key={opponent.id} className="p-2 w-16 text-center text-slate-500 font-mono">—</td>;
                    }
                    const won = result.score1 > result.score2;
                    const lost = result.score1 < result.score2;
                    const draw = result.score1 === result.score2 && result.status === 'completed';

                    return (
                      <td key={opponent.id} className="p-2 w-16 text-center">
                        <span className={`font-mono text-xs ${
                          won ? 'text-emerald-400' : lost ? 'text-rose-400' : draw ? 'text-amber-400' : 'text-slate-500'
                        }`}>
                          {result.status === 'completed' ? `${result.score1}-${result.score2}` : 'SCHED'}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Match List */}
      <Card className="flex-1 overflow-hidden">
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <h3 className="font-teko text-xl uppercase tracking-wide text-white">ALL MATCHES</h3>
          <Badge variant="custom" customColor="#06b6d4" customBg="#06b6d420" customBorder="#06b6d440">
            {roundRobinMatches.length} Fixtures
          </Badge>
        </div>
        <div className="p-4 overflow-y-auto flex-1">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {roundRobinMatches.map((match) => {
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

      {/* Generate Modal */}
      <Modal
        isOpen={showGenerateModal}
        onClose={() => setShowGenerateModal(false)}
        title="Generate Round Robin Schedule"
        subtitle={`Will create ${tournament.teams.length * (tournament.teams.length - 1) / 2} matches (BO${bestOf}) for ${tournament.teams.length} teams`}
        icon={<svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><path d="M12 2v20M2 12h20" /><circle cx="12" cy="12" r="4" /></svg>}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setShowGenerateModal(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleGenerate}>Generate Schedule</Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-slate-300">
          <p>This will:</p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Clear existing Round Robin matches</li>
            <li>Generate all pairwise matchups ({tournament.teams.length} teams = {tournament.teams.length * (tournament.teams.length - 1) / 2} matches)</li>
            <li>Each team plays every other team once</li>
            <li>Create BO{bestOf} matches for each pairing</li>
          </ul>
          <p className="text-xs text-slate-500 pt-2">
            Points: Win=3, Draw=1, Loss=0. Tiebreakers: Round differential → Rounds won → Head-to-head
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