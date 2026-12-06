import React, { useState, useEffect, useMemo } from 'react';
import { Search, Swords, Tv, Layers, Flame, Users, Gavel, Table, Globe, Crosshair, X, ArrowRight } from 'lucide-react';
import { Tournament, BroadcastSettings } from '../types/tournament';
import { sfx } from '../utils/soundEffects';

interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  tournament: Tournament;
  onSelectTab: (tabId: string) => void;
  onSelectMatch: (matchId: string) => void;
  onSwitchOverlay: (overlay: BroadcastSettings['activeOverlay']) => void;
}

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  tournament,
  onSelectTab,
  onSelectMatch,
  onSwitchOverlay,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (isOpen) setQuery('');
  }, [isOpen]);

  const items = useMemo<PaletteItem[]>(() => {
    const navItems: PaletteItem[] = [
      { id: 'nav-command', group: 'Workstations', label: 'Match Operations (VCT Director Desk)', hint: 'Live rounds, Spike & Agents', icon: Swords, action: () => onSelectTab('command') },
      { id: 'nav-veto', group: 'Workstations', label: 'Map Veto & Agent Bans', hint: 'BO1 / BO3 / BO5 VCT Veto', icon: Flame, action: () => onSelectTab('veto') },
      { id: 'nav-bracket', group: 'Workstations', label: 'Playoffs & Finals Bracket', hint: 'Double elimination tree', icon: Layers, action: () => onSelectTab('bracket') },
      { id: 'nav-auction', group: 'Workstations', label: 'Franchise Player Auction', hint: 'Live bidding & purses', icon: Gavel, action: () => onSelectTab('auction') },
      { id: 'nav-groups', group: 'Workstations', label: 'Group & Swiss Standings', hint: 'Points & tiebreakers', icon: Table, action: () => onSelectTab('groups') },
      { id: 'nav-teams', group: 'Workstations', label: 'Rosters & Athletes', hint: 'Players, hardware & infractions', icon: Users, action: () => onSelectTab('teams') },
      { id: 'nav-broadcast', group: 'Workstations', label: 'Broadcast Routing Studio', hint: 'OBS 1080p feeds & tickers', icon: Tv, action: () => onSelectTab('broadcast') },
      { id: 'nav-portal', group: 'Workstations', label: 'Public Fan Portal', hint: 'Fan view & registrations', icon: Globe, action: () => onSelectTab('public_portal') },
      { id: 'nav-br', group: 'Workstations', label: 'Lobby Tracker (Alt Mode)', hint: 'Multi-lobby point tracker', icon: Crosshair, action: () => onSelectTab('battleroyale') },
    ];

    const overlayItems: PaletteItem[] = (
      [
        { id: 'scorebug', label: 'OBS Program -> Match Scorebug' },
        { id: 'matchup', label: 'OBS Program -> Starting 5 VS Screen' },
        { id: 'veto', label: 'OBS Program -> Map Veto Screen' },
        { id: 'bracket', label: 'OBS Program -> Playoff Bracket' },
        { id: 'auction', label: 'OBS Program -> Auction Stage' },
        { id: 'brb', label: 'OBS Program -> Intermission Break' },
        { id: 'winner', label: 'OBS Program -> Trophy Ceremony' },
      ] as { id: BroadcastSettings['activeOverlay']; label: string }[]
    ).map((ov) => ({
      id: `obs-${ov.id}`,
      group: 'Broadcast Scenes',
      label: ov.label,
      hint: `?overlay=${ov.id}`,
      icon: Tv,
      action: () => {
        onSwitchOverlay(ov.id);
        onSelectTab('broadcast');
      },
    }));

    const matchItems: PaletteItem[] = tournament.rounds.flatMap((r) =>
      r.matches.map((m) => {
        const t1 = tournament.teams.find((t) => t.id === m.team1Id);
        const t2 = tournament.teams.find((t) => t.id === m.team2Id);
        return {
          id: `match-${m.id}`,
          group: 'Switch Active Fixture',
          label: `[${m.matchCode}] ${t1?.name || 'TBD'} vs ${t2?.name || 'TBD'}`,
          hint: `${r.name} · ${m.status.toUpperCase()}`,
          icon: Swords,
          action: () => {
            onSelectMatch(m.id);
            onSelectTab('command');
          },
        };
      })
    );

    return [...navItems, ...matchItems, ...overlayItems];
  }, [onSelectMatch, onSelectTab, onSwitchOverlay, tournament.rounds, tournament.teams]);

  if (!isOpen) return null;

  const filtered = items.filter(
    (it) =>
      it.label.toLowerCase().includes(query.toLowerCase()) ||
      it.group.toLowerCase().includes(query.toLowerCase()) ||
      it.hint.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-start justify-center pt-20 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-[#2c3448] bg-[#0b0e15] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[#1c2230]">
          <Search className="h-4 w-4 text-[#ff4655]" />
          <input
            autoFocus
            type="text"
            placeholder="Jump to match, workstation, or OBS overlay..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && filtered[0]) {
                sfx.playClick();
                filtered[0].action();
                onClose();
              }
            }}
            className="flex-1 bg-transparent text-sm font-mono text-white placeholder-slate-500 outline-none"
          />
          <button onClick={onClose} className="text-slate-500 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  sfx.playClick();
                  item.action();
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded hover:bg-[#151b29] text-left transition group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="h-4 w-4 text-[#ff4655] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{item.label}</div>
                    <div className="text-[10px] font-mono text-slate-500 truncate">
                      {item.group} · {item.hint}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-600 group-hover:text-[#00f0ff] shrink-0" />
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-8 text-center text-xs font-mono text-slate-500">
              No matching commands or fixtures
            </div>
          )}
        </div>

        <div className="px-3.5 py-2 border-t border-[#1c2230] bg-[#07090e] flex items-center justify-between text-[10px] font-mono text-slate-500">
          <span>ENTER TO EXECUTE · ESC TO CLOSE</span>
          <span className="text-[#00f0ff]">DIRECTOR COMMAND PALETTE</span>
        </div>
      </div>
    </div>
  );
};
