import React, { useState } from 'react';
import {
  Swords,
  Flame,
  Layers,
  Gavel,
  Table,
  Users,
  Tv,
  Globe,
  Crosshair,
  Radio,
  ChevronLeft,
  ChevronRight,
  Search,
} from 'lucide-react';
import { Tournament } from '../types/tournament';
import { sfx } from '../utils/soundEffects';

interface StudioSidebarProps {
  tournament: Tournament;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenCommandPalette: () => void;
}

const NAV_GROUPS = [
  {
    title: 'BROADCAST LIVE',
    items: [
      { id: 'command', label: 'Match Operations', icon: Swords, badge: 'LIVE' },
      { id: 'veto', label: 'Map Veto & Bans', icon: Flame },
      { id: 'bracket', label: 'Playoffs Bracket', icon: Layers },
    ],
  },
  {
    title: 'TOURNAMENT OPS',
    items: [
      { id: 'auction', label: 'Franchise Auction', icon: Gavel },
      { id: 'groups', label: 'Group Standings', icon: Table },
      { id: 'teams', label: 'Rosters & Athletes', icon: Users },
    ],
  },
  {
    title: 'OUTPUT & PORTAL',
    items: [
      { id: 'broadcast', label: 'OBS Broadcast Lab', icon: Tv },
      { id: 'public_portal', label: 'Public Fan Portal', icon: Globe },
      { id: 'battleroyale', label: 'Lobby Tracker', icon: Crosshair },
    ],
  },
];

export const StudioSidebar: React.FC<StudioSidebarProps> = ({
  tournament,
  activeTab,
  setActiveTab,
  onOpenCommandPalette,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`hidden lg:flex flex-col shrink-0 border-r border-white/[0.07] bg-[#07090f]/95 backdrop-blur-xl transition-all duration-200 select-none ${
        collapsed ? 'w-[72px]' : 'w-[236px]'
      }`}
    >
      {/* Top Studio Brand & Collapse Toggle */}
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-white/[0.06]">
        {!collapsed && (
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#ff4655] to-[#b91c1c] p-0.5 shrink-0 shadow-[0_0_18px_rgba(255,70,85,0.4)]">
              <img
                src="/favicon.svg"
                alt="NDL"
                className="h-full w-full object-contain rounded-[6px] bg-[#090b10] p-1"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-black tracking-[0.18em] text-[#ff4655] leading-none">
                SRB STUDIO OS
              </div>
              <div className="text-xs font-bold text-white truncate mt-1">
                VCT MASTER DECK
              </div>
            </div>
          </div>
        )}

        <button
          onClick={() => {
            sfx.playClick();
            setCollapsed(!collapsed);
          }}
          className="h-7 w-7 rounded-md border border-white/10 bg-white/[0.03] hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition mx-auto lg:mx-0"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Quick Command Search */}
      <div className="p-3 pb-1">
        <button
          onClick={() => {
            sfx.playClick();
            onOpenCommandPalette();
          }}
          className={`w-full flex items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-[#00f0ff]/40 px-2.5 py-2 text-xs text-slate-400 hover:text-white transition ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
          title="Command Palette (Ctrl+K)"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[#00f0ff]" />
            {!collapsed && <span className="font-medium">Quick Jump...</span>}
          </span>
          {!collapsed && (
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/50 border border-white/10 text-slate-400">
              ⌘K
            </kbd>
          )}
        </button>
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-mono font-bold tracking-[0.14em] text-slate-500">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    sfx.playClick();
                    setActiveTab(item.id);
                  }}
                  title={collapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-semibold transition-all relative ${
                    collapsed ? 'justify-center' : 'justify-between'
                  } ${
                    isActive
                      ? 'bg-gradient-to-r from-[#ff4655]/20 via-[#ff4655]/10 to-transparent text-white border border-[#ff4655]/35 shadow-[0_4px_16px_rgba(255,70,85,0.12)]'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent'
                  }`}
                >
                  {isActive && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r bg-[#ff4655]" />
                  )}
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#ff4655]' : 'text-slate-500'}`} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.badge && (
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-black bg-[#ff4655]/20 text-[#ff4655] border border-[#ff4655]/30">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Live On-Air Telemetry Card */}
      <div className="p-3 border-t border-white/[0.06]">
        <button
          onClick={() => {
            sfx.playClick();
            setActiveTab('broadcast');
          }}
          className={`w-full rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] hover:bg-emerald-500/10 p-2.5 text-left transition flex items-center gap-2.5 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <Radio className="h-4 w-4 text-emerald-400 animate-pulse shrink-0" />
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-bold text-emerald-400 uppercase">
                PGM ON AIR
              </div>
              <div className="text-xs font-bold text-white truncate">
                {tournament.broadcast.activeOverlay.toUpperCase()} FEED
              </div>
            </div>
          )}
        </button>
      </div>
    </aside>
  );
};
