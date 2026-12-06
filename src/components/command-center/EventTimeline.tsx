import React from 'react';
import { Match, MatchEvent } from '../../types/tournament';
import { Radio } from 'lucide-react';
import { Card } from '../ui/Card';

interface EventTimelineProps {
  events: MatchEvent[];
  matchCode: string;
  onPushEvent: (type: MatchEvent['type'], text: string) => void;
  customEventText: string;
  onSetCustomEventText: (text: string) => void;
  disabled?: boolean;
}

export const EventTimeline: React.FC<EventTimelineProps> = ({
  events,
  matchCode,
  onPushEvent,
  customEventText,
  onSetCustomEventText,
  disabled = false,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && customEventText.trim()) {
      onPushEvent('general', customEventText.trim());
      onSetCustomEventText('');
    }
  };

  return (
    <Card className="flex flex-col flex-1 min-h-[260px] overflow-hidden">
      <div className="p-3.5 border-b border-white/10 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white">
        <span className="flex items-center gap-1.5">
          <Radio className="h-3.5 w-3.5 text-brand-primary" />
          Broadcast Ticker & Feed
        </span>
        <span className="text-[10px] font-mono text-brand-secondary">LIVE</span>
      </div>

      <div className="p-3 border-b border-white/10">
        <div className="flex gap-1.5">
          <input
            type="text"
            placeholder="Push ticker to OBS Scorebug..."
            value={customEventText}
            onChange={(e) => onSetCustomEventText(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-brand-primary"
          />
          <button
            type="button"
            onClick={() => { if (customEventText.trim()) onPushEvent('general', customEventText.trim()); onSetCustomEventText(''); }}
            disabled={disabled || !customEventText.trim()}
            className="px-3 py-1.5 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white text-xs font-bold transition"
          >
            SEND
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[320px]">
        {events && events.length > 0 ? (
          events.map((ev) => (
            <div key={ev.id} className="p-2.5 rounded-xl bg-white/3 border border-white/6 font-mono text-xs">
              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-0.5">
                <span className="text-brand-secondary uppercase font-bold">{ev.type}</span>
                <span>{ev.timestamp}</span>
              </div>
              <div className="text-white font-sans font-medium text-xs">{ev.text}</div>
            </div>
          ))
        ) : (
          <div className="text-center py-8 text-slate-500 font-mono text-xs">
            NO EVENTS RECORDED YET
          </div>
        )}
      </div>
    </Card>
  );
};