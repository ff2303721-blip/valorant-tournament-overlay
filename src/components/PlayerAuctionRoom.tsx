import React, { useState, useEffect } from 'react';
import { 
  Gavel, 
  Tv, 
  RotateCcw, 
  Sparkles, 
  Volume2, 
  VolumeX, 
  Trophy, 
  Users, 
  Shield, 
  CheckCircle2, 
  Trash2,
  Plus,
  UserPlus,
  ShieldPlus,
  Search,
  Clock,
  Zap,
  ChevronRight,
  Flame,
  Crown,
  Eye,
  Radio,
  Award
} from 'lucide-react';
import { Tournament, AuctionCaptain, XmdDraftPlayer, AuctionState } from '../types/tournament';
import { DEFAULT_XMD_CAPTAINS, DEFAULT_XMD_PLAYERS, NDL_64_PLAYERS } from '../data/defaultTournaments';
import { sfx } from '../utils/soundEffects';
import confetti from 'canvas-confetti';

interface PlayerAuctionRoomProps {
  tournament: Tournament;
  onUpdateTournament: (tournament: Tournament) => void;
  onUpdateBroadcastTicker: (ticker: string) => void;
}

export const PlayerAuctionRoom: React.FC<PlayerAuctionRoomProps> = ({
  tournament,
  onUpdateTournament,
  onUpdateBroadcastTicker,
}) => {
  const existingXmd = tournament.auctionState?.xmdDraft;
  
  // 3 Distinct Aesthetic & Structural Themes:
  // 'ndl': Official NDL Valorant Tournament (valorant.ndlesports.in tactical spec)
  // 'ipl': IPL Mega Auction Broadcast Arena (TV Studio Stage)
  // 'cyber': Cyber Neo-Glass (Holographic Quantum HUD)
  const [theme, setTheme] = useState<'ndl' | 'ipl' | 'cyber'>('ndl');

  const [captains, setCaptains] = useState<AuctionCaptain[]>(() => {
    return existingXmd?.captains?.length ? existingXmd.captains : DEFAULT_XMD_CAPTAINS;
  });

  const [players, setPlayers] = useState<XmdDraftPlayer[]>(() => {
    return existingXmd?.players?.length ? existingXmd.players : DEFAULT_XMD_PLAYERS;
  });

  const [activePlayerId, setActivePlayerId] = useState<number | null>(() => {
    return existingXmd?.activePlayerId ?? null;
  });

  const [currentBid, setCurrentBid] = useState<number>(() => {
    return existingXmd?.currentBid ?? 0;
  });

  const [leadingCaptainId, setLeadingCaptainId] = useState<string | null>(() => {
    return existingXmd?.leadingCaptainId ?? null;
  });

  const [increment, setIncrement] = useState<number>(() => {
    return existingXmd?.increment ?? 50;
  });

  const [callCount, setCallCount] = useState<number>(() => {
    return existingXmd?.callCount ?? 0;
  });

  const [soundEnabled, setSoundEnabled] = useState(sfx.isEnabled());
  const [tierFilter, setTierFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [timerSeconds, setTimerSeconds] = useState<number>(15);
  const [timerActive, setTimerActive] = useState<boolean>(false);

  // Active Player object
  const activePlayer = players.find((p) => p.id === activePlayerId) || null;
  const leadingCaptain = captains.find((c) => c.id === leadingCaptainId) || null;

  // Sync state to parent and broadcast
  const syncToTournament = (
    c: AuctionCaptain[],
    p: XmdDraftPlayer[],
    actId: number | null,
    bid: number,
    leadId: string | null,
    inc: number,
    calls: number
  ) => {
    const defaultAuction: AuctionState = {
      enabled: true,
      currency: 'PTS',
      defaultBudget: 5000,
      minSquadSize: 5,
      maxSquadSize: 6,
      status: 'idle',
      currentBid: 0,
      bidIncrement: 50,
      timerSeconds: 15,
      timerRunning: false,
      bids: [],
      players: [],
      purses: {},
    };
    const updatedState: AuctionState = {
      ...(tournament.auctionState || defaultAuction),
      xmdDraft: {
        captains: c,
        players: p,
        activePlayerId: actId,
        currentBid: bid,
        leadingCaptainId: leadId,
        increment: inc,
        callCount: calls,
      },
    };

    onUpdateTournament({
      ...tournament,
      auctionState: updatedState,
      updatedAt: new Date().toISOString(),
    });
  };

  // Timer Countdown
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (timerActive && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            setTimerActive(false);
            sfx.playCountdownBeep(true);
            return 0;
          }
          if (prev <= 4) {
            sfx.playCountdownBeep(false);
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timerActive, timerSeconds]);

  const startTimer = (seconds: number = 15) => {
    sfx.playClick();
    setTimerSeconds(seconds);
    setTimerActive(true);
  };

  const handleSelectPlayer = (player: XmdDraftPlayer) => {
    if (player.sold) return;
    sfx.playScoreUp();
    setActivePlayerId(player.id);
    setCurrentBid(player.base);
    setLeadingCaptainId(null);
    setCallCount(0);
    setTimerSeconds(15);
    setTimerActive(true);

    onUpdateBroadcastTicker(
      `🎯 SPOTLIGHT: ${player.name.toUpperCase()} (Base: ${player.base} PTS) is now ON THE AUCTION BLOCK!`
    );

    syncToTournament(captains, players, player.id, player.base, null, increment, 0);
  };

  const handlePlaceBid = (captainId: string) => {
    if (!activePlayer) return;
    const bidder = captains.find((c) => c.id === captainId);
    if (!bidder) return;

    const nextBid = leadingCaptainId ? currentBid + increment : currentBid;
    if (bidder.budget < nextBid) {
      alert(`⚠️ ${bidder.name} doesn't have enough budget! (Needs: ${nextBid} PTS, Has: ${bidder.budget} PTS)`);
      return;
    }

    if (bidder.slots <= 0) {
      alert(`⚠️ ${bidder.name}'s roster is already full!`);
      return;
    }

    sfx.playScoreUp();
    setCurrentBid(nextBid);
    setLeadingCaptainId(captainId);
    setCallCount(0);
    setTimerSeconds(15);
    setTimerActive(true);

    onUpdateBroadcastTicker(
      `🔥 NEW HIGH BID: ${bidder.name.toUpperCase()} bids ${nextBid} PTS for ${activePlayer.name.toUpperCase()}!`
    );

    syncToTournament(captains, players, activePlayer.id, nextBid, captainId, increment, 0);
  };

  const handleAdvanceCall = () => {
    if (!activePlayer || !leadingCaptain) return;
    const nextCall = callCount + 1;

    if (nextCall === 1) {
      sfx.playGoingWarning('once');
      setCallCount(1);
      onUpdateBroadcastTicker(`⚠️ GOING ONCE: ${currentBid} PTS by ${leadingCaptain.name.toUpperCase()} for ${activePlayer.name}!`);
      syncToTournament(captains, players, activePlayer.id, currentBid, leadingCaptainId, increment, 1);
    } else if (nextCall === 2) {
      sfx.playGoingWarning('twice');
      setCallCount(2);
      onUpdateBroadcastTicker(`🚨 GOING TWICE: ${currentBid} PTS by ${leadingCaptain.name.toUpperCase()} for ${activePlayer.name}! Any higher bids?`);
      syncToTournament(captains, players, activePlayer.id, currentBid, leadingCaptainId, increment, 2);
    } else {
      handleSellCurrentPlayer();
    }
  };

  const handleSellCurrentPlayer = () => {
    if (!activePlayer || !leadingCaptain) return;

    sfx.playGavel();
    sfx.playVictory();

    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 },
      colors: theme === 'ipl' 
        ? ['#f59e0b', '#fbbf24', '#38bdf8', '#ffffff', '#10b981'] 
        : theme === 'cyber'
        ? ['#06b6d4', '#8b5cf6', '#ec4899', '#ffffff']
        : ['#ff4655', '#ffffff', '#111111', '#bd1522'],
    });

    const updatedCaptains = captains.map((c) => {
      if (c.id === leadingCaptain.id) {
        return {
          ...c,
          budget: c.budget - currentBid,
          slots: c.slots - 1,
          roster: [...c.roster, `${activePlayer.name} (${currentBid} pts)`],
        };
      }
      return c;
    });

    const updatedPlayers = players.map((p) => {
      if (p.id === activePlayer.id) {
        return {
          ...p,
          sold: true,
          soldTo: leadingCaptain.name,
          soldPrice: currentBid,
        };
      }
      return p;
    });

    setCaptains(updatedCaptains);
    setPlayers(updatedPlayers);
    setActivePlayerId(null);
    setCurrentBid(0);
    setLeadingCaptainId(null);
    setCallCount(0);
    setTimerActive(false);

    onUpdateBroadcastTicker(
      `🏆 SOLD! ${activePlayer.name.toUpperCase()} drafted by ${leadingCaptain.name.toUpperCase()} for ${currentBid} PTS!`
    );

    syncToTournament(updatedCaptains, updatedPlayers, null, 0, null, increment, 0);
  };

  const handlePassUnsold = () => {
    if (!activePlayer) return;
    sfx.playBuzzer();

    const updatedPlayers = players.map((p) => {
      if (p.id === activePlayer.id) {
        return {
          ...p,
          sold: false,
          soldTo: undefined,
          soldPrice: undefined,
        };
      }
      return p;
    });

    setPlayers(updatedPlayers);
    setActivePlayerId(null);
    setCurrentBid(0);
    setLeadingCaptainId(null);
    setCallCount(0);
    setTimerActive(false);

    onUpdateBroadcastTicker(
      `🚫 PASSED: ${activePlayer.name.toUpperCase()} remains UNSOLD and returns to the pool.`
    );

    syncToTournament(captains, updatedPlayers, null, 0, null, increment, 0);
  };

  const handleClearAll = () => {
    if (window.confirm('പഴയ ടീമുകളെയും കളിക്കാരെയും പൂർണ്ണമായി ക്ലിയർ ചെയ്യണോ? (Clear all teams and players?)')) {
      sfx.playBuzzer();
      setCaptains([]);
      setPlayers([]);
      setActivePlayerId(null);
      setCurrentBid(0);
      setLeadingCaptainId(null);
      setCallCount(0);
      setTimerActive(false);
      syncToTournament([], [], null, 0, null, increment, 0);
    }
  };

  const handleLoadNDL64 = () => {
    sfx.playScoreUp();
    setPlayers(NDL_64_PLAYERS);
    setActivePlayerId(null);
    setCurrentBid(0);
    setLeadingCaptainId(null);
    setCallCount(0);
    syncToTournament(captains, NDL_64_PLAYERS, null, 0, null, increment, 0);
    alert('✅ 64 കളിക്കാരെ ഓക്ഷൻ പൂളിലേക്ക് വിജയകരമായി ലോഡ് ചെയ്തു! (64 Discord Players loaded)');
  };

  const handleAddCaptainQuick = () => {
    const name = window.prompt('പുതിയ ടീമിന്റെ പേര് (Team Name):');
    if (!name || !name.trim()) return;
    const budgetStr = window.prompt('ആരംഭ ബജറ്റ് (Starting Purse PTS):', '5000');
    const budget = parseInt(budgetStr || '5000', 10) || 5000;
    const newC: AuctionCaptain = {
      id: 'cap_' + Date.now(),
      name: name.trim(),
      rank: 'Captain',
      budget: budget,
      slots: 5,
      roster: [],
    };
    const updated = [...captains, newC];
    setCaptains(updated);
    syncToTournament(updated, players, activePlayerId, currentBid, leadingCaptainId, increment, callCount);
  };

  const handleAddPlayerQuick = () => {
    const name = window.prompt('കളിക്കാരന്റെ പേര് (Player Name):');
    if (!name || !name.trim()) return;
    const discord = window.prompt('ഡിസ്‌കോർഡ് ടാഗ് / യൂസർനെയിം (Discord @username):', '@' + name.toLowerCase().replace(/\s+/g, '')) || '';
    const tier = window.prompt('ടയർ (Platinum, Gold, Silver, Bronze):', 'Gold') || 'Gold';
    const baseStr = window.prompt('അടിസ്ഥാന ലേല വില (Base Price):', '100');
    const base = parseInt(baseStr || '100', 10) || 100;
    const newP: XmdDraftPlayer = {
      id: Date.now(),
      name: name.trim(),
      alias: name.trim(),
      image: '',
      tier: (['Bronze', 'Gold', 'Iron', 'Platinum', 'Silver'].includes(tier) ? tier : 'Gold') as 'Bronze' | 'Gold' | 'Iron' | 'Platinum' | 'Silver',
      base: base,
      role: 'Flex',
      favMap: 'Ascent',
      discord: discord,
      sold: false
    };
    const updated = [newP, ...players];
    setPlayers(updated);
    syncToTournament(captains, updated, activePlayerId, currentBid, leadingCaptainId, increment, callCount);
  };

  const handleResetDraft = () => {
    if (window.confirm('Reset auction draft to original demo starting values?')) {
      sfx.playClick();
      setCaptains(DEFAULT_XMD_CAPTAINS);
      setPlayers(DEFAULT_XMD_PLAYERS);
      setActivePlayerId(null);
      setCurrentBid(0);
      setLeadingCaptainId(null);
      setIncrement(50);
      setCallCount(0);
      syncToTournament(DEFAULT_XMD_CAPTAINS, DEFAULT_XMD_PLAYERS, null, 0, null, 50, 0);
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    sfx.setEnabled(next);
    if (next) sfx.playClick();
  };

  const openObsWindow = () => {
    sfx.playClick();
    const url = `${window.location.origin}${window.location.pathname}?overlay=auction`;
    window.open(url, 'obs_overlay_auction', 'width=1920,height=1080,menubar=no,toolbar=no,location=no,status=no');
  };

  // Filter players
  const filteredPlayers = players.filter((p) => {
    const matchTier = tierFilter === 'All' || p.tier.toLowerCase() === tierFilter.toLowerCase();
    const matchQuery = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                       (p.discord && p.discord.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchTier && matchQuery;
  });

  const soldCount = players.filter(p => p.sold).length;
  const remainingCount = players.filter(p => !p.sold).length;

  const getRoleStyle = (role: string) => {
    switch ((role || '').toLowerCase()) {
      case 'duelist': return 'bg-red-500/20 text-red-400 border-red-500/40';
      case 'initiator': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
      case 'sentinel': return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      case 'controller': return 'bg-purple-500/20 text-purple-400 border-purple-500/40';
      default: return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40';
    }
  };

  return (
    <div className={`flex flex-col h-full w-full select-none overflow-hidden p-2 sm:p-4 transition-all duration-300 ${
      theme === 'ndl' 
        ? 'theme-ndl-bg text-[#ece8e1] font-rajdhani' 
        : theme === 'ipl' 
        ? 'theme-ipl-bg text-[#fef9c3] font-sans' 
        : 'theme-cyber-bg text-slate-100 font-sans'
    }`}>
      
      {/* ================= TOP ARENA HEADER ================= */}
      <div className={`flex flex-wrap items-center justify-between pb-3 gap-3 p-3.5 mb-3 shadow-2xl transition-all ${
        theme === 'ndl'
          ? 'ndl-polygon-card relative overflow-hidden border-2 border-[#ff4655]/60 bg-[#0c1017]'
          : theme === 'ipl'
          ? 'ipl-stadium-card relative overflow-hidden border-2 border-amber-400/80 bg-gradient-to-r from-[#09152b] via-[#0d1f3d] to-[#09152b]'
          : 'cyber-glass-card relative overflow-hidden border border-white/20'
      }`}>
        
        {/* Top Hazard Strip for NDL Valorant Theme */}
        {theme === 'ndl' && (
          <div className="ndl-hazard-strip h-1.5 w-full absolute top-0 left-0"></div>
        )}

        {/* Left: Branding & Status */}
        <div className="flex items-center gap-3">
          <div className={`flex items-center justify-center font-black ${
            theme === 'ndl'
              ? 'portal-brand-mark font-teko text-2xl text-black shadow-[0_0_20px_rgba(255,70,85,0.6)]'
              : theme === 'ipl'
              ? 'h-11 w-11 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 text-black shadow-[0_0_20px_rgba(245,158,11,0.6)]'
              : 'h-11 w-11 rounded-2xl bg-gradient-to-br from-cyan-400 to-purple-600 text-white shadow-[0_0_20px_rgba(6,182,212,0.5)]'
          }`}>
            {theme === 'ipl' ? <Crown className="h-6 w-6 text-black" /> : theme === 'cyber' ? <Sparkles className="h-6 w-6 text-white" /> : 'V'}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className={`text-2xl sm:text-3xl font-black uppercase tracking-wider text-white leading-none ${
                theme === 'ndl' ? 'font-teko tracking-widest text-3xl' : 'font-mono'
              }`}>
                {theme === 'ndl' ? (
                  <>NDL VALORANT <span className="text-[#ff4655]">TOURNAMENT</span></>
                ) : theme === 'ipl' ? (
                  <>IPL MEGA <span className="text-amber-400">AUCTION ARENA</span></>
                ) : (
                  <>CYBER DRAFT <span className="text-cyan-400">// PROTOCOL 2026</span></>
                )}
              </h1>
              <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                theme === 'ndl'
                  ? 'bg-red-950/90 border border-red-500/60 text-red-400 animate-pulse'
                  : theme === 'ipl'
                  ? 'bg-amber-950/90 border border-amber-500/60 text-amber-300'
                  : 'bg-cyan-950/90 border border-cyan-500/60 text-cyan-300 animate-pulse'
              }`}>
                <span className={`h-1.5 w-1.5 rounded-full ${theme === 'ipl' ? 'bg-amber-400' : theme === 'cyber' ? 'bg-cyan-400' : 'bg-red-500'}`}></span> LIVE
              </span>
            </div>
            <p className="text-xs text-slate-400 font-medium tracking-wide mt-0.5">
              {theme === 'ndl' 
                ? 'A LEGACY FOR ETERNITY · VALORANT.NDLESPORTS.IN OFFICIAL SPEC · CO-ORGANIZED BY SRB STUDIOS'
                : theme === 'ipl'
                ? 'OFFICIAL TELEVISED FRANCHISE DRAFT STAGE · 5,000 PTS PURSE CAP · BROADCAST STUDIO'
                : 'QUANTUM HOLOGRAPHIC BIDDING HUD · SYNAPSE LOBBY · HIGH CONCURRENCY'
              }
            </p>
          </div>
        </div>

        {/* Center: RADICAL 3-THEME SWITCHER BAR */}
        <div className="flex items-center gap-1 bg-black/70 p-1.5 rounded-xl border border-slate-700/80 shadow-2xl">
          <span className="text-[11px] font-mono font-bold text-slate-400 px-2 flex items-center gap-1">
            <Eye className="h-3.5 w-3.5 text-cyan-400" /> THEME:
          </span>
          
          {/* THEME 1: NDL VALORANT OFFICIAL */}
          <button
            onClick={() => { setTheme('ndl'); sfx.playClick(); }}
            className={`px-3 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 ${
              theme === 'ndl'
                ? 'ndl-polygon-btn text-black font-black font-teko text-base shadow-[0_0_20px_rgba(255,70,85,0.7)]'
                : 'text-slate-400 hover:text-white hover:bg-white/5 rounded-lg'
            }`}
          >
            <span>⚡ NDL Valorant (Official Web)</span>
          </button>

          {/* THEME 2: IPL MEGA AUCTION */}
          <button
            onClick={() => { setTheme('ipl'); sfx.playClick(); }}
            className={`px-3 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 ${
              theme === 'ipl'
                ? 'ipl-gold-btn text-black font-black shadow-[0_0_20px_rgba(245,158,11,0.7)] rounded-xl'
                : 'text-slate-400 hover:text-white hover:bg-white/5 rounded-lg'
            }`}
          >
            <Crown className="h-3.5 w-3.5 text-amber-900" />
            <span>🏆 IPL Mega Auction</span>
          </button>

          {/* THEME 3: CYBER NEO-GLASS */}
          <button
            onClick={() => { setTheme('cyber'); sfx.playClick(); }}
            className={`px-3 py-1.5 text-xs font-bold transition-all flex items-center gap-1.5 ${
              theme === 'cyber'
                ? 'cyber-pill-btn text-white font-bold shadow-[0_0_20px_rgba(6,182,212,0.6)]'
                : 'text-slate-400 hover:text-white hover:bg-white/5 rounded-lg'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            <span>💎 Cyber Neo-Glass</span>
          </button>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleClearAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-950/70 hover:bg-red-900/90 border border-red-500/50 text-red-300 text-xs font-bold uppercase tracking-wider transition active:scale-95 shadow-lg"
            title="പഴയ ഡാറ്റ പൂർണ്ണമായി ക്ലിയർ ചെയ്യുക"
          >
            <Trash2 className="h-3.5 w-3.5 text-red-400" />
            <span>Clear All</span>
          </button>

          <button
            onClick={handleLoadNDL64}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/90 border border-emerald-500/50 text-emerald-300 text-xs font-bold uppercase tracking-wider transition active:scale-95 shadow-lg"
            title="64 ഡിസ്‌കോർഡ് മെമ്പർമാരെ ലോഡ് ചെയ്യുക"
          >
            <UserPlus className="h-3.5 w-3.5 text-emerald-400" />
            <span>Load 64 Players</span>
          </button>

          <button
            onClick={handleAddCaptainQuick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/90 border border-cyan-500/50 text-cyan-300 text-xs font-bold uppercase tracking-wider transition active:scale-95 shadow-lg"
          >
            <ShieldPlus className="h-3.5 w-3.5 text-cyan-400" />
            <span>+ Team</span>
          </button>

          <button
            onClick={handleAddPlayerQuick}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a2333] hover:bg-[#253247] border border-slate-700 text-slate-200 text-xs font-bold uppercase tracking-wider transition active:scale-95"
          >
            <Plus className="h-3.5 w-3.5 text-slate-300" />
            <span>+ Player</span>
          </button>

          <button
            onClick={openObsWindow}
            className={`flex items-center gap-1.5 px-3 py-1.5 transition active:scale-95 shadow-lg ${
              theme === 'ndl'
                ? 'ndl-polygon-btn text-black font-teko font-black text-lg py-1 px-4'
                : theme === 'ipl'
                ? 'ipl-gold-btn text-black font-bold text-xs'
                : 'cyber-pill-btn text-white font-bold text-xs'
            }`}
            title="Open Clean OBS Stream Source"
          >
            <Tv className="h-3.5 w-3.5" />
            <span>OBS Source</span>
          </button>

          <button
            onClick={toggleSound}
            className={`p-2 rounded-lg border transition ${
              soundEnabled 
                ? 'bg-[#151e2c] border-emerald-500/50 text-emerald-400' 
                : 'bg-[#151e2c] border-slate-700 text-slate-500'
            }`}
            title="Toggle SFX"
          >
            {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            onClick={handleResetDraft}
            className="p-2 rounded-lg bg-[#151e2c] hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-white transition"
            title="Reset Demo Defaults"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

      </div>

      {/* ================= 3-COLUMN MASTER WORKSTATION ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0 overflow-hidden">
        
        {/* ================= COLUMN 1: PLAYER DRAFT POOL (3 COLS) ================= */}
        <div className={`lg:col-span-3 flex flex-col overflow-hidden shadow-2xl transition-all ${
          theme === 'ndl'
            ? 'ndl-polygon-card border border-[#1f2b3e] bg-[#0c1017]'
            : theme === 'ipl'
            ? 'ipl-stadium-card border border-amber-500/40 bg-[#07101f]'
            : 'cyber-glass-card border border-white/10'
        }`}>
          
          {/* Header */}
          <div className={`p-3 border-b flex items-center justify-between ${
            theme === 'ndl'
              ? 'bg-[#121824] border-[#1f2b3e]'
              : theme === 'ipl'
              ? 'bg-[#0b172e] border-amber-500/30'
              : 'bg-white/[0.04] border-white/10'
          }`}>
            <span className="flex items-center gap-2 font-bold text-sm tracking-wider uppercase text-white font-mono">
              <Users className={`h-4 w-4 ${theme === 'ipl' ? 'text-amber-400' : theme === 'cyber' ? 'text-cyan-400' : 'text-[#ff4655]'}`} />
              PLAYER ROSTER
            </span>
            <span className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded border ${
              theme === 'ipl' 
                ? 'bg-amber-950/60 border-amber-500/40 text-amber-300' 
                : theme === 'cyber'
                ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300'
                : 'bg-[#ff4655]/15 border-[#ff4655]/40 text-[#ff4655]'
            }`}>
              {remainingCount} AVAILABLE
            </span>
          </div>

          {/* Search Bar */}
          <div className="p-2 border-b border-white/5 bg-black/20">
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search player or Discord tag..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Tier Quick Filters */}
          <div className="flex border-b border-white/5 bg-black/30 p-1 gap-1 text-[11px] font-mono font-bold">
            {['All', 'Platinum', 'Gold', 'Silver', 'Bronze'].map((tier) => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`flex-1 py-1 rounded-lg transition ${
                  tierFilter === tier 
                    ? theme === 'ipl' 
                      ? 'bg-amber-400 text-black font-black' 
                      : theme === 'cyber'
                      ? 'bg-cyan-400 text-black font-black'
                      : 'bg-[#ff4655] text-black font-black' 
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {tier}
              </button>
            ))}
          </div>

          {/* Player Cards Scrollable List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {filteredPlayers.length === 0 ? (
              <div className="text-center py-12 text-slate-600 text-xs">
                No players found matching filter.
              </div>
            ) : (
              filteredPlayers.map((p) => {
                const isSelected = p.id === activePlayerId;
                return (
                  <div
                    key={p.id}
                    onClick={() => handleSelectPlayer(p)}
                    className={`p-2.5 border transition-all cursor-pointer relative group ${
                      theme === 'ndl'
                        ? isSelected
                          ? 'ndl-polygon-card border-2 border-[#ff4655] bg-[#ff4655]/20 shadow-[0_0_15px_rgba(255,70,85,0.4)]'
                          : p.sold
                          ? 'bg-black/30 border-slate-900 opacity-50'
                          : 'ndl-polygon-card border border-slate-800 hover:border-[#ff4655]/60 bg-[#101622]/90'
                        : theme === 'ipl'
                        ? isSelected
                          ? 'ipl-stadium-card border-2 border-amber-400 bg-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.4)] rounded-xl'
                          : p.sold
                          ? 'bg-black/30 border-slate-900 opacity-50 rounded-xl'
                          : 'ipl-stadium-card border border-amber-500/20 hover:border-amber-400/60 bg-[#0c1830] rounded-xl'
                        : isSelected
                        ? 'cyber-glass-card border-2 border-cyan-400 bg-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.4)] rounded-2xl'
                        : p.sold
                        ? 'bg-black/30 border-slate-900 opacity-50 rounded-2xl'
                        : 'cyber-glass-card border border-white/10 hover:border-cyan-400/40 rounded-2xl'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="truncate pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-bold text-xs text-white truncate transition ${
                            theme === 'ipl' ? 'group-hover:text-amber-400' : theme === 'cyber' ? 'group-hover:text-cyan-400' : 'group-hover:text-[#ff4655]'
                          }`}>
                            {p.name}
                          </span>
                          <span className={`text-[10px] font-mono px-1 rounded border ${getRoleStyle(p.role)}`}>
                            {p.role}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                          {p.discord || `@${p.alias}`} · {p.favMap || 'Ascent'}
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        {p.sold ? (
                          <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/40">
                            SOLD ({p.soldPrice})
                          </span>
                        ) : isSelected ? (
                          <span className="text-[10px] font-mono font-bold text-red-400 bg-red-950/80 px-1.5 py-0.5 rounded border border-red-500/60 animate-pulse">
                            BIDDING
                          </span>
                        ) : (
                          <span className={`text-[11px] font-mono font-bold ${
                            theme === 'ipl' ? 'text-amber-400' : theme === 'cyber' ? 'text-cyan-400' : 'text-slate-300'
                          }`}>
                            {p.base} PTS
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ================= COLUMN 2: THE AUCTION SPOTLIGHT STAGE (5 COLS) ================= */}
        <div className="lg:col-span-5 flex flex-col gap-3 overflow-y-auto">
          
          {/* Main Stage Spotlight Card */}
          <div className={`p-5 relative overflow-hidden flex flex-col justify-between min-h-[400px] transition-all shadow-2xl ${
            theme === 'ndl'
              ? 'ndl-polygon-card border-2 border-[#ff4655]/80 shadow-[0_0_50px_rgba(255,70,85,0.35)] bg-gradient-to-b from-[#151c2a] via-[#0f1420] to-[#090c12]'
              : theme === 'ipl'
              ? 'ipl-stadium-card border-2 border-amber-400/90 shadow-[0_0_60px_rgba(245,158,11,0.4)] bg-gradient-to-b from-[#0f1c34] via-[#0a1324] to-[#040812]'
              : 'cyber-glass-card border border-cyan-400/50 shadow-[0_0_45px_rgba(6,182,212,0.3)]'
          }`}>
            
            {/* Top Stage Tag */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <span className={`h-2.5 w-2.5 rounded-full animate-ping ${
                  theme === 'ipl' ? 'bg-amber-400' : theme === 'cyber' ? 'bg-cyan-400' : 'bg-[#ff4655]'
                }`}></span>
                <span className={`text-xs font-mono font-black uppercase tracking-widest ${
                  theme === 'ipl' ? 'text-amber-400' : theme === 'cyber' ? 'text-cyan-400' : 'text-[#ff4655]'
                }`}>
                  {theme === 'ndl' 
                    ? '// ON THE AUCTION BLOCK // PRIORITY OPERATOR'
                    : theme === 'ipl'
                    ? 'AUCTIONEER DESK · FRANCHISE SPOTLIGHT'
                    : 'SYNAPSE QUANTUM STAGE // ACTIVE BID'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-slate-400" />
                <span className={`font-mono text-xl font-black px-3.5 py-0.5 rounded-lg border ${
                  timerSeconds <= 5 
                    ? 'bg-red-950 text-red-400 border-red-500 animate-bounce' 
                    : theme === 'ipl'
                    ? 'bg-amber-950/60 text-amber-300 border-amber-500/50'
                    : 'bg-black/60 text-white border-white/10'
                }`}>
                  {timerSeconds}s
                </span>
              </div>
            </div>

            {/* Spotlight Body */}
            {activePlayer ? (
              <div className="my-auto py-4 text-center">
                
                {/* Badges strip */}
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/50 border border-white/10 text-xs font-mono text-slate-300 mb-2">
                  <span className={`font-bold px-2 py-0.5 rounded border ${getRoleStyle(activePlayer.role)}`}>
                    {activePlayer.role.toUpperCase()}
                  </span>
                  <span>•</span>
                  <span className={`font-bold ${theme === 'ipl' ? 'text-amber-400' : theme === 'cyber' ? 'text-cyan-400' : 'text-[#ff4655]'}`}>
                    {activePlayer.tier} Tier
                  </span>
                  <span>•</span>
                  <span>Map: {activePlayer.favMap || 'Ascent'}</span>
                </div>

                {/* Big Player Name */}
                <h2 className={`font-black uppercase tracking-wider text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)] leading-none ${
                  theme === 'ndl' 
                    ? 'font-teko text-5xl sm:text-7xl tracking-widest' 
                    : 'font-mono text-4xl sm:text-6xl'
                }`}>
                  {activePlayer.name}
                </h2>
                
                <p className="text-sm font-mono text-cyan-400 mt-1 font-bold">
                  {activePlayer.discord || `@${activePlayer.alias}`}
                </p>

                {/* Massive Bidding Price Display */}
                <div className={`mt-5 p-4 border max-w-md mx-auto transition-all ${
                  theme === 'ndl'
                    ? 'ndl-polygon-card border-2 border-[#ff4655]/60 bg-[#080b10] shadow-[0_0_35px_rgba(255,70,85,0.4)]'
                    : theme === 'ipl'
                    ? 'ipl-stadium-card border-2 border-amber-400/80 bg-[#050c18] shadow-[0_0_40px_rgba(245,158,11,0.5)] rounded-2xl'
                    : 'cyber-glass-card border border-cyan-400/50 bg-black/40 shadow-[0_0_35px_rgba(6,182,212,0.3)] rounded-3xl'
                }`}>
                  <div className="text-[11px] font-mono uppercase tracking-widest opacity-80 font-bold">
                    CURRENT HIGHEST BID
                  </div>
                  <div className={`text-5xl sm:text-6xl font-black font-mono leading-none my-1 tracking-tight ${
                    theme === 'ndl' ? 'text-[#ff4655] font-teko text-6xl sm:text-7xl' : theme === 'ipl' ? 'text-amber-400' : 'text-cyan-300'
                  }`}>
                    {currentBid.toLocaleString()} <span className="text-2xl opacity-70">PTS</span>
                  </div>
                  <div className="text-xs font-mono font-bold mt-1">
                    {leadingCaptain ? (
                      <span className="text-emerald-400 flex items-center justify-center gap-1.5 font-bold">
                        <Trophy className="h-3.5 w-3.5" /> LEADING FRANCHISE: {leadingCaptain.name}
                      </span>
                    ) : (
                      <span className="opacity-70 italic text-slate-400">
                        (OPENING BASE PRICE — NO BIDS PLACED YET)
                      </span>
                    )}
                  </div>
                </div>

                {/* Gavel / Call Status Bar */}
                <div className="flex items-center justify-center gap-2 mt-4">
                  <div className={`px-3.5 py-1 rounded-xl border text-xs font-mono font-bold uppercase transition ${
                    callCount >= 1 ? 'bg-amber-500/20 text-amber-300 border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]' : 'bg-black/30 text-slate-600 border-white/5'
                  }`}>
                    GOING ONCE
                  </div>
                  <ChevronRight className="h-3 w-3 text-slate-600" />
                  <div className={`px-3.5 py-1 rounded-xl border text-xs font-mono font-bold uppercase transition ${
                    callCount >= 2 ? 'bg-orange-500/20 text-orange-300 border-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.4)]' : 'bg-black/30 text-slate-600 border-white/5'
                  }`}>
                    GOING TWICE
                  </div>
                  <ChevronRight className="h-3 w-3 text-slate-600" />
                  <div className={`px-3.5 py-1 rounded-xl border text-xs font-mono font-bold uppercase transition ${
                    callCount >= 3 ? 'bg-red-500/30 text-red-300 border-red-500 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.6)]' : 'bg-black/30 text-slate-600 border-white/5'
                  }`}>
                    SOLD!
                  </div>
                </div>

              </div>
            ) : (
              <div className="my-auto py-12 text-center text-slate-500">
                <Users className="h-12 w-12 mx-auto text-slate-700 mb-2 animate-bounce" />
                <h3 className={`text-xl font-bold uppercase tracking-wider text-slate-400 ${
                  theme === 'ndl' ? 'font-teko text-3xl' : 'font-mono'
                }`}>
                  AUCTION BLOCK EMPTY
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  Select a player from the roster on the left to start bidding on the stage.
                </p>
              </div>
            )}

            {/* Bottom Step & Timer Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => startTimer(15)}
                  className="px-2.5 py-1 rounded-lg bg-black/40 hover:bg-black/60 border border-white/10 text-slate-300 font-mono"
                >
                  Reset 15s
                </button>
                <button
                  onClick={() => startTimer(5)}
                  className="px-2.5 py-1 rounded-lg bg-black/40 hover:bg-black/60 border border-amber-500/40 text-amber-400 font-mono"
                >
                  Final 5s
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-500 uppercase text-[10px] font-bold">Bid Step:</span>
                {[25, 50, 100, 250].map((inc) => (
                  <button
                    key={inc}
                    onClick={() => setIncrement(inc)}
                    className={`px-2 py-0.5 rounded-lg font-mono font-bold text-xs transition ${
                      increment === inc 
                        ? theme === 'ipl' 
                          ? 'bg-amber-400 text-black' 
                          : theme === 'cyber'
                          ? 'bg-cyan-400 text-black'
                          : 'bg-[#ff4655] text-black font-black' 
                        : 'bg-black/40 text-slate-400 hover:text-white'
                    }`}
                  >
                    +{inc}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Action Hammer Control Center */}
          <div className={`border p-4 space-y-3 shadow-xl ${
            theme === 'ndl'
              ? 'ndl-polygon-card border border-[#1f2b3e] bg-[#0c1017]'
              : theme === 'ipl'
              ? 'ipl-stadium-card border border-amber-500/40 bg-[#07101f]'
              : 'cyber-glass-card border border-white/10'
          }`}>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center justify-between">
              <span>BID EXECUTION & HAMMER</span>
              <span className={`font-bold ${theme === 'ipl' ? 'text-amber-400' : theme === 'cyber' ? 'text-cyan-400' : 'text-[#ff4655]'}`}>
                Step: +{increment} PTS
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleAdvanceCall}
                disabled={!activePlayer || !leadingCaptain}
                className="py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 disabled:opacity-40 disabled:pointer-events-none text-black font-black uppercase tracking-wider text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-95"
              >
                <Gavel className="h-4 w-4" />
                <span>
                  {callCount === 0 && 'CALL 1: GOING ONCE'}
                  {callCount === 1 && 'CALL 2: GOING TWICE'}
                  {callCount >= 2 && 'FINAL CALL: SELL!'}
                </span>
              </button>

              <button
                onClick={handleSellCurrentPlayer}
                disabled={!activePlayer || !leadingCaptain}
                className={`py-3 px-4 disabled:opacity-40 disabled:pointer-events-none uppercase tracking-wider text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-95 ${
                  theme === 'ndl'
                    ? 'ndl-polygon-btn text-black font-teko text-2xl font-black'
                    : theme === 'ipl'
                    ? 'ipl-gold-btn text-black font-black text-sm'
                    : 'cyber-pill-btn text-white font-black text-sm'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>INSTANT SOLD!</span>
              </button>
            </div>

            <button
              onClick={handlePassUnsold}
              disabled={!activePlayer}
              className="w-full py-2 rounded-xl bg-black/30 hover:bg-black/50 border border-white/10 disabled:opacity-30 disabled:pointer-events-none text-slate-400 hover:text-white text-xs font-bold uppercase tracking-wider transition"
            >
              Pass / Mark Player as Unsold
            </button>
          </div>

        </div>

        {/* ================= COLUMN 3: TEAM PURSES & ROSTERS (4 COLS) ================= */}
        <div className={`lg:col-span-4 flex flex-col overflow-hidden shadow-2xl transition-all ${
          theme === 'ndl'
            ? 'ndl-polygon-card border border-[#1f2b3e] bg-[#0c1017]'
            : theme === 'ipl'
            ? 'ipl-stadium-card border border-amber-500/40 bg-[#07101f]'
            : 'cyber-glass-card border border-white/10'
        }`}>
          
          {/* Header */}
          <div className={`p-3 border-b flex items-center justify-between ${
            theme === 'ndl'
              ? 'bg-[#121824] border-[#1f2b3e]'
              : theme === 'ipl'
              ? 'bg-[#0b172e] border-amber-500/30'
              : 'bg-white/[0.04] border-white/10'
          }`}>
            <span className="flex items-center gap-2 font-bold text-sm tracking-wider uppercase text-white font-mono">
              <Shield className="h-4 w-4 text-cyan-400" />
              TEAM PURSES & ROSTERS
            </span>
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-cyan-400">
              {captains.length} ACTIVE TEAMS
            </span>
          </div>

          {/* Teams List */}
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
            {captains.length === 0 ? (
              <div className="text-center py-16 text-slate-600 text-xs font-mono">
                No teams created yet. Click <span className="text-cyan-400 font-bold">+ Team</span> at the top to add a team.
              </div>
            ) : (
              captains.map((cap) => {
                const isLeading = leadingCaptainId === cap.id;
                const canAfford = activePlayer ? (cap.budget >= currentBid + increment) : true;
                const rosterCount = cap.roster.length;
                const isFull = cap.slots <= 0;

                return (
                  <div
                    key={cap.id}
                    className={`p-3 transition-all ${
                      theme === 'ndl'
                        ? isLeading
                          ? 'ndl-polygon-card border-2 border-[#ff4655] bg-[#ff4655]/15 shadow-[0_0_15px_rgba(255,70,85,0.3)]'
                          : 'ndl-polygon-card border border-[#1f2b3e] bg-[#101622]/90'
                        : theme === 'ipl'
                        ? isLeading
                          ? 'ipl-stadium-card border-2 border-amber-400 bg-amber-500/15 shadow-[0_0_15px_rgba(245,158,11,0.3)] rounded-2xl'
                          : 'ipl-stadium-card border border-amber-500/30 bg-[#0c1830] rounded-2xl'
                        : isLeading
                        ? 'cyber-glass-card border-2 border-cyan-400 bg-cyan-500/15 shadow-[0_0_15px_rgba(6,182,212,0.3)] rounded-2xl'
                        : 'cyber-glass-card border border-white/10 rounded-2xl'
                    }`}
                  >
                    {/* Team Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 truncate">
                        <div className={`h-8 w-8 rounded-xl border flex items-center justify-center font-mono font-black text-xs ${
                          theme === 'ipl' 
                            ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' 
                            : theme === 'cyber'
                            ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                            : 'bg-red-500/20 border-red-500/40 text-red-300'
                        }`}>
                          {cap.name.slice(0, 2)}
                        </div>
                        <div className="truncate">
                          <h4 className={`font-bold text-sm text-white truncate ${
                            theme === 'ndl' ? 'font-teko text-xl tracking-wider' : 'font-mono'
                          }`}>
                            {cap.name}
                          </h4>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {cap.slots} slots open
                          </span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-mono text-base font-black text-emerald-400">
                          {cap.budget.toLocaleString()} <span className="text-[10px] text-slate-500">PTS</span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Bid Button for this specific team */}
                    <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                      <div className="text-[10px] text-slate-400 font-mono truncate">
                        Roster: {rosterCount} player(s)
                      </div>

                      <button
                        onClick={() => handlePlaceBid(cap.id)}
                        disabled={!activePlayer || !canAfford || isFull}
                        className={`px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5 ${
                          isLeading
                            ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/30'
                            : canAfford && !isFull && activePlayer
                            ? theme === 'ndl'
                              ? 'ndl-polygon-btn text-black font-teko font-black text-base py-0.5 px-3'
                              : theme === 'ipl'
                              ? 'ipl-gold-btn text-black py-1 px-3'
                              : 'cyber-pill-btn text-white py-1 px-3'
                            : 'bg-slate-800 text-slate-600 border border-slate-800 cursor-not-allowed'
                        }`}
                      >
                        {isLeading ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" /> LEADING
                          </>
                        ) : (
                          <>
                            <Zap className="h-3.5 w-3.5" /> BID +{increment}
                          </>
                        )}
                      </button>
                    </div>

                    {/* Compact Roster Badges */}
                    {cap.roster.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {cap.roster.map((playerItem, idx) => (
                          <span
                            key={idx}
                            className="text-[9px] font-mono px-2 py-0.5 rounded-lg bg-black/40 text-slate-300 border border-white/5 truncate max-w-[130px]"
                          >
                            {playerItem}
                          </span>
                        ))}
                      </div>
                    )}

                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
