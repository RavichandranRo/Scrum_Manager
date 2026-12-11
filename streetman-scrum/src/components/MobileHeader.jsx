import React from 'react';
import { Menu, Search } from 'lucide-react';
import Avatar from './Avatar';

export const MobileHeader = ({
  setMobileNavOpen,
  activeTab,
  dbError,
  setShortcutsOpen,
  setPaletteOpen,
  currentUserProfile,
}) => {
  return (
    <div className="md:hidden flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800 text-white sticky top-0 z-header shadow-md">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setMobileNavOpen(true)}
          className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="flex items-center gap-2">
          <span className="font-bold text-white text-base tracking-tight">ScrumMan</span>
          <span className="text-2xs bg-teal-900/50 text-teal-300 border border-teal-700/50 px-1.5 py-0.5 rounded uppercase font-mono font-semibold">
            {activeTab}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full mr-1 ${!dbError ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)]' : 'bg-red-500 animate-pulse'}`} title={!dbError ? '26.210 Connected' : 'Server Disconnected'} />
        <button
          onClick={() => setShortcutsOpen(true)}
          className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-bold leading-none"
          title="Keyboard Shortcuts (?)"
        >
          ?
        </button>
        <button
          onClick={() => setPaletteOpen(true)}
          className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
          title="Quick jump (Ctrl+K)"
        >
          <Search size={18} />
        </button>
        <div className="flex items-center gap-2 pl-1 border-l border-slate-800">
          <Avatar name={currentUserProfile.name} size="xs" />
        </div>
      </div>
    </div>
  );
};

export default MobileHeader;
