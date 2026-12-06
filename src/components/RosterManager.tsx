import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  Trash2, 
  Edit3, 
  Shuffle, 
  Crown, 
  ShieldCheck, 
  Sparkles,
  Download,
  Upload,
  Crosshair,
  TrendingUp,
  Award,
  Layers,
  CheckCircle,
  Flag,
  UserPlus,
  Palette,
  Monitor,
  MousePointer,
  AlertTriangle,
  Lock,
  Unlock,
  Activity,
  Check,
  X,
  Search,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';
import { Tournament, Team, Player, PlayerHardware, TeamInfraction } from '../types/tournament';
import { sfx } from '../utils/soundEffects';
import confetti from 'canvas-confetti';

interface RosterManagerProps {
  tournament: Tournament;
  onUpdateTournament: (tournament: Tournament) => void;
}

export const RosterManager: React.FC<RosterManagerProps> = ({
  tournament,
  onUpdateTournament,
}) => {
  const [selectedTeamId, setSelectedTeamId] = useState<string>(tournament.teams[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'referee'>('cards');

  // Modals & Forms
  const [showAddTeamModal, setShowAddTeamModal] = useState(false);
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [showInfractionModal, setShowInfractionModal] = useState(false);

  // New Franchise Form
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamTag, setNewTeamTag] = useState('');
  const [newTeamColor, setNewTeamColor] = useState('#ff4655');
  const [newTeamRegion, setNewTeamRegion] = useState('India (Kerala)');
  const [newTeamCoach, setNewTeamCoach] = useState('');

  // New / Edit Athlete Form
  const [athleteIgn, setAthleteIgn] = useState('');
  const [athleteName, setAthleteName] = useState('');
  const [athleteRole, setAthleteRole] = useState('Primary Duelist');
  const [athleteCountry, setAthleteCountry] = useState('IN');
  const [athleteAvatar, setAthleteAvatar] = useState('');
  const [athleteAcs, setAthleteAcs] = useState(240);
  const [athleteKd, setAthleteKd] = useState(1.20);
  const [athleteHs, setAthleteHs] = useState(26);
  const [athleteFirstBloods, setAthleteFirstBloods] = useState(25);
  const [athleteAgents, setAthleteAgents] = useState('Jett, Reyna');
  const [athleteMouse, setAthleteMouse] = useState('Logitech G Pro Superlight');
  const [athleteDpi, setAthleteDpi] = useState(800);
  const [athleteSens, setAthleteSens] = useState(0.32);
  const [athleteMonitorHz, setAthleteMonitorHz] = useState(360);
  const [athleteStation, setAthleteStation] = useState('Stage Left Desk 1');
  const [athleteIsCaptain, setAthleteIsCaptain] = useState(false);

  // Infraction Form
  const [infractionType, setInfractionType] = useState<'warning' | 'round_penalty' | 'economy_fine' | 'technical_violation'>('warning');
  const [infractionDesc, setInfractionDesc] = useState('');

  const selectedTeam: Team = tournament.teams.find((t) => t.id === selectedTeamId) || tournament.teams[0];

  const filteredTeams = tournament.teams.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.tag.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const updateTeam = (updated: Team) => {
    const nextTeams = tournament.teams.map((t) => (t.id === updated.id ? updated : t));
    onUpdateTournament({
      ...tournament,
      teams: nextTeams,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleShuffleSeeds = () => {
    sfx.playClick();
    const shuffled = [...tournament.teams]
      .sort(() => Math.random() - 0.5)
      .map((t, idx) => ({ ...t, seed: idx + 1 }));
    onUpdateTournament({
      ...tournament,
      teams: shuffled,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleToggleLock = () => {
    sfx.playClick();
    if (!selectedTeam) return;
    updateTeam({
      ...selectedTeam,
      rosterLocked: !selectedTeam.rosterLocked,
    });
  };

  const handleAddTeamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim() || !newTeamTag.trim()) return;

    sfx.playVictory();
    confetti({
      particleCount: 80,
      spread: 60,
      origin: { y: 0.6 },
    });

    const newTeam: Team = {
      id: `team_${Date.now()}`,
      name: newTeamName.toUpperCase(),
      tag: newTeamTag.toUpperCase(),
      logo: 'https://tournament.xmdofficial.in/brand/xmd-logo.png',
      color: newTeamColor,
      seed: tournament.teams.length + 1,
      checkedIn: true,
      matchesPlayed: 0,
      matchesWon: 0,
      matchesLost: 0,
      roundsWon: 0,
      roundsLost: 0,
      points: 0,
      region: newTeamRegion,
      coach: newTeamCoach || 'Head Coach',
      rosterLocked: false,
      roster: [],
      infractions: [],
    };

    onUpdateTournament({
      ...tournament,
      teams: [...tournament.teams, newTeam],
      updatedAt: new Date().toISOString(),
    });

    setSelectedTeamId(newTeam.id);
    setShowAddTeamModal(false);
    setNewTeamName('');
    setNewTeamTag('');
  };

  const openAddPlayerModal = () => {
    setEditingPlayer(null);
    setAthleteIgn('');
    setAthleteName('');
    setAthleteRole('Primary Duelist');
    setAthleteCountry('IN');
    setAthleteAvatar('');
    setAthleteAcs(240);
    setAthleteKd(1.20);
    setAthleteHs(26);
    setAthleteFirstBloods(22);
    setAthleteAgents('Jett, Reyna');
    setAthleteMouse('Logitech G Pro Superlight');
    setAthleteDpi(800);
    setAthleteSens(0.32);
    setAthleteMonitorHz(360);
    setAthleteStation(`Desk 0${(selectedTeam?.roster.length || 0) + 1}`);
    setAthleteIsCaptain(selectedTeam?.roster.length === 0);
    setShowAddPlayerModal(true);
  };

  const openEditPlayerModal = (p: Player) => {
    setEditingPlayer(p);
    setAthleteIgn(p.ign);
    setAthleteName(p.name);
    setAthleteRole(p.role || 'Primary Duelist');
    setAthleteCountry(p.country || 'IN');
    setAthleteAvatar(p.avatar || '');
    setAthleteAcs(p.acs || 220);
    setAthleteKd(p.kdRatio || 1.15);
    setAthleteHs(p.headshotPct || 25);
    setAthleteFirstBloods(p.firstBloods || 20);
    setAthleteAgents(p.agentPool?.join(', ') || 'Jett, Reyna');
    setAthleteMouse(p.hardware?.mouse || 'Logitech G Pro Superlight');
    setAthleteDpi(p.hardware?.dpi || 800);
    setAthleteSens(p.hardware?.sens || 0.32);
    setAthleteMonitorHz(p.hardware?.monitorHz || 360);
    setAthleteStation(p.stationSeat || 'Stage Desk 1');
    setAthleteIsCaptain(Boolean(p.isCaptain));
    setShowAddPlayerModal(true);
  };

  const handleSaveAthlete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!athleteIgn.trim() || !selectedTeam) return;

    sfx.playScoreUp();

    const agentsArray = athleteAgents.split(',').map((a) => a.trim()).filter(Boolean);

    const athleteData: Player = {
      id: editingPlayer?.id || `p_${Date.now()}`,
      ign: athleteIgn.toUpperCase(),
      name: athleteName || athleteIgn,
      role: athleteRole,
      country: athleteCountry,
      avatar: athleteAvatar || `https://tournament.xmdofficial.in/player%20card/${athleteIgn.toUpperCase()}.png`,
      isCaptain: athleteIsCaptain,
      isStarter: true,
      kills: editingPlayer?.kills || 0,
      deaths: editingPlayer?.deaths || 0,
      assists: editingPlayer?.assists || 0,
      acs: athleteAcs,
      kdRatio: athleteKd,
      headshotPct: athleteHs,
      firstBloods: athleteFirstBloods,
      agentPool: agentsArray,
      stationSeat: athleteStation,
      hardware: {
        mouse: athleteMouse,
        dpi: athleteDpi,
        sens: athleteSens,
        monitorHz: athleteMonitorHz,
      },
    };

    let updatedRoster = [...selectedTeam.roster];

    if (athleteIsCaptain) {
      updatedRoster = updatedRoster.map((p) => ({ ...p, isCaptain: false }));
    }

    if (editingPlayer) {
      updatedRoster = updatedRoster.map((p) => (p.id === editingPlayer.id ? athleteData : p));
    } else {
      updatedRoster.push(athleteData);
    }

    updateTeam({
      ...selectedTeam,
      roster: updatedRoster,
    });

    setShowAddPlayerModal(false);
  };

  const handleRemovePlayer = (playerId: string) => {
    if (!selectedTeam) return;
    if (window.confirm('Release this athlete from team roster?')) {
      sfx.playClick();
      updateTeam({
        ...selectedTeam,
        roster: selectedTeam.roster.filter((p) => p.id !== playerId),
      });
    }
  };

  const handleSetCaptain = (player: Player) => {
    if (!selectedTeam) return;
    sfx.playClick();
    updateTeam({
      ...selectedTeam,
      roster: selectedTeam.roster.map((p) => ({
        ...p,
        isCaptain: p.id === player.id,
      })),
    });
  };

  const handleAddInfraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || !infractionDesc.trim()) return;

    sfx.playBuzzer();
    const newInfraction: TeamInfraction = {
      id: `inf_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      referee: 'Stage Chief Referee',
      type: infractionType,
      description: infractionDesc,
    };

    updateTeam({
      ...selectedTeam,
      infractions: [...(selectedTeam.infractions || []), newInfraction],
    });

    setInfractionDesc('');
    setShowInfractionModal(false);
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#08090d] text-[#ece8e1] font-sans select-none overflow-hidden p-3 lg:p-5">
      {/* Top Professional Header Bar */}
      <div className="flex flex-wrap items-center justify-between pb-3 border-b-2 border-[#ff4655] mb-4 gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded bg-[#ff4655]/15 border border-[#ff4655]/40 text-[#ff4655]">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-teko text-3xl sm:text-4xl uppercase tracking-wider text-white leading-none">
              FRANCHISE & <span className="text-[#ff4655]">ROSTER OPERATIONS</span>
            </h1>
            <div className="text-xs text-[#8b978f] font-rajdhani font-semibold tracking-wider uppercase">
              {tournament.teams.length} Franchises Registered • Athlete Database • VCT Hardware & Station Desks
            </div>
          </div>
        </div>

        {/* View Switcher & Global Actions */}
        <div className="flex items-center gap-2">
          <div className="flex rounded border border-[#272d3f] bg-[#0e1117] p-1 font-rajdhani text-xs font-bold uppercase">
            <button
              onClick={() => {
                sfx.playClick();
                setViewMode('cards');
              }}
              className={`px-3 py-1 rounded transition ${
                viewMode === 'cards' ? 'bg-[#ff4655] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Athlete Cards
            </button>
            <button
              onClick={() => {
                sfx.playClick();
                setViewMode('referee');
              }}
              className={`px-3 py-1 rounded transition ${
                viewMode === 'referee' ? 'bg-[#ff4655] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Referee Matrix
            </button>
          </div>

          <button
            onClick={handleShuffleSeeds}
            title="Randomize Franchise Seeding"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#141722] hover:bg-[#1a2030] border border-[#272d3f] text-slate-300 hover:text-white text-xs font-rajdhani font-bold uppercase transition"
          >
            <Shuffle className="h-3.5 w-3.5 text-[#00f0ff]" />
            <span>Shuffle Seeds</span>
          </button>

          <button
            onClick={() => {
              sfx.playClick();
              setShowAddTeamModal(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#ff4655] hover:bg-[#e03645] text-white text-xs font-rajdhani font-bold uppercase tracking-wider transition shadow-lg shadow-red-500/20"
          >
            <Plus className="h-4 w-4" />
            <span>Add Franchise</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Workstation Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 h-[calc(100vh-145px)] min-h-[640px]">
        {/* Left Rail: Participating Franchises (3 cols) */}
        <div className="lg:col-span-3 bg-[#0e1017] border border-[#272d3f] rounded flex flex-col relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-[#ff4655]"></div>

          {/* Search Header */}
          <div className="p-3 border-b border-[#272d3f] bg-black/30 space-y-2">
            <div className="flex items-center justify-between font-rajdhani font-bold text-xs uppercase tracking-wider text-slate-300">
              <span className="flex items-center gap-1.5">
                <Crown className="h-3.5 w-3.5 text-[#ffbe1a]" />
                PARTICIPATING FRANCHISES
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400">
                {tournament.teams.length} TEAMS
              </span>
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
              <input
                type="text"
                placeholder="Search franchise or tag..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#08090d] border border-[#272d3f] rounded pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-[#ff4655] outline-none"
              />
            </div>
          </div>

          {/* Scrollable Team List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {filteredTeams.map((t) => {
              const isSelected = selectedTeam?.id === t.id;
              return (
                <div
                  key={t.id}
                  onClick={() => {
                    sfx.playClick();
                    setSelectedTeamId(t.id);
                  }}
                  className={`p-2.5 rounded border transition cursor-pointer flex items-center justify-between relative group ${
                    isSelected
                      ? 'bg-[#1a2030] border-[#ff4655] border-l-4 border-l-[#ff4655] shadow-lg shadow-red-500/10'
                      : 'bg-[#12151e]/80 border-white/5 hover:border-[#ff4655]/50 hover:bg-[#161c2b]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div 
                      className="w-9 h-9 rounded flex items-center justify-center font-heading font-black text-sm text-white border shrink-0 overflow-hidden"
                      style={{ 
                        backgroundColor: t.color ? `${t.color}25` : '#ff465525',
                        borderColor: t.color || '#ff4655' 
                      }}
                    >
                      {t.logo ? (
                        <img src={t.logo} alt={t.tag} className="w-full h-full object-cover" />
                      ) : (
                        t.tag.slice(0, 3)
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="font-rajdhani font-bold text-sm text-white truncate flex items-center gap-1.5">
                        <span className="truncate">{t.name}</span>
                        <span className="text-xs text-[#00f0ff] font-mono">[{t.tag}]</span>
                      </div>
                      <div className="text-[11px] text-[#8b978f] font-mono flex items-center gap-2">
                        <span>{t.roster.length}/6 Athletes</span>
                        <span>•</span>
                        <span className="text-emerald-400 font-bold">{t.matchesWon}W - {t.matchesLost}L</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end shrink-0">
                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-black/40 border border-white/10 text-slate-300">
                      SEED #{t.seed}
                    </span>
                    {t.rosterLocked && (
                      <span className="text-[9px] text-[#ffbe1a] font-mono mt-1 flex items-center gap-0.5">
                        <Lock className="h-2.5 w-2.5" /> LOCKED
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Stage: Selected Franchise Headquarters (9 cols) */}
        {selectedTeam ? (
          <div className="lg:col-span-9 bg-[#0e1017] border border-[#272d3f] rounded flex flex-col relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-[#ff4655]"></div>

            {/* Franchise Hero Command Banner */}
            <div className="p-4 sm:p-5 border-b border-[#272d3f] bg-radial from-[#192233] to-[#0e1017] relative">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div 
                    className="w-16 h-16 rounded-xl flex items-center justify-center border-2 shadow-2xl overflow-hidden shrink-0"
                    style={{ 
                      borderColor: selectedTeam.color || '#ff4655', 
                      backgroundColor: `${selectedTeam.color || '#ff4655'}20` 
                    }}
                  >
                    {selectedTeam.logo ? (
                      <img src={selectedTeam.logo} alt={selectedTeam.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-heading font-black text-2xl text-white">{selectedTeam.tag}</span>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="font-teko text-4xl sm:text-5xl uppercase tracking-wider text-white leading-none">
                        [{selectedTeam.tag}] {selectedTeam.name}
                      </h2>
                      <span className="text-xs font-mono font-bold uppercase px-2.5 py-0.5 rounded bg-[#ff4655]/20 text-[#ff4655] border border-[#ff4655]/40">
                        SEED #{selectedTeam.seed}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs font-rajdhani text-slate-300">
                      <span>REGION: <strong className="text-white">{selectedTeam.region || 'Global'}</strong></span>
                      <span>•</span>
                      <span>COACH: <strong className="text-[#00f0ff]">{selectedTeam.coach || 'Head Coach'}</strong></span>
                      <span>•</span>
                      <span>STAGE DESK: <strong className="text-slate-300">{selectedTeam.stageDesk || 'Main Arena'}</strong></span>
                      <span>•</span>
                      <span>SQUAD SIZE: <strong className="text-[#ffbe1a]">{selectedTeam.roster.length} / 6</strong></span>
                    </div>
                  </div>
                </div>

                {/* Team Controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleToggleLock}
                    title={selectedTeam.rosterLocked ? 'Unlock roster modifications' : 'Lock roster against modifications'}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-rajdhani font-bold uppercase tracking-wider border transition ${
                      selectedTeam.rosterLocked
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                    }`}
                  >
                    {selectedTeam.rosterLocked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                    <span>{selectedTeam.rosterLocked ? 'Roster Locked' : 'Roster Unlocked'}</span>
                  </button>

                  <button
                    onClick={() => setShowInfractionModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1b2336] hover:bg-[#253047] border border-[#2c3e50] text-slate-300 hover:text-white text-xs font-rajdhani font-bold uppercase tracking-wider transition"
                  >
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                    <span>Report Infraction</span>
                  </button>

                  <button
                    disabled={selectedTeam.rosterLocked || selectedTeam.roster.length >= 6}
                    onClick={openAddPlayerModal}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#ff4655] hover:bg-[#e03645] text-white text-xs font-rajdhani font-bold uppercase tracking-wider transition shadow-lg shadow-red-500/20 disabled:opacity-40"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>+ Sign Athlete</span>
                  </button>
                </div>
              </div>

              {/* Infractions Bar if any */}
              {selectedTeam.infractions && selectedTeam.infractions.length > 0 && (
                <div className="mt-3 p-2 bg-amber-950/40 border border-amber-500/40 rounded flex items-center justify-between text-xs font-mono text-amber-300">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>ACTIVE DISCIPLINARY RECORD: {selectedTeam.infractions.length} Violation(s) Logged</span>
                  </div>
                  <span className="text-[10px] text-amber-400 font-bold uppercase">
                    Latest: {selectedTeam.infractions[selectedTeam.infractions.length - 1].description}
                  </span>
                </div>
              )}
            </div>

            {/* Main Stage Roster Section */}
            <div className="flex-1 overflow-y-auto p-4">
              {viewMode === 'cards' ? (
                /* Card View: High Impact VCT Player Cards */
                <div>
                  <div className="flex items-center justify-between mb-3 text-xs font-rajdhani font-bold uppercase tracking-wider text-slate-400">
                    <span>ACTIVE SQUAD LINEUP ({selectedTeam.roster.length} OF 6 ATHLETES)</span>
                    <span className="text-[#00f0ff]">OFFICIAL VCT ATHLETE DOSSIERS</span>
                  </div>

                  {selectedTeam.roster.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-[#272d3f] rounded bg-black/20 space-y-3">
                      <UserPlus className="h-10 w-10 text-slate-600 animate-pulse" />
                      <h3 className="font-rajdhani font-bold text-lg text-slate-300 uppercase">
                        No athletes signed to {selectedTeam.name}
                      </h3>
                      <p className="text-xs text-slate-500 max-w-sm">
                        Use the "+ Sign Athlete" button or draft players from the Franchise Auction Room to build this squad.
                      </p>
                      <button
                        onClick={openAddPlayerModal}
                        className="portal-btn text-xs py-2 px-4"
                      >
                        + SIGN FIRST ATHLETE
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                      {selectedTeam.roster.map((player) => {
                        const isCaptain = Boolean(player.isCaptain);
                        return (
                          <div
                            key={player.id}
                            className={`rounded border bg-gradient-to-br from-[#121722] to-[#0c0e14] p-3.5 relative flex flex-col justify-between transition hover:border-[#ff4655] group ${
                              isCaptain 
                                ? 'border-[#00f0ff]/50 shadow-lg shadow-cyan-500/10' 
                                : 'border-[#272d3f]'
                            }`}
                          >
                            {/* Card Header: Role & Badges */}
                            <div>
                              <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2.5">
                                <span className={`text-[10px] font-rajdhani font-bold uppercase px-2 py-0.5 rounded border ${
                                  player.role?.toLowerCase().includes('duelist')
                                    ? 'text-[#ff4655] border-[#ff4655]/40 bg-[#ff4655]/10'
                                    : player.role?.toLowerCase().includes('controller')
                                    ? 'text-purple-400 border-purple-500/40 bg-purple-500/10'
                                    : player.role?.toLowerCase().includes('initiator')
                                    ? 'text-[#00f0ff] border-[#00f0ff]/40 bg-[#00f0ff]/10'
                                    : 'text-[#ffbe1a] border-[#ffbe1a]/40 bg-[#ffbe1a]/10'
                                }`}>
                                  {player.role || 'Flex'}
                                </span>

                                <div className="flex items-center gap-1.5">
                                  {isCaptain && (
                                    <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-[#00f0ff] uppercase bg-[#00f0ff]/10 border border-[#00f0ff]/40 px-1.5 py-0.5 rounded">
                                      <Crown className="h-3 w-3 text-[#00f0ff]" /> IGL / CPT
                                    </span>
                                  )}
                                  <span className="text-[10px] font-mono text-slate-400 uppercase">
                                    {player.stationSeat || 'Seat 1'}
                                  </span>
                                </div>
                              </div>

                              {/* Player Visual & Identity */}
                              <div className="flex items-center gap-3">
                                <div className="w-16 h-16 rounded overflow-hidden border border-[#272d3f] bg-black/60 shrink-0 relative">
                                  {player.avatar ? (
                                    <img
                                      src={player.avatar}
                                      alt={player.ign}
                                      className="w-full h-full object-cover group-hover:scale-105 transition"
                                      onError={(e) => {
                                        (e.target as HTMLElement).style.display = 'none';
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center font-heading font-black text-xl text-slate-500">
                                      {player.ign.slice(0, 2)}
                                    </div>
                                  )}
                                </div>

                                <div className="min-w-0 flex-1">
                                  <div className="font-teko text-2xl sm:text-3xl text-white uppercase tracking-wider leading-none truncate">
                                    {player.ign}
                                  </div>
                                  <div className="text-xs font-mono text-slate-400 truncate">
                                    {player.name} • {player.country || 'IN'}
                                  </div>
                                  {player.agentPool && player.agentPool.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {player.agentPool.map((ag) => (
                                        <span key={ag} className="text-[9px] font-mono bg-black/40 text-slate-300 px-1.5 py-0.2 rounded border border-white/5">
                                          {ag}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Performance Metrics Matrix */}
                              <div className="grid grid-cols-4 gap-1.5 bg-black/35 border border-white/5 p-2 rounded mt-3 text-center font-mono">
                                <div>
                                  <span className="block text-[8px] text-slate-500 uppercase">ACS</span>
                                  <strong className="text-xs text-white font-bold">{player.acs || 220}</strong>
                                </div>
                                <div>
                                  <span className="block text-[8px] text-slate-500 uppercase">K/D</span>
                                  <strong className="text-xs text-emerald-400 font-bold">{player.kdRatio || 1.15}</strong>
                                </div>
                                <div>
                                  <span className="block text-[8px] text-slate-500 uppercase">HS %</span>
                                  <strong className="text-xs text-[#00f0ff] font-bold">{player.headshotPct || 25}%</strong>
                                </div>
                                <div>
                                  <span className="block text-[8px] text-slate-500 uppercase">FB</span>
                                  <strong className="text-xs text-[#ffbe1a] font-bold">{player.firstBloods || 18}</strong>
                                </div>
                              </div>

                              {/* Hardware Specs Pill */}
                              {player.hardware && (
                                <div className="text-[10px] font-mono text-slate-400 border-t border-white/5 pt-2 mt-2 flex items-center justify-between">
                                  <span className="truncate">{player.hardware.mouse || 'Pro Mouse'}</span>
                                  <span className="text-[#00f0ff] shrink-0 font-bold">
                                    {player.hardware.dpi} DPI · {player.hardware.sens} Sens
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Card Footer Actions */}
                            <div className="flex items-center justify-between pt-3 border-t border-white/10 mt-3">
                              {!isCaptain && (
                                <button
                                  onClick={() => handleSetCaptain(player)}
                                  className="text-[10px] font-mono text-slate-400 hover:text-[#00f0ff] transition flex items-center gap-1"
                                >
                                  <Crown className="h-3 w-3" /> Make Captain
                                </button>
                              )}
                              <div className="flex items-center gap-2 ml-auto">
                                <button
                                  onClick={() => openEditPlayerModal(player)}
                                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 transition"
                                  title="Edit Athlete Specs"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  onClick={() => handleRemovePlayer(player.id)}
                                  className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                                  title="Release Athlete"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                /* Referee Matrix View: VCT Tournament Match Table */
                <div className="border border-[#272d3f] rounded overflow-hidden">
                  <div className="grid grid-cols-12 bg-[#151a21] p-3 text-[10px] font-mono text-[#7d8690] uppercase tracking-wider">
                    <span className="col-span-3">ATHLETE / IGN</span>
                    <span className="col-span-2">TACTICAL ROLE</span>
                    <span className="col-span-2">STATION DESK</span>
                    <span className="col-span-2">HARDWARE RATIO</span>
                    <span className="col-span-2">METRICS (ACS / KD)</span>
                    <span className="col-span-1 text-right">ACTION</span>
                  </div>

                  <div className="divide-y divide-[#272d3f] bg-[#0d1015]">
                    {selectedTeam.roster.map((player) => (
                      <div key={player.id} className="grid grid-cols-12 items-center p-3 text-xs font-mono hover:bg-[#141920] transition">
                        <div className="col-span-3 flex items-center gap-2">
                          {player.isCaptain && <Crown className="h-3.5 w-3.5 text-[#00f0ff]" />}
                          <div>
                            <span className="font-bold text-white block">{player.ign}</span>
                            <small className="text-slate-500">{player.name}</small>
                          </div>
                        </div>

                        <span className="col-span-2 text-slate-300">{player.role}</span>
                        <span className="col-span-2 text-slate-400">{player.stationSeat || 'Stage Desk'}</span>
                        <span className="col-span-2 text-[#00f0ff]">
                          {player.hardware?.dpi || 800} DPI · {player.hardware?.sens || 0.32}
                        </span>
                        <span className="col-span-2 text-emerald-400 font-bold">
                          {player.acs || 220} ACS · {player.kdRatio || 1.15} KD
                        </span>

                        <div className="col-span-1 flex justify-end gap-1">
                          <button
                            onClick={() => openEditPlayerModal(player)}
                            className="p-1 text-slate-400 hover:text-white"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="lg:col-span-9 flex items-center justify-center p-12 text-slate-500 font-rajdhani text-lg">
            SELECT A FRANCHISE FROM THE LEFT RAIL
          </div>
        )}
      </div>

      {/* Modal 1: Sign / Edit Athlete */}
      {showAddPlayerModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddPlayerModal(false);
          }}
        >
          <div className="bg-gradient-to-br from-[#171c23] to-[#0d1015] border border-[#414955] w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 rounded relative shadow-2xl font-mono text-xs">
            <button
              onClick={() => setShowAddPlayerModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-xs font-dm-mono text-[#ff4655] uppercase tracking-wider mb-2">
              <Sparkles className="h-4 w-4" />
              <span>ATHLETE RECRUITMENT DOSSIER</span>
            </div>

            <h2 className="font-heading font-black text-3xl uppercase text-white leading-none mb-4">
              {editingPlayer ? `UPDATE SPECS: ${editingPlayer.ign}` : `SIGN ATHLETE TO ${selectedTeam?.name}`}
            </h2>

            <form onSubmit={handleSaveAthlete} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">IN-GAME NAME (IGN) *</label>
                  <input
                    required
                    value={athleteIgn}
                    onChange={(e) => setAthleteIgn(e.target.value)}
                    placeholder="e.g. TenZ, Chrono"
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none focus:border-[#ff4655]"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">FULL ATHLETE NAME</label>
                  <input
                    value={athleteName}
                    onChange={(e) => setAthleteName(e.target.value)}
                    placeholder="e.g. Tyson Ngo"
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none focus:border-[#ff4655]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">TACTICAL ROLE</label>
                  <select
                    value={athleteRole}
                    onChange={(e) => setAthleteRole(e.target.value)}
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none focus:border-[#ff4655]"
                  >
                    <option value="Primary Duelist">Primary Duelist</option>
                    <option value="Entry / Initiator">Entry / Initiator</option>
                    <option value="Controller / Smokes">Controller / Smokes</option>
                    <option value="IGL / Sentinel">IGL / Sentinel</option>
                    <option value="Flex / Oper">Flex / Oper</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">COUNTRY</label>
                  <input
                    value={athleteCountry}
                    onChange={(e) => setAthleteCountry(e.target.value)}
                    placeholder="e.g. IN, US, CA"
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none focus:border-[#ff4655]"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">STATION DESK</label>
                  <input
                    value={athleteStation}
                    onChange={(e) => setAthleteStation(e.target.value)}
                    placeholder="e.g. Stage Left Desk 1"
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none focus:border-[#ff4655]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">SIGNATURE AGENT POOL (COMMA-SEPARATED)</label>
                <input
                  value={athleteAgents}
                  onChange={(e) => setAthleteAgents(e.target.value)}
                  placeholder="e.g. Jett, Reyna, Yoru"
                  className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none focus:border-[#ff4655]"
                />
              </div>

              {/* Performance Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
                <div>
                  <label className="block text-slate-400 mb-1">ACS RATING</label>
                  <input
                    type="number"
                    value={athleteAcs}
                    onChange={(e) => setAthleteAcs(Number(e.target.value))}
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">K/D RATIO</label>
                  <input
                    type="number"
                    step="0.01"
                    value={athleteKd}
                    onChange={(e) => setAthleteKd(Number(e.target.value))}
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">HEADSHOT %</label>
                  <input
                    type="number"
                    value={athleteHs}
                    onChange={(e) => setAthleteHs(Number(e.target.value))}
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">FIRST BLOODS</label>
                  <input
                    type="number"
                    value={athleteFirstBloods}
                    onChange={(e) => setAthleteFirstBloods(Number(e.target.value))}
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none"
                  />
                </div>
              </div>

              {/* Hardware Specs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
                <div>
                  <label className="block text-slate-400 mb-1">ESPORTS MOUSE</label>
                  <input
                    value={athleteMouse}
                    onChange={(e) => setAthleteMouse(e.target.value)}
                    placeholder="e.g. Logitech Superlight"
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">DPI</label>
                  <input
                    type="number"
                    value={athleteDpi}
                    onChange={(e) => setAthleteDpi(Number(e.target.value))}
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">SENSITIVITY</label>
                  <input
                    type="number"
                    step="0.01"
                    value={athleteSens}
                    onChange={(e) => setAthleteSens(Number(e.target.value))}
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="chkCaptain"
                  checked={athleteIsCaptain}
                  onChange={(e) => setAthleteIsCaptain(e.target.checked)}
                  className="rounded border-[#343c47] text-[#ff4655]"
                />
                <label htmlFor="chkCaptain" className="text-white font-bold cursor-pointer">
                  Designate as Team Captain / In-Game Leader (IGL)
                </label>
              </div>

              <button
                type="submit"
                className="portal-btn w-full mt-4"
              >
                {editingPlayer ? 'SAVE ATHLETE MODIFICATIONS' : 'SIGN ATHLETE TO ROSTER'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Add Franchise */}
      {showAddTeamModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddTeamModal(false);
          }}
        >
          <div className="bg-gradient-to-br from-[#171c23] to-[#0d1015] border border-[#414955] w-full max-w-md p-6 rounded relative shadow-2xl font-mono text-xs">
            <button
              onClick={() => setShowAddTeamModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="font-heading font-black text-3xl uppercase text-white leading-none mb-4">
              REGISTER NEW FRANCHISE
            </h2>

            <form onSubmit={handleAddTeamSubmit} className="space-y-4">
              <div>
                <label className="block text-slate-400 mb-1">TEAM NAME *</label>
                <input
                  required
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  placeholder="e.g. CLOUD9"
                  className="w-full bg-[#090c10] border border-[#343c47] text-white p-2.5 rounded outline-none focus:border-[#ff4655]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">SHORT TAG *</label>
                  <input
                    required
                    value={newTeamTag}
                    onChange={(e) => setNewTeamTag(e.target.value)}
                    placeholder="e.g. C9"
                    className="w-full bg-[#090c10] border border-[#343c47] text-white p-2.5 rounded outline-none focus:border-[#ff4655]"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">BRAND COLOR</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={newTeamColor}
                      onChange={(e) => setNewTeamColor(e.target.value)}
                      className="h-10 w-12 bg-transparent cursor-pointer"
                    />
                    <span className="text-white font-mono">{newTeamColor}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">COMPETITIVE REGION</label>
                <input
                  value={newTeamRegion}
                  onChange={(e) => setNewTeamRegion(e.target.value)}
                  placeholder="e.g. India (Kerala)"
                  className="w-full bg-[#090c10] border border-[#343c47] text-white p-2.5 rounded outline-none focus:border-[#ff4655]"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">HEAD COACH</label>
                <input
                  value={newTeamCoach}
                  onChange={(e) => setNewTeamCoach(e.target.value)}
                  placeholder="Coach name"
                  className="w-full bg-[#090c10] border border-[#343c47] text-white p-2.5 rounded outline-none focus:border-[#ff4655]"
                />
              </div>

              <button
                type="submit"
                className="portal-btn w-full mt-4"
              >
                CREATE FRANCHISE
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Report Infraction */}
      {showInfractionModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInfractionModal(false);
          }}
        >
          <div className="bg-gradient-to-br from-[#171c23] to-[#0d1015] border border-amber-500/50 w-full max-w-md p-6 rounded relative shadow-2xl font-mono text-xs">
            <button
              onClick={() => setShowInfractionModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-amber-400 mb-2">
              <ShieldAlert className="h-5 w-5" />
              <span className="font-bold">STAGE REFEREE DISCIPLINARY LOG</span>
            </div>

            <h2 className="font-heading font-black text-2xl uppercase text-white leading-none mb-4">
              LOG INFRACTION: {selectedTeam?.name}
            </h2>

            <form onSubmit={handleAddInfraction} className="space-y-4">
              <div>
                <label className="block text-slate-400 mb-1">PENALTY CLASSIFICATION</label>
                <select
                  value={infractionType}
                  onChange={(e) => setInfractionType(e.target.value as unknown as typeof infractionType)}
                  className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none"
                >
                  <option value="warning">Official Warning</option>
                  <option value="round_penalty">Round Penalty (Forfeit 1 Round)</option>
                  <option value="economy_fine">Economy Penalty</option>
                  <option value="technical_violation">Technical / Hardware Violation</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">INFRACTION DETAILS</label>
                <textarea
                  required
                  rows={3}
                  value={infractionDesc}
                  onChange={(e) => setInfractionDesc(e.target.value)}
                  placeholder="e.g. Unauthorized communication during tactical pause."
                  className="w-full bg-[#090c10] border border-[#343c47] text-white p-2 rounded outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded bg-amber-600 hover:bg-amber-500 text-black font-bold uppercase transition"
              >
                RECORD VIOLATION
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
