import React from 'react';
import { Modal } from './Modal';
import { Keyboard, Key } from 'lucide-react';

export interface Shortcut {
  key: string;
  description: string;
  category: string;
  modifiers?: ('ctrl' | 'shift' | 'alt' | 'meta')[];
}

const SHORTCUTS: Shortcut[] = [
  // Global
  { key: 'K', description: 'Open Command Palette', category: 'Global', modifiers: ['meta'] },
  { key: '/', description: 'Focus Search / Quick Jump', category: 'Global' },
  { key: 'Escape', description: 'Close Modal / Deselect', category: 'Global' },

  // Match Operations
  { key: '1', description: 'Team 1 Round Win (Elim)', category: 'Match Operations' },
  { key: '2', description: 'Team 2 Round Win (Elim)', category: 'Match Operations' },
  { key: 'S', description: 'Plant Spike (45s)', category: 'Match Operations' },
  { key: 'Space', description: 'Play/Pause Round Clock', category: 'Match Operations' },
  { key: 'Z', description: 'Undo Last Round', category: 'Match Operations' },
  { key: 'R', description: 'Revive All Players', category: 'Match Operations' },
  { key: 'T', description: 'Call Tactical Timeout (Team 1)', category: 'Match Operations' },
  { key: 'Y', description: 'Call Tactical Timeout (Team 2)', category: 'Match Operations' },

  // Navigation
  { key: 'ArrowLeft', description: 'Previous Map', category: 'Navigation' },
  { key: 'ArrowRight', description: 'Next Map', category: 'Navigation' },
  { key: 'Tab', description: 'Next Sub-View (Lineups → Radar → Telemetry)', category: 'Navigation' },
  { key: 'Shift+Tab', description: 'Previous Sub-View', category: 'Navigation', modifiers: ['shift'] },

  // Broadcast
  { key: 'B', description: 'Toggle Scorebug Overlay', category: 'Broadcast' },
  { key: 'M', description: 'Toggle Matchup Overlay', category: 'Broadcast' },
  { key: 'V', description: 'Toggle Veto Overlay', category: 'Broadcast' },
  { key: 'G', description: 'Toggle Bracket Overlay', category: 'Broadcast' },
  { key: 'A', description: 'Toggle Auction Overlay', category: 'Broadcast' },
  { key: 'P', description: 'Toggle Break/Countdown', category: 'Broadcast' },
  { key: 'W', description: 'Toggle Winner Ceremony', category: 'Broadcast' },

  // Bracket Viewer
  { key: 'E', description: 'Edit Selected Match', category: 'Bracket' },
  { key: 'L', description: 'Launch Match in Live HUD', category: 'Bracket' },
  { key: 'N', description: 'Create New Match', category: 'Bracket' },
  { key: 'Delete', description: 'Delete Selected Match', category: 'Bracket' },

  // Auction
  { key: 'Enter', description: 'Confirm Bid / Next Player', category: 'Auction' },
  { key: 'Backspace', description: 'Reset Current Bid', category: 'Auction' },
  { key: 'ArrowUp', description: 'Increase Bid', category: 'Auction' },
  { key: 'ArrowDown', description: 'Decrease Bid', category: 'Auction' },
];

const CATEGORIES = [
  'Global',
  'Match Operations',
  'Navigation',
  'Broadcast',
  'Bracket',
  'Auction',
] as const;

export const KeyboardShortcutsHelp: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Keyboard Shortcuts"
      subtitle="Master the Director Console with these hotkeys"
      icon={<Keyboard className="h-6 w-6" />}
      size="lg"
      footer={
        <button className="btn btn-primary" onClick={onClose}>
          Got it
        </button>
      }
    >
      <div className="space-y-6">
        {CATEGORIES.map((category) => {
          const shortcuts = SHORTCUTS.filter((s) => s.category === category);
          if (shortcuts.length === 0) return null;

          return (
            <div key={category} className="space-y-3">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-gold border-b border-white/10 pb-2">
                {category}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {shortcuts.map((shortcut) => (
                  <div
                    key={`${category}-${shortcut.key}`}
                    className="flex items-center justify-between p-3 bg-white/3 border border-white/10 rounded-xl"
                  >
                    <span className="text-sm text-slate-300">{shortcut.description}</span>
                    <kbd className="flex items-center gap-1.5 px-2.5 py-1 bg-black/50 border border-white/10 rounded-lg text-xs font-mono font-bold text-white">
                      {shortcut.modifiers?.includes('meta') && <span className="text-brand-secondary">⌘</span>}
                      {shortcut.modifiers?.includes('ctrl') && <span className="text-brand-secondary">Ctrl</span>}
                      {shortcut.modifiers?.includes('shift') && <span className="text-brand-secondary">Shift</span>}
                      {shortcut.modifiers?.includes('alt') && <span className="text-brand-secondary">Alt</span>}
                      <span className="text-brand-primary">{shortcut.key}</span>
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        <div className="pt-4 border-t border-white/10">
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-brand-gold mb-3">
            Pro Tips
          </h4>
          <ul className="space-y-2 text-xs text-slate-400">
            <li className="flex items-start gap-2">
              <span className="text-brand-primary mt-0.5">•</span>
              Hold <kbd className="px-1.5 py-0.5 bg-black/50 border border-white/10 rounded text-brand-secondary">Shift</kbd> + click round win buttons for specific win reasons (Defuse, Detonate, Time)
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-primary mt-0.5">•</span>
              Double-click team logos in Match Hero to swap starting sides
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-primary mt-0.5">•</span>
              Use <kbd className="px-1.5 py-0.5 bg-black/50 border border-white/10 rounded text-brand-secondary">Space</kbd> during spike plant for instant 45s countdown
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-primary mt-0.5">•</span>
              Press <kbd className="px-1.5 py-0.5 bg-black/50 border border-white/10 rounded text-brand-secondary">Z</kbd> immediately after accidental round win to undo
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-primary mt-0.5">•</span>
              All hotkeys disable automatically when typing in inputs
            </li>
          </ul>
        </div>
      </div>
    </Modal>
  );
};