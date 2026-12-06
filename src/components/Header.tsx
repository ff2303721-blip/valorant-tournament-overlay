import React, { useState, useEffect } from 'react';
import {
  Tv,
  Volume2,
  VolumeX,
  RotateCcw,
  Settings,
  ExternalLink,
  Database,
  Radio,
  Globe,
  Menu,
} from 'lucide-react';
import { Tournament } from '../types/tournament';
import { sfx } from '../utils/soundEffects';
import { supabaseService } from '../utils/supabaseClient';

interface HeaderProps {
  tournament: Tournament;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onResetToDefault: () => void;
  onTriggerConfetti: () => void;
  onOpenSettings: () => void;
  onOpenCommandPalette?: () => void;
}

const MOBILE_NAV = [
  { id: 'command', label: 'Live Ops' },
  { id: 'veto', label: 'Veto' },
  { id: 'bracket', label: 'Bracket' },
  { id: 'auction', label: 'Auction' },
  { id: 'groups', label: 'Groups' },
  { id: 'teams', label: 'Rosters' },
  { id: 'broadcast', label: 'OBS' },
  { id: 'public_portal', label: 'Portal' },
];

export const Header: React.FC<HeaderProps> = ({
  tournament,
  activeTab,
  setActiveTab,
  onResetToDefault,
  onOpenSettings,
}) => {
  const [soundOn, setSoundOn] = useState(sfx.isEnabled());
  const [showObsMenu, setShowObsMenu] = useState(false);
  const [utcTime, setUtcTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setUtcTime(now.toLocaleTimeString('en-US', { hour12: false }) + ' IST');
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const allMatches = tournament.rounds.flatMap((r) => r.matches);
  const activeMatch = allMatches.find((m) => m.id === tournament.activeMatchId) || allMatches[0];
  const t1 = tournament.teams.find((t) => t.id === activeMatch?.team1Id);
  const t2 = tournament.teams.find((t) => t.id === activeMatch?.team2Id);
  const activeMap = activeMatch?.maps[activeMatch.currentMapIndex];

  const toggleSound = () => {
    const newState = !soundOn;
    setSoundOn(newState);
    sfx.setEnabled(newState);
    if (newState) sfx.playClick();
  };

  const openOverlayWindow = (type: string) => {
    sfx.playClick();
    const url = `${window.location.origin}${window.location.pathname}?overlay=${type}`;
    window.open(url, `obs_overlay_${type}`, 'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no');
    setShowObsMenu(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#07090f]/90 backdrop-blur-xl select-none">
      <div className="flex h-14 items-center justify-between px-4 lg:px-6 gap-3">
        {/* Left: Tournament Title & Active Stage */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg bg-[#ff4655]/20 border border-[#ff4655]/40 text-[#ff4655]">
            <Menu className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate max-w-[220px] sm:max-w-md">
                {tournament.name}
              </h1>
              <span className="hidden sm:inline-block rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-0.5 text-[10px] font-mono text-slate-300">
                {tournament.stage}
              </span>
            </div>
          </div>
        </div>

        {/* Center: Clean Glass Live Match Pill */}
        {activeMatch && (
          <button
            onClick={() => {
              sfx.playClick();
              setActiveTab('command');
            }}
            className="hidden md:flex items-center gap-3 px-4 py-1.5 rounded-full border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-[#ff4655]/50 transition"
          >
            <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-[#ff4655]">
              <Radio className="h-3 w-3 animate-pulse" />
              {activeMatch.matchCode}
            </span>
            <span className="text-white/15">|</span>
            <div className="flex items-center gap-2 font-mono text-xs font-black">
              <span className="text-slate-200">{t1?.tag || 'T1'}</span>
              <span className="text-[#ff4655] tabular-nums">{activeMap?.score1 ?? 0}</span>
              <span className="text-slate-600">:</span>
              <span className="text-[#00f0ff] tabular-nums">{activeMap?.score2 ?? 0}</span>
              <span className="text-slate-200">{t2?.tag || 'T2'}</span>
            </div>
            <span className="text-white/15">|</span>
            <span className="text-[10px] font-mono text-slate-400">
              {activeMap?.mapName?.toUpperCase() || 'ASCENT'} · {utcTime}
            </span>
          </button>
        )}

        {/* Right Utility Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              sfx.playClick();
              setActiveTab('public_portal');
            }}
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.07] transition"
          >
            <Globe className="h-3.5 w-3.5 text-[#00f0ff]" />
            <span>Fan Portal</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setShowObsMenu(!showObsMenu)}
              className="flex items-center gap-1.5 rounded-lg border border-[#ff4655]/40 bg-[#ff4655]/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#ff4655]/25 transition"
            >
              <Tv className="h-3.5 w-3.5 text-[#ff4655]" />
              <span>OBS Feeds</span>
              <ExternalLink className="h-3 w-3 text-slate-300" />
            </button>

            {showObsMenu && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-white/10 bg-[#0b0e17]/98 backdrop-blur-xl p-2 shadow-2xl z-50">
                <div className="px-2.5 py-1.5 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                  1080p60 Browser Source Overlays
                </div>
                <div className="space-y-0.5 mt-1">
                  {[
                    { id: 'scorebug', label: 'Match Scorebug (Lower-Third)', desc: 'Live round & spike HUD' },
                    { id: 'matchup', label: 'Starting Lineup VS Screen', desc: 'Pre-game 5v5 spotlight' },
                    { id: 'veto', label: 'Veto & Side Protocol', desc: 'Map bans, picks & agent bans' },
                    { id: 'bracket', label: 'Playoff Bracket Graphic', desc: 'Double elimination tree' },
                    { id: 'auction', label: 'Franchise Auction Stage', desc: 'Live bidding & gavel stage' },
                    { id: 'brb', label: 'Countdown / Break Screen', desc: 'Intermission clock' },
                    { id: 'winner', label: 'Championship Ceremony', desc: 'Grand finals trophy screen' },
                  ].map((ov) => (
                    <button
                      key={ov.id}
                      onClick={() => openOverlayWindow(ov.id)}
                      className="flex w-full flex-col items-start rounded-lg px-2.5 py-1.5 text-left text-xs transition hover:bg-white/[0.06] text-slate-300 hover:text-white"
                    >
                      <span className="font-semibold">{ov.label}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{ov.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={toggleSound}
            title={soundOn ? 'Mute Studio Audio' : 'Enable Studio Audio'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
              soundOn
                ? 'border-white/10 bg-white/[0.04] text-[#00f0ff] hover:bg-white/10'
                : 'border-white/5 bg-transparent text-slate-600 hover:text-slate-400'
            }`}
          >
            {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            onClick={onOpenSettings}
            title={supabaseService.isConfigured() ? 'Supabase Connected' : 'Local Storage Mode'}
            className="hidden sm:flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-mono text-slate-300 hover:text-white transition"
          >
            <span className={`w-2 h-2 rounded-full ${supabaseService.isConfigured() ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <Database className="h-3.5 w-3.5 text-slate-400" />
          </button>

          <button
            onClick={onResetToDefault}
            title="Reset Tournament Snapshot"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 hover:text-rose-400 transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={onOpenSettings}
            title="Tournament Settings"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-slate-400 hover:text-white transition"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Switcher */}
      <div className="flex lg:hidden overflow-x-auto border-t border-white/[0.05] px-3 py-1.5 gap-1.5">
        {MOBILE_NAV.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              sfx.playClick();
              setActiveTab(item.id);
            }}
            className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
              activeTab === item.id
                ? 'bg-[#ff4655] text-white'
                : 'bg-white/[0.04] text-slate-400'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};
