import React from 'react';
import { Video, Edit3, Play, Radio } from 'lucide-react';
import { Match, Team, Tournament } from '../types/tournament';

interface DoubleElimBracketTreeProps {
  tournament: Tournament;
  filter?: 'all' | 'upper' | 'lower' | 'grand';
  editable?: boolean;
  selectedMatchId?: string;
  onMatchClick?: (match: Match) => void;
  onQuickEdit?: (match: Match, e: React.MouseEvent) => void;
  onLaunchLive?: (match: Match, e: React.MouseEvent) => void;
}

const CARD_W = 208;
const CARD_H = 72;
const COL_GAP = 44;
const COL_STEP = CARD_W + COL_GAP; // 252
const TOTAL_W = COL_STEP * 3 + CARD_W; // 964

// Exact vertical offsets matching the VLR-style 8-team double elimination tree
const UPPER_POSITIONS = {
  qf: [0, 112, 240, 352], // centers: 36, 148, 276, 388
  sf: [56, 296],          // centers: 92, 332
  uf: [176],              // center: 212
  gf: [176],              // center: 212
};
const UPPER_BODY_H = 452;

const LOWER_POSITIONS = {
  r1: [24, 152],  // centers: 60, 188
  r2: [0, 128],   // centers: 36, 164
  r3: [64],       // center: 100
  lf: [36],       // center: 72
};
const LOWER_BODY_H = 252;

interface ConnectorSpec {
  id: string;
  fromCol: number;
  fromTop: number;
  toCol: number;
  toTop: number;
  active?: boolean;
}

function buildPath(c: ConnectorSpec): string {
  const x1 = c.fromCol * COL_STEP + CARD_W;
  const y1 = c.fromTop + CARD_H / 2;
  const x2 = c.toCol * COL_STEP;
  const y2 = c.toTop + CARD_H / 2;
  const mx = x1 + COL_GAP / 2;
  if (y1 === y2) {
    return `M ${x1} ${y1} H ${x2}`;
  }
  return `M ${x1} ${y1} H ${mx} V ${y2} H ${x2}`;
}

export const DoubleElimBracketTree: React.FC<DoubleElimBracketTreeProps> = ({
  tournament,
  filter = 'all',
  editable = false,
  selectedMatchId,
  onMatchClick,
  onQuickEdit,
  onLaunchLive,
}) => {
  const getTeam = (teamId?: string): Team | undefined =>
    tournament.teams.find((t) => t.id === teamId);

  const findRoundMatches = (roundId: string, fallbackType?: string, fallbackStage?: number): Match[] => {
    const byId = tournament.rounds.find((r) => r.id === roundId);
    if (byId) return byId.matches;
    if (fallbackType && fallbackStage !== undefined) {
      const byMeta = tournament.rounds.find(
        (r) => r.bracketType === fallbackType && r.stageNumber === fallbackStage
      );
      if (byMeta) return byMeta.matches;
    }
    return [];
  };

  const ubQf = findRoundMatches('round_ub_qf', 'upper', 1);
  const ubSf = findRoundMatches('round_ub_sf', 'upper', 2);
  const ubF = findRoundMatches('round_ub_f', 'upper', 3);
  const gf = findRoundMatches('round_gf', 'grand', 4);

  const lbR1 = findRoundMatches('round_lb_r1', 'lower', 1);
  const lbR2 = findRoundMatches('round_lb_r2', 'lower', 2);
  const lbR3 = findRoundMatches('round_lb_r3', 'lower', 3);
  const lbF = findRoundMatches('round_lb_f', 'lower', 4);

  const isStandard8Team =
    ubQf.length === 4 &&
    ubSf.length === 2 &&
    ubF.length === 1 &&
    gf.length === 1 &&
    lbR1.length === 2 &&
    lbR2.length === 2 &&
    lbR3.length === 1 &&
    lbF.length === 1;

  const renderTeamRow = (
    match: Match,
    team: Team | undefined,
    score: number,
    isBottom: boolean
  ) => {
    const isCompleted = match.status === 'completed';
    const isLive = match.status === 'live';
    const hasWinner = Boolean(match.winnerId);
    const isWinner = Boolean(team && match.winnerId === team.id);
    const isLoser = Boolean(hasWinner && team && match.winnerId !== team.id);
    const showScore = isCompleted || isLive || score > 0;

    return (
      <div
        className={`flex items-center justify-between h-[35.5px] px-2.5 transition-colors ${
          isBottom ? 'border-t border-[#202738]' : ''
        } ${
          isWinner
            ? 'bg-emerald-500/20 border-l-2 border-l-emerald-400'
            : isLoser
            ? 'bg-[#0d111a]/80 opacity-75'
            : 'bg-[#121723]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 pr-2">
          {team ? (
            team.logo ? (
              <img
                src={team.logo}
                alt={team.tag}
                className="w-5 h-5 rounded-sm object-cover shrink-0 bg-[#1a2234] border border-white/10"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            ) : (
              <span
                className="w-5 h-5 rounded-sm flex items-center justify-center text-[9px] font-mono font-bold text-white shrink-0 border border-white/15"
                style={{ backgroundColor: `${team.color}33`, borderColor: `${team.color}88` }}
              >
                {team.tag.slice(0, 2)}
              </span>
            )
          ) : (
            <span className="w-5 h-5 rounded-sm flex items-center justify-center text-[9px] font-mono text-slate-600 bg-[#0b0e16] border border-white/5 shrink-0">
              ?
            </span>
          )}

          <span
            className={`text-[12px] font-rajdhani tracking-wide truncate ${
              !team
                ? 'text-slate-500 italic font-medium'
                : isWinner
                ? 'text-white font-bold'
                : isLoser
                ? 'text-slate-400 font-semibold'
                : 'text-slate-100 font-semibold'
            }`}
          >
            {team ? team.name : 'TBD'}
          </span>
        </div>

        <div
          className={`w-8 h-full flex items-center justify-center border-l border-[#202738] font-mono-numbers text-xs font-bold shrink-0 ${
            isWinner
              ? 'text-emerald-300 bg-emerald-500/15'
              : isLive
              ? 'text-[#ff4655]'
              : isLoser
              ? 'text-slate-500'
              : 'text-slate-300'
          }`}
        >
          {showScore ? score : '-'}
        </div>
      </div>
    );
  };

  const renderMatchNode = (match: Match, left: number, top: number) => {
    const t1 = getTeam(match.team1Id);
    const t2 = getTeam(match.team2Id);
    const isLive = match.status === 'live';
    const isSelected = selectedMatchId === match.id;

    return (
      <div
        key={match.id}
        style={{ left: `${left}px`, top: `${top}px`, width: `${CARD_W}px` }}
        className="absolute select-none group"
      >
        <div
          onClick={() => onMatchClick?.(match)}
          className={`rounded-[4px] overflow-hidden border transition-all cursor-pointer ${
            isLive
              ? 'border-[#ff4655] shadow-[0_0_18px_rgba(255,70,85,0.28)]'
              : isSelected
              ? 'border-cyan-400 shadow-[0_0_14px_rgba(34,211,238,0.2)]'
              : 'border-[#273045] hover:border-[#ff4655]/70 shadow-lg shadow-black/40'
          }`}
        >
          {renderTeamRow(match, t1, match.score1, false)}
          {renderTeamRow(match, t2, match.score2, true)}
        </div>

        {/* Timestamp + Stream / Quick Edit Footer matching VLR screenshot */}
        <div className="mt-1 flex items-center justify-between px-0.5 text-[10px] font-mono text-slate-400 leading-none">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {isLive ? (
              <span className="inline-flex items-center gap-1 text-[#ff4655] font-bold">
                <Radio className="w-2.5 h-2.5 animate-pulse" />
                LIVE
              </span>
            ) : (
              <span className="truncate text-slate-400">
                {match.scheduledTime || 'TBD'}
              </span>
            )}
            {match.streamUrl ? (
              <a
                href={match.streamUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title="Watch Stream / VOD"
                className="text-slate-500 hover:text-[#ff4655] transition-colors shrink-0"
              >
                <Video className="w-3 h-3" />
              </a>
            ) : (
              <Video className="w-3 h-3 text-slate-600 shrink-0" />
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0 ml-1">
            <span className="text-[9px] text-slate-500 uppercase">BO{match.bestOf}</span>
            {editable && (
              <>
                {onQuickEdit && (
                  <button
                    type="button"
                    onClick={(e) => onQuickEdit(match, e)}
                    title="Edit Fixture & Scores"
                    className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                )}
                {onLaunchLive && (
                  <button
                    type="button"
                    onClick={(e) => onLaunchLive(match, e)}
                    title="Open in Live Command Center"
                    className="p-0.5 rounded text-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10 transition-colors"
                  >
                    <Play className="w-3 h-3" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  if (!isStandard8Team) {
    // Graceful fallback if tournament uses a custom/non-8-team round structure
    const visibleRounds = tournament.rounds.filter((r) =>
      filter === 'all' ? true : r.bracketType === filter
    );
    return (
      <div className="flex gap-8 min-w-max pb-4">
        {visibleRounds.map((round) => (
          <div key={round.id} className="w-[240px] flex flex-col gap-3 shrink-0">
            <div className="text-center text-xs font-rajdhani font-bold uppercase tracking-wider text-slate-300 border-b border-[#242c3f] pb-2">
              {round.name}
            </div>
            <div className="flex flex-col gap-4 my-auto">
              {round.matches.map((match) => (
                <div key={match.id} className="relative" style={{ height: '98px' }}>
                  {renderMatchNode(match, 0, 0)}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const showUpper = filter === 'all' || filter === 'upper' || filter === 'grand';
  const showLower = filter === 'all' || filter === 'lower';

  const upperConnectors: ConnectorSpec[] = [
    { id: 'c_qf1_sf1', fromCol: 0, fromTop: UPPER_POSITIONS.qf[0], toCol: 1, toTop: UPPER_POSITIONS.sf[0], active: ubQf[0]?.status === 'completed' },
    { id: 'c_qf2_sf1', fromCol: 0, fromTop: UPPER_POSITIONS.qf[1], toCol: 1, toTop: UPPER_POSITIONS.sf[0], active: ubQf[1]?.status === 'completed' },
    { id: 'c_qf3_sf2', fromCol: 0, fromTop: UPPER_POSITIONS.qf[2], toCol: 1, toTop: UPPER_POSITIONS.sf[1], active: ubQf[2]?.status === 'completed' },
    { id: 'c_qf4_sf2', fromCol: 0, fromTop: UPPER_POSITIONS.qf[3], toCol: 1, toTop: UPPER_POSITIONS.sf[1], active: ubQf[3]?.status === 'completed' },
    { id: 'c_sf1_uf', fromCol: 1, fromTop: UPPER_POSITIONS.sf[0], toCol: 2, toTop: UPPER_POSITIONS.uf[0], active: ubSf[0]?.status === 'completed' },
    { id: 'c_sf2_uf', fromCol: 1, fromTop: UPPER_POSITIONS.sf[1], toCol: 2, toTop: UPPER_POSITIONS.uf[0], active: ubSf[1]?.status === 'completed' },
    { id: 'c_uf_gf', fromCol: 2, fromTop: UPPER_POSITIONS.uf[0], toCol: 3, toTop: UPPER_POSITIONS.gf[0], active: ubF[0]?.status === 'completed' },
  ];

  const lowerConnectors: ConnectorSpec[] = [
    { id: 'c_lr1_1', fromCol: 0, fromTop: LOWER_POSITIONS.r1[0], toCol: 1, toTop: LOWER_POSITIONS.r2[0], active: lbR1[0]?.status === 'completed' },
    { id: 'c_lr1_2', fromCol: 0, fromTop: LOWER_POSITIONS.r1[1], toCol: 1, toTop: LOWER_POSITIONS.r2[1], active: lbR1[1]?.status === 'completed' },
    { id: 'c_lr2_1', fromCol: 1, fromTop: LOWER_POSITIONS.r2[0], toCol: 2, toTop: LOWER_POSITIONS.r3[0], active: lbR2[0]?.status === 'completed' },
    { id: 'c_lr2_2', fromCol: 1, fromTop: LOWER_POSITIONS.r2[1], toCol: 2, toTop: LOWER_POSITIONS.r3[0], active: lbR2[1]?.status === 'completed' },
    { id: 'c_lr3_lf', fromCol: 2, fromTop: LOWER_POSITIONS.r3[0], toCol: 3, toTop: LOWER_POSITIONS.lf[0], active: lbR3[0]?.status === 'completed' },
  ];

  const renderColumnHeaders = (titles: string[]) => (
    <div
      className="relative mb-3 flex items-center"
      style={{ width: `${TOTAL_W}px`, height: '24px' }}
    >
      {titles.map((title, idx) => (
        <div
          key={title}
          style={{ left: `${idx * COL_STEP}px`, width: `${CARD_W}px` }}
          className="absolute text-center font-rajdhani font-bold text-[12px] tracking-wider uppercase text-slate-300"
        >
          {title}
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-w-max mx-auto flex flex-col gap-8 py-2">
      {/* UPPER BRACKET & GRAND FINAL */}
      {showUpper && (
        <div>
          {renderColumnHeaders([
            'Upper Quarterfinals',
            'Upper Semifinals',
            'Upper Final',
            'Grand Final',
          ])}

          <div
            className="relative"
            style={{ width: `${TOTAL_W}px`, height: `${UPPER_BODY_H}px` }}
          >
            {/* Orthogonal SVG Connectors */}
            <svg
              width={TOTAL_W}
              height={UPPER_BODY_H}
              className="absolute inset-0 pointer-events-none"
            >
              {upperConnectors.map((c) => (
                <path
                  key={c.id}
                  d={buildPath(c)}
                  fill="none"
                  stroke={c.active ? '#34d399' : '#2e3850'}
                  strokeWidth={c.active ? 1.75 : 1.5}
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
              ))}
            </svg>

            {/* Match Nodes */}
            {ubQf.map((m, i) => renderMatchNode(m, 0 * COL_STEP, UPPER_POSITIONS.qf[i]))}
            {ubSf.map((m, i) => renderMatchNode(m, 1 * COL_STEP, UPPER_POSITIONS.sf[i]))}
            {ubF.map((m, i) => renderMatchNode(m, 2 * COL_STEP, UPPER_POSITIONS.uf[i]))}
            {gf.map((m, i) => renderMatchNode(m, 3 * COL_STEP, UPPER_POSITIONS.gf[i]))}
          </div>
        </div>
      )}

      {/* LOWER BRACKET */}
      {showLower && (
        <div className="pt-2 border-t border-[#1c2333]">
          {renderColumnHeaders([
            'Lower Round 1',
            'Lower Round 2',
            'Lower Round 3',
            'Lower Final',
          ])}

          <div
            className="relative"
            style={{ width: `${TOTAL_W}px`, height: `${LOWER_BODY_H}px` }}
          >
            {/* Orthogonal SVG Connectors */}
            <svg
              width={TOTAL_W}
              height={LOWER_BODY_H}
              className="absolute inset-0 pointer-events-none"
            >
              {lowerConnectors.map((c) => (
                <path
                  key={c.id}
                  d={buildPath(c)}
                  fill="none"
                  stroke={c.active ? '#34d399' : '#2e3850'}
                  strokeWidth={c.active ? 1.75 : 1.5}
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
              ))}
            </svg>

            {/* Match Nodes */}
            {lbR1.map((m, i) => renderMatchNode(m, 0 * COL_STEP, LOWER_POSITIONS.r1[i]))}
            {lbR2.map((m, i) => renderMatchNode(m, 1 * COL_STEP, LOWER_POSITIONS.r2[i]))}
            {lbR3.map((m, i) => renderMatchNode(m, 2 * COL_STEP, LOWER_POSITIONS.r3[i]))}
            {lbF.map((m, i) => renderMatchNode(m, 3 * COL_STEP, LOWER_POSITIONS.lf[i]))}
          </div>
        </div>
      )}
    </div>
  );
};
