import React, { useState } from 'react';
import {
  Trophy,
  X,
  Play,
  Users,
  RotateCcw,
  Plus,
  Minus,
  CheckCircle2,
  Clock,
  Video,
  Sparkles,
} from 'lucide-react';
import { Tournament, Match, Team, MatchStatus } from '../types/tournament';
import { sfx } from '../utils/soundEffects';
import { DoubleElimBracketTree } from './DoubleElimBracketTree';
import {
  createNdlAuctionTeams,
  createNdlDoubleElimRounds,
  createNdlVctMastersRounds,
  createNdlPlaceholderTeams,
  createNdlPurses,
} from '../data/ndlBracketPreset';

interface BracketViewerProps {
  tournament: Tournament;
  onSelectMatch: (matchId: string) => void;
  onUpdateMatch: (match: Match) => void;
  onUpdateTournament: (tournament: Tournament) => void;
  onSwitchToLive: () => void;
}

export const BracketViewer: React.FC<BracketViewerProps> = ({
  tournament,
  onSelectMatch,
  onUpdateMatch,
  onUpdateTournament,
  onSwitchToLive,
}) => {
  const [bracketFilter, setBracketFilter] = useState<'all' | 'playin' | 'upper' | 'lower' | 'grand'>('all');
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [isTeamsModalOpen, setIsTeamsModalOpen] = useState(false);

  // Fixture editor state
  const [team1Id, setTeam1Id] = useState<string>('');
  const [team2Id, setTeam2Id] = useState<string>('');
  const [score1, setScore1] = useState<number>(0);
  const [score2, setScore2] = useState<number>(0);
  const [bestOf, setBestOf] = useState<1 | 3 | 5 | 7>(3);
  const [status, setStatus] = useState<MatchStatus>('scheduled');
  const [scheduledTime, setScheduledTime] = useState<string>('');
  const [streamUrl, setStreamUrl] = useState<string>('');
  const [manualWinnerId, setManualWinnerId] = useState<string>('');

  // Team roster editor state
  const [draftTeams, setDraftTeams] = useState<Team[]>(tournament.teams);

  const openFixtureEditor = (match: Match) => {
    sfx.playClick();
    setEditingMatch(match);
    setTeam1Id(match.team1Id || '');
    setTeam2Id(match.team2Id || '');
    setScore1(match.score1);
    setScore2(match.score2);
    setBestOf(match.bestOf);
    setStatus(match.status);
    setScheduledTime(match.scheduledTime || '');
    setStreamUrl(match.streamUrl || '');
    setManualWinnerId(match.winnerId || '');
  };

  const handleOpenMatchLive = (match: Match) => {
    sfx.playClick();
    onSelectMatch(match.id);
    onSwitchToLive();
  };

  const handleScoreChange = (slot: 1 | 2, nextScore: number) => {
    const safeScore = Math.max(0, nextScore);
    const s1 = slot === 1 ? safeScore : score1;
    const s2 = slot === 2 ? safeScore : score2;
    if (slot === 1) setScore1(safeScore);
    else setScore2(safeScore);

    const mapsToWin = Math.ceil(bestOf / 2);
    if (s1 >= mapsToWin && team1Id) {
      setManualWinnerId(team1Id);
      setStatus('completed');
    } else if (s2 >= mapsToWin && team2Id) {
      setManualWinnerId(team2Id);
      setStatus('completed');
    }
  };

  const saveFixtureEdit = () => {
    if (!editingMatch) return;
    sfx.playScoreUp();

    const mapsToWin = Math.ceil(bestOf / 2);
    let resolvedWinnerId = manualWinnerId || undefined;
    if (status === 'completed' && !resolvedWinnerId) {
      if (score1 > score2 && team1Id) resolvedWinnerId = team1Id;
      else if (score2 > score1 && team2Id) resolvedWinnerId = team2Id;
      else if (score1 >= mapsToWin && team1Id) resolvedWinnerId = team1Id;
      else if (score2 >= mapsToWin && team2Id) resolvedWinnerId = team2Id;
    }
    if (status !== 'completed') {
      resolvedWinnerId = undefined;
    }

    onUpdateMatch({
      ...editingMatch,
      team1Id: team1Id || undefined,
      team2Id: team2Id || undefined,
      score1,
      score2,
      bestOf,
      status,
      winnerId: resolvedWinnerId,
      scheduledTime: scheduledTime.trim() || 'TBD',
      streamUrl: streamUrl.trim() || undefined,
    });
    setEditingMatch(null);
  };

  const openTeamsModal = () => {
    sfx.playClick();
    setDraftTeams(tournament.teams.map((t) => ({ ...t })));
    setIsTeamsModalOpen(true);
  };

  const saveTeamsModal = () => {
    sfx.playScoreUp();
    onUpdateTournament({
      ...tournament,
      teams: draftTeams,
      updatedAt: new Date().toISOString(),
    });
    setIsTeamsModalOpen(false);
  };

  const applyTeamPreset = (preset: 'placeholders' | 'auction') => {
    sfx.playClick();
    const teams =
      preset === 'auction' ? createNdlAuctionTeams() : createNdlPlaceholderTeams();
    setDraftTeams(teams);
  };

  const handleResetTo8TeamBracket = () => {
    if (
      !window.confirm(
        'Initialize / reset the tournament schedule? All match scores will be cleared while keeping your current teams.'
      )
    ) {
      return;
    }
    sfx.playClick();
    const teams =
      tournament.teams.length >= 8
        ? tournament.teams
        : createNdlPlaceholderTeams();
    const rounds =
      teams.length >= 20
        ? createNdlVctMastersRounds(teams)
        : createNdlDoubleElimRounds(teams);

    onUpdateTournament({
      ...tournament,
      format: 'double_elim',
      teams,
      rounds,
      activeMatchId: teams.length >= 20 ? 'ndl_pi_1' : 'ndl_ub_qf1',
      auctionState: tournament.auctionState
        ? {
            ...tournament.auctionState,
            purses: createNdlPurses(teams),
          }
        : undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const prePlayoffRounds = tournament.rounds.filter(
    (r) => r.bracketType === 'group' || r.bracketType === 'swiss'
  );
  const allMatches = tournament.rounds.flatMap((r) => r.matches);
  const completedCount = allMatches.filter((m) => m.status === 'completed').length;
  const liveCount = allMatches.filter((m) => m.status === 'live').length;

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#08090d] text-[#ece8e1] font-sans select-none overflow-hidden p-3 lg:p-5">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b-2 border-[#ff4655] mb-4 gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded bg-[#ff4655]/15 border border-[#ff4655]/40 text-[#ff4655]">
            <Trophy className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-teko text-3xl sm:text-4xl uppercase tracking-wider text-white leading-none">
              NDL TOURNAMENT FIXTURE // <span className="text-[#ff4655]">DOUBLE ELIMINATION</span>
            </h1>
            <div className="text-xs text-[#8b978f] font-rajdhani font-semibold tracking-wider uppercase">
              {allMatches.length} Total Fixtures • {completedCount} Completed • {liveCount} Live • Click any match to edit teams &amp; scores
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Edit 8 Teams */}
          <button
            type="button"
            onClick={openTeamsModal}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#273045] bg-[#101521] hover:border-[#ff4655]/60 text-xs font-rajdhani font-bold uppercase text-slate-200 transition"
          >
            <Users className="h-3.5 w-3.5 text-[#ff4655]" />
            <span>Edit Teams ({tournament.teams.length})</span>
          </button>

          {/* Reset / Load 8-Team Bracket */}
          <button
            type="button"
            onClick={handleResetTo8TeamBracket}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#273045] bg-[#101521] hover:border-cyan-400/60 text-xs font-rajdhani font-bold uppercase text-slate-300 transition"
            title="Reset all fixtures to fresh schedule"
          >
            <RotateCcw className="h-3.5 w-3.5 text-cyan-400" />
            <span>Reset Fixture</span>
          </button>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 rounded border border-[#272d3f] bg-[#0e1117] p-1 font-rajdhani text-xs font-bold uppercase">
            {[
              { id: 'all', label: 'All Stages' },
              ...(prePlayoffRounds.length > 0 ? [{ id: 'playin', label: 'Play-In & Swiss' }] : []),
              { id: 'upper', label: 'Upper + Grand' },
              { id: 'lower', label: 'Lower Bracket' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  sfx.playClick();
                  setBracketFilter(f.id as typeof bracketFilter);
                }}
                className={`px-3 py-1 rounded transition ${
                  bracketFilter === f.id
                    ? 'bg-[#ff4655] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Bracket Canvas */}
      <div className="flex-1 overflow-x-auto overflow-y-auto p-4 lg:p-6 bg-[#0b0e15] border border-[#232b3d] rounded relative space-y-6">
        {prePlayoffRounds.length > 0 && (bracketFilter === 'all' || bracketFilter === 'playin') && (
          <div className="space-y-4">
            {prePlayoffRounds.map((round) => (
              <div key={round.id} className="space-y-2">
                <div className="flex items-center justify-between border-b border-[#1f2636] pb-1.5">
                  <span className="font-rajdhani font-bold text-xs uppercase tracking-widest text-[#00f0ff]">
                    {round.name}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    {round.matches.length} MATCHES
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                  {round.matches.map((m) => {
                    const t1 = tournament.teams.find((t) => t.id === m.team1Id);
                    const t2 = tournament.teams.find((t) => t.id === m.team2Id);
                    const isSelected = m.id === tournament.activeMatchId;
                    return (
                      <div
                        key={m.id}
                        onClick={() => openFixtureEditor(m)}
                        className={`cursor-pointer rounded border p-3 bg-[#10141f] hover:border-[#ff4655]/70 transition ${
                          isSelected ? 'border-[#ff4655] ring-1 ring-[#ff4655]/40' : 'border-[#232b3d]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-2">
                          <span className="font-bold text-slate-200">{m.matchCode} · BO{m.bestOf}</span>
                          <span className={m.status === 'live' ? 'text-rose-400 font-bold' : 'text-slate-400'}>
                            {m.status.toUpperCase()}
                          </span>
                        </div>
                        <div className="space-y-1.5 text-xs font-semibold">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-white">{t1 ? `#${t1.seed} ${t1.name}` : 'TBD'}</span>
                            <span className="font-mono text-slate-300">{m.score1}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-white">{t2 ? `#${t2.seed} ${t2.name}` : 'TBD'}</span>
                            <span className="font-mono text-slate-300">{m.score2}</span>
                          </div>
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-[#1c2333] flex items-center justify-between text-[10px] font-mono text-slate-400">
                          <span>{m.scheduledTime || 'TBD'}</span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenMatchLive(m);
                            }}
                            className="text-[#00f0ff] hover:text-white font-bold uppercase flex items-center gap-1"
                          >
                            <Play className="w-3 h-3" /> Live
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {bracketFilter !== 'playin' && (
          <DoubleElimBracketTree
            tournament={tournament}
            filter={bracketFilter}
            editable={true}
            selectedMatchId={tournament.activeMatchId}
            onMatchClick={openFixtureEditor}
            onQuickEdit={(match, e) => {
              e.stopPropagation();
              openFixtureEditor(match);
            }}
            onLaunchLive={(match, e) => {
              e.stopPropagation();
              handleOpenMatchLive(match);
            }}
          />
        )}
      </div>

      {/* Match Fixture & Score Editor Modal */}
      {editingMatch && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingMatch(null);
          }}
        >
          <div className="bg-gradient-to-br from-[#141925] to-[#0b0e15] border border-[#ff4655]/50 w-full max-w-md p-6 rounded relative shadow-2xl font-mono text-xs space-y-4">
            <button
              onClick={() => setEditingMatch(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div>
              <span className="text-[10px] text-[#ff4655] font-bold uppercase tracking-widest">
                {editingMatch.matchCode} • EDIT MATCH FIXTURE
              </span>
              <h3 className="font-heading font-black text-2xl uppercase text-white leading-tight mt-0.5">
                UPDATE TEAMS &amp; SCORE
              </h3>
            </div>

            {/* Team 1 Row */}
            <div className="bg-black/40 p-3 rounded border border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10px] text-slate-400 uppercase">Slot 1 (Top)</label>
                {manualWinnerId && manualWinnerId === team1Id && (
                  <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> WINNER
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={team1Id}
                  onChange={(e) => setTeam1Id(e.target.value)}
                  className="flex-1 bg-[#090c12] border border-[#2d364d] text-white px-2.5 py-2 rounded text-xs font-sans font-semibold focus:border-[#ff4655] focus:outline-none"
                >
                  <option value="">TBD (Unassigned)</option>
                  {tournament.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.seed} {t.name} ({t.tag})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleScoreChange(1, score1 - 1)}
                    className="p-2 rounded bg-[#161d2c] hover:bg-[#1f293d] text-slate-300 border border-white/10"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={score1}
                    onChange={(e) => handleScoreChange(1, Number(e.target.value))}
                    className="w-12 bg-[#090c12] border border-[#2d364d] text-white py-1.5 text-center text-sm font-bold rounded"
                  />
                  <button
                    type="button"
                    onClick={() => handleScoreChange(1, score1 + 1)}
                    className="p-2 rounded bg-[#161d2c] hover:bg-[#1f293d] text-slate-300 border border-white/10"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* Team 2 Row */}
            <div className="bg-black/40 p-3 rounded border border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10px] text-slate-400 uppercase">Slot 2 (Bottom)</label>
                {manualWinnerId && manualWinnerId === team2Id && (
                  <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> WINNER
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={team2Id}
                  onChange={(e) => setTeam2Id(e.target.value)}
                  className="flex-1 bg-[#090c12] border border-[#2d364d] text-white px-2.5 py-2 rounded text-xs font-sans font-semibold focus:border-[#ff4655] focus:outline-none"
                >
                  <option value="">TBD (Unassigned)</option>
                  {tournament.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      #{t.seed} {t.name} ({t.tag})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleScoreChange(2, score2 - 1)}
                    className="p-2 rounded bg-[#161d2c] hover:bg-[#1f293d] text-slate-300 border border-white/10"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={score2}
                    onChange={(e) => handleScoreChange(2, Number(e.target.value))}
                    className="w-12 bg-[#090c12] border border-[#2d364d] text-white py-1.5 text-center text-sm font-bold rounded"
                  />
                  <button
                    type="button"
                    onClick={() => handleScoreChange(2, score2 + 1)}
                    className="p-2 rounded bg-[#161d2c] hover:bg-[#1f293d] text-slate-300 border border-white/10"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* Format, Status & Winner */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-1">BEST OF</label>
                <select
                  value={bestOf}
                  onChange={(e) => setBestOf(Number(e.target.value) as 1 | 3 | 5 | 7)}
                  className="w-full bg-[#090c12] border border-[#2d364d] text-white p-2 rounded"
                >
                  <option value={1}>BO1</option>
                  <option value={3}>BO3</option>
                  <option value={5}>BO5</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">STATUS</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as MatchStatus)}
                  className="w-full bg-[#090c12] border border-[#2d364d] text-white p-2 rounded"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="live">Live</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-400 block mb-1">WINNER</label>
                <select
                  value={manualWinnerId}
                  onChange={(e) => {
                    setManualWinnerId(e.target.value);
                    if (e.target.value) setStatus('completed');
                  }}
                  className="w-full bg-[#090c12] border border-[#2d364d] text-emerald-300 p-2 rounded"
                >
                  <option value="">Auto</option>
                  {team1Id && (
                    <option value={team1Id}>
                      {tournament.teams.find((t) => t.id === team1Id)?.tag || 'T1'}
                    </option>
                  )}
                  {team2Id && (
                    <option value={team2Id}>
                      {tournament.teams.find((t) => t.id === team2Id)?.tag || 'T2'}
                    </option>
                  )}
                </select>
              </div>
            </div>

            {/* Schedule Time & Stream URL */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-[10px] text-slate-400 flex items-center gap-1 mb-1">
                  <Clock className="w-3 h-3" /> DATE / TIME
                </label>
                <input
                  type="text"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  placeholder="7:00 pm IST, Jun 13"
                  className="w-full bg-[#090c12] border border-[#2d364d] text-white p-2 rounded focus:border-[#ff4655] focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 flex items-center gap-1 mb-1">
                  <Video className="w-3 h-3" /> STREAM / VOD LINK
                </label>
                <input
                  type="text"
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  placeholder="https://youtube.com/..."
                  className="w-full bg-[#090c12] border border-[#2d364d] text-white p-2 rounded focus:border-[#ff4655] focus:outline-none"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={saveFixtureEdit}
                className="portal-btn flex-1 min-h-[40px] py-2"
              >
                SAVE &amp; ADVANCE BRACKET
              </button>
              <button
                type="button"
                onClick={() => {
                  const m = editingMatch;
                  setEditingMatch(null);
                  handleOpenMatchLive(m);
                }}
                className="px-3 py-2 rounded border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Play className="w-3.5 h-3.5" />
                <span>LIVE HUD</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit 8 Teams & Seeds Modal */}
      {isTeamsModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsTeamsModalOpen(false);
          }}
        >
          <div className="bg-gradient-to-br from-[#141925] to-[#0b0e15] border border-[#2c354c] w-full max-w-2xl max-h-[88vh] overflow-y-auto p-6 rounded relative shadow-2xl font-mono text-xs space-y-4">
            <button
              onClick={() => setIsTeamsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <div>
                <span className="text-[10px] text-[#ff4655] font-bold uppercase tracking-widest">
                  NDL SEEDING &amp; ROSTER SLOTS
                </span>
                <h3 className="font-heading font-black text-2xl uppercase text-white leading-tight">
                  EDIT PARTICIPATING TEAMS
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyTeamPreset('placeholders')}
                  className="px-2.5 py-1 rounded border border-[#2d364d] bg-[#101521] hover:border-slate-400 text-slate-300 text-[10px] uppercase font-bold"
                >
                  Team 1–8
                </button>
                <button
                  type="button"
                  onClick={() => applyTeamPreset('auction')}
                  className="px-2.5 py-1 rounded border border-[#ff4655]/40 bg-[#ff4655]/10 hover:bg-[#ff4655]/20 text-[#ff4655] text-[10px] uppercase font-bold flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" /> NDL Auction Teams
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {draftTeams.map((team, idx) => (
                <div
                  key={team.id}
                  className="grid grid-cols-12 gap-2 items-center bg-black/40 p-2 rounded border border-white/10"
                >
                  <span className="col-span-1 text-center font-bold text-[#ff4655]">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    value={team.name}
                    onChange={(e) => {
                      const next = [...draftTeams];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setDraftTeams(next);
                    }}
                    placeholder="Team Name"
                    className="col-span-5 bg-[#090c12] border border-[#2d364d] text-white px-2.5 py-1.5 rounded font-sans font-semibold"
                  />
                  <input
                    type="text"
                    maxLength={5}
                    value={team.tag}
                    onChange={(e) => {
                      const next = [...draftTeams];
                      next[idx] = { ...next[idx], tag: e.target.value.toUpperCase() };
                      setDraftTeams(next);
                    }}
                    placeholder="TAG"
                    className="col-span-2 bg-[#090c12] border border-[#2d364d] text-slate-200 px-2 py-1.5 rounded text-center uppercase"
                  />
                  <input
                    type="text"
                    value={team.logo}
                    onChange={(e) => {
                      const next = [...draftTeams];
                      next[idx] = { ...next[idx], logo: e.target.value };
                      setDraftTeams(next);
                    }}
                    placeholder="Logo URL (optional)"
                    className="col-span-3 bg-[#090c12] border border-[#2d364d] text-slate-300 px-2 py-1.5 rounded text-[11px]"
                  />
                  <input
                    type="color"
                    value={team.color || '#ff4655'}
                    onChange={(e) => {
                      const next = [...draftTeams];
                      next[idx] = { ...next[idx], color: e.target.value };
                      setDraftTeams(next);
                    }}
                    className="col-span-1 h-7 w-full rounded bg-transparent cursor-pointer"
                    title="Team Accent Color"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setIsTeamsModalOpen(false)}
                className="px-4 py-2 rounded border border-[#2d364d] text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveTeamsModal}
                className="portal-btn min-h-[38px] py-2 px-5"
              >
                SAVE TEAMS TO BRACKET
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
