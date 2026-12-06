import {
  BracketRound,
  Match,
  MatchStatus,
  Team,
  Tournament,
  WebsiteSyncConfig,
} from '../types/tournament';

export const DEFAULT_WEBSITE_SYNC_CONFIG: WebsiteSyncConfig = {
  enabled: false,
  endpointUrl: '',
  authHeaderName: 'Authorization',
  authToken: '',
  pollIntervalSeconds: 15,
  autoActivateScheduled: true,
  autoSwitchOverlayToScorebug: false,
  lastSyncStatus: 'idle',
};

export interface WebsiteTeamInput {
  id?: string;
  name?: string;
  tag?: string;
  logo?: string;
  color?: string;
}

export interface WebsiteMatchInput {
  id?: string;
  matchCode?: string;
  roundName?: string;
  stage?: string;
  station?: string;
  bestOf?: 1 | 3 | 5 | 7;
  status?: MatchStatus;
  map?: string;
  mapName?: string;
  scheduledTime?: string;
  scheduledAt?: string;
  startTime?: string;
  startAt?: string;
  score1?: number;
  score2?: number;
  mapScore1?: number;
  mapScore2?: number;
  streamUrl?: string;
  team1?: WebsiteTeamInput;
  team2?: WebsiteTeamInput;
  teamA?: WebsiteTeamInput;
  teamB?: WebsiteTeamInput;
  team1Name?: string;
  team1Tag?: string;
  team1Logo?: string;
  team1Color?: string;
  team2Name?: string;
  team2Tag?: string;
  team2Logo?: string;
  team2Color?: string;
}

export interface WebsiteSchedulePayload {
  tournamentName?: string;
  bannerText?: string;
  sponsorName?: string;
  tickerText?: string;
  activeMatchId?: string;
  matches?: WebsiteMatchInput[];
  schedule?: WebsiteMatchInput[];
  data?: {
    matches?: WebsiteMatchInput[];
    schedule?: WebsiteMatchInput[];
  };
}

export const SAMPLE_WEBSITE_SCHEDULE_JSON = JSON.stringify(
  {
    tournamentName: 'MALLU VALORANT TOURNAMENT 2026',
    bannerText: 'MALLU VALORANT TOURNAMENT 2026',
    sponsorName: 'SRB STUDIOS',
    tickerText: 'LIVE FROM WEBSITE SCHEDULE // NEXT MATCH STARTING ON TIME',
    matches: [
      {
        id: 'web_match_101',
        matchCode: 'WEB-M1',
        roundName: 'Quarterfinals',
        station: 'Main Stage',
        bestOf: 3,
        map: 'Ascent',
        status: 'scheduled',
        scheduledAt: new Date(Date.now() + 2 * 60 * 1000).toISOString(),
        team1: {
          name: 'STORM TROPPERS',
          tag: 'STM',
          logo: '',
          color: '#ff2b3a',
        },
        team2: {
          name: 'IGNIS',
          tag: 'IGN',
          logo: '',
          color: '#00f0ff',
        },
      },
    ],
  },
  null,
  2
);

function normalizeText(value?: string): string {
  return (value || '').trim().toLowerCase();
}

function makeFallbackTag(name: string, index: number): string {
  const letters = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return letters.slice(0, 3) || `W${index + 1}`;
}

function resolveScheduledTimes(raw?: string): { display?: string; iso?: string } {
  if (!raw || !raw.trim()) return {};
  const trimmed = raw.trim();
  const parsed = Date.parse(trimmed);
  if (Number.isNaN(parsed)) {
    return { display: trimmed };
  }
  const date = new Date(parsed);
  const display = date.toLocaleString(undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return {
    display: display.toUpperCase(),
    iso: date.toISOString(),
  };
}

function extractRawTeam(
  rawMatch: WebsiteMatchInput,
  slot: 1 | 2
): WebsiteTeamInput | null {
  const nested = slot === 1 ? rawMatch.team1 || rawMatch.teamA : rawMatch.team2 || rawMatch.teamB;
  const flatName = slot === 1 ? rawMatch.team1Name : rawMatch.team2Name;
  const flatTag = slot === 1 ? rawMatch.team1Tag : rawMatch.team2Tag;
  const flatLogo = slot === 1 ? rawMatch.team1Logo : rawMatch.team2Logo;
  const flatColor = slot === 1 ? rawMatch.team1Color : rawMatch.team2Color;

  const name = (nested?.name || flatName || '').trim();
  const tag = (nested?.tag || flatTag || '').trim();
  const logo = (nested?.logo || flatLogo || '').trim();
  const color = (nested?.color || flatColor || '').trim();
  const id = nested?.id?.trim();

  if (!name && !tag && !id) return null;
  return { id, name: name || tag, tag, logo, color };
}

function upsertTeam(
  teams: Team[],
  input: WebsiteTeamInput | null,
  fallbackColor: string
): string | undefined {
  if (!input) return undefined;
  const targetName = normalizeText(input.name);
  const targetTag = normalizeText(input.tag);

  const existingIndex = teams.findIndex(
    (t) =>
      (input.id && t.id === input.id) ||
      (targetName && normalizeText(t.name) === targetName) ||
      (targetTag && normalizeText(t.tag) === targetTag)
  );

  if (existingIndex >= 0) {
    const existing = teams[existingIndex];
    teams[existingIndex] = {
      ...existing,
      name: input.name || existing.name,
      tag: input.tag || existing.tag,
      logo: input.logo !== undefined && input.logo !== '' ? input.logo : existing.logo,
      color: input.color || existing.color,
    };
    return existing.id;
  }

  const nextSeed = teams.length + 1;
  const name = input.name || input.tag || `Team ${nextSeed}`;
  const id = input.id || `web_team_${Date.now()}_${nextSeed}`;
  const newTeam: Team = {
    id,
    name,
    tag: input.tag || makeFallbackTag(name, teams.length),
    logo: input.logo || '',
    color: input.color || fallbackColor,
    seed: nextSeed,
    checkedIn: true,
    roster: [],
    matchesPlayed: 0,
    matchesWon: 0,
    matchesLost: 0,
    roundsWon: 0,
    roundsLost: 0,
    points: 0,
    region: 'Website',
  };
  teams.push(newTeam);
  return id;
}

function extractMatchesArray(payload: WebsiteSchedulePayload | WebsiteMatchInput[]): WebsiteMatchInput[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.matches)) return payload.matches;
  if (Array.isArray(payload.schedule)) return payload.schedule;
  if (payload.data) {
    if (Array.isArray(payload.data.matches)) return payload.data.matches;
    if (Array.isArray(payload.data.schedule)) return payload.data.schedule;
  }
  return [];
}

/**
 * Fetches JSON schedule data from a configured website REST endpoint.
 */
export async function fetchWebsiteSchedule(
  config: WebsiteSyncConfig
): Promise<WebsiteSchedulePayload | WebsiteMatchInput[]> {
  const url = config.endpointUrl.trim();
  if (!url) {
    throw new Error('Website schedule URL is empty.');
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (config.authToken?.trim()) {
    const headerName = (config.authHeaderName || 'Authorization').trim();
    headers[headerName] = config.authToken.trim();
  }

  const response = await fetch(url, {
    method: 'GET',
    headers,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as WebsiteSchedulePayload | WebsiteMatchInput[];
}

/**
 * Merges an external website JSON schedule payload into the current Tournament state
 * while preserving local live operator telemetry on existing matches.
 */
export function mergeWebsiteScheduleIntoTournament(
  tournament: Tournament,
  rawPayload: WebsiteSchedulePayload | WebsiteMatchInput[]
): { tournament: Tournament; syncedCount: number } {
  const incomingMatches = extractMatchesArray(rawPayload);
  const teams = [...tournament.teams];
  const rounds: BracketRound[] = tournament.rounds.map((r) => ({
    ...r,
    matches: [...r.matches],
  }));

  const payloadObj = Array.isArray(rawPayload) ? {} : rawPayload;
  const existingRoundIds = new Map<string, { roundIdx: number; matchIdx: number }>();

  rounds.forEach((round, rIdx) => {
    round.matches.forEach((match, mIdx) => {
      existingRoundIds.set(match.id, { roundIdx: rIdx, matchIdx: mIdx });
      if (match.matchCode) {
        existingRoundIds.set(match.matchCode, { roundIdx: rIdx, matchIdx: mIdx });
      }
    });
  });

  const websiteRoundId = 'website_schedule_round';
  let websiteRoundIdx = rounds.findIndex((r) => r.id === websiteRoundId);

  const ensureWebsiteRound = () => {
    if (websiteRoundIdx === -1) {
      rounds.unshift({
        id: websiteRoundId,
        name: 'Website Live Schedule',
        stageNumber: 0,
        bracketType: 'group',
        matches: [],
      });
      websiteRoundIdx = 0;
    }
    return rounds[websiteRoundIdx];
  };

  incomingMatches.forEach((raw, idx) => {
    const matchId = (raw.id || raw.matchCode || `web_match_${idx + 1}`).trim();
    const matchCode = (raw.matchCode || raw.id || `WEB-${idx + 1}`).trim();
    const team1Id = upsertTeam(teams, extractRawTeam(raw, 1), '#ff2b3a');
    const team2Id = upsertTeam(teams, extractRawTeam(raw, 2), '#00f0ff');
    const { display, iso } = resolveScheduledTimes(
      raw.scheduledAt || raw.startTime || raw.startAt || raw.scheduledTime
    );
    const mapName = (raw.mapName || raw.map || 'Ascent').trim();
    const bestOf = raw.bestOf || 3;

    const existingLoc = existingRoundIds.get(matchId) || existingRoundIds.get(matchCode);
    if (existingLoc) {
      const existing = rounds[existingLoc.roundIdx].matches[existingLoc.matchIdx];
      const updatedMaps = [...existing.maps];
      if (updatedMaps[0]) {
        updatedMaps[0] = {
          ...updatedMaps[0],
          mapName: mapName || updatedMaps[0].mapName,
          score1: raw.mapScore1 ?? updatedMaps[0].score1,
          score2: raw.mapScore2 ?? updatedMaps[0].score2,
        };
      }

      const isMatchActiveOrDone =
        existing.status === 'live' || existing.status === 'paused' || existing.status === 'completed';
      const hasAssignedTeam1 = Boolean(existing.team1Id && existing.team1Id !== 'tbd');
      const hasAssignedTeam2 = Boolean(existing.team2Id && existing.team2Id !== 'tbd');

      rounds[existingLoc.roundIdx].matches[existingLoc.matchIdx] = {
        ...existing,
        team1Id: isMatchActiveOrDone || hasAssignedTeam1 ? existing.team1Id : (team1Id || existing.team1Id),
        team2Id: isMatchActiveOrDone || hasAssignedTeam2 ? existing.team2Id : (team2Id || existing.team2Id),
        bestOf,
        station: raw.station || existing.station,
        streamUrl: raw.streamUrl || existing.streamUrl,
        scheduledTime: display || existing.scheduledTime,
        scheduledAtIso: iso || existing.scheduledAtIso,
        score1: raw.score1 ?? existing.score1,
        score2: raw.score2 ?? existing.score2,
        status:
          existing.status === 'live' || existing.status === 'paused' || existing.status === 'completed'
            ? raw.status === 'completed'
              ? 'completed'
              : existing.status
            : raw.status || existing.status,
        maps: updatedMaps,
      };
      return;
    }

    const newMatch: Match = {
      id: matchId,
      matchCode,
      roundId: websiteRoundId,
      bracketType: 'group',
      team1Id,
      team2Id,
      score1: raw.score1 ?? 0,
      score2: raw.score2 ?? 0,
      bestOf,
      status: raw.status || 'scheduled',
      currentMapIndex: 0,
      maps: Array.from({ length: Math.max(1, bestOf) }).map((_, idx) => ({
        mapName: idx === 0 ? mapName : ['Ascent', 'Haven', 'Bind', 'Lotus', 'Split'][idx % 5],
        score1: idx === 0 ? (raw.mapScore1 ?? 0) : 0,
        score2: idx === 0 ? (raw.mapScore2 ?? 0) : 0,
        status: idx === 0 && raw.status === 'live' ? ('live' as const) : ('pending' as const),
      })),
      clock: {
        running: false,
        seconds: 100,
        direction: 'down',
        initialSeconds: 100,
        label: 'Pre-Match',
      },
      station: raw.station || 'Main Stage',
      scheduledTime: display,
      scheduledAtIso: iso,
      streamUrl: raw.streamUrl,
      events: [],
      team1TimeoutsLeft: 2,
      team2TimeoutsLeft: 2,
    };

    ensureWebsiteRound().matches.push(newMatch);
  });

  const nextBroadcast = {
    ...tournament.broadcast,
    hudBannerText: payloadObj.bannerText || payloadObj.tournamentName || tournament.broadcast.hudBannerText,
    sponsorName: payloadObj.sponsorName || tournament.broadcast.sponsorName,
    tickerText: payloadObj.tickerText || tournament.broadcast.tickerText,
  };

  const nowIso = new Date().toISOString();
  const nextWebsiteSync: WebsiteSyncConfig = {
    ...(tournament.websiteSync || DEFAULT_WEBSITE_SYNC_CONFIG),
    lastSyncAt: nowIso,
    lastSyncStatus: 'ok',
    lastSyncMessage: `Synced ${incomingMatches.length} match${incomingMatches.length === 1 ? '' : 'es'}`,
    syncedMatchCount: incomingMatches.length,
  };

  return {
    syncedCount: incomingMatches.length,
    tournament: {
      ...tournament,
      name: payloadObj.tournamentName || tournament.name,
      teams,
      rounds,
      activeMatchId: payloadObj.activeMatchId || tournament.activeMatchId,
      broadcast: nextBroadcast,
      websiteSync: nextWebsiteSync,
      updatedAt: nowIso,
    },
  };
}

/**
 * Checks if any scheduled match's start time has arrived and automatically
 * promotes it to activeMatchId (and 'live' status) once.
 */
export function applyScheduledActivation(
  tournament: Tournament,
  nowMs: number = Date.now()
): { tournament: Tournament; activatedMatch: Match | null } {
  if (!tournament.websiteSync?.autoActivateScheduled) {
    return { tournament, activatedMatch: null };
  }

  const dueCandidates: { roundIdx: number; matchIdx: number; match: Match; dueMs: number }[] = [];

  tournament.rounds.forEach((round, roundIdx) => {
    round.matches.forEach((match, matchIdx) => {
      if (match.activatedFromSchedule || match.status === 'completed' || match.status === 'disputed') {
        return;
      }
      const rawTime = match.scheduledAtIso || match.scheduledTime;
      if (!rawTime) return;
      const parsedMs = Date.parse(rawTime);
      if (!Number.isNaN(parsedMs) && parsedMs <= nowMs) {
        dueCandidates.push({ roundIdx, matchIdx, match, dueMs: parsedMs });
      }
    });
  });

  if (dueCandidates.length === 0) {
    return { tournament, activatedMatch: null };
  }

  // Activate the most recently due scheduled match
  dueCandidates.sort((a, b) => b.dueMs - a.dueMs);
  const chosen = dueCandidates[0];

  const updatedRounds = tournament.rounds.map((round, rIdx) => {
    if (rIdx !== chosen.roundIdx) return round;
    return {
      ...round,
      matches: round.matches.map((m, mIdx) => {
        if (mIdx !== chosen.matchIdx) return m;
        return {
          ...m,
          activatedFromSchedule: true,
          status: m.status === 'scheduled' || m.status === 'warmup' ? ('live' as const) : m.status,
        };
      }),
    };
  });

  const activatedMatch = updatedRounds[chosen.roundIdx].matches[chosen.matchIdx];
  const shouldSwitchOverlay = tournament.websiteSync?.autoSwitchOverlayToScorebug === true;

  return {
    activatedMatch,
    tournament: {
      ...tournament,
      rounds: updatedRounds,
      activeMatchId: activatedMatch.id,
      broadcast: shouldSwitchOverlay
        ? { ...tournament.broadcast }
        : tournament.broadcast,
      updatedAt: new Date().toISOString(),
    },
  };
}
