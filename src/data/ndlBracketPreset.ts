import { BracketRound, Match, Team, AuctionTeamPurse } from '../types/tournament';

const TEAM_COLORS = [
  '#ff4655',
  '#38bdf8',
  '#10b981',
  '#f59e0b',
  '#a855f7',
  '#ec4899',
  '#06b6d4',
  '#f97316',
];

const DEFAULT_MAPS = [
  { mapName: 'Ascent', score1: 0, score2: 0, status: 'pending' as const },
  { mapName: 'Haven', score1: 0, score2: 0, status: 'pending' as const },
  { mapName: 'Lotus', score1: 0, score2: 0, status: 'pending' as const },
];

const BO5_MAPS = [
  { mapName: 'Ascent', score1: 0, score2: 0, status: 'pending' as const },
  { mapName: 'Haven', score1: 0, score2: 0, status: 'pending' as const },
  { mapName: 'Lotus', score1: 0, score2: 0, status: 'pending' as const },
  { mapName: 'Bind', score1: 0, score2: 0, status: 'pending' as const },
  { mapName: 'Sunset', score1: 0, score2: 0, status: 'pending' as const },
];

function makeTeam(index: number, name: string, tag: string): Team {
  return {
    id: `ndl_team_${index + 1}`,
    name,
    tag,
    logo: '',
    color: TEAM_COLORS[index % TEAM_COLORS.length],
    seed: index + 1,
    checkedIn: true,
    matchesPlayed: 0,
    matchesWon: 0,
    matchesLost: 0,
    roundsWon: 0,
    roundsLost: 0,
    points: 0,
    region: 'India',
    rosterLocked: false,
    infractions: [],
    roster: [],
  };
}

/**
 * Generates 8 editable Team 1–8 placeholder squads for the NDL 8-team bracket.
 */
export function createNdlPlaceholderTeams(): Team[] {
  return Array.from({ length: 8 }, (_, idx) =>
    makeTeam(idx, `Team ${idx + 1}`, `T${idx + 1}`)
  );
}

/**
 * Generates the 8 franchise names from NDL Valorant Auction for quick 1-click loading.
 */
export function createNdlAuctionTeams(): Team[] {
  const presets = [
    ['TEAM ALPHA', 'ALP'],
    ['TEAM PHOENIX', 'PHX'],
    ['TEAM VIPER', 'VPR'],
    ['TEAM TITANS', 'TTN'],
    ['TEAM VALIANT', 'VLT'],
    ['TEAM REAPERS', 'RPR'],
    ['TEAM SPECTRE', 'SPC'],
    ['TEAM SHADOWS', 'SHD'],
  ];
  return presets.map(([name, tag], idx) => makeTeam(idx, name, tag));
}

export function createNdlPurses(teams: Team[]): Record<string, AuctionTeamPurse> {
  return Object.fromEntries(
    teams.map((team) => [
      team.id,
      {
        teamId: team.id,
        totalPurse: 1000,
        spentPurse: 0,
        remainingPurse: 1000,
        maxSquadSize: 6,
        acquiredPlayerIds: [],
      },
    ])
  );
}

function makeMatch(
  params: Pick<
    Match,
    | 'id'
    | 'matchCode'
    | 'roundId'
    | 'bracketType'
    | 'bestOf'
    | 'scheduledTime'
    | 'team1Id'
    | 'team2Id'
    | 'nextMatchId'
    | 'nextMatchSlot'
    | 'loserMatchId'
    | 'loserMatchSlot'
  >
): Match {
  return {
    ...params,
    score1: 0,
    score2: 0,
    status: 'scheduled',
    currentMapIndex: 0,
    maps: (params.bestOf === 5 ? BO5_MAPS : DEFAULT_MAPS).map((m) => ({ ...m })),
    clock: {
      running: false,
      seconds: 100,
      direction: 'down',
      initialSeconds: 100,
      label: 'Pre-Match',
    },
    station: 'Main Arena Stage',
    streamUrl: 'https://youtube.com/@NDLEsports',
    casters: ['SRBTrollersYT'],
    events: [],
  };
}

/**
 * Generates the complete 8-team, 14-match double-elimination tournament tree:
 * Upper Quarterfinals -> Upper Semifinals -> Upper Final -> Grand Final
 * Lower Round 1 -> Lower Round 2 -> Lower Round 3 -> Lower Final
 */
export function createNdlDoubleElimRounds(teams?: Team[]): BracketRound[] {
  const t = teams && teams.length >= 8 ? teams : createNdlPlaceholderTeams();
  const isTwentyTeamMaster = t.length >= 20;

  return [
    // ==================== UPPER BRACKET + GRAND FINAL ====================
    {
      id: 'round_ub_qf',
      name: 'Upper Quarterfinals',
      stageNumber: 1,
      bracketType: 'upper',
      matches: [
        makeMatch({
          id: 'ndl_ub_qf1',
          matchCode: 'UB-QF1',
          roundId: 'round_ub_qf',
          bracketType: 'upper',
          team1Id: t[0]?.id,
          team2Id: isTwentyTeamMaster ? undefined : t[1]?.id,
          bestOf: 3,
          scheduledTime: 'January · UB QF1',
          nextMatchId: 'ndl_ub_sf1',
          nextMatchSlot: 1,
          loserMatchId: 'ndl_lb_r1_1',
          loserMatchSlot: 1,
        }),
        makeMatch({
          id: 'ndl_ub_qf2',
          matchCode: 'UB-QF2',
          roundId: 'round_ub_qf',
          bracketType: 'upper',
          team1Id: isTwentyTeamMaster ? t[3]?.id : t[2]?.id,
          team2Id: isTwentyTeamMaster ? undefined : t[3]?.id,
          bestOf: 3,
          scheduledTime: 'January · UB QF2',
          nextMatchId: 'ndl_ub_sf1',
          nextMatchSlot: 2,
          loserMatchId: 'ndl_lb_r1_1',
          loserMatchSlot: 2,
        }),
        makeMatch({
          id: 'ndl_ub_qf3',
          matchCode: 'UB-QF3',
          roundId: 'round_ub_qf',
          bracketType: 'upper',
          team1Id: isTwentyTeamMaster ? t[1]?.id : t[4]?.id,
          team2Id: isTwentyTeamMaster ? undefined : t[5]?.id,
          bestOf: 3,
          scheduledTime: 'January · UB QF3',
          nextMatchId: 'ndl_ub_sf2',
          nextMatchSlot: 1,
          loserMatchId: 'ndl_lb_r1_2',
          loserMatchSlot: 1,
        }),
        makeMatch({
          id: 'ndl_ub_qf4',
          matchCode: 'UB-QF4',
          roundId: 'round_ub_qf',
          bracketType: 'upper',
          team1Id: isTwentyTeamMaster ? t[2]?.id : t[6]?.id,
          team2Id: isTwentyTeamMaster ? undefined : t[7]?.id,
          bestOf: 3,
          scheduledTime: 'January · UB QF4',
          nextMatchId: 'ndl_ub_sf2',
          nextMatchSlot: 2,
          loserMatchId: 'ndl_lb_r1_2',
          loserMatchSlot: 2,
        }),
      ],
    },
    {
      id: 'round_ub_sf',
      name: 'Upper Semifinals',
      stageNumber: 2,
      bracketType: 'upper',
      matches: [
        makeMatch({
          id: 'ndl_ub_sf1',
          matchCode: 'UB-SF1',
          roundId: 'round_ub_sf',
          bracketType: 'upper',
          bestOf: 3,
          scheduledTime: '4:00 pm IST, Day 4',
          nextMatchId: 'ndl_ub_f',
          nextMatchSlot: 1,
          // Cross-drop into Lower Round 2 Match 2 to avoid immediate rematches
          loserMatchId: 'ndl_lb_r2_2',
          loserMatchSlot: 1,
        }),
        makeMatch({
          id: 'ndl_ub_sf2',
          matchCode: 'UB-SF2',
          roundId: 'round_ub_sf',
          bracketType: 'upper',
          bestOf: 3,
          scheduledTime: '7:15 pm IST, Day 4',
          nextMatchId: 'ndl_ub_f',
          nextMatchSlot: 2,
          loserMatchId: 'ndl_lb_r2_1',
          loserMatchSlot: 1,
        }),
      ],
    },
    {
      id: 'round_ub_f',
      name: 'Upper Final',
      stageNumber: 3,
      bracketType: 'upper',
      matches: [
        makeMatch({
          id: 'ndl_ub_f',
          matchCode: 'UB-F',
          roundId: 'round_ub_f',
          bracketType: 'upper',
          bestOf: 3,
          scheduledTime: '3:00 pm IST, Day 6',
          nextMatchId: 'ndl_gf',
          nextMatchSlot: 1,
          loserMatchId: 'ndl_lb_f',
          loserMatchSlot: 1,
        }),
      ],
    },
    {
      id: 'round_gf',
      name: 'Grand Final',
      stageNumber: 4,
      bracketType: 'grand',
      matches: [
        makeMatch({
          id: 'ndl_gf',
          matchCode: 'GF',
          roundId: 'round_gf',
          bracketType: 'grand',
          bestOf: 5,
          scheduledTime: '4:20 pm IST, Day 8',
        }),
      ],
    },

    // ==================== LOWER BRACKET ====================
    {
      id: 'round_lb_r1',
      name: 'Lower Round 1',
      stageNumber: 1,
      bracketType: 'lower',
      matches: [
        makeMatch({
          id: 'ndl_lb_r1_1',
          matchCode: 'LB-R1-1',
          roundId: 'round_lb_r1',
          bracketType: 'lower',
          bestOf: 3,
          scheduledTime: '4:00 pm IST, Day 3',
          nextMatchId: 'ndl_lb_r2_1',
          nextMatchSlot: 2,
        }),
        makeMatch({
          id: 'ndl_lb_r1_2',
          matchCode: 'LB-R1-2',
          roundId: 'round_lb_r1',
          bracketType: 'lower',
          bestOf: 3,
          scheduledTime: '7:00 pm IST, Day 3',
          nextMatchId: 'ndl_lb_r2_2',
          nextMatchSlot: 2,
        }),
      ],
    },
    {
      id: 'round_lb_r2',
      name: 'Lower Round 2',
      stageNumber: 2,
      bracketType: 'lower',
      matches: [
        makeMatch({
          id: 'ndl_lb_r2_1',
          matchCode: 'LB-R2-1',
          roundId: 'round_lb_r2',
          bracketType: 'lower',
          bestOf: 3,
          scheduledTime: '4:00 pm IST, Day 5',
          nextMatchId: 'ndl_lb_r3',
          nextMatchSlot: 1,
        }),
        makeMatch({
          id: 'ndl_lb_r2_2',
          matchCode: 'LB-R2-2',
          roundId: 'round_lb_r2',
          bracketType: 'lower',
          bestOf: 3,
          scheduledTime: '6:05 pm IST, Day 5',
          nextMatchId: 'ndl_lb_r3',
          nextMatchSlot: 2,
        }),
      ],
    },
    {
      id: 'round_lb_r3',
      name: 'Lower Round 3',
      stageNumber: 3,
      bracketType: 'lower',
      matches: [
        makeMatch({
          id: 'ndl_lb_r3',
          matchCode: 'LB-R3',
          roundId: 'round_lb_r3',
          bracketType: 'lower',
          bestOf: 3,
          scheduledTime: '6:35 pm IST, Day 6',
          nextMatchId: 'ndl_lb_f',
          nextMatchSlot: 2,
        }),
      ],
    },
    {
      id: 'round_lb_f',
      name: 'Lower Final',
      stageNumber: 4,
      bracketType: 'lower',
      matches: [
        makeMatch({
          id: 'ndl_lb_f',
          matchCode: 'LB-F',
          roundId: 'round_lb_f',
          bracketType: 'lower',
          bestOf: 5,
          scheduledTime: '3:00 pm IST, Day 7',
          nextMatchId: 'ndl_gf',
          nextMatchSlot: 2,
        }),
      ],
    },
  ];
}

/**
 * Generates the full 20-team VCT Masters format schedule:
 * Stage 1: Play-In (4 Bo3 matches, #13-#20)
 * Stage 2: Swiss Stage (R1 0-0, R2 1-0 & 0-1, R3 1-1 Deciders)
 * Stage 3: 8-Team Double Elimination Playoffs (Seeds #1-#4 Bye + 4 Swiss Qualifiers)
 */
export function createNdlVctMastersRounds(teams?: Team[]): BracketRound[] {
  const t = teams && teams.length >= 20 ? teams : createNdlPlaceholderTeams();
  const playoffRounds = createNdlDoubleElimRounds(t);

  const playInRound: BracketRound = {
    id: 'round_playin',
    name: 'Stage 1 · Play-In',
    stageNumber: 0,
    bracketType: 'group',
    matches: [
      makeMatch({
        id: 'ndl_pi_1',
        matchCode: 'PI-M1',
        roundId: 'round_playin',
        bracketType: 'group',
        team1Id: t[12]?.id, // #13 X-GODS
        team2Id: t[16]?.id, // #17 VVA
        bestOf: 3,
        scheduledTime: 'Dec 5 · Play-In 1',
        nextMatchId: 'ndl_sw_r1_3',
        nextMatchSlot: 2,
      }),
      makeMatch({
        id: 'ndl_pi_2',
        matchCode: 'PI-M2',
        roundId: 'round_playin',
        bracketType: 'group',
        team1Id: t[13]?.id, // #14 RUTHLESS BLOODHOUND
        team2Id: t[17]?.id, // #18 LANG LANG
        bestOf: 3,
        scheduledTime: 'Dec 5 · Play-In 2',
        nextMatchId: 'ndl_sw_r1_4',
        nextMatchSlot: 2,
      }),
      makeMatch({
        id: 'ndl_pi_3',
        matchCode: 'PI-M3',
        roundId: 'round_playin',
        bracketType: 'group',
        team1Id: t[14]?.id, // #15 VEYRON
        team2Id: t[18]?.id, // #19 SIR SQUAD
        bestOf: 3,
        scheduledTime: 'Dec 6 · Play-In 3',
        nextMatchId: 'ndl_sw_r1_5',
        nextMatchSlot: 2,
      }),
      makeMatch({
        id: 'ndl_pi_4',
        matchCode: 'PI-M4',
        roundId: 'round_playin',
        bracketType: 'group',
        team1Id: t[15]?.id, // #16 MEXICANS
        team2Id: t[19]?.id, // #20 VAZHA
        bestOf: 3,
        scheduledTime: 'Dec 6 · Play-In 4',
        nextMatchId: 'ndl_sw_r1_6',
        nextMatchSlot: 2,
      }),
    ],
  };

  const swissR1: BracketRound = {
    id: 'round_swiss_r1',
    name: 'Swiss Stage · Round 1 (0-0)',
    stageNumber: 0,
    bracketType: 'swiss',
    matches: [
      makeMatch({
        id: 'ndl_sw_r1_1',
        matchCode: 'SW-R1-1',
        roundId: 'round_swiss_r1',
        bracketType: 'swiss',
        team1Id: t[4]?.id,  // #5 ZENDIUS
        team2Id: t[10]?.id, // #11 Vortex
        bestOf: 3,
        scheduledTime: 'Dec 12 · Swiss R1',
      }),
      makeMatch({
        id: 'ndl_sw_r1_2',
        matchCode: 'SW-R1-2',
        roundId: 'round_swiss_r1',
        bracketType: 'swiss',
        team1Id: t[5]?.id,  // #6 SNS Legacy
        team2Id: t[11]?.id, // #12 High Table Gaming
        bestOf: 3,
        scheduledTime: 'Dec 12 · Swiss R1',
      }),
      makeMatch({
        id: 'ndl_sw_r1_3',
        matchCode: 'SW-R1-3',
        roundId: 'round_swiss_r1',
        bracketType: 'swiss',
        team1Id: t[6]?.id,  // #7 NAADAN LEGACY vs PI-M1 Winner
        bestOf: 3,
        scheduledTime: 'Dec 13 · Swiss R1',
      }),
      makeMatch({
        id: 'ndl_sw_r1_4',
        matchCode: 'SW-R1-4',
        roundId: 'round_swiss_r1',
        bracketType: 'swiss',
        team1Id: t[7]?.id,  // #8 Zodiac 30 vs PI-M2 Winner
        bestOf: 3,
        scheduledTime: 'Dec 13 · Swiss R1',
      }),
      makeMatch({
        id: 'ndl_sw_r1_5',
        matchCode: 'SW-R1-5',
        roundId: 'round_swiss_r1',
        bracketType: 'swiss',
        team1Id: t[8]?.id,  // #9 MGX ENIGMA vs PI-M3 Winner
        bestOf: 3,
        scheduledTime: 'Dec 14 · Swiss R1',
      }),
      makeMatch({
        id: 'ndl_sw_r1_6',
        matchCode: 'SW-R1-6',
        roundId: 'round_swiss_r1',
        bracketType: 'swiss',
        team1Id: t[9]?.id,  // #10 REDLINE CARTELZ vs PI-M4 Winner
        bestOf: 3,
        scheduledTime: 'Dec 14 · Swiss R1',
      }),
    ],
  };

  const swissR2High: BracketRound = {
    id: 'round_swiss_r2_high',
    name: 'Swiss Stage · Round 2 High (1-0)',
    stageNumber: 0,
    bracketType: 'swiss',
    matches: [1, 2, 3].map((n) =>
      makeMatch({
        id: `ndl_sw_r2h_${n}`,
        matchCode: `SW-R2H-${n}`,
        roundId: 'round_swiss_r2_high',
        bracketType: 'swiss',
        bestOf: 3,
        scheduledTime: 'Dec 19–21 · Swiss 1-0',
      })
    ),
  };

  const swissR2Low: BracketRound = {
    id: 'round_swiss_r2_low',
    name: 'Swiss Stage · Round 2 Low (0-1)',
    stageNumber: 0,
    bracketType: 'swiss',
    matches: [1, 2, 3].map((n) =>
      makeMatch({
        id: `ndl_sw_r2l_${n}`,
        matchCode: `SW-R2L-${n}`,
        roundId: 'round_swiss_r2_low',
        bracketType: 'swiss',
        bestOf: 3,
        scheduledTime: 'Dec 19–21 · Swiss 0-1',
      })
    ),
  };

  const swissR3: BracketRound = {
    id: 'round_swiss_r3',
    name: 'Swiss Stage · Round 3 Deciders (1-1)',
    stageNumber: 0,
    bracketType: 'swiss',
    matches: [1, 2, 3].map((n) =>
      makeMatch({
        id: `ndl_sw_r3_${n}`,
        matchCode: `SW-R3-${n}`,
        roundId: 'round_swiss_r3',
        bracketType: 'swiss',
        bestOf: 3,
        scheduledTime: 'Dec 26–27 · Swiss 1-1',
      })
    ),
  };

  return [playInRound, swissR1, swissR2High, swissR2Low, swissR3, ...playoffRounds];
}
