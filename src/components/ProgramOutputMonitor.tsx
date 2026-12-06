import React from 'react';
import { Radio, Tv, ExternalLink } from 'lucide-react';
import { BroadcastSettings, Tournament } from '../types/tournament';
import { ObsScorebugOverlay } from './obs/ObsScorebugOverlay';
import { ObsMatchupOverlay } from './obs/ObsMatchupOverlay';
import { ObsVetoOverlay } from './obs/ObsVetoOverlay';
import { ObsBracketOverlay } from './obs/ObsBracketOverlay';
import { ObsBreakOverlay } from './obs/ObsBreakOverlay';
import { ObsWinnerOverlay } from './obs/ObsWinnerOverlay';
import { sfx } from '../utils/soundEffects';

interface ProgramOutputMonitorProps {
  tournament: Tournament;
  onSwitchScene?: (overlay: BroadcastSettings['activeOverlay']) => void;
}

export const ProgramOutputMonitor: React.FC<ProgramOutputMonitorProps> = ({
  tournament,
  onSwitchScene,
}) => {
  const activeOverlay = tournament.broadcast.activeOverlay;

  const openPopout = () => {
    sfx.playClick();
    const url = `${window.location.origin}${window.location.pathname}?overlay=${activeOverlay}`;
    window.open(url, `obs_${activeOverlay}`, 'width=1920,height=1080,menubar=no,toolbar=no,location=no');
  };

  return (
    <div className="vct-panel rounded p-3 space-y-2.5 relative overflow-hidden">
      <div className="flex items-center justify-between border-b border-[#1e2536] pb-2">
        <div className="flex items-center gap-2">
          <Radio className="h-3.5 w-3.5 text-[#ff4655] animate-pulse" />
          <span className="font-rajdhani font-bold text-xs uppercase tracking-wider text-white">
            PGM LIVE MONITOR // {activeOverlay.toUpperCase()}
          </span>
        </div>
        <button
          onClick={openPopout}
          className="flex items-center gap-1 px-2 py-0.5 rounded bg-[#141926] hover:bg-[#ff4655] border border-[#273147] text-[10px] font-mono text-slate-300 hover:text-white transition"
          title="Pop out 1080p OBS Browser Source"
        >
          <Tv className="h-3 w-3" />
          <span>POPOUT</span>
          <ExternalLink className="h-2.5 w-2.5" />
        </button>
      </div>

      {/* Scaled 16:9 Live Preview Canvas */}
      <div className="relative w-full aspect-video rounded border border-[#222a3d] bg-[#05070c] overflow-hidden flex items-center justify-center">
        {activeOverlay === 'scorebug' && (tournament.broadcast.scorebugLayout || 'gameplay_frame') === 'gameplay_frame' ? (
          <div className="w-full h-full pointer-events-none">
            <ObsScorebugOverlay tournament={tournament} isPreview={true} />
          </div>
        ) : (
          <div className="w-[220%] h-[220%] scale-[0.45] origin-center flex items-center justify-center pointer-events-none">
            {activeOverlay === 'scorebug' && (
              <div className="w-full mt-auto pb-4">
                <ObsScorebugOverlay tournament={tournament} isPreview={true} />
              </div>
            )}
            {activeOverlay === 'matchup' && <ObsMatchupOverlay tournament={tournament} isPreview={true} />}
            {activeOverlay === 'veto' && <ObsVetoOverlay tournament={tournament} isPreview={true} />}
            {activeOverlay === 'bracket' && <ObsBracketOverlay tournament={tournament} isPreview={true} />}
            {activeOverlay === 'brb' && <ObsBreakOverlay tournament={tournament} isPreview={true} />}
            {activeOverlay === 'winner' && <ObsWinnerOverlay tournament={tournament} isPreview={true} />}
            {activeOverlay === 'auction' && (
              <div className="text-center font-mono text-lg text-[#00f0ff]">
                AUCTION STAGE OVERLAY ACTIVE
              </div>
            )}
          </div>
        )}
      </div>

      {/* Instant Scene Switcher */}
      {onSwitchScene && (
        <div className="grid grid-cols-3 gap-1 font-mono text-[9px]">
          {(
            [
              { id: 'scorebug', label: 'SCOREBUG' },
              { id: 'matchup', label: 'VS LINEUP' },
              { id: 'veto', label: 'MAP VETO' },
              { id: 'bracket', label: 'BRACKET' },
              { id: 'brb', label: 'BREAK' },
              { id: 'winner', label: 'VICTORY' },
            ] as { id: BroadcastSettings['activeOverlay']; label: string }[]
          ).map((sc) => (
            <button
              key={sc.id}
              onClick={() => {
                sfx.playClick();
                onSwitchScene(sc.id);
              }}
              className={`py-1 rounded border font-bold transition ${
                activeOverlay === sc.id
                  ? 'bg-[#ff4655] border-[#ff4655] text-white'
                  : 'bg-[#0b0e15] border-[#202739] text-slate-400 hover:text-white'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
