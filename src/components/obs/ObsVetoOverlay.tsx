import React from 'react';
import { Tournament, Match } from '../../types/tournament';
import { Shield, Swords, Ban, CheckCircle2, Flame } from 'lucide-react';

interface ObsVetoProps {
  tournament: Tournament;
  isPreview?: boolean;
}

const MAP_ACCENTS: Record<string, string> = {
  ascent: 'from-sky-500/25 via-slate-900/90 to-slate-950/95',
  bind: 'from-amber-500/25 via-slate-900/90 to-slate-950/95',
  haven: 'from-emerald-500/25 via-slate-900/90 to-slate-950/95',
  split: 'from-violet-500/25 via-slate-900/90 to-slate-950/95',
  icebox: 'from-cyan-400/25 via-slate-900/90 to-slate-950/95',
  breeze: 'from-teal-400/25 via-slate-900/90 to-slate-950/95',
  fracture: 'from-orange-500/25 via-slate-900/90 to-slate-950/95',
  pearl: 'from-blue-500/25 via-slate-900/90 to-slate-950/95',
  lotus: 'from-fuchsia-500/25 via-slate-900/90 to-slate-950/95',
  sunset: 'from-rose-500/25 via-slate-900/90 to-slate-950/95',
  abyss: 'from-indigo-500/25 via-slate-900/90 to-slate-950/95',
};

export const ObsVetoOverlay: React.FC<ObsVetoProps> = ({
  tournament,
  isPreview = false,
}) => {
  const allMatches: Match[] = tournament.rounds.flatMap((r) => r.matches);
  const activeMatch = allMatches.find((m) => m.id === tournament.activeMatchId) || allMatches[0];
  const vetoSession = tournament.vetoSession;

  const team1 = tournament.teams.find((t) => t.id === activeMatch?.team1Id);
  const team2 = tournament.teams.find((t) => t.id === activeMatch?.team2Id);
  const steps = vetoSession?.steps || [];
  const gridColsClass =
    steps.length <= 3
      ? 'grid-cols-3'
      : steps.length <= 5
        ? 'grid-cols-5'
        : 'grid-cols-7';

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center ${
        isPreview ? 'p-4' : 'p-10 min-h-screen'
      } bg-transparent text-white select-none`}
    >
      <div className="w-full max-w-[1440px] rounded-2xl border border-white/15 bg-[#070910]/92 backdrop-blur-2xl shadow-[0_25px_80px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Top Neon Accent Bar */}
        <div className="h-[3px] w-full bg-gradient-to-r from-[#ff4655] via-[#00f0ff] to-[#ffbe1a]" />

        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-7 py-4 border-b border-white/10 bg-white/[0.02]">
          {/* Team 1 */}
          <div className="flex items-center gap-3 min-w-0">
            {team1?.logo ? (
              <img
                src={team1.logo}
                alt={team1.name}
                className="h-12 w-12 rounded-xl object-contain bg-black/60 p-1.5 border"
                style={{ borderColor: team1.color || '#ff4655' }}
              />
            ) : (
              <div
                className="h-12 w-12 rounded-xl flex items-center justify-center font-teko text-2xl font-bold bg-black/70 border"
                style={{ borderColor: team1?.color || '#ff4655', color: team1?.color || '#ff4655' }}
              >
                {team1?.tag || 'T1'}
              </div>
            )}
            <div className="min-w-0">
              <div className="font-teko text-3xl font-bold uppercase tracking-wider leading-none truncate">
                {team1?.name || 'TEAM 1'}
              </div>
              <div className="text-[11px] font-mono text-slate-400 uppercase tracking-widest">
                {team1?.tag || 'T1'}
              </div>
            </div>
          </div>

          {/* Center Title */}
          <div className="text-center shrink-0 px-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#ff4655]/15 border border-[#ff4655]/40 text-[10px] font-mono font-bold tracking-[0.22em] text-[#ff4655] uppercase mb-1">
              <Flame className="h-3 w-3" /> OFFICIAL MAP VETO
            </div>
            <div className="font-teko text-3xl font-bold uppercase tracking-[0.14em] text-white leading-none">
              {activeMatch?.matchCode || 'MATCH'} • BO{activeMatch?.bestOf || 3}
            </div>
          </div>

          {/* Team 2 */}
          <div className="flex items-center gap-3 min-w-0 justify-end text-right">
            <div className="min-w-0">
              <div className="font-teko text-3xl font-bold uppercase tracking-wider leading-none truncate">
                {team2?.name || 'TEAM 2'}
              </div>
              <div className="text-[11px] font-mono text-slate-400 uppercase tracking-widest">
                {team2?.tag || 'T2'}
              </div>
            </div>
            {team2?.logo ? (
              <img
                src={team2.logo}
                alt={team2.name}
                className="h-12 w-12 rounded-xl object-contain bg-black/60 p-1.5 border"
                style={{ borderColor: team2.color || '#00f0ff' }}
              />
            ) : (
              <div
                className="h-12 w-12 rounded-xl flex items-center justify-center font-teko text-2xl font-bold bg-black/70 border"
                style={{ borderColor: team2?.color || '#00f0ff', color: team2?.color || '#00f0ff' }}
              >
                {team2?.tag || 'T2'}
              </div>
            )}
          </div>
        </div>

        {/* Veto Cards */}
        <div className={`grid ${gridColsClass} gap-3 p-6`}>
          {steps.map((step) => {
            const team = tournament.teams.find((t) => t.id === step.teamId);
            const isBan = step.action === 'ban';
            const isPick = step.action === 'pick';
            const isDecider = step.action === 'decider';
            const mapKey = (step.mapName || '').trim().toLowerCase();
            const mapBg = MAP_ACCENTS[mapKey] || 'from-slate-800/40 via-slate-900/90 to-slate-950/95';

            const borderStyle = step.completed
              ? isBan
                ? 'border-rose-500/60 shadow-[0_0_24px_rgba(244,63,94,0.16)]'
                : isPick
                  ? 'border-[#00f0ff]/70 shadow-[0_0_24px_rgba(0,240,255,0.2)]'
                  : 'border-[#ffbe1a]/80 shadow-[0_0_26px_rgba(255,190,26,0.24)]'
              : 'border-white/10 opacity-65';

            return (
              <div
                key={step.step}
                className={`relative rounded-xl border bg-gradient-to-b ${mapBg} p-4 flex flex-col justify-between min-h-[210px] overflow-hidden ${borderStyle}`}
              >
                {/* Top Action Row */}
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-mono font-bold text-slate-400">
                    #{step.step}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-black uppercase tracking-wider ${
                      isBan
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : isPick
                          ? 'bg-[#00f0ff]/20 text-[#00f0ff] border border-[#00f0ff]/40'
                          : 'bg-[#ffbe1a]/20 text-[#ffbe1a] border border-[#ffbe1a]/40'
                    }`}
                  >
                    {isBan ? <Ban className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                    {step.action}
                  </span>
                </div>

                {/* Map Name */}
                <div className="my-auto text-center py-4">
                  <div
                    className={`font-teko text-4xl font-bold uppercase tracking-wider leading-none ${
                      isBan && step.completed ? 'line-through text-rose-200/60' : 'text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]'
                    }`}
                  >
                    {step.mapName || 'TBD'}
                  </div>
                </div>

                {/* Team & Side */}
                <div className="space-y-1.5 text-center border-t border-white/10 pt-2.5">
                  <div
                    className="text-xs font-mono font-black uppercase tracking-widest truncate"
                    style={{ color: team?.color || (isDecider ? '#ffbe1a' : '#94a3b8') }}
                  >
                    {team?.tag || (isDecider ? 'DECIDER' : 'PENDING')}
                  </div>

                  {step.selectedSide && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-[10px] font-mono font-bold text-emerald-300 uppercase">
                      {step.selectedSide === 'atk' ? (
                        <Swords className="h-3 w-3" />
                      ) : (
                        <Shield className="h-3 w-3" />
                      )}
                      {step.selectedSide === 'atk' ? 'ATTACK' : 'DEFENSE'}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer / Agent Bans */}
        <div className="px-6 py-3 border-t border-white/10 bg-black/40 flex flex-wrap items-center justify-center gap-2">
          {vetoSession?.agentBans && vetoSession.agentBans.length > 0 ? (
            <>
              <span className="font-mono text-[10px] font-black uppercase tracking-widest text-rose-400 mr-2">
                AGENT BANS:
              </span>
              {vetoSession.agentBans.map((b, i) => {
                const t = tournament.teams.find((tm) => tm.id === b.teamId);
                return (
                  <span
                    key={`${b.agentName}-${i}`}
                    className="px-2.5 py-0.5 rounded bg-black/60 border border-rose-500/40 font-mono text-xs font-bold text-white"
                  >
                    <span style={{ color: t?.color || '#ff4655' }}>{t?.tag || 'T'}</span>: {b.agentName}
                  </span>
                );
              })}
            </>
          ) : (
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-slate-400">
              {tournament.name} • VCT BROADCAST VETO
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
