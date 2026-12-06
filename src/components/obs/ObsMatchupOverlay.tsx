import React from 'react';
import { Tournament, Match } from '../../types/tournament';

interface ObsMatchupProps {
  tournament: Tournament;
  isPreview?: boolean;
}

const AGENT_PORTRAITS = [
  { name: 'Jett', url: 'https://media.valorant-api.com/agents/add6443a-41bd-e414-f6ad-e58d267f4e95/fullportrait.png' },
  { name: 'Chamber', url: 'https://media.valorant-api.com/agents/22697a3d-45bf-8dd7-4fec-84a9e28c69d7/fullportrait.png' },
  { name: 'Reyna', url: 'https://media.valorant-api.com/agents/a3bfb853-43b2-7238-a4f1-ad90e9e42bcc/fullportrait.png' },
  { name: 'Omen', url: 'https://media.valorant-api.com/agents/8e253930-4c05-31dd-1b6c-968525494517/fullportrait.png' },
  { name: 'Raze', url: 'https://media.valorant-api.com/agents/f94c3b30-42be-e959-889c-5aa313dba261/fullportrait.png' },
  { name: 'Sova', url: 'https://media.valorant-api.com/agents/320b2a48-4d9b-a075-30f1-1f93a9b638fa/fullportrait.png' },
  { name: 'Phoenix', url: 'https://media.valorant-api.com/agents/eb93336a-449b-9c1b-0a54-a891f7921d69/fullportrait.png' },
  { name: 'Cypher', url: 'https://media.valorant-api.com/agents/117ed9e3-49f3-6512-3ccf-0cada7e3823b/fullportrait.png' },
  { name: 'Neon', url: 'https://media.valorant-api.com/agents/bb2a4828-46eb-8cd1-e765-15848195d751/fullportrait.png' },
  { name: 'Viper', url: 'https://media.valorant-api.com/agents/707eab51-4836-f488-046a-cda6bf494859/fullportrait.png' },
];

export const ObsMatchupOverlay: React.FC<ObsMatchupProps> = ({
  tournament,
  isPreview = false,
}) => {
  const allMatches: Match[] = tournament.rounds.flatMap((r) => r.matches);
  const matchIdx = Math.max(0, allMatches.findIndex((m) => m.id === tournament.activeMatchId));
  const activeMatch = allMatches[matchIdx] || allMatches[0];
  const activeRound = tournament.rounds.find((r) => r.id === activeMatch?.roundId);

  const leftAgent = AGENT_PORTRAITS[(matchIdx * 2) % AGENT_PORTRAITS.length];
  const rightAgent = AGENT_PORTRAITS[(matchIdx * 2 + 1) % AGENT_PORTRAITS.length];

  const team1 = tournament.teams.find((t) => t.id === activeMatch?.team1Id);
  const team2 = tournament.teams.find((t) => t.id === activeMatch?.team2Id);

  return (
    <div
      className={`relative w-full overflow-hidden select-none text-white flex flex-col items-center justify-center ${
        isPreview ? 'h-full min-h-[360px]' : 'h-screen w-screen'
      } bg-[#06080e]`}
      style={{ containerType: 'inline-size' }}
    >
      {/* Atmospheric Cyan vs Crimson Arena Glows */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 18% 50%, rgba(0, 240, 255, 0.22), transparent 45%), radial-gradient(circle at 82% 50%, rgba(255, 43, 58, 0.24), transparent 45%), radial-gradient(circle at 50% 15%, rgba(255, 70, 85, 0.18), transparent 40%)',
        }}
      />

      {/* Left Agent */}
      <img
        src={leftAgent.url}
        alt={leftAgent.name}
        className="absolute left-[-4cqw] bottom-[-4cqw] h-[95%] object-contain pointer-events-none opacity-85 drop-shadow-[0_0_35px_rgba(0,240,255,0.45)]"
      />

      {/* Right Agent */}
      <img
        src={rightAgent.url}
        alt={rightAgent.name}
        className="absolute right-[-4cqw] bottom-[-4cqw] h-[95%] object-contain pointer-events-none opacity-85 drop-shadow-[0_0_35px_rgba(255,43,58,0.45)]"
      />

      {/* Top V-Shaped Red Accent Frame */}
      <div className="relative z-10 flex flex-col items-center mb-[3cqw]">
        <div className="text-[0.9cqw] font-mono font-bold uppercase tracking-[0.35em] text-slate-300 mb-[0.3cqw]">
          {tournament.name || 'VALORANT TOURNAMENT'}
        </div>
        <div
          className="font-teko font-black italic uppercase tracking-[0.08em] text-white leading-none drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]"
          style={{ fontSize: '4.8cqw' }}
        >
          MATCH {activeMatch?.matchCode || ''}
        </div>
        <div
          className="mt-[0.4cqw] px-[2.4cqw] py-[0.25cqw] bg-[#ff2b3a] font-mono font-black uppercase tracking-[0.25em] text-white shadow-[0_0_24px_rgba(255,43,58,0.7)]"
          style={{
            fontSize: '0.85cqw',
            clipPath: 'polygon(6% 0, 94% 0, 100% 100%, 0 100%)',
          }}
        >
          {activeRound?.name || `BEST OF ${activeMatch?.bestOf || 3}`}
        </div>
      </div>

      {/* Center TEAM 1  VS  TEAM 2 Chamfered Neon Banners */}
      <div className="relative z-20 flex items-center justify-center gap-[2.2cqw] w-full px-[6cqw]">
        {/* TEAM 1 Banner (Cyan) */}
        <div
          className="flex-1 max-w-[34cqw] flex items-center justify-between px-[2cqw] py-[1.2cqw] border-2 bg-[#07131a]/90 backdrop-blur-md"
          style={{
            borderColor: '#00f0ff',
            boxShadow: '0 0 35px rgba(0, 240, 255, 0.35), inset 0 0 20px rgba(0, 240, 255, 0.12)',
            clipPath: 'polygon(4% 0, 96% 0, 100% 50%, 96% 100%, 4% 100%, 0 50%)',
          }}
        >
          {team1?.logo && (
            <img
              src={team1.logo}
              alt={team1.name}
              className="object-contain shrink-0 drop-shadow-[0_0_10px_rgba(0,240,255,0.5)]"
              style={{ width: '4.5cqw', height: '4.5cqw' }}
            />
          )}
          <div className="flex-1 text-center px-[1cqw] min-w-0">
            <div
              className="font-teko font-black italic uppercase tracking-wider text-white leading-tight"
              style={{ fontSize: '2.6cqw' }}
            >
              {team1?.name || team1?.tag || 'TEAM 1'}
            </div>
          </div>
        </div>

        {/* Center VS */}
        <div
          className="font-teko font-black italic text-white leading-none shrink-0 drop-shadow-[0_0_25px_rgba(255,43,58,0.85)]"
          style={{ fontSize: '5.5cqw' }}
        >
          VS
        </div>

        {/* TEAM 2 Banner (Crimson) */}
        <div
          className="flex-1 max-w-[34cqw] flex items-center justify-between px-[2cqw] py-[1.2cqw] border-2 bg-[#1a070c]/90 backdrop-blur-md"
          style={{
            borderColor: '#ff2b3a',
            boxShadow: '0 0 35px rgba(255, 43, 58, 0.35), inset 0 0 20px rgba(255, 43, 58, 0.12)',
            clipPath: 'polygon(4% 0, 96% 0, 100% 50%, 96% 100%, 4% 100%, 0 50%)',
          }}
        >
          <div className="flex-1 text-center px-[1cqw] min-w-0">
            <div
              className="font-teko font-black italic uppercase tracking-wider text-white leading-tight"
              style={{ fontSize: '2.6cqw' }}
            >
              {team2?.name || team2?.tag || 'TEAM 2'}
            </div>
          </div>
          {team2?.logo && (
            <img
              src={team2.logo}
              alt={team2.name}
              className="object-contain shrink-0 drop-shadow-[0_0_10px_rgba(255,43,58,0.5)]"
              style={{ width: '4.5cqw', height: '4.5cqw' }}
            />
          )}
        </div>
      </div>

      {/* Bottom Best-Of & Maps Pill */}
      <div
        className="relative z-20 mt-[3cqw] px-[2cqw] py-[0.4cqw] rounded-full border border-white/15 bg-black/70 font-mono uppercase tracking-[0.22em] text-slate-300"
        style={{ fontSize: '0.75cqw' }}
      >
        BO{activeMatch?.bestOf || 3} • {(activeMatch?.maps || []).map((m) => m.mapName).join('  /  ')}
      </div>
    </div>
  );
};
