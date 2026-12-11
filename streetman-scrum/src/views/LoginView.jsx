import React, { useState } from 'react';
import { LayoutDashboard, Search, ShieldCheck } from 'lucide-react';
import Avatar from '../components/Avatar';

export default function LoginView({
  theme,
  usersState,
  appConfigState,
  handleLogin,
}) {
  const [loginSearch, setLoginSearch] = useState('');
  const [loginTeamFilter, setLoginTeamFilter] = useState('ALL');

  // The last profile that signed in on this device, for one-click "Continue as".
  const lastUser = (() => {
    try {
      const id = localStorage.getItem('scrum_last_user_id');
      return id ? usersState.find(u => String(u.id) === String(id)) : null;
    } catch {
      return null;
    }
  })();

  const matches = usersState.filter(u => {
    if (loginTeamFilter !== 'ALL' && u.team !== loginTeamFilter) return false;
    if (!loginSearch) return true;
    const q = loginSearch.toLowerCase();
    return u.name.toLowerCase().includes(q) || String(u.id).includes(q) || u.team.toLowerCase().includes(q);
  });

  return (
    <div
      className="w-screen h-screen bg-slate-950 flex items-center justify-center p-4 overflow-hidden"
      style={{
        backgroundImage: `radial-gradient(${theme.accent}1f 1px, transparent 1px)`,
        backgroundSize: '24px 24px',
        '--accent': theme.accent,
        '--accent-light': theme.accentLight,
      }}
    >
      <div className="bg-slate-900 border border-slate-800 max-w-md w-full rounded-lg shadow-2xl p-8">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-lg flex items-center justify-center mx-auto mb-3" style={{ backgroundColor: `${theme.accent}1a`, border: `1px solid ${theme.accent}4d` }}>
            <LayoutDashboard style={{ color: theme.accentLight }} size={32} />
          </div>
          <h1 className="text-2xl font-bold text-slate-100">ScrumMan</h1>
          <p className="text-slate-500 font-mono text-xs uppercase tracking-widest mt-1">Select profile to continue</p>
        </div>

        {lastUser && (
          <button
            type="button"
            onClick={() => handleLogin(lastUser)}
            className="w-full mb-4 flex items-center gap-3 p-3 rounded-lg border border-[color:var(--accent)]/50 bg-[color:var(--accent)]/10 hover:bg-[color:var(--accent)]/20 transition-colors text-left"
          >
            <Avatar name={lastUser.name} size="sm" />
            <span className="flex-1 min-w-0">
              <span className="block text-xs text-slate-400">Continue as</span>
              <span className="block font-semibold text-slate-100 truncate">{lastUser.name}</span>
            </span>
            <span className="text-xs font-semibold" style={{ color: theme.accentLight }}>Sign in →</span>
          </button>
        )}

        {/* Profile search & team filters */}
        <div className="mb-3 space-y-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search name or ID — press Enter to sign in"
              value={loginSearch}
              autoFocus
              onChange={(e) => setLoginSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && matches.length > 0) handleLogin(matches[0]); }}
              aria-label="Search members (press Enter to sign in as the first match)"
              className="w-full bg-slate-800/80 border border-slate-700/80 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[color:var(--accent)]"
            />
            {loginSearch && (
              <button
                onClick={() => setLoginSearch('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>
          <div className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
            {['ALL', ...Array.from(new Set(usersState.map(u => u.team)))].map(t => (
              <button
                key={t}
                onClick={() => setLoginTeamFilter(t)}
                className={`text-[10px] px-2.5 py-0.5 rounded-full whitespace-nowrap transition-colors font-medium ${
                  loginTeamFilter === t
                    ? 'bg-accent text-on-accent'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {t === 'ALL' ? 'All' : t.replace('StreetMan ', '')}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {matches.length === 0 && (
            <p className="text-center text-sm text-slate-500 py-6">No member matches “{loginSearch}”.</p>
          )}
          {matches.map(u => (
            <button
              key={u.id}
              onClick={() => handleLogin(u)}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-800 bg-slate-800/40 hover:border-[color:var(--accent)]/50 hover:bg-[color:var(--accent)]/5 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 text-left group"
            >
              <div className="flex items-center gap-3">
                <Avatar name={u.name} size="sm" />
                <div className="font-mono text-[11px] text-slate-500 group-hover:text-[color:var(--accent-light)] transition-colors w-10 shrink-0">#{u.id}</div>
                <div>
                  <p className="font-semibold text-slate-200 group-hover:text-[color:var(--accent-light)] transition-colors">{u.name}</p>
                  <p className="text-xs text-slate-500">{u.team}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {u.role === 'ADMIN' && <span className="text-[10px] bg-rose-950/60 text-rose-300 border border-rose-800/60 px-2 py-0.5 rounded font-mono font-bold flex items-center gap-1"><ShieldCheck size={11} /> ADMIN</span>}
                {u.id === appConfigState.currentScrumMasterId && <span className="text-[10px] bg-amber-900/30 text-amber-400 border border-amber-800/50 px-2 py-0.5 rounded font-mono font-bold">SM</span>}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
