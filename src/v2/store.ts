import { TournamentState, Match, Team } from './types';

const STORAGE_KEY = 'ndl_tournament_v2';
const CHANNEL_NAME = 'ndl_v2_sync';

export const DEFAULT_TEAMS: Team[] = [
  { id: 'god', name: 'GODSENT', tag: 'GOD' },
  { id: 'vva', name: 'VIVA', tag: 'VVA' },
  { id: 'mx', name: 'TEAM MX', tag: 'MX' },
  { id: 'rng', name: 'RENEGADES', tag: 'RNG' },
  { id: 'rb7', name: 'RUTHLESS BLOODHOUND', tag: 'RB7' },
  { id: 'll', name: 'LANG LANG', tag: 'LL' },
  { id: 'vrn', name: 'VYRON', tag: 'VRN' },
  { id: 'sir', name: 'SIR SQUAD', tag: 'SIR' },
];

export const DEFAULT_STATE: TournamentState = {
  name: 'NDL INAUGURAL VALORANT TOURNAMENT',
  subtitle: 'Stage 1 · Play-In (VCT Masters Format)',
  activeMatchId: 'm3',
  activeOverlay: 'scorebug',
  breakTitle: 'STARTING SOON // MATCH RESUMES IN',
  breakSeconds: 600,
  timerRunning: false,
  teams: DEFAULT_TEAMS,
  matches: [
    {
      id: 'm1',
      matchCode: 'M1',
      roundLabel: 'Play-In',
      team1Id: 'god',
      team2Id: 'vva',
      team1Side: 'attack',
      team2Side: 'defense',
      seriesScore1: 2,
      seriesScore2: 0,
      bestOf: 3,
      currentMapIndex: 0,
      maps: [
        { mapName: 'Ascent', score1: 13, score2: 8 },
        { mapName: 'Bind', score1: 13, score2: 10 },
        { mapName: 'Haven', score1: 0, score2: 0 },
      ],
      status: 'completed',
    },
    {
      id: 'm2',
      matchCode: 'M2',
      roundLabel: 'Play-In',
      team1Id: 'mx',
      team2Id: 'rng',
      team1Side: 'defense',
      team2Side: 'attack',
      seriesScore1: 2,
      seriesScore2: 1,
      bestOf: 3,
      currentMapIndex: 0,
      maps: [
        { mapName: 'Split', score1: 13, score2: 11 },
        { mapName: 'Lotus', score1: 9, score2: 13 },
        { mapName: 'Haven', score1: 13, score2: 7 },
      ],
      status: 'completed',
    },
    {
      id: 'm3',
      matchCode: 'M3',
      roundLabel: 'Play-In',
      team1Id: 'rb7',
      team2Id: 'll',
      team1Side: 'defense',
      team2Side: 'attack',
      seriesScore1: 0,
      seriesScore2: 0,
      bestOf: 3,
      currentMapIndex: 0,
      maps: [
        { mapName: 'Split', score1: 0, score2: 0 },
        { mapName: 'Lotus', score1: 0, score2: 0 },
        { mapName: 'Haven', score1: 0, score2: 0 },
      ],
      status: 'live',
    },
    {
      id: 'm4',
      matchCode: 'M4',
      roundLabel: 'Play-In',
      team1Id: 'vrn',
      team2Id: 'sir',
      team1Side: 'attack',
      team2Side: 'defense',
      seriesScore1: 0,
      seriesScore2: 0,
      bestOf: 3,
      currentMapIndex: 0,
      maps: [
        { mapName: 'Ascent', score1: 0, score2: 0 },
        { mapName: 'Haven', score1: 0, score2: 0 },
        { mapName: 'Bind', score1: 0, score2: 0 },
      ],
      status: 'scheduled',
      scheduledTime: '21:30 IST',
    },
  ],
  updatedAt: new Date().toISOString(),
};

export function loadState(): TournamentState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as TournamentState;
    if (!parsed || !Array.isArray(parsed.matches) || !Array.isArray(parsed.teams)) {
      return DEFAULT_STATE;
    }
    return parsed;
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: TournamentState): TournamentState {
  const stamped: TournamentState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage(stamped);
      ch.close();
    }
  } catch {
    // ignore storage errors
  }
  return stamped;
}

export function subscribeState(onUpdate: (state: TournamentState) => void): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        onUpdate(JSON.parse(e.newValue));
      } catch {
        // ignore
      }
    }
  };
  window.addEventListener('storage', onStorage);

  let ch: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = (e) => {
      if (e.data) onUpdate(e.data as TournamentState);
    };
  }

  return () => {
    window.removeEventListener('storage', onStorage);
    ch?.close();
  };
}

export function resetState(): TournamentState {
  return saveState({
    ...DEFAULT_STATE,
    updatedAt: new Date().toISOString(),
  });
}
