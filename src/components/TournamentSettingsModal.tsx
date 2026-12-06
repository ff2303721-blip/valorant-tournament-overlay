import React, { useState } from 'react';
import { 
  Settings, 
  Trophy, 
  DollarSign, 
  Download, 
  Upload, 
  RotateCcw, 
  X, 
  Save, 
  Sparkles,
  Layers,
  Gamepad2
} from 'lucide-react';
import { Tournament, TournamentFormat, GameTitle } from '../types/tournament';
import { sfx } from '../utils/soundEffects';
import { DEFAULT_TOURNAMENT, XMD_TOURNAMENT_PRESET } from '../data/defaultTournaments';
import { supabaseService } from '../utils/supabaseClient';
import { Database, Cloud, CheckCircle2, AlertCircle } from 'lucide-react';

interface TournamentSettingsModalProps {
  tournament: Tournament;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: Tournament) => void;
  onLoadPreset: (preset: Tournament) => void;
}

export const TournamentSettingsModal: React.FC<TournamentSettingsModalProps> = ({
  tournament,
  isOpen,
  onClose,
  onSave,
  onLoadPreset,
}) => {
  if (!isOpen) return null;

  const [formData, setFormData] = useState<Tournament>({ ...tournament });
  const [supabaseUrl, setSupabaseUrl] = useState(supabaseService.getConfig().url);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(supabaseService.getConfig().anonKey);
  const [connectionStatus, setConnectionStatus] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);

  const handleTestSupabase = async () => {
    setIsTesting(true);
    setConnectionStatus('Testing connection...');
    supabaseService.saveConfig(supabaseUrl, supabaseAnonKey);
    const res = await supabaseService.testConnection();
    setIsTesting(false);
    setConnectionStatus(res.message);
    if (res.success) {
      sfx.playScoreUp();
    } else {
      sfx.playBuzzer();
    }
  };

  const handleSave = () => {
    sfx.playScoreUp();
    if (supabaseUrl && supabaseAnonKey) {
      supabaseService.saveConfig(supabaseUrl, supabaseAnonKey);
      supabaseService.syncTournamentState(formData);
    }
    onSave(formData);
    onClose();
  };

  const handleExportJson = () => {
    sfx.playClick();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(formData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `${formData.name.toLowerCase().replace(/\s+/g, '_')}_backup.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string) as Tournament;
        if (parsed.id && parsed.teams) {
          sfx.playVictory();
          onSave(parsed);
          onClose();
        } else {
          alert('Invalid tournament configuration format.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded border border-[#222d44] bg-[#0c101a] p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto font-mono text-xs select-none">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[#182030]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded border border-[#222c42] bg-[#121826] text-blue-400 font-bold">
              <Settings className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-tight">
                TOURNAMENT ENGINE & SYSTEM CONFIGURATION
              </h2>
              <p className="text-[10px] text-slate-500">
                PROFILES, STAGE FORMATS, PRIZE POOLS & ARCHIVAL BACKUPS
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2 space-y-1">
            <label className="text-[10px] text-slate-400 uppercase">OFFICIAL TOURNAMENT TITLE:</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full rounded border border-[#222c42] bg-[#07090e] px-2.5 py-1.5 text-xs text-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase">ESPORTS TITLE / GAME:</label>
            <select
              value={formData.game}
              onChange={(e) => setFormData({ ...formData, game: e.target.value as GameTitle })}
              className="w-full rounded border border-[#222c42] bg-[#07090e] px-2.5 py-1.5 text-xs text-blue-300 font-bold focus:border-blue-500 focus:outline-none"
            >
              <option value="valorant">VALORANT</option>
              <option value="cs2">Counter-Strike 2</option>
              <option value="rocket_league">Rocket League</option>
              <option value="league_of_legends">League of Legends</option>
              <option value="apex_legends">Apex Legends / Battle Royale</option>
              <option value="smash_bros">Super Smash Bros / Fighting</option>
              <option value="custom_esports">Custom Esports / General</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase">TOURNAMENT FORMAT:</label>
            <select
              value={formData.format}
              onChange={(e) => setFormData({ ...formData, format: e.target.value as TournamentFormat })}
              className="w-full rounded border border-[#222c42] bg-[#07090e] px-2.5 py-1.5 text-xs text-purple-300 font-bold focus:border-blue-500 focus:outline-none"
            >
              <option value="double_elim">Double Elimination (Upper & Lower)</option>
              <option value="single_elim">Single Elimination</option>
              <option value="round_robin">Round Robin Groups</option>
              <option value="swiss">Swiss System (Buchholz)</option>
              <option value="battle_royale">Battle Royale Lobby Matrix</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase">TOTAL PRIZE POOL ($):</label>
            <input
              type="number"
              value={formData.prizePool.total}
              onChange={(e) => {
                const total = parseInt(e.target.value) || 0;
                setFormData({
                  ...formData,
                  prizePool: {
                    ...formData.prizePool,
                    total,
                  },
                });
              }}
              className="w-full rounded border border-[#222c42] bg-[#07090e] px-2.5 py-1.5 text-xs text-yellow-400 font-bold focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-slate-400 uppercase">FIRST PLACE SHARE ($):</label>
            <input
              type="number"
              value={formData.prizePool.distribution?.[0]?.amount || 500000}
              onChange={(e) => {
                const amount = parseInt(e.target.value) || 0;
                const dist = formData.prizePool.distribution ? [...formData.prizePool.distribution] : [];
                if (dist[0]) {
                  dist[0] = { ...dist[0], amount };
                }
                setFormData({
                  ...formData,
                  prizePool: {
                    ...formData.prizePool,
                    distribution: dist,
                  },
                });
              }}
              className="w-full rounded border border-[#222c42] bg-[#07090e] px-2.5 py-1.5 text-xs text-emerald-400 font-bold focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Supabase Cloud Database Configuration */}
        <div className="space-y-3 pt-3 border-t border-[#182030] bg-[#070a12]/60 p-3.5 rounded border border-[#222c42]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-emerald-400" />
              <span className="font-bold text-white text-xs uppercase tracking-wide">
                SUPABASE CLOUD PERSISTENCE
              </span>
            </div>
            <span className={`text-[9px] px-2 py-0.5 rounded uppercase font-bold ${
              supabaseService.isConfigured() 
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' 
                : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
            }`}>
              {supabaseService.isConfigured() ? 'CLOUD CONNECTED' : 'OFFLINE STORAGE'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] text-slate-400 block mb-1">PROJECT URL</label>
              <input
                type="text"
                placeholder="https://xyzcompany.supabase.co"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                className="w-full rounded border border-[#222c42] bg-[#07090e] px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-[10px] text-slate-400 block mb-1">ANON API KEY</label>
              <input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsIn..."
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
                className="w-full rounded border border-[#222c42] bg-[#07090e] px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              disabled={isTesting || !supabaseUrl || !supabaseAnonKey}
              onClick={handleTestSupabase}
              className="flex items-center gap-1.5 px-3 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold uppercase transition disabled:opacity-40"
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>{isTesting ? 'Testing...' : 'Test Connection'}</span>
            </button>

            {connectionStatus && (
              <span className="text-[10px] text-slate-300 font-mono">
                {connectionStatus}
              </span>
            )}
          </div>
        </div>

        {/* Quick Presets */}
        <div className="space-y-2 pt-2 border-t border-[#182030]">
          <div className="flex items-center justify-between">
            <label className="text-[10px] text-slate-400 uppercase">RELOAD COMPETITIVE PRESETS:</label>
            <button
              type="button"
              onClick={() => {
                sfx.playClick();
                onLoadPreset({ ...formData, rounds: [], activeMatchId: '' });
                onClose();
              }}
              className="px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-[10px] font-bold uppercase"
            >
              CLEAR ALL MATCHES
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                sfx.playClick();
                setFormData(DEFAULT_TOURNAMENT);
              }}
              className="rounded border border-[#1b2336] bg-[#090d16] p-2.5 text-left hover:border-rose-500 hover:bg-[#0e1422] transition-colors"
            >
              <div className="font-bold text-white text-xs">NDL 8-TEAM DOUBLE ELIM</div>
              <div className="text-[10px] text-slate-500">14 Matches • Upper/Lower + Grand Final</div>
            </button>

            <button
              type="button"
              onClick={() => {
                sfx.playClick();
                setFormData(XMD_TOURNAMENT_PRESET);
              }}
              className="rounded border border-[#1b2336] bg-[#090d16] p-2.5 text-left hover:border-blue-500 hover:bg-[#0e1422] transition-colors"
            >
              <div className="font-bold text-white text-xs">XMD VALORANT TOURNAMENT</div>
              <div className="text-[10px] text-slate-500">SRB STUDIOS • 6 Franchises • ₹6,000 + 1,475 VP</div>
            </button>
          </div>
        </div>

        {/* JSON Import & Export */}
        <div className="flex items-center justify-between pt-2 border-t border-[#182030]">
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportJson}
              className="flex items-center gap-1.5 rounded border border-[#222c42] bg-[#111724] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
            >
              <Download className="h-3 w-3 text-blue-400" />
              <span>Export Manifest</span>
            </button>

            <label className="flex items-center gap-1.5 rounded border border-[#222c42] bg-[#111724] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer transition-colors">
              <Upload className="h-3 w-3 text-purple-400" />
              <span>Import Config</span>
              <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="rounded border border-[#222c42] bg-[#111724] px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-1.5 rounded bg-blue-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-blue-500 transition-colors shadow-sm"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Configuration</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
