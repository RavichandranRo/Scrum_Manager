import React, { useState } from 'react';
import { PlusCircle } from 'lucide-react';

// --- FLOATING QUICK ACTIONS BAR (mobile-style speed dial) ---
export const QuickActionsBar = ({ actions, theme }) => {
  const [open, setOpen] = useState(false);
  if (!actions || actions.length === 0) return null;
  return (
    <div className="fixed bottom-6 right-6 z-[9000] flex flex-col items-end gap-3" style={{ '--accent': theme.accent, '--accent-light': theme.accentLight }}>
      {open && (
        <div className="flex flex-col items-end gap-2 mb-1">
          {actions.map((a, i) => (
            <button
              key={a.id}
              onClick={() => { a.onSelect(); setOpen(false); }}
              className="flex items-center gap-3 bg-slate-900 dark:bg-slate-800 text-white pl-4 pr-2 py-2 rounded-full shadow-lg border border-slate-700 hover:border-[color:var(--accent)]/50 hover:bg-slate-800 transition-all animate-in fade-in slide-in-from-bottom-2 fill-mode-both"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <span className="text-sm font-medium whitespace-nowrap">{a.label}</span>
              <span className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${theme.accent}33`, color: theme.accentLight }}>{a.icon}</span>
            </button>
          ))}
        </div>
      )}
      <button
        onClick={() => setOpen(o => !o)}
        className={`w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-transform duration-200 ${open ? 'rotate-45' : ''}`}
        style={{ transition: 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)', backgroundImage: `linear-gradient(to bottom right, ${theme.accentLight}, ${theme.accentDark})` }}
        title="Quick actions"
      >
        <PlusCircle size={26} />
      </button>
    </div>
  );
};

export default QuickActionsBar;
