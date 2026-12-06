export type TournamentFormat = 'single_elim' | 'double_elim' | 'round_robin' | 'swiss' | 'battle_royale' | 'auction_draft';

export type MatchStatus = 'scheduled' | 'veto' | 'warmup' | 'live' | 'paused' | 'completed' | 'disputed';

export type GameTitle = 'valorant' | 'cs2' | 'rocket_league' | 'league_of_legends' | 'apex_legends' | 'smash_bros' | 'custom_esports';

export interface PlayerHardware {
  mouse?: string;
  dpi?: number;
  sens?: number;
  monitorHz?: number;
  resolution?: string;
}

export interface Player {
  id: string;
  name: string;
  ign: string;
  role?: string;
  avatar?: string;
  country?: string;
  isCaptain?: boolean;
  kills?: number;
  deaths?: number;
  assists?: number;
  auctionPrice?: number;
  acs?: number;
  kdRatio?: number;
  headshotPct?: number;
  firstBloods?: number;
  agentPool?: string[];
  stationSeat?: string;
  hardware?: PlayerHardware;
  handle?: string;
  isStarter?: boolean;
  isStaff?: boolean;
  staffTitle?: string;
}

export interface TeamInfraction {
  id: string;
  timestamp: string;
  referee: string;
  type: 'warning' | 'round_penalty' | 'economy_fine' | 'technical_violation';
  description: string;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  logo: string;
  color: string;
  seed: number;
  checkedIn: boolean;
  roster: Player[];
  // Stats
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  roundsWon: number;
  roundsLost: number;
  points: number; // for group or swiss
  buchholz?: number; // for swiss
  brPlacementPoints?: number;
  brKillPoints?: number;
  region?: string;
  coach?: string;
  analyst?: string;
  stageDesk?: string;
  rosterLocked?: boolean;
  infractions?: TeamInfraction[];
}

export type ValorantRoundWinReason = 'elim' | 'spike_detonated' | 'spike_defused' | 'time';

export type ValorantLoadoutTier = 'eco' | 'half' | 'bonus' | 'full';

export interface ValorantRoundLog {
  round: number;
  winnerSlot: 1 | 2;
  winnerSide: 'attack' | 'defense';
  reason: ValorantRoundWinReason;
  timestamp: string;
  note?: string;
}

export interface ValorantPlayerMatchState {
  playerId: string;
  agent: string;
  kills: number;
  deaths: number;
  assists: number;
  ultPoints: number;
  alive: boolean;
  credits: number;
  loadout: ValorantLoadoutTier;
  weapon?: string;
  shield?: 'heavy' | 'light' | 'none';
}

export interface MapGame {
  mapName: string;
  image?: string;
  score1: number;
  score2: number;
  status: 'pending' | 'live' | 'completed';
  pickedByTeamId?: string;
  bannedByTeamId?: string;
  winnerTeamId?: string;
  startingSideTeam1?: 'attack' | 'defense' | 'ct' | 't' | 'blue' | 'red';
  startingSideTeam2?: 'attack' | 'defense' | 'ct' | 't' | 'blue' | 'red';
  roundHistory?: ValorantRoundLog[];
  playerStats?: Record<string, ValorantPlayerMatchState>;
  team1BuyTier?: ValorantLoadoutTier;
  team2BuyTier?: ValorantLoadoutTier;
}

export interface MatchClock {
  running: boolean;
  seconds: number;
  direction: 'up' | 'down';
  initialSeconds: number;
  label: string;
}

export interface MatchEvent {
  id: string;
  timestamp: string;
  roundNumber?: number;
  type: 'round_win' | 'ace' | 'clutch' | 'timeout' | 'tech_pause' | 'sub' | 'penalty' | 'general';
  text: string;
  teamId?: string;
}

export interface Match {
  id: string;
  matchCode: string; // e.g. "UB-R1-M1", "GF-1"
  roundId: string;
  bracketType: 'upper' | 'lower' | 'grand' | 'third_place' | 'group' | 'swiss';
  team1Id?: string;
  team2Id?: string;
  score1: number;
  score2: number;
  winnerId?: string;
  bestOf: 1 | 3 | 5 | 7;
  status: MatchStatus;
  currentMapIndex: number;
  maps: MapGame[];
  clock: MatchClock;
  station: string; // e.g. "Main Stage", "Stream A"
  scheduledTime?: string;
  scheduledAtIso?: string;
  activatedFromSchedule?: boolean;
  streamUrl?: string;
  casters?: string[];
  events: MatchEvent[];
  nextMatchId?: string;
  nextMatchSlot?: 1 | 2;
  loserMatchId?: string;
  loserMatchSlot?: 1 | 2;
  // Valorant Tactical Director & Observer Telemetry
  clockMode?: 'round' | 'buy' | 'spike' | 'timeout' | 'tech_pause';
  spikePlanted?: boolean;
  spikeSite?: 'A' | 'B' | 'C';
  team1TimeoutsLeft?: number;
  team2TimeoutsLeft?: number;
  team1Side?: 'attack' | 'defense';
  team2Side?: 'attack' | 'defense';
  serverRegion?: string;
  lobbyCode?: string;
  techPauseReason?: string;
}

export interface BracketRound {
  id: string;
  name: string;
  stageNumber: number;
  bracketType: 'upper' | 'lower' | 'grand' | 'third_place';
  matches: Match[];
}

export interface VetoStep {
  step: number;
  action: 'ban' | 'pick' | 'decider' | 'side_pick' | 'agent_ban';
  teamId: string;
  mapName?: string;
  agentName?: string;
  selectedSide?: 'attack' | 'defense' | 'ct' | 't' | 'blue' | 'red';
  completed: boolean;
  notes?: string;
}

export interface VetoSession {
  matchId: string;
  active: boolean;
  format?: 'bo1' | 'bo3' | 'bo5';
  mapsPool: string[];
  agentsPool?: string[];
  agentBans?: { teamId: string; agentName: string }[];
  steps: VetoStep[];
  currentStepIndex: number;
  coinTossWinnerId?: string;
  coinTossChoice?: 'first_ban' | 'second_ban' | 'side_selection';
}

export interface BRMatchLobby {
  matchNumber: number;
  name: string;
  status: 'upcoming' | 'live' | 'completed';
  teamScores: Record<string, { placement: number; kills: number; total: number }>;
}

// ==================== PLAYER AUCTION SYSTEM TYPES ====================
export type PlayerAuctionCategory = 'marquee' | 'tier1' | 'tier2' | 'rising_star';

export interface AuctionPlayer {
  id: string;
  name: string;
  ign: string;
  role: string;
  category: PlayerAuctionCategory;
  basePrice: number;
  currentBid: number;
  soldPrice?: number;
  soldToTeamId?: string;
  status: 'available' | 'on_block' | 'sold' | 'unsold';
  avatar?: string;
  country?: string;
  stats?: {
    kdRatio?: number;
    rating?: number;
    winRate?: string;
    tournamentsWon?: number;
    signatureAgent?: string;
  };
}

export interface AuctionBid {
  id: string;
  teamId: string;
  amount: number;
  timestamp: string;
}

export interface AuctionTeamPurse {
  teamId: string;
  totalPurse: number;
  spentPurse: number;
  remainingPurse: number;
  maxSquadSize: number;
  acquiredPlayerIds: string[];
}

export interface AuctionCaptain {
  id: string;
  name: string;
  rank: string;
  budget: number;
  slots: number;
  roster: string[];
}

export interface XmdDraftPlayer {
  id: number;
  name: string;
  alias: string;
  image: string;
  tier: 'Platinum' | 'Gold' | 'Silver' | 'Bronze' | 'Iron';
  base: number;
  role: string;
  favMap: string;
  discord: string;
  sold: boolean;
  soldTo?: string;
  soldPrice?: number;
}

export interface AuctionState {
  enabled: boolean;
  currency: string;
  defaultBudget: number;
  minSquadSize: number;
  maxSquadSize: number;
  status: 'idle' | 'bidding' | 'going_once' | 'going_twice' | 'sold' | 'unsold';
  currentPlayerId?: string;
  currentBid: number;
  leadingTeamId?: string;
  bidIncrement: number;
  timerSeconds: number;
  timerRunning: boolean;
  bids: AuctionBid[];
  players: AuctionPlayer[];
  purses: Record<string, AuctionTeamPurse>;
  // XMD Authentic Draft System
  xmdDraft?: {
    captains: AuctionCaptain[];
    players: XmdDraftPlayer[];
    activePlayerId: number | null;
    currentBid: number;
    leadingCaptainId: string | null;
    increment: number;
    callCount: number;
  };
}

// ==================== BROADCAST OVERLAYS ====================
export type ScorebugLayout = 'gameplay_frame' | 'vct_lower_third' | 'vct_wing';

export type HudAccentPreset = 'crimson_violet' | 'vct_red' | 'cyber_cyan' | 'championship_gold';

export interface BroadcastSettings {
  activeOverlay: 'scorebug' | 'matchup' | 'veto' | 'bracket' | 'standings' | 'brb' | 'winner' | 'auction';
  scorebugLayout?: ScorebugLayout;
  hudBannerText?: string;
  hudAccentPreset?: HudAccentPreset;
  hudShowMatchMeta?: boolean;
  tickerText: string;
  sponsorName: string;
  streamTitle: string;
  breakCountdownTarget?: string;
  breakCountdownSeconds: number;
  breakTitle: string;
  soundEnabled: boolean;
}

export interface WebsiteSyncConfig {
  enabled: boolean;
  endpointUrl: string;
  authHeaderName?: string;
  authToken?: string;
  pollIntervalSeconds: number;
  autoActivateScheduled: boolean;
  autoSwitchOverlayToScorebug?: boolean;
  lastSyncAt?: string;
  lastSyncStatus?: 'idle' | 'ok' | 'error';
  lastSyncMessage?: string;
  syncedMatchCount?: number;
}

export interface Tournament {
  id: string;
  name: string;
  game: GameTitle;
  format: TournamentFormat;
  status: 'setup' | 'active' | 'completed';
  stage: string;
  prizePool: {
    total: number;
    currency: string;
    distribution: { place: string; amount: number; percentage: number }[];
  };
  teams: Team[];
  rounds: BracketRound[];
  activeMatchId?: string;
  vetoSession?: VetoSession;
  auctionState?: AuctionState;
  brLobbies?: BRMatchLobby[];
  broadcast: BroadcastSettings;
  websiteSync?: WebsiteSyncConfig;
  createdAt: string;
  updatedAt: string;
}
