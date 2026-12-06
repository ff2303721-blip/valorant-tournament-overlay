export type Side = 'attack' | 'defense';

export type OverlayType = 'scorebug' | 'matchup' | 'break' | 'none';

export interface Team {
  id: string;
  name: string;
  tag: string;
  logo?: string;
}

export interface MatchMap {
  mapName: string;
  score1: number;
  score2: number;
}

export interface Match {
  id: string;
  matchCode: string;
  roundLabel: string;
  team1Id: string;
  team2Id: string;
  team1Side: Side;
  team2Side: Side;
  seriesScore1: number;
  seriesScore2: number;
  bestOf: number;
  currentMapIndex: number;
  maps: MatchMap[];
  status: 'scheduled' | 'live' | 'completed';
  scheduledTime?: string;
}

export interface TournamentState {
  name: string;
  subtitle: string;
  activeMatchId: string;
  activeOverlay: OverlayType;
  breakTitle: string;
  breakSeconds: number;
  timerRunning: boolean;
  teams: Team[];
  matches: Match[];
  updatedAt: string;
}
