import {
  MapGame,
  Match,
  Player,
  Team,
  Tournament,
  ValorantPlayerMatchState,
  ValorantRoundWinReason,
} from '../types/tournament';
import { getAgentDef, VALORANT_AGENTS } from '../data/valorantCatalog';

export type ValorantSide = 'attack' | 'defense';

export function oppositeSide(side: ValorantSide): ValorantSide {
  return side === 'attack' ? 'defense' : 'attack';
}

export function normalizeStartSide(side?: string): ValorantSide {
  if (side === 'defense' || side === 'ct' || side === 'blue') return 'defense';
  return 'attack';
}

/**
 * Resolves Attack/Defense sides for Team 1 and Team 2 given the starting side on the map
 * and the current total rounds played (score1 + score2).
 * Regulation: 12 rounds per half (swap after round 12).
 * Overtime (24+): swaps every single round.
 */
export function resolveSidesForScore(
  startingSideTeam1: string | undefined,
  score1: number,
  score2: number
): { team1Side: ValorantSide; team2Side: ValorantSide; isOvertime: boolean; currentRound: number } {
  const baseSide = normalizeStartSide(startingSideTeam1);
  const totalCompleted = score1 + score2;
  const currentRound = totalCompleted + 1;
  const isOvertime = totalCompleted >= 24;

  let team1Side: ValorantSide = baseSide;
  if (!isOvertime) {
    if (totalCompleted >= 12) {
      team1Side = oppositeSide(baseSide);
    }
  } else {
    const otRoundOffset = totalCompleted - 24;
    team1Side = otRoundOffset % 2 === 0 ? baseSide : oppositeSide(baseSide);
  }

  return {
    team1Side,
    team2Side: oppositeSide(team1Side),
    isOvertime,
    currentRound,
  };
}

/**
 * Checks whether a Valorant map has a winner under VCT rules (First to 13, Win by 2 in OT).
 */
export function getMapWinnerSlot(score1: number, score2: number): 1 | 2 | null {
  if (score1 >= 13 && score1 - score2 >= 2) return 1;
  if (score2 >= 13 && score2 - score1 >= 2) return 2;
  return null;
}

/**
 * Returns VCT broadcast phase indicator (First Half, Second Half, Overtime, Map Point, Series Point).
 */
export function getValorantPhaseStatus(
  match: Match,
  map: MapGame
): { label: string; isAlert: boolean; accent: 'cyan' | 'red' | 'amber' | 'emerald' } {
  const s1 = map.score1;
  const s2 = map.score2;
  const total = s1 + s2;
  const winner = getMapWinnerSlot(s1, s2);
  if (winner) {
    return { label: 'MAP FINAL', isAlert: false, accent: 'emerald' };
  }

  const mapsToWin = Math.ceil(match.bestOf / 2);
  const t1SeriesPoint = match.score1 === mapsToWin - 1 && s1 >= 12 && s1 > s2;
  const t2SeriesPoint = match.score2 === mapsToWin - 1 && s2 >= 12 && s2 > s1;
  if (t1SeriesPoint || t2SeriesPoint) {
    return { label: 'SERIES POINT', isAlert: true, accent: 'red' };
  }

  if ((s1 >= 12 && s1 > s2) || (s2 >= 12 && s2 > s1)) {
    return { label: 'MAP POINT', isAlert: true, accent: 'red' };
  }

  if (total >= 24) {
    const otNum = Math.floor((total - 24) / 2) + 1;
    return { label: `OVERTIME #${otNum}`, isAlert: true, accent: 'amber' };
  }

  if (total === 12) {
    return { label: 'HALFTIME // SIDE SWAP', isAlert: false, accent: 'cyan' };
  }

  return {
    label: total < 12 ? `FIRST HALF · R${total + 1}` : `SECOND HALF · R${total + 1}`,
    isAlert: false,
    accent: 'cyan',
  };
}

export function getWinReasonMeta(reason: ValorantRoundWinReason): {
  label: string;
  short: string;
  color: string;
} {
  switch (reason) {
    case 'spike_detonated':
      return { label: 'Spike Detonated', short: 'DET', color: '#ff4655' };
    case 'spike_defused':
      return { label: 'Spike Defused', short: 'DEF', color: '#00f0ff' };
    case 'time':
      return { label: 'Time Expired', short: 'TIME', color: '#f59e0b' };
    case 'elim':
    default:
      return { label: 'Elimination', short: 'ELIM', color: '#10b981' };
  }
}

export function buildDefaultPlayerStats(
  team: Team | undefined,
  existing?: Record<string, ValorantPlayerMatchState>
): Record<string, ValorantPlayerMatchState> {
  if (!team) return existing || {};
  const result: Record<string, ValorantPlayerMatchState> = { ...(existing || {}) };
  const starters: Player[] = team.roster.slice(0, 5);

  starters.forEach((p, idx) => {
    if (!result[p.id]) {
      const preferredAgent = p.agentPool?.[0];
      const def = getAgentDef(preferredAgent) || VALORANT_AGENTS[idx % VALORANT_AGENTS.length];
      result[p.id] = {
        playerId: p.id,
        agent: def.name,
        kills: 0,
        deaths: 0,
        assists: 0,
        ultPoints: 0,
        alive: true,
        credits: 3900,
        loadout: 'full',
        weapon: idx === 0 ? 'Vandal' : idx === 1 ? 'Phantom' : 'Vandal',
        shield: 'heavy',
      };
    }
  });

  return result;
}

export function generateVctMatchMarkdownReport(tournament: Tournament, match: Match): string {
  const t1 = tournament.teams.find((t) => t.id === match.team1Id);
  const t2 = tournament.teams.find((t) => t.id === match.team2Id);
  const lines: string[] = [
    `# ${tournament.name} — Match Report [${match.matchCode}]`,
    `**Series:** ${t1?.name || 'TBD'} [${t1?.tag || 'T1'}] **${match.score1} - ${match.score2}** ${t2?.name || 'TBD'} [${t2?.tag || 'T2'}] (BO${match.bestOf})`,
    `**Status:** ${match.status.toUpperCase()} | **Server:** ${match.serverRegion || 'APAC // Mumbai'} | **Lobby:** ${match.lobbyCode || 'N/A'}`,
    '',
    '## Map Breakdown',
  ];

  match.maps.forEach((m, i) => {
    const picker = tournament.teams.find((t) => t.id === m.pickedByTeamId)?.tag || 'Decider';
    lines.push(
      `- **Map ${i + 1} (${m.mapName}):** ${m.score1} - ${m.score2} (${m.status.toUpperCase()}) · Pick: ${picker}`
    );
    if (m.roundHistory && m.roundHistory.length > 0) {
      const summary = m.roundHistory
        .map((r) => `R${r.round}:${r.winnerSlot === 1 ? t1?.tag || 'T1' : t2?.tag || 'T2'}(${getWinReasonMeta(r.reason).short})`)
        .join(' ');
      lines.push(`  - Rounds: ${summary}`);
    }
  });

  return lines.join('\n');
}
