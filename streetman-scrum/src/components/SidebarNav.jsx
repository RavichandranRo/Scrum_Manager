import React, { useState } from 'react';
import {
  PlusCircle, Users, KanbanSquare, Activity, GitCommit, FileSpreadsheet,
  History, UserCog, ChevronDown, LayoutDashboard, Search, Lock, LogOut, X
} from 'lucide-react';
import { THEME_PRESETS } from '../theme/themes';
import Avatar from './Avatar';

export const SIDEBAR_NAV_ITEMS = [
  { id: 'input', label: 'Daily Input', icon: <PlusCircle size={20} /> },
  { id: 'dashboard', label: 'Scrum Board', icon: <Users size={20} /> },
  { id: 'kanban', label: 'Kanban', icon: <KanbanSquare size={20} /> },
  { id: 'analytics', label: 'My Analytics', icon: <Activity size={20} /> },
  { id: 'timeline', label: 'Timeline', icon: <GitCommit size={20} /> },
  { id: 'reports', label: 'Reports', icon: <FileSpreadsheet size={20} /> },
];

export const SidebarNav = ({
  activeTab, setActiveTab, isScrumMaster, isAdmin, theme, themeKey, setThemeKey,
  currentUserProfile, usersState, handleLogin, handleChangePin, handleLogout, setPaletteOpen,
  pinned, setPinned, mobileOpen, setMobileOpen,
  serverConnected = true, setShortcutsOpen
}) => {
  const [accountOpen, setAccountOpen] = useState(false);
  const expanded = pinned;

  const items = [
    ...SIDEBAR_NAV_ITEMS,
    ...((isScrumMaster || isAdmin) ? [{ id: 'logs', label: 'Audit Logs', icon: <History size={20} /> }] : []),
    ...(isAdmin ? [{ id: 'admin', label: 'Admin', icon: <UserCog size={20} /> }] : []),
  ];

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm md:hidden animate-in fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`fixed left-0 top-0 h-screen bg-slate-950 border-r border-slate-800 z-50 flex flex-col transition-all duration-300 ease-out ${
          mobileOpen ? 'translate-x-0 w-64 shadow-2xl' : '-translate-x-full md:translate-x-0'
        } ${expanded ? 'md:w-60 md:shadow-2xl' : 'md:w-16'}`}
      >
        <div className="flex items-center h-16 px-3 border-b border-slate-800 flex-shrink-0 overflow-hidden">
          <button
            onClick={() => setPinned(p => !p)}
            className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${theme.accent}22`, border: `1px solid ${theme.accent}55` }}
            title={expanded ? 'Click to collapse sidebar' : 'Click to expand sidebar'}
          >
            {expanded
              ? <ChevronDown className="h-5 w-5 -rotate-90" style={{ color: theme.accentLight }} />
              : <LayoutDashboard className="h-5 w-5" style={{ color: theme.accentLight }} />
            }
          </button>
          {expanded && (
            <>
              <span className="font-bold text-white ml-3 whitespace-nowrap">ScrumMan</span>
              <button
                onClick={() => setPinned(p => !p)}
                className="ml-auto text-slate-500 hover:text-slate-200 flex-shrink-0 p-1 hidden md:block"
                title="Collapse sidebar"
              >
                <ChevronDown size={14} className="rotate-180" />
              </button>
            </>
          )}
          {mobileOpen && (
            <button
              onClick={() => setMobileOpen(false)}
              className="ml-auto text-slate-400 hover:text-white p-1 md:hidden"
              title="Close menu"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <button
          onClick={() => { setPaletteOpen(true); if (setMobileOpen) setMobileOpen(false); }}
          className="flex items-center gap-3 mx-2 mt-3 px-2.5 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors flex-shrink-0 overflow-hidden"
          title={!expanded ? "Quick jump" : undefined}
        >
          <Search size={18} className="flex-shrink-0" />
          {(expanded || mobileOpen) && <span className="text-sm whitespace-nowrap">Quick jump</span>}
          {(expanded || mobileOpen) && <kbd className="ml-auto font-mono text-[9px] bg-slate-800 px-1 py-0.5 rounded border border-slate-700 whitespace-nowrap flex-shrink-0">Ctrl K</kbd>}
        </button>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden mt-2 px-2 space-y-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map(item => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); if (setMobileOpen) setMobileOpen(false); }}
                title={!expanded ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-lg text-sm font-medium transition-colors overflow-hidden ${active ? '' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
                style={active ? { backgroundColor: `${theme.accent}26`, color: theme.accentLight } : undefined}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                {(expanded || mobileOpen) && <span className="whitespace-nowrap">{item.label}</span>}
              </button>
            );
          })}
        </nav>

      <div className="px-2 py-2.5 border-t border-slate-800 flex-shrink-0 overflow-hidden">
        {expanded && <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold px-2 mb-1.5 whitespace-nowrap">Theme</p>}
        <div className={`flex gap-1.5 px-2 flex-wrap ${expanded ? '' : 'flex-col items-center gap-2'}`}>
          {Object.entries(THEME_PRESETS).map(([key, t]) => (
            <button
              key={key}
              onClick={() => setThemeKey(key)}
              title={t.name}
              className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 flex-shrink-0 ${themeKey === key ? 'border-white' : 'border-transparent'}`}
              style={{ backgroundColor: t.swatch }}
            />
          ))}
        </div>
      </div>

      <div className="px-2 py-2 border-t border-slate-800 flex flex-col gap-1 flex-shrink-0">
        <button
          onClick={() => setShortcutsOpen?.(true)}
          title="Keyboard Shortcuts (?)"
          className="w-full flex items-center gap-3 px-2 py-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-xs transition-colors"
        >
          <span className="w-5 h-5 flex items-center justify-center font-bold text-xs bg-slate-800 text-slate-300 rounded border border-slate-700">?</span>
          {(expanded || mobileOpen) && <span>Shortcuts</span>}
          {(expanded || mobileOpen) && <kbd className="ml-auto font-mono text-[9px] bg-slate-800 px-1 py-0.5 rounded border border-slate-700">?</kbd>}
        </button>

        <div className="flex items-center gap-2 px-2 py-1 text-[11px] font-medium text-slate-400">
          <span className={`w-2 h-2 rounded-full shrink-0 ${serverConnected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]' : 'bg-red-500 animate-pulse'}`} />
          {(expanded || mobileOpen) && (
            <span className="truncate">{serverConnected ? '26.210 Online' : 'Offline'}</span>
          )}
        </div>
      </div>

      <div className="relative px-2 py-2 border-t border-slate-800 flex-shrink-0 overflow-visible">
        <button
          onClick={() => setAccountOpen(o => !o)}
          className="w-full flex items-center gap-3 px-1 py-1.5 rounded-lg hover:bg-slate-800 transition-colors overflow-hidden"
        >
          <Avatar name={currentUserProfile.name} size="xs" online />
          {expanded && (
            <div className="text-left min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{currentUserProfile.name}</p>
              <p className="text-[10px] text-slate-500 truncate font-mono">#{currentUserProfile.id}</p>
            </div>
          )}
          {expanded && <ChevronDown size={14} className="text-slate-500 flex-shrink-0" />}
        </button>

        {accountOpen && (
          <div className="absolute bottom-full left-2 mb-2 w-56 bg-white dark:bg-slate-800 rounded-md shadow-xl py-1 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 z-50">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
              <p className="text-sm font-bold">{currentUserProfile.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{currentUserProfile.team}</p>
            </div>

            {(isAdmin || isScrumMaster) && (
              <>
                <div className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase bg-slate-50 dark:bg-slate-700/50">Switch Account</div>
                <div className="max-h-48 overflow-y-auto">
                  {usersState.filter(u => u.id !== currentUserProfile.id).map(u => (
                    <button
                      key={u.id}
                      onClick={() => { handleLogin(u); setAccountOpen(false); }}
                      className="w-full text-left px-4 py-2 text-sm hover:bg-teal-50 dark:hover:bg-slate-700 flex justify-between"
                    >
                      <span>{u.name}</span>
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-100 dark:border-slate-700 my-1"></div>
              </>
            )}
            <button
              onClick={() => { handleChangePin(currentUserProfile); setAccountOpen(false); }}
              className="w-full text-left px-4 py-2 text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/30 flex items-center gap-2"
            >
              <Lock size={14} /> Change PIN
            </button>
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center gap-2"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        )}
      </div>
    </aside>
    </>
  );
};

export default SidebarNav;
