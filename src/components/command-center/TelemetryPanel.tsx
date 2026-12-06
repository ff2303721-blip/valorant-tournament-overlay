import React from 'react';
import { Server, KeyRound, Keyboard, RotateCcw, Send, Radio } from 'lucide-react';
import { Match } from '../../types/tournament';
import { VALORANT_SERVERS } from '../../data/valorantCatalog';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Card } from '../ui/Card';
import { sfx } from '../../utils/soundEffects';

interface TelemetryPanelProps {
  match: Match;
  team1: { tag?: string } | undefined;
  team2: { tag?: string } | undefined;
  hotkeysEnabled: boolean;
  onSetHotkeysEnabled: (enabled: boolean) => void;
  onSetServerRegion: (region: string) => void;
  onSetLobbyCode: (code: string) => void;
  onGenerateLobbyCode: () => void;
  onPushTicker: (text: string) => void;
  tickerText: string;
  disabled?: boolean;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({
  match,
  team1,
  team2,
  hotkeysEnabled,
  onSetHotkeysEnabled,
  onSetServerRegion,
  onSetLobbyCode,
  onGenerateLobbyCode,
  onPushTicker,
  tickerText,
  disabled = false,
}) => {
  return (
    <Card className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
      <div className="space-y-2">
        <label className="text-[10px] text-slate-400 uppercase flex items-center gap-1.5">
          <Server className="h-3.5 w-3.5 text-brand-secondary" /> RIOT SERVER REGION
        </label>
        <select
          value={match.serverRegion || VALORANT_SERVERS[0]}
          onChange={(e) => onSetServerRegion(e.target.value)}
          disabled={disabled}
          className="w-full bg-bg-0 border border-white/10 rounded-xl px-3 py-2 text-white outline-none focus:border-brand-secondary"
        >
          {VALORANT_SERVERS.map((srv) => (
            <option key={srv} value={srv}>{srv}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] text-slate-400 uppercase flex items-center gap-1.5">
          <KeyRound className="h-3.5 w-3.5 text-brand-gold" /> CUSTOM LOBBY CODE
        </label>
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="e.g. VCT-4829"
            value={match.lobbyCode || ''}
            onChange={(e) => onSetLobbyCode(e.target.value.toUpperCase())}
            disabled={disabled}
            className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-brand-gold font-bold outline-none focus:border-brand-gold"
            mono
          />
          <Button variant="secondary" size="sm" onClick={onGenerateLobbyCode} disabled={disabled}>
            GENERATE
          </Button>
        </div>
      </div>

      <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
        <Button
          variant={hotkeysEnabled ? 'outline-cyan' : 'ghost'}
          size="sm"
          onClick={() => onSetHotkeysEnabled(!hotkeysEnabled)}
          disabled={disabled}
          className="flex items-center gap-2 px-3 py-1.5 font-bold"
          leftIcon={<Keyboard className="h-3.5 w-3.5" />}
        >
          OPERATOR HOTKEYS {hotkeysEnabled ? 'ENABLED' : 'DISABLED'}
        </Button>
        <div className="text-[11px] text-slate-400 flex items-center gap-3 flex-wrap">
          <span><strong className="text-white">[1]/[2]</strong> Round Win</span>
          <span><strong className="text-brand-primary">[S]</strong> Plant Spike</span>
          <span><strong className="text-brand-secondary">[Space]</strong> Clock</span>
          <span><strong className="text-brand-gold">[Z]</strong> Undo</span>
        </div>
      </div>

      {/* Ticker Push */}
      <div className="md:col-span-2">
        <div className="flex gap-1.5 mb-3">
          <Input
            type="text"
            placeholder="Push ticker to OBS Scorebug..."
            value={tickerText}
            onChange={(e) => onPushTicker(e.target.value)}
            disabled={disabled}
            className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-1.5 text-white placeholder-slate-500 outline-none focus:border-brand-primary"
          />
          <Button
            variant="primary"
            size="sm"
            onClick={() => { if (tickerText.trim()) onPushTicker(tickerText.trim()); }}
            disabled={disabled || !tickerText.trim()}
            leftIcon={<Send className="h-3.5 w-3.5" />}
          >
            SEND
          </Button>
        </div>
      </div>
    </Card>
  );
};