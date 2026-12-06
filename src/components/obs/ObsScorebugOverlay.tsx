import React, { useEffect, useId, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Tournament, Match, Team, HudAccentPreset } from '../../types/tournament';
import { Radio, Bomb, Pause } from 'lucide-react';
import { resolveSidesForScore, getValorantPhaseStatus, getWinReasonMeta } from '../../utils/valorantEngine';

interface ObsScorebugProps {
  tournament: Tournament;
  isPreview?: boolean;
}

interface AccentTheme {
  primary: string;
  secondary: string;
  textGlow: string;
  edgeGlow: string;
  label: string;
}

const ACCENT_THEMES: Record<HudAccentPreset, AccentTheme> = {
  crimson_violet: {
    primary: '#ff2b3a',
    secondary: '#9333ea',
    textGlow: '0 0 14px rgba(255, 43, 58, 0.72), 0 0 2px rgba(255, 255, 255, 0.25)',
    edgeGlow: 'rgba(255, 43, 58, 0.75)',
    label: 'Crimson / Violet',
  },
  vct_red: {
    primary: '#ff4655',
    secondary: '#ff7a45',
    textGlow: '0 0 14px rgba(255, 70, 85, 0.72), 0 0 2px rgba(255, 255, 255, 0.25)',
    edgeGlow: 'rgba(255, 70, 85, 0.75)',
    label: 'VCT Red',
  },
  cyber_cyan: {
    primary: '#00f0ff',
    secondary: '#3b82f6',
    textGlow: '0 0 14px rgba(0, 240, 255, 0.72), 0 0 2px rgba(255, 255, 255, 0.25)',
    edgeGlow: 'rgba(0, 240, 255, 0.7)',
    label: 'Cyber Cyan',
  },
  championship_gold: {
    primary: '#ffbe1a',
    secondary: '#f97316',
    textGlow: '0 0 14px rgba(255, 190, 26, 0.72), 0 0 2px rgba(255, 255, 255, 0.25)',
    edgeGlow: 'rgba(255, 190, 26, 0.7)',
    label: 'Championship Gold',
  },
};

interface TeamCrestProps {
  team?: Team;
  fallbackTag: string;
  accentColor: string;
}

const TeamCrest: React.FC<TeamCrestProps> = ({ team, fallbackTag, accentColor }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const logoUrl = team?.logo?.trim();
  const showImage = Boolean(logoUrl && failedUrl !== logoUrl);
  const borderColor = team?.color || accentColor;

  return (
    <div
      className="relative flex items-center justify-center shrink-0 overflow-hidden rounded-[0.22cqw] bg-[#0b0e16]/95"
      style={{
        width: '2.55cqw',
        height: '2.55cqw',
        border: `1.5px solid ${borderColor}`,
        boxShadow: `0 0 10px ${borderColor}55, inset 0 0 8px rgba(0,0,0,0.8)`,
      }}
    >
      {showImage ? (
        <img
          src={logoUrl}
          alt={team?.name || fallbackTag}
          onError={() => setFailedUrl(logoUrl || null)}
          className="h-full w-full object-contain p-[0.15cqw]"
        />
      ) : (
        <span
          className="font-orbitron font-black uppercase leading-none tracking-tight select-none"
          style={{
            fontSize: '0.78cqw',
            color: borderColor,
            textShadow: `0 0 8px ${borderColor}88`,
          }}
        >
          {team?.tag || fallbackTag}
        </span>
      )}
    </div>
  );
};

interface TopCornerWingProps {
  side: 'left' | 'right';
  team?: Team;
  fallbackName: string;
  seriesScore: number;
  mapsToWin: number;
  valorantSide: 'attack' | 'defense';
  accent: AccentTheme;
  showMeta: boolean;
  uid: string;
}

/**
 * Angled top-corner team wing designed to sit cleanly over Valorant's native
 * observer HUD without covering the minimap, killfeed, or center agent bar.
 */
const TopCornerWing: React.FC<TopCornerWingProps> = ({
  side,
  team,
  fallbackName,
  seriesScore,
  mapsToWin,
  valorantSide,
  accent,
  showMeta,
  uid,
}) => {
  const isLeft = side === 'left';
  const gradId = `${uid}-wing-grad-${side}`;
  const glowId = `${uid}-wing-glow-${side}`;

  const wingPath = isLeft
    ? 'M 0,0 L 470,0 L 408,54 L 145,54 L 116,70 L 0,70 Z'
    : 'M 470,0 L 0,0 L 62,54 L 325,54 L 354,70 L 470,70 Z';

  const strokePath = isLeft
    ? 'M 0,70 L 116,70 L 145,54 L 408,54 L 470,0'
    : 'M 470,70 L 354,70 L 325,54 L 62,54 L 0,0';

  const sideColor = valorantSide === 'attack' ? '#ff4655' : '#00f0ff';

  return (
    <div
      className={`absolute top-0 ${isLeft ? 'left-0' : 'right-0'} pointer-events-none`}
      style={{ width: '19.5%', height: '6.85%' }}
    >
      <svg
        viewBox="0 0 470 72"
        preserveAspectRatio="none"
        className="w-full h-full block overflow-visible"
      >
        <defs>
          <linearGradient
            id={gradId}
            x1={isLeft ? '0%' : '100%'}
            y1="0%"
            x2={isLeft ? '100%' : '0%'}
            y2="100%"
          >
            <stop offset="0%" stopColor={accent.secondary} />
            <stop offset="42%" stopColor={accent.primary} />
            <stop offset="100%" stopColor={accent.primary} />
          </linearGradient>
          <filter id={glowId} x="-15%" y="-25%" width="130%" height="170%">
            <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor={accent.primary} floodOpacity="0.65" />
          </filter>
        </defs>

        <path d={wingPath} fill="rgba(6, 7, 11, 0.99)" />
        <path
          d={strokePath}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="2.8"
          strokeLinejoin="round"
          filter={`url(#${glowId})`}
        />
      </svg>

      {/* Team Logo + Name + Side Meta Inside Wing */}
      <div
        className={`absolute inset-x-0 top-0 flex items-center ${
          isLeft
            ? 'justify-start pl-[3.2%] pr-[15%]'
            : 'justify-start pr-[3.2%] pl-[15%] flex-row-reverse'
        }`}
        style={{ height: '78%', gap: '0.7cqw' }}
      >
        <TeamCrest
          team={team}
          fallbackTag={isLeft ? 'T1' : 'T2'}
          accentColor={accent.primary}
        />

        <div
          className={`min-w-0 flex-1 flex flex-col justify-center ${
            isLeft ? 'items-start' : 'items-end'
          }`}
          style={{ gap: '0.25cqw' }}
        >
          <span
            className={`font-orbitron font-extrabold uppercase min-w-0 flex-1 whitespace-normal break-words block leading-[1.05] tracking-[0.02em] ${
              isLeft ? 'text-left' : 'text-right'
            }`}
            style={{
              fontSize: '0.72cqw',
              color: accent.primary,
              textShadow: accent.textGlow,
            }}
          >
            {team?.name || fallbackName}
          </span>

          {showMeta && (
            <div className="flex items-center shrink-0" style={{ gap: '0.32cqw' }}>
              {Array.from({ length: mapsToWin }).map((_, idx) => (
                <span
                  key={`${side}-pip-${idx}`}
                  className="block rounded-full"
                  style={{
                    width: '0.58cqw',
                    height: '0.58cqw',
                    backgroundColor:
                      idx < seriesScore ? accent.primary : 'rgba(255, 255, 255, 0.22)',
                    border:
                      idx < seriesScore
                        ? `1px solid ${accent.primary}`
                        : '1px solid rgba(255, 255, 255, 0.35)',
                    boxShadow: idx < seriesScore ? `0 0 8px ${accent.primary}` : 'none',
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const ObsScorebugOverlay: React.FC<ObsScorebugProps> = ({
  tournament,
  isPreview = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const allMatches: Match[] = tournament.rounds.flatMap((r) => r.matches);
  const activeMatch = allMatches.find((m) => m.id === tournament.activeMatchId) || allMatches[0];

  const team1: Team | undefined = tournament.teams.find((t) => t.id === activeMatch?.team1Id);
  const team2: Team | undefined = tournament.teams.find((t) => t.id === activeMatch?.team2Id);

  const currentMap = activeMatch?.maps[activeMatch.currentMapIndex] || {
    mapName: 'Ascent',
    score1: activeMatch?.score1 || 0,
    score2: activeMatch?.score2 || 0,
    status: 'live' as const,
  };

  const sideState = resolveSidesForScore(currentMap.startingSideTeam1, currentMap.score1, currentMap.score2);
  const phase = activeMatch
    ? getValorantPhaseStatus(activeMatch, currentMap)
    : { label: 'LIVE', isAlert: false, accent: 'cyan' as const };

  const mapsToWin = Math.ceil((activeMatch?.bestOf || 3) / 2);
  const recentRounds = (currentMap.roundHistory || []).slice(-6);

  const urlLayoutParam =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('layout') : null;
  const layout =
    urlLayoutParam === 'gameplay_frame' || urlLayoutParam === 'vct_wing' || urlLayoutParam === 'vct_lower_third'
      ? urlLayoutParam
      : tournament.broadcast.scorebugLayout || 'gameplay_frame';
  const accent = ACCENT_THEMES[tournament.broadcast.hudAccentPreset || 'crimson_violet'];
  const showMeta = tournament.broadcast.hudShowMatchMeta ?? true;
  const bannerText = (tournament.broadcast.hudBannerText || tournament.name || 'VALORANT TOURNAMENT').trim();

  const [activeFx, setActiveFx] = useState<'ace' | 'clutch' | 'victory' | null>(null);
  const [victoryTeam, setVictoryTeam] = useState<Team | null>(null);
  const lastSeenEventIdRef = useRef<string | null>(null);
  const lastCompletedMapsCountRef = useRef<number | null>(null);

  useEffect(() => {
    const completedMaps = (activeMatch?.maps || []).filter((m) => Boolean(m.winnerTeamId));
    const completedCount = completedMaps.length;
    if (lastCompletedMapsCountRef.current === null) {
      lastCompletedMapsCountRef.current = completedCount;
      return;
    }
    if (completedCount > lastCompletedMapsCountRef.current) {
      lastCompletedMapsCountRef.current = completedCount;
      const lastWonMap = completedMaps[completedMaps.length - 1];
      const winner =
        tournament.teams.find((t) => t.id === lastWonMap?.winnerTeamId) ||
        tournament.teams.find((t) => t.id === activeMatch?.winnerId) ||
        null;
      setVictoryTeam(winner);
      setActiveFx('victory');
    } else {
      lastCompletedMapsCountRef.current = completedCount;
    }
  }, [activeMatch?.id, activeMatch?.maps, activeMatch?.winnerId, tournament.teams]);

  useEffect(() => {
    const events = activeMatch?.events || [];
    const latest = events[0];
    if (!latest) return;

    if (lastSeenEventIdRef.current === null) {
      lastSeenEventIdRef.current = latest.id;
      return;
    }

    if (latest.id !== lastSeenEventIdRef.current) {
      lastSeenEventIdRef.current = latest.id;
      if (latest.type === 'ace') {
        setActiveFx('ace');
      } else if (latest.type === 'clutch') {
        setActiveFx('clutch');
      } else if (latest.text === 'CHAMPIONSHIP VICTORY CEREMONY') {
        setActiveFx('victory');
      }
    }
  }, [activeMatch?.events]);

  useEffect(() => {
    if (!activeFx) return;
    const t = setTimeout(() => setActiveFx(null), activeFx === 'ace' ? 5000 : 6000);
    return () => clearTimeout(t);
  }, [activeFx]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // ==================== LAYOUT 2: VCT CENTER WING (TOP HUD) ====================
  if (layout === 'vct_wing') {
    const t1Color = team1?.color || '#14b8a6';
    const t2Color = team2?.color || '#ff4655';
    const isSpikeOrAlert = phase.isAlert || activeMatch?.clockMode === 'spike';

    return (
      <div
        className={`relative w-full ${
          isPreview ? 'h-full min-h-[260px]' : 'h-screen w-screen'
        } overflow-hidden select-none pointer-events-none bg-transparent`}
        style={{ containerType: 'inline-size' }}
      >
        {/* Top-Right NDL Logo */}
        <img
          src="/ndl-logo.gif"
          alt="NDL"
          className="fixed top-[1.2cqw] right-[1.5cqw] z-30 pointer-events-none object-contain mix-blend-screen drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
          style={{ width: '4.2cqw', height: '4.2cqw', filter: 'contrast(1.18) brightness(1.05)' }}
        />

        {/* Top-Center VCT Wing HUD (positioned directly below in-game score/timer) */}
        <div className="absolute top-[4.5cqw] left-1/2 -translate-x-1/2 flex flex-col items-center">
          {/* Team Logo & Tag Blocks + Series Diamonds */}
          <div className="flex items-start justify-center gap-[3.6cqw]">
            {/* Team 1 Block */}
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-[0.35cqw] mb-[0.2cqw] pr-[0.3cqw]">
                {Array.from({ length: mapsToWin }).map((_, idx) => (
                  <span
                    key={`vct-t1-${idx}`}
                    className="block rotate-45 border"
                    style={{
                      width: '0.48cqw',
                      height: '0.48cqw',
                      backgroundColor: idx < (activeMatch?.score1 || 0) ? '#ffffff' : 'transparent',
                      borderColor: 'rgba(255,255,255,0.75)',
                    }}
                  />
                ))}
              </div>
              <div className="flex items-stretch shadow-xl">
                <div
                  className="flex items-center justify-center bg-[#090c14]/95 border border-white/15 p-[0.25cqw]"
                  style={{ width: '2.6cqw', height: '2.4cqw' }}
                >
                  {team1?.logo ? (
                    <img src={team1.logo} alt={team1.tag} className="h-full w-full object-contain" />
                  ) : (
                    <span className="font-teko font-bold text-white" style={{ fontSize: '1.1cqw' }}>
                      {team1?.tag || 'T1'}
                    </span>
                  )}
                </div>
                <div
                  className="flex items-center justify-center px-[1.2cqw] font-teko font-bold uppercase text-white tracking-wider"
                  style={{
                    height: '2.4cqw',
                    minWidth: '5.5cqw',
                    fontSize: '1.55cqw',
                    backgroundColor: t1Color,
                    clipPath: 'polygon(0 0, 100% 0, 88% 100%, 0 100%)',
                  }}
                >
                  {team1?.tag || 'T1'}
                </div>
              </div>
            </div>

            {/* Team 2 Block */}
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-[0.35cqw] mb-[0.2cqw] pl-[0.3cqw]">
                {Array.from({ length: mapsToWin }).map((_, idx) => (
                  <span
                    key={`vct-t2-${idx}`}
                    className="block rotate-45 border"
                    style={{
                      width: '0.48cqw',
                      height: '0.48cqw',
                      backgroundColor: idx < (activeMatch?.score2 || 0) ? '#ffffff' : 'transparent',
                      borderColor: 'rgba(255,255,255,0.75)',
                    }}
                  />
                ))}
              </div>
              <div className="flex items-stretch shadow-xl">
                <div
                  className="flex items-center justify-center px-[1.2cqw] font-teko font-bold uppercase text-white tracking-wider"
                  style={{
                    height: '2.4cqw',
                    minWidth: '5.5cqw',
                    fontSize: '1.55cqw',
                    backgroundColor: t2Color,
                    clipPath: 'polygon(0 0, 100% 0, 100% 100%, 12% 100%)',
                  }}
                >
                  {team2?.tag || 'T2'}
                </div>
                <div
                  className="flex items-center justify-center bg-[#090c14]/95 border border-white/15 p-[0.25cqw]"
                  style={{ width: '2.6cqw', height: '2.4cqw' }}
                >
                  {team2?.logo ? (
                    <img src={team2.logo} alt={team2.tag} className="h-full w-full object-contain" />
                  ) : (
                    <span className="font-teko font-bold text-white" style={{ fontSize: '1.1cqw' }}>
                      {team2?.tag || 'T2'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Status Strip (SPIKE PLANTED / PHASE / MAP) */}
          <div
            className="mt-[0.35cqw] px-[2.4cqw] py-[0.2cqw] font-mono font-black uppercase tracking-[0.22em] text-white backdrop-blur-md border"
            style={{
              fontSize: '0.72cqw',
              backgroundColor: isSpikeOrAlert ? 'rgba(255, 70, 85, 0.72)' : 'rgba(9, 12, 20, 0.82)',
              borderColor: isSpikeOrAlert ? 'rgba(255, 70, 85, 0.9)' : 'rgba(255, 255, 255, 0.2)',
            }}
          >
            {activeMatch?.clockMode === 'spike'
              ? 'SPIKE PLANTED'
              : phase.label || `${currentMap.mapName} • BO${activeMatch?.bestOf || 3}`}
          </div>
        </div>

        {(activeMatch?.clockMode === 'tech_pause' || activeMatch?.status === 'paused' || activeMatch?.clockMode === 'timeout' || (activeMatch?.clockMode as string) === 'break' || tournament.broadcast.activeOverlay === 'brb') && (
          <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
            <div
              className="px-[3.5cqw] py-[1.8cqw] rounded-[0.8cqw] border-2 bg-[#070910]/92 backdrop-blur-xl text-center shadow-[0_20px_70px_rgba(0,0,0,0.85)]"
              style={{
                borderColor:
                  (activeMatch?.clockMode as string) === 'break' || tournament.broadcast.activeOverlay === 'brb' || activeMatch?.clockMode === 'timeout'
                    ? '#00f0ff'
                    : '#f59e0b',
                boxShadow:
                  (activeMatch?.clockMode as string) === 'break' || tournament.broadcast.activeOverlay === 'brb' || activeMatch?.clockMode === 'timeout'
                    ? '0 0 45px rgba(0,240,255,0.35)'
                    : '0 0 45px rgba(245,158,11,0.35)',
              }}
            >
              <div
                className="font-mono font-black uppercase tracking-[0.28em]"
                style={{
                  fontSize: '0.9cqw',
                  color:
                    (activeMatch?.clockMode as string) === 'break' || tournament.broadcast.activeOverlay === 'brb' || activeMatch?.clockMode === 'timeout'
                      ? '#00f0ff'
                      : '#f59e0b',
                }}
              >
                {(activeMatch?.clockMode as string) === 'break' || tournament.broadcast.activeOverlay === 'brb'
                  ? 'MATCH BREAK'
                  : activeMatch?.clockMode === 'timeout'
                    ? 'TACTICAL TIMEOUT'
                    : 'TECHNICAL PAUSE'}
              </div>
              <div
                className="font-teko font-bold text-white leading-none tabular-nums my-[0.3cqw]"
                style={{ fontSize: '5.5cqw' }}
              >
                {formatTime(
                  tournament.broadcast.activeOverlay === 'brb' && (activeMatch?.clockMode as string) !== 'break'
                    ? (tournament.broadcast.breakCountdownSeconds || 600)
                    : (activeMatch?.clock?.seconds ?? 0)
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== LAYOUT 1: GAMEPLAY FRAME HUD (TOP WINGS + BOTTOM BANNER) ====================
  if (layout === 'gameplay_frame') {
    const bottomGradId = `${uid}-bottom-grad`;
    const bottomUnderglowId = `${uid}-bottom-under`;
    const bottomGlowFilterId = `${uid}-bottom-filter`;

    return (
      <div
        className={`relative w-full select-none overflow-hidden ${
          isPreview ? 'h-full' : 'h-screen w-screen'
        }`}
        style={{ containerType: 'inline-size' }}
      >
        {/* Top-Left Team Wing */}
        <TopCornerWing
          side="left"
          team={team1}
          fallbackName="TEAM 1"
          seriesScore={activeMatch?.score1 || 0}
          mapsToWin={mapsToWin}
          valorantSide={sideState.team1Side}
          accent={accent}
          showMeta={showMeta}
          uid={uid}
        />

        {/* Top-Right Team Wing */}
        <TopCornerWing
          side="right"
          team={team2}
          fallbackName="TEAM 2"
          seriesScore={activeMatch?.score2 || 0}
          mapsToWin={mapsToWin}
          valorantSide={sideState.team2Side}
          accent={accent}
          showMeta={showMeta}
          uid={uid}
        />

        {/* Conditional Spike / Tech Pause Alert above bottom banner */}
        {(activeMatch?.spikePlanted || activeMatch?.status === 'paused') && (
          <div
            className="absolute left-1/2 -translate-x-1/2 flex items-center font-mono font-black uppercase tracking-widest rounded animate-pulse pointer-events-none"
            style={{
              bottom: '6.8%',
              padding: '0.32cqw 1cqw',
              gap: '0.45cqw',
              fontSize: '0.78cqw',
              backgroundColor: activeMatch?.spikePlanted ? '#ff2b3a' : '#f59e0b',
              color: activeMatch?.spikePlanted ? '#ffffff' : '#06070b',
              boxShadow: activeMatch?.spikePlanted
                ? '0 0 18px rgba(255, 43, 58, 0.7)'
                : '0 0 18px rgba(245, 158, 11, 0.65)',
            }}
          >
            {activeMatch?.spikePlanted ? (
              <>
                <Bomb style={{ width: '0.9cqw', height: '0.9cqw' }} />
                <span>SPIKE PLANTED — SITE {activeMatch.spikeSite || 'A'}</span>
              </>
            ) : (
              <>
                <Pause style={{ width: '0.9cqw', height: '0.9cqw' }} />
                <span>{activeMatch.techPauseReason || 'TACTICAL / TECH PAUSE'}</span>
              </>
            )}
          </div>
        )}

        {/* Top-Right NDL Logo (below top-right team wing) */}
        <img
          src="/ndl-logo.gif"
          alt="NDL"
          className="absolute top-[4.8cqw] right-[1.5cqw] z-30 pointer-events-none object-contain mix-blend-screen drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]"
          style={{ width: '4.2cqw', height: '4.2cqw', filter: 'contrast(1.18) brightness(1.05)' }}
        />

        {activeFx && (
          <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
            <div
              className="px-[2.6cqw] py-[0.9cqw] rounded-[0.6cqw] border-2 font-teko font-black uppercase tracking-[0.16em] text-white shadow-2xl text-center transition-all duration-300"
              style={{
                fontSize: '2.2cqw',
                background:
                  activeFx === 'ace'
                    ? 'linear-gradient(135deg, rgba(0,240,255,0.92), rgba(15,23,42,0.96))'
                    : activeFx === 'clutch'
                      ? 'linear-gradient(135deg, rgba(245,158,11,0.94), rgba(15,23,42,0.96))'
                      : 'linear-gradient(135deg, rgba(255,70,85,0.95), rgba(255,190,26,0.92))',
                borderColor:
                  activeFx === 'ace' ? '#00f0ff' : activeFx === 'clutch' ? '#f59e0b' : '#ffbe1a',
                boxShadow:
                  activeFx === 'ace'
                    ? '0 0 30px rgba(0,240,255,0.75)'
                    : activeFx === 'clutch'
                      ? '0 0 30px rgba(245,158,11,0.75)'
                      : '0 0 35px rgba(255,190,26,0.8)',
              }}
            >
              {activeFx === 'ace'
                ? '⚡ ACE PLAY ⚡'
                : activeFx === 'clutch'
                  ? '🔥 CLUTCH PLAY 🔥'
                  : (() => {
                      const w =
                        victoryTeam ||
                        (activeMatch?.winnerId === team1?.id
                          ? team1
                          : activeMatch?.winnerId === team2?.id
                            ? team2
                            : (activeMatch?.score1 || 0) >= (activeMatch?.score2 || 0)
                              ? team1
                              : team2);
                      return (
                        <div className="flex flex-col items-center gap-[0.6cqw] px-[1.5cqw] py-[0.4cqw]">
                          {w?.logo && (
                            <img
                              src={w.logo}
                              alt={w.name}
                              className="object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]"
                              style={{ width: '12cqw', height: '12cqw' }}
                            />
                          )}
                          <div className="font-teko font-black uppercase tracking-[0.12em] text-white leading-none" style={{ fontSize: '3.6cqw' }}>
                            {w?.name || w?.tag || 'WINNER'}
                          </div>
                        </div>
                      );
                    })()}
            </div>
          </div>
        )}

        {/* Bottom-Center 3-Map Strip (directly above tournament banner) */}
        {activeMatch?.maps && activeMatch.maps.length > 0 && (
          <div
            className="absolute left-1/2 -translate-x-1/2 flex items-center gap-[0.6cqw] px-[1.2cqw] py-[0.25cqw] rounded-t-[0.4cqw] bg-[#06070b]/90 border border-b-0 border-white/15 pointer-events-none"
            style={{ bottom: '6.1%' }}
          >
            {activeMatch.maps.map((m, idx) => {
              const isCurrent = idx === (activeMatch.currentMapIndex ?? 0);
              const atkTeam = isCurrent
                ? sideState.team1Side === 'attack'
                  ? team1
                  : team2
                : undefined;
              return (
                <div
                  key={`banner-map-${idx}`}
                  className="flex items-center gap-[0.35cqw] font-mono uppercase tracking-wider leading-none"
                  style={{
                    fontSize: '0.62cqw',
                    color: isCurrent ? '#ffffff' : 'rgba(203, 213, 225, 0.7)',
                    fontWeight: isCurrent ? 900 : 600,
                  }}
                >
                  {idx > 0 && <span className="text-slate-600 mr-[0.25cqw]">•</span>}
                  {atkTeam?.logo && (
                    <img
                      src={atkTeam.logo}
                      alt={atkTeam.tag}
                      className="object-contain rounded-sm"
                      style={{ width: '0.9cqw', height: '0.9cqw' }}
                    />
                  )}
                  <span style={{ color: isCurrent ? accent.primary : undefined }}>{m.mapName}</span>
                  {(m.score1 > 0 || m.score2 > 0 || isCurrent) && (
                    <span className="text-slate-400">
                      ({m.score1}-{m.score2})
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom-Center Trapezoid Tournament Banner */}
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2 pointer-events-none"
          style={{ width: '50%', height: '6.1%' }}
        >
          <svg
            viewBox="0 0 960 66"
            preserveAspectRatio="none"
            className="w-full h-full block overflow-visible"
          >
            <defs>
              <linearGradient id={bottomGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={accent.secondary} />
                <stop offset="18%" stopColor={accent.primary} />
                <stop offset="50%" stopColor={accent.primary} />
                <stop offset="82%" stopColor={accent.primary} />
                <stop offset="100%" stopColor={accent.secondary} />
              </linearGradient>
              <linearGradient id={bottomUnderglowId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={accent.secondary} stopOpacity="0.95" />
                <stop offset="25%" stopColor={accent.primary} stopOpacity="0.7" />
                <stop offset="75%" stopColor={accent.primary} stopOpacity="0.7" />
                <stop offset="100%" stopColor={accent.secondary} stopOpacity="0.95" />
              </linearGradient>
              <filter id={bottomGlowFilterId} x="-10%" y="-35%" width="120%" height="170%">
                <feDropShadow dx="0" dy="-1" stdDeviation="4" floodColor={accent.primary} floodOpacity="0.65" />
              </filter>
            </defs>

            {/* Matte Dark Trapezoid Interior */}
            <path
              d="M 0,66 L 52,14 L 70,7 L 890,7 L 908,14 L 960,66 Z"
              fill="rgba(5, 6, 10, 0.96)"
            />

            {/* Top & Angled Side Neon Border */}
            <path
              d="M 2,66 L 52,14 L 70,7 L 890,7 L 908,14 L 958,66"
              fill="none"
              stroke={`url(#${bottomGradId})`}
              strokeWidth="3"
              strokeLinejoin="round"
              filter={`url(#${bottomGlowFilterId})`}
            />

            {/* Subtle Bottom Edge Neon Accent */}
            <line
              x1="0"
              y1="64.5"
              x2="960"
              y2="64.5"
              stroke={`url(#${bottomUnderglowId})`}
              strokeWidth="2.5"
            />
          </svg>

          {/* Tournament Banner Text */}
          <div
            className="absolute inset-x-0 bottom-0 flex flex-col items-center justify-center text-center"
            style={{ top: '12%', padding: '0 8%' }}
          >
            <span
              className="font-orbitron font-black uppercase truncate max-w-full leading-none tracking-[0.08em]"
              style={{
                fontSize: '1.22cqw',
                color: accent.primary,
                textShadow: accent.textGlow,
              }}
            >
              {bannerText}
            </span>

            {activeFx && (
              <div
                className="fixed left-1/2 -translate-x-1/2 z-50 pointer-events-none animate-bounce"
                style={{ top: '7.5cqw' }}
              >
                <div
                  className="px-[2.4cqw] py-[0.8cqw] rounded-[0.5cqw] border-2 font-teko font-black uppercase tracking-[0.16em] text-white shadow-2xl text-center"
                  style={{
                    fontSize: '2cqw',
                    background:
                      activeFx === 'ace'
                        ? 'linear-gradient(135deg, rgba(0,240,255,0.92), rgba(15,23,42,0.96))'
                        : activeFx === 'clutch'
                          ? 'linear-gradient(135deg, rgba(245,158,11,0.94), rgba(15,23,42,0.96))'
                          : 'linear-gradient(135deg, rgba(255,70,85,0.95), rgba(255,190,26,0.92))',
                    borderColor:
                      activeFx === 'ace' ? '#00f0ff' : activeFx === 'clutch' ? '#f59e0b' : '#ffbe1a',
                    boxShadow:
                      activeFx === 'ace'
                        ? '0 0 30px rgba(0,240,255,0.75)'
                        : activeFx === 'clutch'
                          ? '0 0 30px rgba(245,158,11,0.75)'
                          : '0 0 35px rgba(255,190,26,0.8)',
                  }}
                >
                  <div>
                    {activeFx === 'ace'
                      ? '⚡ ACE PLAY ⚡'
                      : activeFx === 'clutch'
                        ? '🔥 CLUTCH PLAY 🔥'
                        : (() => {
                            const w =
                              victoryTeam ||
                              (activeMatch?.winnerId === team1?.id
                                ? team1
                                : activeMatch?.winnerId === team2?.id
                                  ? team2
                                  : (activeMatch?.score1 || 0) >= (activeMatch?.score2 || 0)
                                    ? team1
                                    : team2);
                            return (
                              <span className="inline-flex items-center gap-[0.8cqw]">
                                {w?.logo && (
                                  <img
                                    src={w.logo}
                                    alt={w.name}
                                    className="object-contain rounded"
                                    style={{ width: '2.2cqw', height: '2.2cqw' }}
                                  />
                                )}
                                <span>
                                  🏆 {w?.name || w?.tag || 'WINNER'} VICTORY ({activeMatch?.score1 ?? 0} - {activeMatch?.score2 ?? 0}) 🏆
                                </span>
                              </span>
                            );
                          })()}
                  </div>
                </div>
              </div>
            )}

            {(activeMatch?.clockMode === 'tech_pause' || activeMatch?.status === 'paused' || activeMatch?.clockMode === 'timeout' || (activeMatch?.clockMode as string) === 'break' || tournament.broadcast.activeOverlay === 'brb') && (
              <div className="fixed inset-0 z-40 flex items-center justify-center pointer-events-none">
                <div
                  className="px-[3.5cqw] py-[1.8cqw] rounded-[0.8cqw] border-2 bg-[#070910]/92 backdrop-blur-xl text-center shadow-[0_20px_70px_rgba(0,0,0,0.85)]"
                  style={{
                    borderColor:
                      (activeMatch?.clockMode as string) === 'break' || tournament.broadcast.activeOverlay === 'brb' || activeMatch?.clockMode === 'timeout'
                        ? '#00f0ff'
                        : '#f59e0b',
                    boxShadow:
                      (activeMatch?.clockMode as string) === 'break' || tournament.broadcast.activeOverlay === 'brb' || activeMatch?.clockMode === 'timeout'
                        ? '0 0 45px rgba(0,240,255,0.35)'
                        : '0 0 45px rgba(245,158,11,0.35)',
                  }}
                >
                  <div
                    className="font-mono font-black uppercase tracking-[0.28em]"
                    style={{
                      fontSize: '0.9cqw',
                      color:
                        (activeMatch?.clockMode as string) === 'break' || tournament.broadcast.activeOverlay === 'brb' || activeMatch?.clockMode === 'timeout'
                          ? '#00f0ff'
                          : '#f59e0b',
                    }}
                  >
                    {(activeMatch?.clockMode as string) === 'break'
                      ? 'MATCH BREAK'
                      : activeMatch?.clockMode === 'timeout'
                        ? 'TACTICAL TIMEOUT'
                        : 'TECHNICAL PAUSE'}
                  </div>
                  <div
                    className="font-teko font-bold text-white leading-none tabular-nums my-[0.3cqw]"
                    style={{ fontSize: '5.5cqw' }}
                  >
                    {formatTime(
                  tournament.broadcast.activeOverlay === 'brb' && (activeMatch?.clockMode as string) !== 'break'
                    ? (tournament.broadcast.breakCountdownSeconds || 600)
                    : (activeMatch?.clock?.seconds ?? 0)
                )}
                  </div>
                  {activeMatch?.clockMode !== 'timeout' && activeMatch?.techPauseReason && (
                    <div
                      className="font-mono uppercase tracking-[0.18em] text-slate-300"
                      style={{ fontSize: '0.8cqw' }}
                    >
                      {activeMatch.techPauseReason}
                    </div>
                  )}
                </div>
              </div>
            )}

            {showMeta && (
              <div
                className="flex items-center justify-center font-mono uppercase text-slate-400 leading-none"
                style={{
                  fontSize: '0.52cqw',
                  marginTop: '0.28cqw',
                  gap: '0.6cqw',
                  letterSpacing: '0.12em',
                }}
              >
                <span>{currentMap.mapName}</span>
                <span style={{ color: accent.primary }}>•</span>
                <span>BO{activeMatch?.bestOf || 3}</span>
                {tournament.broadcast.sponsorName && (
                  <>
                    <span style={{ color: accent.primary }}>•</span>
                    <span className="truncate max-w-[20cqw]">{tournament.broadcast.sponsorName}</span>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== LAYOUT 2: VCT LOWER-THIRD SCOREBUG ====================
  return (
    <div
      className={`w-full flex flex-col items-center justify-center select-none ${
        isPreview ? 'p-2' : 'p-6 min-h-screen justify-end'
      }`}
    >
      {/* Spike Planted Alert Banner above Scorebug */}
      {activeMatch?.spikePlanted && (
        <div className="mb-1.5 px-4 py-1 rounded bg-[#ff4655] text-white font-mono text-xs font-black tracking-widest uppercase flex items-center gap-2 shadow-[0_0_20px_rgba(255,70,85,0.65)] animate-pulse">
          <Bomb className="h-3.5 w-3.5" />
          <span>SPIKE PLANTED — SITE {activeMatch.spikeSite || 'A'}</span>
        </div>
      )}

      {/* Lower Third Main VCT HUD */}
      <div className="w-full max-w-4xl rounded border border-[#1f2636] bg-[#08090d]/95 p-2.5 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          {/* TEAM 1 (LEFT) */}
          <div className="flex items-center gap-2.5 flex-1 justify-start min-w-0">
            {/* Attack / Defense Vertical Side Bar */}
            <div
              className="w-1.5 h-11 rounded-full shrink-0"
              style={{ backgroundColor: sideState.team1Side === 'attack' ? '#ff4655' : '#00f0ff' }}
              title={sideState.team1Side.toUpperCase()}
            />

            <div
              className="flex h-11 w-11 items-center justify-center rounded overflow-hidden border bg-[#06080d] shrink-0"
              style={{ borderColor: team1?.color || '#8b5cf6' }}
            >
              {team1?.logo ? (
                <img src={team1.logo} alt={team1.name} className="h-full w-full object-cover" />
              ) : (
                <span className="heading font-bold text-sm">{team1?.tag || 'T1'}</span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[9px] font-mono font-black px-1 rounded"
                  style={{
                    color: sideState.team1Side === 'attack' ? '#ff4655' : '#00f0ff',
                    backgroundColor: sideState.team1Side === 'attack' ? 'rgba(255,70,85,0.15)' : 'rgba(0,240,255,0.12)',
                  }}
                >
                  {sideState.team1Side === 'attack' ? 'ATK' : 'DEF'}
                </span>
                <span className="heading text-xs font-bold text-slate-300">[{team1?.tag || 'T1'}]</span>
              </div>
              <div className="heading text-sm font-bold text-white tracking-wide truncate max-w-[120px] sm:max-w-[155px]">
                {team1?.name || 'Team 1'}
              </div>
              {/* Timeout + Series Pips */}
              <div className="flex items-center gap-1 mt-0.5">
                {Array.from({ length: mapsToWin }).map((_, idx) => (
                  <span
                    key={`s1-${idx}`}
                    className={`h-1.5 w-3 rounded-sm ${
                      idx < (activeMatch?.score1 || 0) ? 'bg-[#ffbe1a]' : 'bg-slate-800'
                    }`}
                  />
                ))}
                <span className="text-[8px] font-mono text-slate-500 ml-1">
                  TO:{activeMatch?.team1TimeoutsLeft ?? 2}
                </span>
              </div>
            </div>

            {/* Map Round Big Score */}
            <div className="ml-auto heading text-3xl sm:text-4xl font-black text-white px-3 py-1 bg-[#050609] rounded border border-[#1a1f2b] tracking-wider tabular-nums">
              {currentMap.score1}
            </div>
          </div>

          {/* CENTER MATCH INFO & TIMER */}
          <div className="flex flex-col items-center justify-center px-3 sm:px-4 border-x border-[#1c202a] min-w-[155px]">
            <div className="flex items-center gap-1.5">
              <span
                className={`text-[9px] font-mono font-black tracking-widest uppercase px-1.5 py-0.5 rounded ${
                  phase.accent === 'red'
                    ? 'bg-[#ff4655] text-white'
                    : phase.accent === 'amber'
                    ? 'bg-amber-400 text-black'
                    : 'text-[#ff4655]'
                }`}
              >
                {activeMatch?.status === 'paused' ? 'TECH PAUSE' : phase.label}
              </span>
            </div>

            <div
              className={`heading text-2xl sm:text-3xl font-black tracking-widest my-0.5 tabular-nums ${
                activeMatch?.spikePlanted ? 'text-[#ff4655]' : 'text-white'
              }`}
            >
              {formatTime(activeMatch?.clock.seconds || 0)}
            </div>

            <div className="heading text-[11px] text-slate-400 font-bold tracking-wider uppercase truncate">
              {currentMap.mapName} • BO{activeMatch?.bestOf || 3} ({activeMatch?.score1 || 0}-{activeMatch?.score2 || 0})
            </div>
          </div>

          {/* TEAM 2 (RIGHT) */}
          <div className="flex items-center gap-2.5 flex-1 justify-end text-right min-w-0">
            {/* Map Round Big Score */}
            <div className="mr-auto heading text-3xl sm:text-4xl font-black text-white px-3 py-1 bg-[#050609] rounded border border-[#1a1f2b] tracking-wider tabular-nums">
              {currentMap.score2}
            </div>

            <div className="min-w-0">
              <div className="flex items-center justify-end gap-1.5">
                <span className="heading text-xs font-bold text-slate-300">[{team2?.tag || 'T2'}]</span>
                <span
                  className="text-[9px] font-mono font-black px-1 rounded"
                  style={{
                    color: sideState.team2Side === 'attack' ? '#ff4655' : '#00f0ff',
                    backgroundColor: sideState.team2Side === 'attack' ? 'rgba(255,70,85,0.15)' : 'rgba(0,240,255,0.12)',
                  }}
                >
                  {sideState.team2Side === 'attack' ? 'ATK' : 'DEF'}
                </span>
              </div>
              <div className="heading text-sm font-bold text-white tracking-wide truncate max-w-[120px] sm:max-w-[155px]">
                {team2?.name || 'Team 2'}
              </div>
              {/* Timeout + Series Pips */}
              <div className="flex items-center justify-end gap-1 mt-0.5">
                <span className="text-[8px] font-mono text-slate-500 mr-1">
                  TO:{activeMatch?.team2TimeoutsLeft ?? 2}
                </span>
                {Array.from({ length: mapsToWin }).map((_, idx) => (
                  <span
                    key={`s2-${idx}`}
                    className={`h-1.5 w-3 rounded-sm ${
                      idx < (activeMatch?.score2 || 0) ? 'bg-[#ffbe1a]' : 'bg-slate-800'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div
              className="flex h-11 w-11 items-center justify-center rounded overflow-hidden border bg-[#06080d] shrink-0"
              style={{ borderColor: team2?.color || '#ef4444' }}
            >
              {team2?.logo ? (
                <img src={team2.logo} alt={team2.name} className="h-full w-full object-cover" />
              ) : (
                <span className="heading font-bold text-sm">{team2?.tag || 'T2'}</span>
              )}
            </div>

            <div
              className="w-1.5 h-11 rounded-full shrink-0"
              style={{ backgroundColor: sideState.team2Side === 'attack' ? '#ff4655' : '#00f0ff' }}
              title={sideState.team2Side.toUpperCase()}
            />
          </div>
        </div>

        {/* Bottom Crawl / Sponsor Ticker + Recent Round Pips */}
        <div className="mt-2 pt-1.5 border-t border-[#1c202a] flex items-center justify-between text-[11px] font-mono px-1 gap-3 overflow-hidden">
          <div className="flex items-center gap-2 text-[#ff4655] font-bold shrink-0">
            <Radio className="h-3 w-3 text-[#ff4655] animate-pulse" />
            <span className="heading tracking-wider">{tournament.broadcast.sponsorName}</span>
          </div>

          <div className="truncate text-slate-400 font-medium text-[10px] flex-1">
            {tournament.broadcast.tickerText}
          </div>

          {recentRounds.length > 0 && (
            <div className="hidden sm:flex items-center gap-1 shrink-0">
              {recentRounds.map((r, i) => {
                const tag = r.winnerSlot === 1 ? team1?.tag || 'T1' : team2?.tag || 'T2';
                const meta = getWinReasonMeta(r.reason);
                return (
                  <span
                    key={`${r.round}-${i}`}
                    className="px-1 py-0.2 rounded text-[8px] font-bold border border-white/10 bg-black/50"
                    style={{ color: meta.color }}
                  >
                    R{r.round}:{tag}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
