import React, { useState, useMemo } from 'react';
import { 
  ArrowUpRight, 
  Crosshair, 
  Menu, 
  X, 
  Trophy, 
  Users, 
  CalendarDays, 
  Shield, 
  ChevronRight, 
  Radio, 
  Swords, 
  Target, 
  Medal, 
  CheckCircle2, 
  Plus, 
  Settings, 
  LayoutDashboard, 
  ExternalLink,
  Flame,
  ArrowRight,
  Sparkles,
  Tv
} from 'lucide-react';
import { Tournament, Team, Player } from '../types/tournament';
import { sfx } from '../utils/soundEffects';
import confetti from 'canvas-confetti';
import { DoubleElimBracketTree } from './DoubleElimBracketTree';

interface PublicTournamentPortalProps {
  tournament: Tournament;
  onUpdateTournament: (tournament: Tournament) => void;
  onSwitchToTab: (tabId: string) => void;
}

type RegistrationForm = {
  team: string;
  captain: string;
  discord: string;
  email: string;
  players: string[];
};

export const PublicTournamentPortal: React.FC<PublicTournamentPortalProps> = ({
  tournament,
  onUpdateTournament,
  onSwitchToTab,
}) => {
  const [activeNav, setActiveNav] = useState('Overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminKey, setAdminKey] = useState('');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [registered, setRegistered] = useState(false);

  const [form, setForm] = useState<RegistrationForm>({
    team: '',
    captain: '',
    discord: '',
    email: '',
    players: ['', '', '', '', ''],
  });

  // Calculate live standings from tournament.teams
  const standings = useMemo(() => {
    return [...tournament.teams].sort((a, b) => b.points - a.points || b.matchesWon - a.matchesWon);
  }, [tournament.teams]);

  // Extract matches from tournament rounds
  const displayMatches = useMemo(() => {
    const list: Array<{
      id: string;
      round: string;
      teamA: string;
      teamB: string;
      scoreA: number;
      scoreB: number;
      status: 'completed' | 'live' | 'upcoming';
      map: string;
      time: string;
    }> = [];

    tournament.rounds.forEach((round) => {
      round.matches.forEach((m) => {
        const team1 = tournament.teams.find((t) => t.id === m.team1Id);
        const team2 = tournament.teams.find((t) => t.id === m.team2Id);
        list.push({
          id: m.matchCode || m.id,
          round: round.name.toUpperCase(),
          teamA: team1 ? team1.name : 'TBD',
          teamB: team2 ? team2.name : 'TBD',
          scoreA: m.score1,
          scoreB: m.score2,
          status: m.status === 'completed' ? 'completed' : m.status === 'live' ? 'live' : 'upcoming',
          map: m.maps[0]?.mapName || 'Ascent',
          time: m.scheduledTime || '02 NOV · 19:00 IST',
        });
      });
    });

    return list.length > 0 ? list : [
      { id: 'M01', round: 'GRAND FINALS', teamA: 'BITTER BLADE Z', teamB: 'AETRIX', scoreA: 2, scoreB: 1, status: 'completed', map: 'LOTUS', time: 'LIVE ARENA' },
      { id: 'M02', round: 'PLAYOFFS R2', teamA: 'VEYRON', teamB: 'NAADAN LEGACY', scoreA: 0, scoreB: 0, status: 'upcoming', map: 'HAVEN', time: '02 NOV · 20:00 IST' },
    ];
  }, [tournament]);

  const jumpTo = (id: string) => {
    setActiveNav(id);
    setMenuOpen(false);
    sfx.playClick();
    const el = document.getElementById(id.toLowerCase());
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const updatePlayerRiotId = (index: number, val: string) => {
    setForm((prev) => ({
      ...prev,
      players: prev.players.map((p, j) => (j === index ? val : p)),
    }));
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.team.trim() || !form.captain.trim()) return;

    sfx.playVictory();
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#ff4655', '#00f0ff', '#85e4a2', '#ffffff'],
    });

    const newTeamId = `team_${Date.now()}`;
    const newTeamTag = form.team.slice(0, 3).toUpperCase();
    
    const rosterPlayers: Player[] = form.players.map((riotId, idx) => ({
      id: `p_${newTeamId}_${idx + 1}`,
      name: idx === 0 ? form.captain : `Player ${idx + 1}`,
      ign: riotId || `Player${idx + 1}`,
      role: idx === 0 ? 'Captain / Flex' : idx === 1 ? 'Duelist' : idx === 2 ? 'Initiator' : idx === 3 ? 'Controller' : 'Sentinel',
      country: 'IN',
      isCaptain: idx === 0,
      isStarter: true,
      kills: 0,
      deaths: 0,
      assists: 0,
    }));

    const newTeam: Team = {
      id: newTeamId,
      name: form.team.toUpperCase(),
      tag: newTeamTag,
      logo: 'https://tournament.xmdofficial.in/brand/xmd-logo.png',
      color: '#ff4655',
      seed: tournament.teams.length + 1,
      checkedIn: true,
      matchesPlayed: 0,
      matchesWon: 0,
      matchesLost: 0,
      roundsWon: 0,
      roundsLost: 0,
      points: 0,
      region: 'India',
      roster: rosterPlayers,
      rosterLocked: false,
      infractions: [],
    };

    onUpdateTournament({
      ...tournament,
      teams: [...tournament.teams, newTeam],
      updatedAt: new Date().toISOString(),
    });

    setRegistered(true);
  };

  return (
    <div className="min-h-screen bg-[#08090c] text-[#f5f5f6] font-sans selection:bg-[#ff4655] selection:text-white select-none relative overflow-x-hidden">
      {/* Top Floating Control Bridge Banner */}
      <div className="bg-[#101319] border-b border-[#272d36] px-4 py-2 flex items-center justify-between text-xs font-dm-mono">
        <div className="flex items-center gap-2 text-slate-300">
          <span className="flex h-2 w-2 rounded-full bg-[#85e4a2] shadow-[0_0_8px_#85e4a2] animate-pulse"></span>
          <span>PUBLIC TOURNAMENT FAN SITE // OFFICIAL SRB ESPORTS PORTAL</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onSwitchToTab('command')}
            className="flex items-center gap-1.5 px-3 py-1 rounded bg-[#ff4655]/20 hover:bg-[#ff4655]/30 text-[#ff4655] border border-[#ff4655]/40 font-bold transition uppercase tracking-wider"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            Backstage Control Room
          </button>
        </div>
      </div>

      {/* Main Public Header */}
      <header className="sticky top-0 z-40 h-[78px] border-b border-[#252a32] bg-[#08090c]/90 backdrop-blur-xl">
        <div className="max-w-[1320px] mx-auto h-full px-6 flex items-center justify-between gap-6">
          {/* Brand Mark */}
          <div className="flex items-center gap-3">
            <div className="portal-brand-mark">
              <Crosshair className="h-5 w-5" />
            </div>
            <div className="font-heading font-black text-xl tracking-wider text-white">
              SRB <span className="text-[#89919b] font-medium">ESPORTS</span>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="hidden md:flex items-center gap-7">
            {['Overview', 'Tournament', 'Matches', 'Bracket', 'Leaderboard', 'Register'].map((nav) => (
              <button
                key={nav}
                onClick={() => jumpTo(nav === 'Overview' ? 'home' : nav)}
                className={`font-dm-mono text-xs font-bold tracking-wider transition ${
                  activeNav === nav ? 'text-white border-b-2 border-[#ff4655] pb-1' : 'text-[#a0a6af] hover:text-white'
                }`}
              >
                {nav.toUpperCase()}
              </button>
            ))}
          </nav>

          {/* Action Row */}
          <div className="flex items-center gap-4">
            <span className="hidden sm:flex items-center gap-2 text-[10px] font-dm-mono text-[#c1c5ca] tracking-wider">
              <i className="w-2 h-2 rounded-full bg-[#85e4a2] shadow-[0_0_8px_#85e4a2]" />
              REGISTRATION OPEN
            </span>

            <button
              onClick={() => {
                sfx.playClick();
                setRegisterOpen(true);
              }}
              className="portal-btn text-xs py-2 px-4 min-h-[40px]"
            >
              ENTER TOURNAMENT <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden text-slate-300 p-2"
            >
              {menuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {menuOpen && (
          <div className="md:hidden bg-[#101318] border-b border-[#272d36] p-4 flex flex-col gap-3 font-dm-mono">
            {['Overview', 'Tournament', 'Matches', 'Bracket', 'Leaderboard', 'Register'].map((nav) => (
              <button
                key={nav}
                onClick={() => jumpTo(nav === 'Overview' ? 'home' : nav)}
                className="text-left py-1 text-sm font-bold text-slate-300 hover:text-white"
              >
                {nav.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="home" className="relative min-h-[700px] border-b border-[#272d36] flex items-center overflow-hidden bg-radial from-[#54171f]/30 via-[#0d1015] to-[#090b0e]">
        {/* Subtle Grid Background */}
        <div 
          className="absolute inset-0 pointer-events-none opacity-40" 
          style={{
            backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
            backgroundSize: '58px 58px'
          }}
        />

        <div className="max-w-[1320px] mx-auto px-6 py-20 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
          {/* Left Hero Content (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center gap-3 text-xs font-dm-mono text-[#b6bbc2] tracking-widest uppercase">
              <span className="w-8 h-0.5 bg-[#ff4655]"></span>
              THE NEXT GENERATION OF COMPETITION
            </div>

            <h1 className="font-heading font-black text-6xl sm:text-8xl md:text-9xl leading-[0.8] tracking-tight text-white uppercase drop-shadow-[0_10px_40px_rgba(0,0,0,0.8)]">
              PLAY TO<br />
              <span className="text-[#ff4655]">DOMINATE.</span>
            </h1>

            <p className="text-sm sm:text-base text-[#a5abb3] max-w-lg leading-relaxed font-sans">
              Five players. One objective. Zero room for mistakes.<br />
              Your championship run starts here. Register your squad or track live tournament brackets in real time.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={() => {
                  sfx.playClick();
                  setRegisterOpen(true);
                }}
                className="portal-btn"
              >
                REGISTER YOUR TEAM <ArrowUpRight className="h-4 w-4" />
              </button>

              <button
                onClick={() => jumpTo('tournament')}
                className="portal-btn portal-btn-outline"
              >
                EXPLORE TOURNAMENT <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-6 pt-10 border-t border-white/10 font-dm-mono">
              <div>
                <span className="block text-[9px] text-[#777f89] tracking-wider uppercase">GAME</span>
                <b className="text-xs sm:text-sm text-white font-bold">VALORANT</b>
              </div>
              <div>
                <span className="block text-[9px] text-[#777f89] tracking-wider uppercase">FORMAT</span>
                <b className="text-xs sm:text-sm text-white font-bold">5V5 · COMPETITIVE</b>
              </div>
              <div>
                <span className="block text-[9px] text-[#777f89] tracking-wider uppercase">ORGANIZED BY</span>
                <b className="text-xs sm:text-sm text-white font-bold">SRB ESPORTS</b>
              </div>
            </div>
          </div>

          {/* Right Hero Emblem Visual Art (5 cols) */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-full max-w-[480px] h-[480px] rounded border border-white/10 bg-gradient-to-br from-[#24252a]/60 via-[#0b0d12]/90 to-[#281116]/60 p-6 flex flex-col justify-between shadow-2xl relative overflow-hidden"
                 style={{ clipPath: 'polygon(0 0, 100% 0, 100% 88%, 88% 100%, 0 100%)' }}>
              
              {/* Emblem Top Label */}
              <div className="flex items-center justify-between text-[9px] font-dm-mono tracking-widest text-[#9ba1aa] border-b border-white/10 pb-3">
                <span className="flex items-center gap-2">
                  <i className="w-1.5 h-1.5 rounded-full bg-[#ff4655] shadow-[0_0_10px_#ff4655]" />
                  TOURNAMENT SERIES / 2026
                </span>
                <span>SRB — 001</span>
              </div>

              {/* Glowing Tactical Emblem */}
              <div className="relative my-auto flex items-center justify-center">
                <div className="absolute w-72 h-72 rounded-full border border-[#ff4655]/30 -rotate-25 animate-spin" style={{ animationDuration: '40s' }} />
                <div className="absolute w-60 h-80 rounded-full border border-white/10 rotate-35 animate-spin" style={{ animationDuration: '60s' }} />

                <div className="relative w-48 h-48 rounded-full border border-[#ff4655]/60 bg-radial from-[#ff4655]/20 to-[#08090c] shadow-[0_0_80px_rgba(255,70,85,0.2)] flex flex-col items-center justify-center text-[#ff4655]">
                  <Crosshair className="h-20 w-20 stroke-[0.8]" />
                  <span className="font-heading font-black text-4xl text-white tracking-widest mt-1">SRB</span>
                </div>
              </div>

              {/* Next Event Floating Pill */}
              <div className="bg-[#0b0d12]/95 border border-white/20 p-3.5 rounded flex items-center justify-between shadow-xl">
                <div>
                  <span className="block text-[8px] font-dm-mono text-[#8e96a0] tracking-wider uppercase">NEXT EVENT</span>
                  <b className="font-heading font-bold text-base text-white tracking-wide leading-tight">
                    SRB VALORANT CHAMPIONSHIP
                  </b>
                </div>
                <div className="border-l border-white/20 pl-4 flex items-center gap-2">
                  <strong className="font-heading font-extrabold text-4xl text-[#ff4655] leading-none">02</strong>
                  <span className="text-[9px] font-dm-mono text-[#aab0b8] leading-tight">NOV<br />2026</span>
                </div>
              </div>

              {/* Emblem Footer */}
              <div className="flex items-center justify-between text-[9px] font-dm-mono tracking-widest text-[#9ba1aa] border-t border-white/10 pt-3">
                <span>TACTICAL ESPORTS</span>
                <span>INDIA <b className="text-[#ff4655]">✳</b> 5V5</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee Ticker */}
      <section className="h-12 bg-[#ff4655] text-[#090b0e] overflow-hidden flex items-center font-heading font-black text-sm tracking-widest uppercase">
        <div className="animate-portal-ticker">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} className="flex items-center gap-4">
              SRB VALORANT CHAMPIONSHIP <b className="text-white">✳</b> COMPETE. CONQUER. REPEAT. <b className="text-white">✳</b>
            </span>
          ))}
        </div>
      </section>

      {/* Stats Strip */}
      <section className="max-w-[1320px] mx-auto px-6 py-8 border-b border-[#272d36] grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="flex items-center gap-4 border-r border-[#272d36]/60 pr-4">
          <Trophy className="h-8 w-8 text-[#ff4655] shrink-0" />
          <div>
            <strong className="block font-heading font-bold text-3xl text-white leading-none">₹{tournament.prizePool.total.toLocaleString()} + 1,475 VP</strong>
            <span className="text-[10px] font-dm-mono text-[#818994] uppercase tracking-wider">PRIZE POOL*</span>
          </div>
        </div>

        <div className="flex items-center gap-4 border-r border-[#272d36]/60 pr-4">
          <Users className="h-8 w-8 text-[#ff4655] shrink-0" />
          <div>
            <strong className="block font-heading font-bold text-3xl text-white leading-none">
              {tournament.teams.length.toString().padStart(2, '0')}
            </strong>
            <span className="text-[10px] font-dm-mono text-[#818994] uppercase tracking-wider">REGISTERED TEAMS</span>
          </div>
        </div>

        <div className="flex items-center gap-4 border-r border-[#272d36]/60 pr-4">
          <Swords className="h-8 w-8 text-[#ff4655] shrink-0" />
          <div>
            <strong className="block font-heading font-bold text-3xl text-white leading-none">5V5</strong>
            <span className="text-[10px] font-dm-mono text-[#818994] uppercase tracking-wider">TACTICAL ESPORTS</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <CalendarDays className="h-8 w-8 text-[#ff4655] shrink-0" />
          <div>
            <strong className="block font-heading font-bold text-3xl text-white leading-none">02 NOV</strong>
            <span className="text-[10px] font-dm-mono text-[#818994] uppercase tracking-wider">TOURNAMENT LAUNCH</span>
          </div>
        </div>
      </section>

      {/* Section 01: Tournament Overview */}
      <section id="tournament" className="max-w-[1320px] mx-auto px-6 py-24 border-b border-[#272d36]">
        <div className="flex flex-wrap items-end justify-between mb-12 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-dm-mono text-[#b6bbc2] uppercase tracking-wider mb-2">
              <span className="w-6 h-0.5 bg-[#ff4655]" /> THE COMPETITION
            </div>
            <h2 className="font-heading font-black text-5xl sm:text-7xl uppercase text-white tracking-tight leading-none">
              BUILT FOR THE CLUTCH.
            </h2>
            <p className="text-xs sm:text-sm text-[#929aa4] max-w-md mt-2">
              A competitive format designed to reward teamwork, clutch composure, and tactical execution under high pressure.
            </p>
          </div>
          <div className="font-dm-mono text-xs text-[#929aa4] tracking-wider">
            01 <span className="text-[#ff4655] px-2">—</span> TOURNAMENT
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="bg-gradient-to-br from-[#35161c] via-[#17151a] to-[#101319] border border-[#2a3039] p-7 rounded relative min-h-[300px] flex flex-col justify-between hover:border-[#ff4655] transition">
            <div>
              <div className="w-11 h-11 border border-white/20 flex items-center justify-center text-[#ff4655] mb-6">
                <Target className="h-5 w-5" />
              </div>
              <span className="text-[10px] font-dm-mono text-[#9ba2ac] uppercase tracking-wider">01 / FORMAT</span>
              <h3 className="font-heading font-black text-4xl text-white uppercase leading-none mt-2">
                5V5<br />TACTICAL.
              </h3>
              <p className="text-xs text-[#9ba2ac] mt-3 leading-relaxed">
                Bring your best five. Coordinate every push, execute site retakes, and play as one synchronized unit.
              </p>
            </div>
            <div className="border-t border-white/10 pt-4 flex items-center justify-between text-[10px] font-dm-mono text-slate-300">
              <span>TEAM COMPETITION</span>
              <ArrowUpRight className="h-4 w-4 text-[#ff4655]" />
            </div>
          </div>

          {/* Card 2 */}
          <div className="bg-gradient-to-br from-[#171c23] to-[#0e1116] border border-[#2a3039] p-7 rounded relative min-h-[300px] flex flex-col justify-between hover:border-[#ff4655] transition">
            <div>
              <div className="w-11 h-11 border border-white/20 flex items-center justify-center text-[#ff4655] mb-6">
                <Shield className="h-5 w-5" />
              </div>
              <span className="text-[10px] font-dm-mono text-[#9ba2ac] uppercase tracking-wider">02 / STRUCTURE</span>
              <h3 className="font-heading font-black text-4xl text-white uppercase leading-none mt-2">
                GROUPS TO<br />GLORY.
              </h3>
              <p className="text-xs text-[#9ba2ac] mt-3 leading-relaxed">
                Battle through round-robin or double elimination stages and earn your ticket into the championship playoffs.
              </p>
            </div>
            <div className="border-t border-white/10 pt-4 flex items-center justify-between text-[10px] font-dm-mono text-slate-300">
              <span>BRACKET PROGRESSION</span>
              <ArrowUpRight className="h-4 w-4 text-[#ff4655]" />
            </div>
          </div>

          {/* Card 3 */}
          <div className="bg-gradient-to-br from-[#171c23] to-[#0e1116] border border-[#2a3039] p-7 rounded relative min-h-[300px] flex flex-col justify-between hover:border-[#ff4655] transition">
            <div>
              <div className="w-11 h-11 border border-white/20 flex items-center justify-center text-[#ff4655] mb-6">
                <Medal className="h-5 w-5" />
              </div>
              <span className="text-[10px] font-dm-mono text-[#9ba2ac] uppercase tracking-wider">03 / REWARD</span>
              <h3 className="font-heading font-black text-4xl text-white uppercase leading-none mt-2">
                PLAY FOR<br />THE PRIZE.
              </h3>
              <p className="text-xs text-[#9ba2ac] mt-3 leading-relaxed">
                Put your squad on the competitive map, lift the championship trophy, and claim the ₹{tournament.prizePool.total.toLocaleString()} cash pool + 1,475 VP bounty.
              </p>
            </div>
            <div className="border-t border-white/10 pt-4 flex items-center justify-between text-[10px] font-dm-mono text-slate-300">
              <span>₹{tournament.prizePool.total.toLocaleString()} + 1,475 VP PRIZE POOL*</span>
              <ArrowUpRight className="h-4 w-4 text-[#ff4655]" />
            </div>
          </div>
        </div>
      </section>

      {/* Section 02: Matches & Fixtures */}
      <section id="matches" className="max-w-[1320px] mx-auto px-6 py-24 border-b border-[#272d36]">
        <div className="flex flex-wrap items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-dm-mono text-[#b6bbc2] uppercase tracking-wider mb-2">
              <span className="w-6 h-0.5 bg-[#ff4655]" /> THE BATTLEFIELD
            </div>
            <h2 className="font-heading font-black text-5xl sm:text-7xl uppercase text-white tracking-tight leading-none">
              MATCH CENTER.
            </h2>
            <p className="text-xs sm:text-sm text-[#929aa4] max-w-md mt-2">
              Every round counts. Follow the fixtures, inspect live scores, and track results as games unfold.
            </p>
          </div>
          <div className="font-dm-mono text-xs text-[#929aa4] tracking-wider">
            02 <span className="text-[#ff4655] px-2">—</span> MATCHES
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between p-3.5 bg-[#151a21] border border-[#2a3039] text-xs font-dm-mono text-slate-300">
          <div className="flex items-center gap-2 text-white font-bold">
            <Radio className="h-4 w-4 text-[#ff4655]" /> MATCH FIXTURES
          </div>
          <span className="text-[10px] text-slate-400">ALL TIMES IN IST</span>
        </div>

        {/* Match List */}
        <div className="border-x border-b border-[#2a3039] divide-y divide-[#242a32]">
          {displayMatches.map((m) => (
            <article key={m.id} className="grid grid-cols-1 md:grid-cols-12 items-center gap-4 p-4 sm:p-5 bg-[#0d1015] hover:bg-[#141920] transition">
              <div className="md:col-span-2">
                <span className="font-dm-mono font-bold text-sm text-[#ff4655]">{m.id}</span>
                <span className="block text-[10px] font-dm-mono text-[#77808b] uppercase">{m.round}</span>
              </div>

              <div className="md:col-span-6 flex items-center justify-center gap-6">
                <div className="flex items-center gap-3 flex-1 justify-end min-w-0">
                  <b className="font-heading font-bold text-base text-white truncate">{m.teamA}</b>
                  <div className="w-8 h-8 rounded bg-[#303843] border border-[#46505c] flex items-center justify-center text-xs font-heading font-bold text-white shrink-0">
                    {m.teamA.slice(0, 2)}
                  </div>
                </div>

                <div className="font-heading font-black text-2xl text-slate-200 px-4 py-1 rounded bg-black/40 border border-white/10 shrink-0">
                  {m.status === 'completed' || m.status === 'live' ? `${m.scoreA} : ${m.scoreB}` : 'VS'}
                </div>

                <div className="flex items-center gap-3 flex-1 justify-start min-w-0">
                  <div className="w-8 h-8 rounded bg-[#303843] border border-[#46505c] flex items-center justify-center text-xs font-heading font-bold text-white shrink-0">
                    {m.teamB.slice(0, 2)}
                  </div>
                  <b className="font-heading font-bold text-base text-white truncate">{m.teamB}</b>
                </div>
              </div>

              <div className="md:col-span-2 text-left md:text-center font-dm-mono">
                <span className="block text-xs text-white font-bold">{m.map}</span>
                <span className="text-[10px] text-[#808994]">{m.time}</span>
              </div>

              <div className="md:col-span-2 flex justify-start md:justify-end">
                <span className={`text-[10px] font-dm-mono uppercase px-3 py-1 rounded border font-bold ${
                  m.status === 'completed'
                    ? 'text-[#a7e7b5] border-[#31503a] bg-[#142019]'
                    : m.status === 'live'
                    ? 'text-white border-[#ff4655] bg-[#ff4655] animate-pulse'
                    : 'text-[#e3b36a] border-[#59472b] bg-[#201a11]'
                }`}>
                  {m.status.toUpperCase()}
                </span>
              </div>
            </article>
          ))}
        </div>

        <div className="flex items-center justify-between pt-4 text-xs font-dm-mono text-[#717a84]">
          <span>FIXTURES LIVE SYNCHRONIZED WITH BACKSTAGE COMMAND CENTER</span>
          <button
            onClick={() => onSwitchToTab('command')}
            className="flex items-center gap-1.5 text-white hover:text-[#ff4655] transition font-bold"
          >
            MANAGE IN BACKSTAGE CONTROL <ArrowUpRight className="h-4 w-4 text-[#ff4655]" />
          </button>
        </div>
      </section>

      {/* Section 03: Playoff Bracket */}
      <section id="bracket" className="max-w-[1320px] mx-auto px-6 py-24 border-b border-[#272d36]">
        <div className="flex flex-wrap items-end justify-between mb-12 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-dm-mono text-[#b6bbc2] uppercase tracking-wider mb-2">
              <span className="w-6 h-0.5 bg-[#ff4655]" /> ROAD TO THE FINAL
            </div>
            <h2 className="font-heading font-black text-5xl sm:text-7xl uppercase text-white tracking-tight leading-none">
              THE BRACKET.
            </h2>
            <p className="text-xs sm:text-sm text-[#929aa4] max-w-md mt-2">
              Every win moves your squad one step closer to championship immortality.
            </p>
          </div>
          <div className="font-dm-mono text-xs text-[#929aa4] tracking-wider">
            03 <span className="text-[#ff4655] px-2">—</span> PLAYOFFS
          </div>
        </div>

        {/* Bracket Shell */}
        <div className="border border-[#303741] bg-gradient-to-br from-[#111520] to-[#0b0e15] p-6 rounded relative overflow-hidden">
          <div className="flex flex-wrap items-center justify-between border-b border-[#2c333d] pb-4 mb-6 text-xs font-dm-mono text-slate-300 gap-2">
            <span className="flex items-center gap-2 text-white font-bold">
              <i className="w-2 h-2 rounded-full bg-[#ff4655]" /> {tournament.name} — PLAYOFF TREE
            </span>
            <span className="text-[10px] text-slate-400">
              8-TEAM DOUBLE ELIMINATION · UPPER &amp; LOWER BRACKET + GRAND FINAL
            </span>
          </div>

          <div className="overflow-x-auto pb-2">
            <DoubleElimBracketTree tournament={tournament} filter="all" editable={false} />
          </div>
        </div>
      </section>

      {/* Section 04: Leaderboard & Standings */}
      <section id="leaderboard" className="max-w-[1320px] mx-auto px-6 py-24 border-b border-[#272d36]">
        <div className="flex flex-wrap items-end justify-between mb-8 gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-dm-mono text-[#b6bbc2] uppercase tracking-wider mb-2">
              <span className="w-6 h-0.5 bg-[#ff4655]" /> THE RANKINGS
            </div>
            <h2 className="font-heading font-black text-5xl sm:text-7xl uppercase text-white tracking-tight leading-none">
              TOP OF THE TABLE.
            </h2>
            <p className="text-xs sm:text-sm text-[#929aa4] max-w-md mt-2">
              The standings. The rivalries. The race for qualification.
            </p>
          </div>
          <div className="font-dm-mono text-xs text-[#929aa4] tracking-wider">
            04 <span className="text-[#ff4655] px-2">—</span> LEADERBOARD
          </div>
        </div>

        {/* Table */}
        <div className="border border-[#272d36] rounded overflow-hidden">
          <div className="grid grid-cols-12 bg-[#151a21] p-3 text-[10px] font-dm-mono text-[#7d8690] uppercase tracking-wider">
            <span className="col-span-6 sm:col-span-5">RANK / TEAM</span>
            <span className="col-span-2 text-center">W</span>
            <span className="col-span-2 text-center">L</span>
            <span className="col-span-2 text-center">PTS</span>
            <span className="hidden sm:block col-span-1 text-right">STATUS</span>
          </div>

          <div className="divide-y divide-[#272d36] bg-[#0d1015]">
            {standings.map((t, idx) => (
              <div key={t.id} className="grid grid-cols-12 items-center p-3 text-xs font-dm-mono hover:bg-[#141920] transition">
                <div className="col-span-6 sm:col-span-5 flex items-center gap-3">
                  <span className={`font-heading font-black text-xl w-6 ${idx === 0 ? 'text-[#ff4655]' : 'text-[#78818c]'}`}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="w-7 h-7 rounded bg-[#303843] border border-[#46505c] flex items-center justify-center text-[10px] font-heading font-bold text-white shrink-0">
                    {t.tag.slice(0, 2)}
                  </div>
                  <b className="font-heading font-bold text-sm text-white truncate">{t.name}</b>
                </div>

                <span className="col-span-2 text-center text-slate-300">{t.matchesWon}</span>
                <span className="col-span-2 text-center text-slate-400">{t.matchesLost}</span>
                <strong className="col-span-2 text-center font-heading font-bold text-lg text-white">
                  {t.points}
                </strong>

                <span className="hidden sm:block col-span-1 text-right text-[10px] uppercase font-bold text-[#a7e7b5]">
                  {idx < 4 ? 'QUALIFIED' : 'ELIMINATED'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 05: Prize Banner */}
      <section className="bg-gradient-to-r from-[#1a1218] via-[#15191f] to-[#101319] border-y border-[#2b3038] py-16 relative overflow-hidden">
        <div className="absolute right-10 -top-16 font-heading font-black text-[240px] text-white/[0.03] pointer-events-none select-none">
          SRB
        </div>

        <div className="max-w-[1320px] mx-auto px-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center relative z-10">
          <div className="md:col-span-2 flex justify-center md:justify-start">
            <div className="w-20 h-20 border border-[#444b55] flex items-center justify-center text-[#ff4655]">
              <Trophy className="h-10 w-10 stroke-[1]" />
            </div>
          </div>

          <div className="md:col-span-6 space-y-2 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2 text-xs font-dm-mono text-[#b6bbc2] uppercase tracking-wider">
              <span className="w-6 h-0.5 bg-[#ff4655]" /> THE STAKES
            </div>
            <h2 className="font-heading font-black text-5xl sm:text-6xl uppercase text-white leading-none">
              ONE TITLE.<br /><i className="text-[#ff4655] not-italic">ALL IN.</i>
            </h2>
            <p className="text-xs text-[#8e96a0]">
              Make every round count. Championship glory, official caster spotlight, and prize money await.
            </p>
          </div>

          <div className="md:col-span-4 text-center md:text-right">
            <span className="block text-[10px] font-dm-mono text-[#8c949e] uppercase tracking-wider">TOTAL PRIZE POOL*</span>
            <strong className="block font-heading font-black text-5xl sm:text-6xl text-[#ff4655] leading-none my-1">
              ₹{tournament.prizePool.total.toLocaleString()}
            </strong>
            <small className="text-[9px] font-dm-mono text-[#737c87] uppercase">+ 1,475 VP STREAM BOUNTY</small>
          </div>
        </div>
      </section>

      {/* Section 06: Registration Section */}
      <section id="register" className="max-w-[1320px] mx-auto px-6 py-24">
        <div className="bg-gradient-to-r from-[#191d25] to-[#101318] border border-[#343b45] p-8 sm:p-14 rounded grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative overflow-hidden">
          <div className="lg:col-span-7 space-y-5 relative z-10">
            <div className="flex items-center gap-2 text-xs font-dm-mono text-[#b6bbc2] uppercase tracking-wider">
              <span className="w-6 h-0.5 bg-[#ff4655]" /> YOUR MOMENT STARTS NOW
            </div>
            <h2 className="font-heading font-black text-6xl sm:text-7xl uppercase text-white leading-[0.85]">
              READY TO<br /><i className="text-[#ff4655] not-italic">LOCK IN?</i>
            </h2>
            <p className="text-xs sm:text-sm text-[#a0a7b0] max-w-md leading-relaxed">
              Gather your squad. Pick your roles. Make your mark on the SRB VALORANT CHAMPIONSHIP.
            </p>
            <button
              onClick={() => {
                sfx.playClick();
                setRegisterOpen(true);
              }}
              className="portal-btn"
            >
              REGISTER YOUR TEAM <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
            <div className="font-heading font-black text-[140px] sm:text-[180px] text-[#ff4655]/20 leading-none tracking-tighter">
              5<span className="text-[#ff4655]/40">V</span>5
            </div>
            <div className="text-xs font-dm-mono text-[#d4d7db] tracking-widest text-center uppercase -mt-6">
              ONE SQUAD.<br />ONE DREAM.
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#272d36] py-10 px-6 max-w-[1320px] mx-auto text-xs font-dm-mono text-[#858d97]">
        <div className="flex flex-wrap items-center justify-between pb-6 border-b border-[#272d36] gap-4">
          <div className="flex items-center gap-3">
            <div className="portal-brand-mark w-7 h-7">
              <Crosshair className="h-4 w-4" />
            </div>
            <span className="font-heading font-black text-lg text-white">SRB ESPORTS</span>
            <span className="text-slate-500">| BUILT FOR THE COMPETITIVE.</span>
          </div>

          <button
            onClick={() => onSwitchToTab('command')}
            className="flex items-center gap-1.5 text-white hover:text-[#ff4655] transition font-bold uppercase"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-[#ff4655]" /> BACKSTAGE ADMIN
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between pt-6 gap-4 text-[10px]">
          <span>© 2026 SRB ESPORTS. ALL RIGHTS RESERVED.</span>
          <span>NOT AFFILIATED WITH RIOT GAMES.</span>
          <a href="#home" className="text-white hover:text-[#ff4655] transition">BACK TO TOP ↑</a>
        </div>
      </footer>

      {/* Team Registration Modal */}
      {registerOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRegisterOpen(false);
          }}
        >
          <div className="bg-gradient-to-br from-[#171c23] to-[#0d1015] border border-[#414955] w-full max-w-xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 rounded relative shadow-2xl">
            <button
              onClick={() => setRegisterOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-dm-mono text-[#b6bbc2] uppercase tracking-wider mb-2">
              <span className="w-6 h-0.5 bg-[#ff4655]" /> TEAM ENTRY
            </div>

            <h2 className="font-heading font-black text-4xl sm:text-5xl uppercase text-white leading-none mb-6">
              REGISTER YOUR<br /><i className="text-[#ff4655] not-italic">SQUAD.</i>
            </h2>

            {registered ? (
              <div className="bg-[#142019] border border-[#31503a] p-6 rounded space-y-3">
                <CheckCircle2 className="h-8 w-8 text-[#a7e7b5]" />
                <h3 className="font-heading font-bold text-2xl text-white">REGISTRATION RECEIVED!</h3>
                <p className="text-xs text-[#a6b2a9] leading-relaxed">
                  Your team <b>{form.team}</b> and 5 players have been directly added to the live tournament roster in the control room.
                </p>
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      setRegistered(false);
                      setRegisterOpen(false);
                      onSwitchToTab('teams');
                    }}
                    className="portal-btn text-xs py-2 px-4"
                  >
                    VIEW SQUAD IN ROSTERS <ArrowUpRight className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => {
                      setRegistered(false);
                      setForm({ team: '', captain: '', discord: '', email: '', players: ['', '', '', '', ''] });
                    }}
                    className="portal-btn portal-btn-outline text-xs py-2 px-4"
                  >
                    REGISTER ANOTHER
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4 font-dm-mono text-xs">
                <div>
                  <label className="block text-[#aab1ba] mb-1">TEAM NAME</label>
                  <input
                    required
                    value={form.team}
                    onChange={(e) => setForm({ ...form, team: e.target.value })}
                    placeholder="e.g. SENTINELS"
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-3 rounded outline-none focus:border-[#ff4655]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[#aab1ba] mb-1">TEAM CAPTAIN</label>
                    <input
                      required
                      value={form.captain}
                      onChange={(e) => setForm({ ...form, captain: e.target.value })}
                      placeholder="Captain name"
                      className="w-full bg-[#090c10] border border-[#343c47] text-white p-3 rounded outline-none focus:border-[#ff4655]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#aab1ba] mb-1">DISCORD ID</label>
                    <input
                      required
                      value={form.discord}
                      onChange={(e) => setForm({ ...form, discord: e.target.value })}
                      placeholder="username#0000"
                      className="w-full bg-[#090c10] border border-[#343c47] text-white p-3 rounded outline-none focus:border-[#ff4655]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[#aab1ba] mb-1">CONTACT EMAIL</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="captain@example.com"
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-3 rounded outline-none focus:border-[#ff4655]"
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-white/10">
                  <div className="flex justify-between text-[#d1d5d9]">
                    <span>PLAYER RIOT IDs</span>
                    <small className="text-[#7d8792]">5 PLAYERS REQUIRED</small>
                  </div>

                  {form.players.map((riotId, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 text-[#ff4655] font-bold">{String(idx + 1).padStart(2, '0')}</span>
                      <input
                        required
                        value={riotId}
                        onChange={(e) => updatePlayerRiotId(idx, e.target.value)}
                        placeholder={`Player ${idx + 1} Riot ID#TAG`}
                        className="flex-1 bg-[#090c10] border border-[#343c47] text-white p-2.5 rounded outline-none focus:border-[#ff4655]"
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  className="portal-btn w-full mt-4"
                >
                  SUBMIT TEAM REGISTRATION <ArrowUpRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
