import React from 'react';
import { AlertTriangle, Target, RotateCcw, Clock } from 'lucide-react';
import { Match } from '../../types/tournament';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { sfx } from '../../utils/soundEffects';
import confetti from 'canvas-confetti';

interface TimeoutsPanelProps {
  match: Match;
  team1: { tag?: string } | undefined;
  team2: { tag?: string } | undefined;
  techReasonInput: string;
  onSetTechReasonInput: (reason: string) => void;
  onCallTacticalTimeout: (slot: 1 | 2) => void;
  onStartTechPause: (reason: string) => void;
  onLogAceClutch: () => void;
  onTriggerVictory: () => void;
  disabled?: boolean;
}

export const TimeoutsPanel: React.FC<TimeoutsPanelProps> = ({
  match,
  team1,
  team2,
  techReasonInput,
  onSetTechReasonInput,
  onCallTacticalTimeout,
  onStartTechPause,
  onLogAceClutch,
  onTriggerVictory,
  disabled = false,
}) => {
  return (
    <Card>
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white mb-3">
        <span className="flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 text-brand-gold" />
          Timeouts & Tech Pause
        </span>
        <Clock className="h-3.5 w-3.5 text-slate-500" />
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <Button
          variant="secondary"
          size="sm"
          className="p-2.5 rounded-xl bg-white/4 hover:bg-white/8 border border-white/10 text-left"
          onClick={() => onCallTacticalTimeout(1)}
          disabled={disabled}
        >
          <div className="text-[10px] font-mono text-brand-gold font-bold">TIMEOUT [{team1?.tag || 'T1'}]</div>
          <div className="text-xs font-bold text-white mt-0.5">{match.team1TimeoutsLeft ?? 2} Left · 60s</div>
        </Button>

        <Button
          variant="secondary"
          size="sm"
          className="p-2.5 rounded-xl bg-white/4 hover:bg-white/8 border border-white/10 text-left"
          onClick={() => onCallTacticalTimeout(2)}
          disabled={disabled}
        >
          <div className="text-[10px] font-mono text-brand-gold font-bold">TIMEOUT [{team2?.tag || 'T2'}]</div>
          <div className="text-xs font-bold text-white mt-0.5">{match.team2TimeoutsLeft ?? 2} Left · 60s</div>
        </Button>
      </div>

      <div className="flex gap-1.5 mb-3">
        <input
          type="text"
          value={techReasonInput}
          onChange={(e) => onSetTechReasonInput(e.target.value)}
          disabled={disabled}
          className="flex-1 bg-black/50 border border-white/10 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none focus:border-brand-gold"
          placeholder="Tech pause reason..."
        />
        <Button
          variant="secondary"
          size="sm"
          className="px-3 py-1.5 bg-brand-gold/20 hover:bg-brand-gold/30 border-brand-gold/40 text-brand-gold text-xs font-mono font-bold"
          onClick={() => onStartTechPause(techReasonInput)}
          disabled={disabled}
        >
          PAUSE
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          size="sm"
          className="p-2.5 rounded-xl bg-white/4 hover:bg-white/8 border border-white/10 text-left"
          onClick={onLogAceClutch}
          disabled={disabled}
        >
          <span className="text-[9px] font-mono text-brand-secondary block">SFX + LOG</span>
          <span className="text-xs font-bold text-white flex items-center gap-1">
            <Target className="h-3.5 w-3.5 text-brand-secondary" /> ACE / CLUTCH
          </span>
        </Button>

        <Button
          variant="primary"
          size="sm"
          className="p-2.5 rounded-xl bg-brand-primary/15 hover:bg-brand-primary/25 border-brand-primary/40 text-left"
          onClick={onTriggerVictory}
          disabled={disabled}
        >
          <span className="text-[9px] font-mono text-brand-primary block">CEREMONY</span>
          <span className="text-xs font-bold text-white flex items-center gap-1">
            <RotateCcw className="h-3.5 w-3.5 text-brand-primary" /> VICTORY FX
          </span>
        </Button>
      </div>
    </Card>
  );
};