import React, { useEffect } from 'react';
import { Tournament, AuctionPlayer } from '../../types/tournament';
import { Gavel, TrendingUp, Sparkles, Trophy, Users, Shield, Crown } from 'lucide-react';
import confetti from 'canvas-confetti';

interface ObsAuctionProps {
  tournament: Tournament;
  isPreview?: boolean;
}

export const ObsAuctionOverlay: React.FC<ObsAuctionProps> = ({
  tournament,
  isPreview = false,
}) => {
  const auction = tournament.auctionState;
  const xmdDraft = auction?.xmdDraft;

  // Resolve active XMD athlete or default to first available unsold player
  const activeXmdPlayer = xmdDraft
    ? (xmdDraft.activePlayerId !== null && xmdDraft.activePlayerId !== undefined
        ? xmdDraft.players.find((p) => p.id === xmdDraft.activePlayerId)
        : xmdDraft.players.find((p) => !p.sold) || xmdDraft.players[0])
    : null;

  const activeCaptain = xmdDraft?.leadingCaptainId
    ? xmdDraft.captains.find((c) => c.id === xmdDraft.leadingCaptainId)
    : null;

  const legacyPlayer = auction?.players.find((p) => p.id === auction?.currentPlayerId) || auction?.players[0];
  const legacyLeadingTeam = tournament.teams.find((t) => t.id === auction?.leadingTeamId);

  const isXmd = Boolean(xmdDraft);
  const playerName = activeXmdPlayer ? activeXmdPlayer.name : legacyPlayer?.ign || 'Athletes on Stage';
  const playerAlias = activeXmdPlayer?.alias;
  const playerTier = activeXmdPlayer ? activeXmdPlayer.tier : legacyPlayer?.category || 'Platinum';
  const playerRole = activeXmdPlayer ? activeXmdPlayer.role : legacyPlayer?.role || 'Flex';
  const playerMap = activeXmdPlayer ? activeXmdPlayer.favMap : 'Lotus';
  const basePriceDisplay = activeXmdPlayer 
    ? `${activeXmdPlayer.base} PTS` 
    : `${legacyPlayer?.basePrice || 200} PTS`;

  const currentBid = xmdDraft ? xmdDraft.currentBid : auction?.currentBid || 0;
  const currentBidDisplay = `${currentBid} PTS`;
  const leaderName = activeCaptain ? activeCaptain.name : legacyLeadingTeam ? `[${legacyLeadingTeam.tag}] ${legacyLeadingTeam.name}` : null;
  const callCount = xmdDraft?.callCount ?? 0;

  const cardImageUrl = activeXmdPlayer
    ? `https://tournament.xmdofficial.in/player%20card/${activeXmdPlayer.image}`
    : legacyPlayer?.avatar || 'https://tournament.xmdofficial.in/player%20card/NANDU.png';

  const isSold = auction?.status === 'sold' || callCount >= 3;

  useEffect(() => {
    if (!isPreview && isSold) {
      confetti({
        particleCount: 140,
        spread: 90,
        origin: { y: 0.55 },
        colors: ['#ff4655', '#00f0ff', '#ffbe1a', '#ffffff'],
      });
    }
  }, [isSold, isPreview]);

  return (
    <div className={`w-full h-full min-h-screen flex flex-col justify-between ${isPreview ? 'p-4' : 'p-6 sm:p-10'} bg-[#0a0d14] text-[#ece8e1] select-none font-sans relative overflow-hidden`}>
      {/* Dynamic Background Gradients */}
      <div className="absolute top-0 left-0 w-[600px] h-[600px] bg-[#ff4655]/12 rounded-full blur-[140px] pointer-events-none -translate-x-1/3 -translate-y-1/3" />
      <div className="absolute bottom-0 right-0 w-[600px] h-[600px] bg-[#00f0ff]/10 rounded-full blur-[140px] pointer-events-none translate-x-1/3 translate-y-1/3" />
      <div className="absolute inset-0 bg-radial from-transparent via-[#090b10]/80 to-[#05070a] pointer-events-none" />

      {/* 1. TOP BROADCAST HEADER (VCT Style) */}
      <header className="relative z-10 flex items-center justify-between border-b-2 border-[#ff4655] pb-4 mb-3">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded bg-[#ff4655]/20 border-2 border-[#ff4655]/50 text-[#ff4655] shadow-[0_0_20px_rgba(255,70,85,0.3)]">
            <Gavel className="h-7 w-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold tracking-widest text-[#ffbe1a] uppercase">
                XMD VALORANT TOURNAMENT // OFFICIAL SQUAD DRAFT
              </span>
              <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-white/10 text-slate-300">
                SRB STUDIOS PRODUCTION
              </span>
            </div>
            <h1 className="font-teko text-4xl sm:text-5xl uppercase tracking-wider text-white leading-none mt-0.5">
              VALORANT <span className="text-[#ff4655]">AUCTION BROADCAST</span>
            </h1>
          </div>
        </div>

        {/* Live Call Protocol Status Badge */}
        <div className="text-right flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest">CALL STATUS</span>
            <div className={`rounded px-5 py-2 font-teko text-2xl sm:text-3xl tracking-widest uppercase border-2 shadow-xl transition-all ${
              isSold
                ? 'bg-[#ff4655] text-white border-[#ff4655] shadow-red-500/50 animate-bounce'
                : callCount === 2
                ? 'bg-[#ff7b00] text-white border-[#ff7b00] animate-pulse shadow-orange-500/40'
                : callCount === 1
                ? 'bg-[#ffbe1a] text-black border-[#ffbe1a] shadow-amber-500/30'
                : leaderName
                ? 'bg-[#00f0ff]/20 text-[#00f0ff] border-[#00f0ff] shadow-cyan-500/30'
                : 'bg-black/60 text-[#ece8e1] border-[#2c3e50]'
            }`}>
              {isSold 
                ? '🎉 HAMMER DOWN: SOLD!' 
                : callCount === 2 
                ? 'GOING TWICE... FINAL CALL' 
                : callCount === 1 
                ? 'GOING ONCE...' 
                : leaderName 
                ? 'BIDDING ACTIVE' 
                : 'AWAITING OPENING BID'}
            </div>
          </div>
        </div>
      </header>

      {/* 2. MAIN BROADCAST SHOWCASE (Fills the canvas, zero wasted space) */}
      <main className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 items-stretch my-auto py-2">
        {/* Left Side: Athlete Spotlight Card Showcase (7 cols) */}
        <div className="lg:col-span-7 bg-[#111722]/90 border-2 border-[#2c3e50] rounded-xl p-5 shadow-2xl relative flex flex-col justify-between overflow-hidden">
          <div className="absolute top-0 left-0 w-2 h-full bg-[#ff4655]" />

          {/* Top Bar on Card Frame */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-rajdhani font-bold uppercase px-3 py-1 rounded border-2 ${
                playerTier === 'Platinum' ? 'text-[#00f0ff] border-[#00f0ff] bg-[#00f0ff]/15 shadow-[0_0_15px_rgba(0,240,255,0.3)]' :
                playerTier === 'Gold' ? 'text-[#ffbe1a] border-[#ffbe1a] bg-[#ffbe1a]/15 shadow-[0_0_15px_rgba(255,190,26,0.3)]' :
                playerTier === 'Silver' ? 'text-[#b8c6db] border-[#b8c6db] bg-[#b8c6db]/15' :
                playerTier === 'Bronze' ? 'text-[#cd7f32] border-[#cd7f32] bg-[#cd7f32]/15' :
                'text-[#707b89] border-[#707b89] bg-[#707b89]/15'
              }`}>
                {playerTier} TIER ATHLETE
              </span>
              <span className="text-xs font-mono text-slate-400 bg-black/40 px-2.5 py-1 rounded border border-white/5">
                BASE: <strong className="text-white">{basePriceDisplay}</strong>
              </span>
            </div>

            <div className="text-xs font-mono text-slate-400 flex items-center gap-2">
              <span>FAV MAP: <strong className="text-white uppercase">{playerMap}</strong></span>
              <span>•</span>
              <span>ROLE: <strong className="text-[#00f0ff] uppercase">{playerRole}</strong></span>
            </div>
          </div>

          {/* Player Card Image Frame (Generous scale, crystal clear) */}
          <div className="flex-1 w-full min-h-[380px] max-h-[520px] bg-black/50 rounded-lg border border-white/10 p-2 flex items-center justify-center relative overflow-hidden group">
            <img
              src={cardImageUrl}
              alt={playerName}
              className="w-full h-full object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.9)]"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          </div>

          {/* Athlete Title & Meta Bar */}
          <div className="border-t border-[#2c3e50] pt-3 mt-3 flex items-center justify-between">
            <div>
              <div className="font-teko text-4xl sm:text-5xl uppercase tracking-wider text-white leading-none flex items-baseline gap-2">
                <span>{playerName}</span>
                {playerAlias && playerAlias !== playerName && (
                  <span className="text-2xl sm:text-3xl text-[#00f0ff] font-semibold">({playerAlias})</span>
                )}
              </div>
              <div className="text-xs font-rajdhani text-[#8b978f] mt-0.5">
                TACTICAL PROFILE: {playerRole} • SIGNATURE MAP: {playerMap} • LOT BASE: {basePriceDisplay}
              </div>
            </div>

            <div className="text-right">
              <span className="text-[10px] font-mono text-slate-500 uppercase block">CURRENT LOT STATUS</span>
              <span className="font-teko text-2xl text-[#ffbe1a] uppercase leading-none">
                {isSold ? 'SOLD OUT' : 'ON STAGE NOW'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Side: High Bids & Captains Grid (5 cols) */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
          {/* Big Current Standing Bid Board */}
          <div className="rounded-xl border-2 border-[#2c3e50] bg-[#111722]/95 p-6 sm:p-8 shadow-[0_0_60px_rgba(255,70,85,0.2)] text-center relative overflow-hidden flex flex-col justify-center">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#ff4655] to-transparent" />

            <div className="text-xs sm:text-sm font-rajdhani font-bold uppercase tracking-widest text-[#8b978f] flex items-center justify-center gap-2 mb-1">
              <TrendingUp className="h-4 w-4 text-[#ff4655]" />
              CURRENT STANDING BID
            </div>

            {/* Giant Bid Number */}
            <div className="font-teko text-7xl sm:text-8xl md:text-9xl font-bold text-[#ff4655] leading-none my-1 drop-shadow-[0_0_40px_rgba(255,70,85,0.7)] tracking-wider">
              {currentBidDisplay}
            </div>

            {/* Highest Bidder Pill */}
            {leaderName ? (
              <div className="inline-flex items-center justify-center gap-2.5 rounded-lg bg-black/70 px-5 py-2.5 border-2 border-[#00f0ff] mx-auto mt-2 shadow-[0_0_25px_rgba(0,240,255,0.3)] animate-pulse">
                <Crown className="h-5 w-5 text-[#ffbe1a]" />
                <span className="font-rajdhani text-xl sm:text-2xl font-bold text-[#00f0ff] uppercase tracking-wider">
                  HIGHEST BIDDER: {leaderName}
                </span>
              </div>
            ) : (
              <div className="text-xs sm:text-sm font-rajdhani text-slate-400 mt-2 uppercase tracking-wider">
                BASE PRICE: <strong className="text-white font-bold">{basePriceDisplay}</strong> • AWAITING FIRST CAPTAIN BID
              </div>
            )}

            {/* 3 Call Pips Row (Big, readable, animated) */}
            <div className="flex justify-center items-center gap-3 mt-6">
              <div className="flex-1 flex flex-col items-center">
                <div className={`w-full h-3 rounded transition-all duration-300 ${
                  callCount >= 1 ? 'bg-[#ffbe1a] shadow-[0_0_15px_#ffbe1a]' : 'bg-white/10'
                }`} />
                <span className="text-[10px] font-mono text-slate-400 mt-1 uppercase">CALL 1 (ONCE)</span>
              </div>

              <div className="flex-1 flex flex-col items-center">
                <div className={`w-full h-3 rounded transition-all duration-300 ${
                  callCount >= 2 ? 'bg-[#ff7b00] shadow-[0_0_15px_#ff7b00]' : 'bg-white/10'
                }`} />
                <span className="text-[10px] font-mono text-slate-400 mt-1 uppercase">CALL 2 (TWICE)</span>
              </div>

              <div className="flex-1 flex flex-col items-center">
                <div className={`w-full h-3 rounded transition-all duration-300 ${
                  callCount >= 3 ? 'bg-[#ff4655] shadow-[0_0_20px_#ff4655]' : 'bg-white/10'
                }`} />
                <span className="text-[10px] font-mono text-slate-400 mt-1 uppercase">CALL 3 (SOLD)</span>
              </div>
            </div>
          </div>

          {/* 4 Captains Grid (Spacious 2x2 Layout with clear budgets & slots) */}
          <div className="space-y-2 flex-1 flex flex-col justify-end">
            <div className="flex items-center justify-between text-xs font-rajdhani font-bold uppercase tracking-wider text-slate-400 px-1">
              <span>FRANCHISE BUDGETS & SQUAD SLOTS</span>
              <span className="text-[#ffbe1a]">PURSE: 1,000 PTS MAX</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(xmdDraft?.captains || [
                { id: 'c1', name: 'DEVILDOM', rank: 'Silver 3', budget: 1000, slots: 5 },
                { id: 'c2', name: 'LORD MAHENDRA', rank: 'Bronze 1', budget: 1000, slots: 5 },
                { id: 'c3', name: 'AEGON XD', rank: 'Bronze 2', budget: 1000, slots: 5 },
                { id: 'c4', name: 'DOMINIC', rank: 'Bronze 1', budget: 1000, slots: 5 },
              ]).map((c) => {
                const isLeading = xmdDraft?.leadingCaptainId === c.id;
                const filledSlots = 6 - c.slots;

                return (
                  <div
                    key={c.id}
                    className={`rounded-lg p-3.5 border-2 transition-all flex flex-col justify-between ${
                      isLeading
                        ? 'bg-[#17222e] border-[#00f0ff] shadow-[0_0_20px_rgba(0,240,255,0.25)] scale-[1.02]'
                        : 'bg-[#10141d]/90 border-[#272d3f] hover:border-slate-500'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-rajdhani font-bold text-base text-white truncate max-w-[150px]">
                          {c.name}
                        </span>
                        {isLeading && (
                          <span className="text-[9px] font-mono font-bold text-[#00f0ff] uppercase px-1.5 py-0.2 rounded bg-[#00f0ff]/15 border border-[#00f0ff]/40">
                            LEADING
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {c.rank || 'Franchise Captain'}
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-2 mt-2 flex items-baseline justify-between">
                      <div className="font-teko text-3xl font-bold text-[#ffbe1a] leading-none">
                        {c.budget} <span className="text-xs font-sans text-slate-400">PTS</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-300">
                        <strong className="text-white">{filledSlots}/6</strong> Roster
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* 3. BOTTOM STREAM TICKER FOOTER */}
      <footer className="relative z-10 border-t-2 border-[#2c3e50] pt-3 mt-2 flex flex-wrap items-center justify-between text-xs font-rajdhani font-semibold text-[#8b978f] gap-3">
        <div className="flex items-center gap-3">
          <span className="text-white font-bold uppercase tracking-wider bg-[#ff4655] text-black px-2 py-0.5 rounded text-[10px]">
            OFFICIAL DRAFT PROTOCOL
          </span>
          <span>4 FRANCHISES • 1,000 PTS PURSE PER TEAM • BASE VALUES: PLAT 200, GOLD 140, SILVER 80, BRONZE 40, IRON 20</span>
        </div>
        <div className="text-[#ffbe1a] font-bold uppercase tracking-wider font-mono text-[11px]">
          XMD REALM // BROADCAST OS POWERED BY SRB STUDIOS
        </div>
      </footer>
    </div>
  );
};
