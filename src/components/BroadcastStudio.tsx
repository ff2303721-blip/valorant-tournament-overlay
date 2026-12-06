import React, { useState } from 'react';
import {
  Tv,
  ExternalLink,
  Copy,
  Check,
  Radio,
  Layers,
  Clock,
  Send,
  Globe,
  RefreshCw,
  Play,
  Code2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  Tournament,
  BroadcastSettings,
  ScorebugLayout,
  HudAccentPreset,
  WebsiteSyncConfig,
} from '../types/tournament';
import { sfx } from '../utils/soundEffects';
import {
  DEFAULT_WEBSITE_SYNC_CONFIG,
  SAMPLE_WEBSITE_SCHEDULE_JSON,
  mergeWebsiteScheduleIntoTournament,
  applyScheduledActivation,
} from '../utils/websiteSync';
import { ObsScorebugOverlay } from './obs/ObsScorebugOverlay';
import { ObsMatchupOverlay } from './obs/ObsMatchupOverlay';
import { ObsVetoOverlay } from './obs/ObsVetoOverlay';
import { ObsBreakOverlay } from './obs/ObsBreakOverlay';
import { ObsWinnerOverlay } from './obs/ObsWinnerOverlay';
import { ObsAuctionOverlay } from './obs/ObsAuctionOverlay';
import { ObsBracketOverlay } from './obs/ObsBracketOverlay';

interface BroadcastStudioProps {
  tournament: Tournament;
  onUpdateBroadcast: (settings: Partial<BroadcastSettings>) => void;
  onUpdateTournament: (updated: Tournament) => void;
  onSyncWebsiteNow?: (overrideConfig?: WebsiteSyncConfig) => Promise<{ ok: boolean; message: string }>;
}

export const BroadcastStudio: React.FC<BroadcastStudioProps> = ({
  tournament,
  onUpdateBroadcast,
  onUpdateTournament,
  onSyncWebsiteNow,
}) => {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const [copiedSample, setCopiedSample] = useState(false);
  const [showSampleJson, setShowSampleJson] = useState(false);
  const [isSyncingFeed, setIsSyncingFeed] = useState(false);
  const [tickerInput, setTickerInput] = useState(tournament.broadcast.tickerText);
  const [sponsorInput, setSponsorInput] = useState(tournament.broadcast.sponsorName);
  const [streamTitleInput, setStreamTitleInput] = useState(tournament.broadcast.streamTitle);
  const [previewBg, setPreviewBg] = useState<'transparent' | 'dark' | 'gameplay'>('gameplay');

  const activeOverlay = tournament.broadcast.activeOverlay;
  const scorebugLayout: ScorebugLayout = tournament.broadcast.scorebugLayout || 'gameplay_frame';
  const hudAccentPreset: HudAccentPreset = tournament.broadcast.hudAccentPreset || 'crimson_violet';
  const hudShowMatchMeta = tournament.broadcast.hudShowMatchMeta ?? true;
  const savedSyncFallback: WebsiteSyncConfig | null = (() => {
    try {
      const raw = localStorage.getItem('ndl_website_sync_config');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const websiteSync: WebsiteSyncConfig =
    tournament.websiteSync?.endpointUrl
      ? tournament.websiteSync
      : savedSyncFallback || tournament.websiteSync || DEFAULT_WEBSITE_SYNC_CONFIG;

  const updateWebsiteSync = (patch: Partial<WebsiteSyncConfig>) => {
    const nextSync: WebsiteSyncConfig = {
      ...websiteSync,
      ...patch,
    };
    try {
      localStorage.setItem('ndl_website_sync_config', JSON.stringify(nextSync));
    } catch {
      // ignore storage quota errors
    }
    onUpdateTournament({
      ...tournament,
      websiteSync: nextSync,
      updatedAt: new Date().toISOString(),
    });
  };

  const buildOverlayUrl = (type: string) => {
    const base = `${window.location.origin}${window.location.pathname}?overlay=${type}`;
    if (websiteSync.enabled && websiteSync.endpointUrl.trim()) {
      return `${base}&feed=${encodeURIComponent(websiteSync.endpointUrl.trim())}&poll=${websiteSync.pollIntervalSeconds || 15}`;
    }
    return base;
  };

  const copyOverlayUrl = (type: string) => {
    sfx.playClick();
    navigator.clipboard.writeText(buildOverlayUrl(type));
    setCopiedUrl(type);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const launchPopout = (type: string) => {
    sfx.playClick();
    window.open(buildOverlayUrl(type), `obs_${type}`, 'width=1920,height=1080,menubar=no,toolbar=no,location=no');
  };

  const handleManualSync = async () => {
    if (!onSyncWebsiteNow) return;
    sfx.playClick();
    setIsSyncingFeed(true);
    const result = await onSyncWebsiteNow(websiteSync);
    setIsSyncingFeed(false);
    if (result.ok) sfx.playScoreUp();
    else sfx.playBuzzer();
  };

  const handleLoadSampleWebsiteMatch = () => {
    sfx.playScoreUp();
    const demoPayload = JSON.parse(SAMPLE_WEBSITE_SCHEDULE_JSON);
    if (demoPayload.matches?.[0]) {
      demoPayload.matches[0].scheduledAt = new Date().toISOString();
    }
    const merged = mergeWebsiteScheduleIntoTournament(tournament, demoPayload);
    const { tournament: afterActivation } = applyScheduledActivation({
      ...merged.tournament,
      websiteSync: {
        ...websiteSync,
        autoActivateScheduled: true,
        autoSwitchOverlayToScorebug: true,
        lastSyncAt: new Date().toISOString(),
        lastSyncStatus: 'ok',
        lastSyncMessage: 'Simulated 1 scheduled website match (LIVE now)',
        syncedMatchCount: 1,
      },
    });
    onUpdateTournament(afterActivation);
  };

  const scheduledMatches = tournament.rounds.flatMap((round) =>
    round.matches
      .filter((m) => m.scheduledAtIso || m.scheduledTime || round.id === 'website_schedule_round')
      .map((m) => ({ ...m, roundName: round.name }))
  );

  const setOverlay = (type: BroadcastSettings['activeOverlay']) => {
    sfx.playClick();
    onUpdateBroadcast({ activeOverlay: type });
  };

  const saveLiveTicker = () => {
    sfx.playScoreUp();
    onUpdateBroadcast({
      tickerText: tickerInput,
      sponsorName: sponsorInput,
      streamTitle: streamTitleInput,
    });
  };

  const feeds = [
    { id: 'scorebug', label: 'Match Gameplay HUD / Scorebug', desc: '1920x1080 angled top wings + bottom banner (or lower-third)' },
    { id: 'auction', label: 'Franchise Auction Stage', desc: '1920x1080 full bidding & gavel display' },
    { id: 'veto', label: 'Map Veto Protocol Screen', desc: '1920x1080 veto cards & side selection' },
    { id: 'matchup', label: 'Team Starting 5 VS Screen', desc: '1920x1080 pre-game spotlight lineup' },
    { id: 'bracket', label: 'Playoff Bracket Graphic', desc: '1920x1080 live double-elim tournament tree' },
    { id: 'brb', label: 'Countdown / Break Intermission', desc: '1920x1080 break clock & tournament recap' },
    { id: 'winner', label: 'Championship Trophy Ceremony', desc: '1920x1080 grand finals victory screen' },
  ];

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#08090d] text-[#ece8e1] font-sans select-none overflow-hidden p-3 lg:p-5">
      {/* Top Header Bar */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b-2 border-[#ff4655] mb-4 gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded bg-[#ff4655]/15 border border-[#ff4655]/40 text-[#ff4655]">
            <Tv className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-teko text-3xl sm:text-4xl uppercase tracking-wider text-white leading-none">
              BROADCAST ROUTING // <span className="text-[#ff4655]">GRAPHICS SUITE</span>
            </h1>
            <div className="text-xs text-[#8b978f] font-rajdhani font-semibold tracking-wider uppercase">
              Clean OBS / vMix Browser Sources • 1080p60 Transparent Alpha Overlays • 0ms Broadcast Sync
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Live Overlay Selector Tabs */}
          <div className="flex items-center rounded border border-[#272d3f] bg-[#0e1117] p-1 text-xs font-mono">
            {[
              { id: 'scorebug', label: 'Scorebug' },
              { id: 'matchup', label: 'Matchup' },
              { id: 'veto', label: 'Map Veto' },
              { id: 'bracket', label: 'Bracket' },
              { id: 'auction', label: 'Auction' },
              { id: 'brb', label: 'Intermission' },
              { id: 'winner', label: 'Victory' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setOverlay(item.id as BroadcastSettings['activeOverlay'])}
                className={`rounded px-2.5 py-1 text-xs font-semibold transition-all ${
                  activeOverlay === item.id
                    ? 'bg-[#ff4655] text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-emerald-950/40 border border-emerald-500/40 text-emerald-400">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono font-bold uppercase">FEED LIVE</span>
          </div>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-6">
        
        {/* PROGRAM MONITOR 1 (LIVE OUTPUT) */}
        <div className="rounded border border-[#1b2336] bg-[#0a0d16] p-4 space-y-3 shadow-sm">
          <div className="flex items-center justify-between border-b border-[#182030] pb-2">
            <div className="flex items-center gap-2">
              <Radio className="h-3.5 w-3.5 animate-pulse text-rose-500" />
              <span className="font-mono text-xs font-bold uppercase text-slate-200">
                PROGRAM MONITOR 1 (TRANSPARENT GRAPHICS OVERLAY)
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
              <span className="text-[10px]">CANVAS BACKDROP:</span>
              {(['gameplay', 'dark', 'transparent'] as const).map((bg) => (
                <button
                  key={bg}
                  onClick={() => setPreviewBg(bg)}
                  className={`rounded px-2 py-0.5 text-[10px] uppercase font-bold ${
                    previewBg === bg ? 'bg-blue-600/30 text-blue-300 border border-blue-500/40' : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          {/* Scaled 16:9 Screen Container */}
          <div 
            className={`relative w-full aspect-video rounded border border-[#1b2336] overflow-hidden flex flex-col justify-end transition-all ${
              previewBg === 'gameplay'
                ? 'bg-[#080b12]'
                : previewBg === 'dark'
                ? 'bg-[#04060a]'
                : 'bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] bg-slate-950'
            }`}
          >
            {previewBg === 'gameplay' && (
              <>
                <div 
                  className="absolute inset-0 opacity-20 pointer-events-none bg-cover bg-center"
                  style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80)' }}
                />
                {activeOverlay === 'scorebug' && scorebugLayout === 'gameplay_frame' && (
                  <div className="absolute inset-0 pointer-events-none opacity-45">
                    {/* Simulated Valorant Top Center Agent & Timer Bar */}
                    <div className="absolute top-1 left-1/2 -translate-x-1/2 w-[48%] h-[5.5%] rounded-b border border-white/10 bg-black/50 flex items-center justify-center gap-3 font-mono text-[10px] text-slate-300">
                      <span className="text-emerald-400">ATK 5</span>
                      <span className="px-2 py-0.5 rounded bg-white/10 font-bold text-white">01:24</span>
                      <span className="text-rose-400">DEF 5</span>
                    </div>
                    {/* Simulated Valorant Minimap Safe Zone */}
                    <div className="absolute top-[8%] left-[1.5%] w-[15%] aspect-square rounded border border-dashed border-white/15 bg-black/35 flex items-center justify-center font-mono text-[9px] text-slate-500">
                      MINIMAP SAFE
                    </div>
                    {/* Simulated Valorant Killfeed Safe Zone */}
                    <div className="absolute top-[8.5%] right-[1.5%] w-[16%] h-[10%] rounded border border-dashed border-white/10 bg-black/25 flex items-center justify-center font-mono text-[9px] text-slate-500">
                      KILLFEED SAFE
                    </div>
                    {/* Simulated Observer Player Card Safe Zone */}
                    <div className="absolute bottom-[8%] left-[1.5%] w-[14%] h-[6%] rounded border border-dashed border-white/15 bg-black/30 flex items-center justify-center font-mono text-[9px] text-slate-500">
                      OBSERVER HUD
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Render Active Overlay in Preview */}
            <div className="relative z-10 w-full h-full flex items-center justify-center">
              {activeOverlay === 'scorebug' && (
                <div className={scorebugLayout === 'gameplay_frame' ? 'w-full h-full' : 'w-full absolute bottom-4'}>
                  <ObsScorebugOverlay tournament={tournament} isPreview={true} />
                </div>
              )}
              {activeOverlay === 'matchup' && (
                <div className="w-full h-full">
                  <ObsMatchupOverlay tournament={tournament} isPreview={true} />
                </div>
              )}
              {activeOverlay === 'veto' && (
                <div className="w-full h-full">
                  <ObsVetoOverlay tournament={tournament} isPreview={true} />
                </div>
              )}
              {activeOverlay === 'bracket' && (
                <div className="w-full h-full overflow-auto">
                  <ObsBracketOverlay tournament={tournament} isPreview={true} />
                </div>
              )}
              {activeOverlay === 'auction' && (
                <div className="w-full h-full">
                  <ObsAuctionOverlay tournament={tournament} isPreview={true} />
                </div>
              )}
              {activeOverlay === 'brb' && (
                <div className="w-full h-full">
                  <ObsBreakOverlay tournament={tournament} isPreview={true} />
                </div>
              )}
              {activeOverlay === 'winner' && (
                <div className="w-full h-full">
                  <ObsWinnerOverlay tournament={tournament} isPreview={true} />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* DEDICATED OBS SOURCE URL ROUTING MATRIX */}
        <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3">
          {feeds.map((feed) => {
            const isSelected = activeOverlay === feed.id;

            return (
              <div
                key={feed.id}
                className={`rounded border p-3 flex flex-col justify-between transition-all ${
                  isSelected
                    ? 'border-blue-500 bg-[#0e1422] ring-1 ring-blue-500/20'
                    : 'border-[#1b2336] bg-[#0a0d16] hover:border-[#25324d]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-200">
                      {feed.label}
                    </span>
                    {isSelected && (
                      <span className="rounded bg-blue-500/20 px-1.5 py-0.2 text-[9px] font-mono font-bold text-blue-400">
                        ACTIVE ON PGM
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 mt-1">
                    {feed.desc}
                  </p>
                </div>

                <div className="mt-3 flex items-center gap-1.5 border-t border-[#161d2d] pt-2">
                  <button
                    onClick={() => setOverlay(feed.id as any)}
                    className="flex-1 rounded bg-[#131b2c] border border-[#222e46] py-1 text-xs font-mono font-semibold text-slate-300 hover:text-white transition-colors"
                  >
                    Select Feed
                  </button>

                  <button
                    onClick={() => copyOverlayUrl(feed.id)}
                    className="flex items-center gap-1 rounded bg-[#131b2c] border border-[#222e46] px-2.5 py-1 text-xs font-mono text-slate-300 hover:text-white transition-colors"
                    title="Copy Browser Source URL"
                  >
                    {copiedUrl === feed.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedUrl === feed.id ? 'Copied' : 'URL'}</span>
                  </button>

                  <button
                    onClick={() => launchPopout(feed.id)}
                    className="flex items-center gap-1 rounded bg-blue-600 px-2.5 py-1 text-xs font-mono font-bold text-white hover:bg-blue-500 transition-colors"
                    title="Open Clean Window"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* GAMEPLAY HUD FRAME & SCOREBUG LAYOUT CONTROLS */}
        <div className="rounded border border-[#1b2336] bg-[#0a0d16] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between border-b border-[#182030] pb-2 gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-[#ff4655]" />
              <span className="font-mono text-xs font-bold uppercase text-slate-200">
                VALORANT GAMEPLAY HUD FRAME &amp; SCOREBUG STYLE
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'gameplay_frame', label: 'Gameplay Frame (Top Wings + Banner)' },
                  { id: 'vct_wing', label: 'VCT Center Wing (Top HUD)' },
                  { id: 'vct_lower_third', label: 'VCT Lower-Third Bar' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => {
                    sfx.playClick();
                    onUpdateBroadcast({ scorebugLayout: opt.id });
                  }}
                  className={`rounded px-2.5 py-1 text-[11px] font-mono font-bold border transition-all ${
                    scorebugLayout === opt.id
                      ? 'bg-[#ff4655] border-[#ff4655] text-white shadow-sm'
                      : 'bg-[#07090e] border-[#1e2638] text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs items-end">
            <div>
              <label className="text-slate-500 text-[10px] uppercase">BOTTOM TRAPEZOID BANNER TITLE</label>
              <input
                type="text"
                value={tournament.broadcast.hudBannerText ?? tournament.name}
                onChange={(e) => onUpdateBroadcast({ hudBannerText: e.target.value })}
                placeholder={tournament.name}
                className="mt-1 w-full rounded border border-[#1e2638] bg-[#07090e] px-2.5 py-1.5 text-slate-200 focus:border-[#ff4655] focus:outline-none"
              />
            </div>

            <div>
              <label className="text-slate-500 text-[10px] uppercase">HUD NEON ACCENT THEME</label>
              <div className="mt-1 grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'crimson_violet', label: 'Crimson / Violet', dot: '#ff2b3a' },
                    { id: 'vct_red', label: 'VCT Red', dot: '#ff4655' },
                    { id: 'cyber_cyan', label: 'Cyber Cyan', dot: '#00f0ff' },
                    { id: 'championship_gold', label: 'Gold', dot: '#ffbe1a' },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => {
                      sfx.playClick();
                      onUpdateBroadcast({ hudAccentPreset: preset.id });
                    }}
                    className={`flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-bold transition-all ${
                      hudAccentPreset === preset.id
                        ? 'border-white/50 bg-[#141a29] text-white'
                        : 'border-[#1e2638] bg-[#07090e] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: preset.dot }}
                    />
                    <span className="truncate">{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded border border-[#1e2638] bg-[#07090e] px-3 py-2">
              <div>
                <div className="text-[10px] font-bold text-slate-200 uppercase">WING LOGOS &amp; SERIES PIPS</div>
                <div className="text-[9px] text-slate-500">Turn OFF for pure clean names + banner</div>
              </div>
              <button
                onClick={() => {
                  sfx.playClick();
                  onUpdateBroadcast({ hudShowMatchMeta: !hudShowMatchMeta });
                }}
                className={`rounded px-2.5 py-1 text-[10px] font-bold border transition-all ${
                  hudShowMatchMeta
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-800/60 border-slate-700 text-slate-400'
                }`}
              >
                {hudShowMatchMeta ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </div>

        {/* LIVE WEBSITE REST / JSON SCHEDULE SYNC */}
        <div className="rounded border border-[#1b2336] bg-[#0a0d16] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between border-b border-[#182030] pb-2 gap-2">
            <div className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5 text-cyan-400" />
              <span className="font-mono text-xs font-bold uppercase text-slate-200">
                LIVE WEBSITE REST / JSON SCHEDULE SYNC
              </span>
              <span
                className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border ${
                  websiteSync.enabled
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-800/70 border-slate-700 text-slate-400'
                }`}
              >
                {websiteSync.enabled ? `POLLING EVERY ${websiteSync.pollIntervalSeconds || 15}S` : 'SYNC PAUSED'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
              <button
                onClick={() => {
                  sfx.playClick();
                  updateWebsiteSync({ enabled: !websiteSync.enabled });
                }}
                className={`rounded px-2.5 py-1 font-bold border transition-all ${
                  websiteSync.enabled
                    ? 'bg-emerald-600/25 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#121826] border-[#243047] text-slate-300 hover:text-white'
                }`}
              >
                {websiteSync.enabled ? 'AUTO-SYNC: ON' : 'AUTO-SYNC: OFF'}
              </button>

              <button
                onClick={handleManualSync}
                disabled={isSyncingFeed || !websiteSync.endpointUrl.trim()}
                className="flex items-center gap-1 rounded bg-cyan-600 px-2.5 py-1 font-bold text-white hover:bg-cyan-500 transition-colors disabled:opacity-40"
              >
                <RefreshCw className={`h-3 w-3 ${isSyncingFeed ? 'animate-spin' : ''}`} />
                <span>{isSyncingFeed ? 'Syncing...' : 'Sync Now'}</span>
              </button>

              <button
                onClick={handleLoadSampleWebsiteMatch}
                className="flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/15 px-2.5 py-1 font-bold text-rose-300 hover:bg-rose-500/25 transition-colors"
                title="Test scheduled match auto-activation locally"
              >
                <Play className="h-3 w-3" />
                <span>Test Demo Match</span>
              </button>

              <button
                onClick={() => setShowSampleJson((prev) => !prev)}
                className="flex items-center gap-1 rounded border border-[#222e46] bg-[#131b2c] px-2.5 py-1 font-bold text-slate-300 hover:text-white transition-colors"
              >
                <Code2 className="h-3 w-3" />
                <span>{showSampleJson ? 'Hide JSON Format' : 'JSON Format'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 font-mono text-xs">
            <div className="md:col-span-6">
              <label className="text-slate-500 text-[10px] uppercase">
                WEBSITE SCHEDULE API / JSON URL (CORS-ENABLED GET)
              </label>
              <input
                type="url"
                value={websiteSync.endpointUrl}
                onChange={(e) => updateWebsiteSync({ endpointUrl: e.target.value })}
                placeholder="https://yourwebsite.com/api/schedule.json"
                className="mt-1 w-full rounded border border-[#1e2638] bg-[#07090e] px-2.5 py-1.5 text-slate-200 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-slate-500 text-[10px] uppercase">POLL INTERVAL</label>
              <select
                value={websiteSync.pollIntervalSeconds || 15}
                onChange={(e) => updateWebsiteSync({ pollIntervalSeconds: Number(e.target.value) })}
                className="mt-1 w-full rounded border border-[#1e2638] bg-[#07090e] px-2 py-1.5 text-slate-200 focus:border-cyan-500 focus:outline-none"
              >
                <option value={5}>Every 5s</option>
                <option value={10}>Every 10s</option>
                <option value={15}>Every 15s</option>
                <option value={30}>Every 30s</option>
                <option value={60}>Every 60s</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="text-slate-500 text-[10px] uppercase">AUTH HEADER</label>
              <input
                type="text"
                value={websiteSync.authHeaderName || 'Authorization'}
                onChange={(e) => updateWebsiteSync({ authHeaderName: e.target.value })}
                placeholder="Authorization"
                className="mt-1 w-full rounded border border-[#1e2638] bg-[#07090e] px-2.5 py-1.5 text-slate-200 focus:border-cyan-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="text-slate-500 text-[10px] uppercase">API TOKEN (OPT.)</label>
              <input
                type="password"
                value={websiteSync.authToken || ''}
                onChange={(e) => updateWebsiteSync({ authToken: e.target.value })}
                placeholder="Bearer ..."
                className="mt-1 w-full rounded border border-[#1e2638] bg-[#07090e] px-2.5 py-1.5 text-slate-200 focus:border-cyan-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono text-xs">
            <div className="flex items-center justify-between gap-2 rounded border border-[#1e2638] bg-[#07090e] px-3 py-2">
              <div>
                <div className="text-[10px] font-bold text-slate-200 uppercase flex items-center gap-1.5">
                  <Clock className="h-3 w-3 text-cyan-400" />
                  <span>AUTO-ACTIVATE MATCH AT SCHEDULED TIME</span>
                </div>
                <div className="text-[9px] text-slate-500">
                  Promotes scheduled match to Active &amp; Live when `scheduledAt` arrives
                </div>
              </div>
              <button
                onClick={() => {
                  sfx.playClick();
                  updateWebsiteSync({ autoActivateScheduled: !websiteSync.autoActivateScheduled });
                }}
                className={`rounded px-2.5 py-1 text-[10px] font-bold border transition-all ${
                  websiteSync.autoActivateScheduled
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-800/60 border-slate-700 text-slate-400'
                }`}
              >
                {websiteSync.autoActivateScheduled ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded border border-[#1e2638] bg-[#07090e] px-3 py-2">
              <div>
                <div className="text-[10px] font-bold text-slate-200 uppercase">
                  AUTO-SWITCH OVERLAY TO SCOREBUG
                </div>
                <div className="text-[9px] text-slate-500">
                  Automatically puts the HUD live when a scheduled match starts
                </div>
              </div>
              <button
                onClick={() => {
                  sfx.playClick();
                  updateWebsiteSync({
                    autoSwitchOverlayToScorebug: !(websiteSync.autoSwitchOverlayToScorebug ?? true),
                  });
                }}
                className={`rounded px-2.5 py-1 text-[10px] font-bold border transition-all ${
                  (websiteSync.autoSwitchOverlayToScorebug ?? true)
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-800/60 border-slate-700 text-slate-400'
                }`}
              >
                {(websiteSync.autoSwitchOverlayToScorebug ?? true) ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Sync Status Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#182030] bg-[#07090e] px-3 py-1.5 font-mono text-[10px]">
            <div className="flex items-center gap-2">
              {websiteSync.lastSyncStatus === 'error' ? (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              ) : (
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    websiteSync.lastSyncStatus === 'ok' ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                />
              )}
              <span
                className={
                  websiteSync.lastSyncStatus === 'error'
                    ? 'text-amber-300'
                    : websiteSync.lastSyncStatus === 'ok'
                    ? 'text-emerald-300'
                    : 'text-slate-400'
                }
              >
                {websiteSync.lastSyncMessage || 'Enter your website REST JSON URL and click Sync Now (or Test Demo Match).'}
              </span>
            </div>
            {websiteSync.lastSyncAt && (
              <span className="text-slate-500">
                LAST SYNC: {new Date(websiteSync.lastSyncAt).toLocaleTimeString()}
              </span>
            )}
          </div>

          {/* Expected Website JSON Format Drawer */}
          {showSampleJson && (
            <div className="rounded border border-cyan-500/30 bg-[#05070c] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-bold uppercase text-cyan-300">
                  EXPECTED WEBSITE JSON RESPONSE FORMAT (GET {websiteSync.endpointUrl || '/api/schedule.json'})
                </span>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(SAMPLE_WEBSITE_SCHEDULE_JSON);
                    setCopiedSample(true);
                    setTimeout(() => setCopiedSample(false), 2000);
                  }}
                  className="flex items-center gap-1 rounded bg-[#131b2c] border border-[#222e46] px-2 py-0.5 text-[10px] font-mono text-slate-200 hover:text-white"
                >
                  {copiedSample ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedSample ? 'Copied' : 'Copy JSON'}</span>
                </button>
              </div>
              <pre className="text-[10px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
                {SAMPLE_WEBSITE_SCHEDULE_JSON}
              </pre>
            </div>
          )}

          {/* Synced Scheduled Matches Queue */}
          {scheduledMatches.length > 0 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[10px] font-mono font-bold uppercase text-slate-400">
                SCHEDULED MATCHES ({scheduledMatches.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {scheduledMatches.slice(0, 6).map((m) => {
                  const t1 = tournament.teams.find((t) => t.id === m.team1Id);
                  const t2 = tournament.teams.find((t) => t.id === m.team2Id);
                  const isActive = tournament.activeMatchId === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex items-center justify-between gap-2 rounded border px-2.5 py-1.5 font-mono text-[10px] ${
                        isActive
                          ? 'border-[#ff4655] bg-[#ff4655]/10'
                          : 'border-[#182030] bg-[#07090e]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-white truncate">
                          {t1?.name || 'TBD'} <span className="text-slate-500">vs</span> {t2?.name || 'TBD'}
                        </div>
                        <div className="text-[9px] text-slate-400 truncate">
                          {m.matchCode} • {m.maps[0]?.mapName || 'Ascent'} • {m.scheduledTime || m.scheduledAtIso || 'Unscheduled'}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          sfx.playClick();
                          onUpdateTournament({
                            ...tournament,
                            activeMatchId: m.id,
                            updatedAt: new Date().toISOString(),
                          });
                        }}
                        className={`shrink-0 rounded px-2 py-0.5 text-[9px] font-bold border ${
                          isActive
                            ? 'bg-[#ff4655] border-[#ff4655] text-white'
                            : 'bg-[#121826] border-[#25324d] text-slate-300 hover:text-white'
                        }`}
                      >
                        {isActive ? 'ON AIR' : 'LOAD'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* BROADCAST METADATA & TICKER CONSOLE */}
        <div className="rounded border border-[#1b2336] bg-[#0a0d16] p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-[#182030] pb-2">
            <span className="font-mono text-xs font-bold uppercase text-slate-200">
              LOWER TICKER & STREAM TELEMETRY CONTROLS
            </span>
            <button
              onClick={saveLiveTicker}
              className="flex items-center gap-1 rounded bg-blue-600 px-3 py-1 text-xs font-mono font-bold text-white hover:bg-blue-500 transition-colors"
            >
              <Send className="h-3 w-3" />
              <span>Push to Air</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
            <div>
              <label className="text-slate-500 text-[10px] uppercase">STREAM TITLE (BROADCAST HEADER)</label>
              <input
                type="text"
                value={streamTitleInput}
                onChange={(e) => setStreamTitleInput(e.target.value)}
                className="mt-1 w-full rounded border border-[#1e2638] bg-[#07090e] px-2.5 py-1.5 text-slate-200 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-slate-500 text-[10px] uppercase">OFFICIAL SPONSOR IDENTIFICATION</label>
              <input
                type="text"
                value={sponsorInput}
                onChange={(e) => setSponsorInput(e.target.value)}
                className="mt-1 w-full rounded border border-[#1e2638] bg-[#07090e] px-2.5 py-1.5 text-slate-200 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-slate-500 text-[10px] uppercase">MARQUEE TICKER TEXT (LOWER-THIRD)</label>
              <input
                type="text"
                value={tickerInput}
                onChange={(e) => setTickerInput(e.target.value)}
                className="mt-1 w-full rounded border border-[#1e2638] bg-[#07090e] px-2.5 py-1.5 text-slate-200 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
