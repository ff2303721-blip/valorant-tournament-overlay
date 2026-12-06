import React, { useState, useEffect } from 'react';
import { Tournament } from '../../types/tournament';
import { Clock, Radio, Calendar, Trophy } from 'lucide-react';

interface ObsBreakProps {
  tournament: Tournament;
  isPreview?: boolean;
}

export const ObsBreakOverlay: React.FC<ObsBreakProps> = ({
  tournament,
  isPreview = false,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(600);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Find upcoming scheduled matches
  const upcomingMatches = tournament.rounds
    .flatMap((r) => r.matches)
    .filter((m) => m.status === 'scheduled')
    .slice(0, 3);

  return (
    <div
      className={`relative w-full h-full flex flex-col justify-between overflow-hidden ${isPreview ? 'p-4' : 'p-12 min-h-screen'} bg-[#06080f] text-white select-none`}
      style={{
        backgroundImage:
          'radial-gradient(circle at 15% 20%, rgba(0, 240, 255, 0.16), transparent 42%), radial-gradient(circle at 85% 80%, rgba(255, 43, 58, 0.18), transparent 45%), linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 100% 100%, 48px 48px, 48px 48px',
      }}
    >
      {/* Top Banner */}
      <div className="flex items-center justify-between border-b border-cyan-500/30 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400 font-bold border border-cyan-500/40">
            <Radio className="h-5 w-5 animate-pulse text-red-500" />
          </div>
          <div>
            <span className="font-mono text-xs font-bold tracking-widest text-cyan-400">
              OFFICIAL BROADCAST STREAM
            </span>
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight">
              {tournament.name}
            </h2>
          </div>
        </div>

        <div className="text-right">
          <span className="rounded bg-red-500/20 px-3 py-1 font-mono text-xs font-bold text-red-400 border border-red-500/40">
            LIVE BROADCAST PAUSED
          </span>
        </div>
      </div>

      {/* Center Countdown Display */}
      <div className="my-auto flex flex-col items-center justify-center text-center">
        <img
          src="/ndl-logo.gif"
          alt="NDL"
          className="h-32 w-32 sm:h-40 sm:w-40 object-contain mx-auto mb-4 drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]"
        />
        <div className="text-xs sm:text-sm font-mono font-bold tracking-widest text-cyan-400 uppercase mb-2">
          {tournament.broadcast.breakTitle || 'STARTING SOON // MATCH RESUMES IN'}
        </div>

        <div className="font-mono text-6xl sm:text-8xl font-black tracking-tighter text-white drop-shadow-[0_0_35px_rgba(0,240,255,0.4)]">
          {formatCountdown(secondsLeft)}
        </div>

        <div className="mt-4 flex items-center gap-2 text-slate-400 text-xs font-mono">
          <Clock className="h-4 w-4 text-cyan-400" />
          <span>STATION: MAIN ARENA ALPHA // LIVE ON STAGE</span>
        </div>
      </div>

      {/* Upcoming Matches Preview Grid */}
      <div className="border-t border-slate-800/80 pt-4">
        <div className="text-[11px] font-mono font-bold uppercase text-slate-400 mb-2 flex items-center gap-1.5">
          <Calendar className="h-4 w-4 text-purple-400" /> UPCOMING MATCH SCHEDULE:
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {upcomingMatches.map((m) => {
            const t1 = tournament.teams.find((t) => t.id === m.team1Id);
            const t2 = tournament.teams.find((t) => t.id === m.team2Id);
            return (
              <div key={m.id} className="rounded-xl border border-slate-800 bg-[#0c101c]/80 p-3">
                <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-1">
                  <span className="text-cyan-400 font-bold">{m.matchCode}</span>
                  <span>{m.scheduledTime || 'TBD'}</span>
                </div>
                <div className="font-bold text-xs text-white truncate">
                  {t1?.name || 'TBD'} <span className="text-cyan-400 text-[10px]">VS</span> {t2?.name || 'TBD'}
                </div>
                <div className="text-[10px] font-mono text-slate-500 mt-1">
                  {m.station} • BO{m.bestOf}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
