import React, { useState, useRef, useMemo, useEffect } from 'react';
import { Search } from 'lucide-react';

// --- COMMAND PALETTE (Ctrl/Cmd+K) ---
export const CommandPalette = ({ open, onClose, groups, theme }) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const flatItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items = [];
    groups.forEach(group => {
      group.items
        .filter(item => !q || item.label.toLowerCase().includes(q) || (item.keywords || '').toLowerCase().includes(q))
        .forEach(item => items.push({ ...item, groupLabel: group.label }));
    });
    return items;
  }, [groups, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => { setActiveIndex(0); }, [query]);

  if (!open) return null;

  const runItem = (item) => {
    if (!item) return;
    item.onSelect();
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') { onClose(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => Math.min(i + 1, flatItems.length - 1)); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex(i => Math.max(i - 1, 0)); return; }
    if (e.key === 'Enter') { e.preventDefault(); runItem(flatItems[activeIndex]); return; }
  };

  let renderedGroupLabel = null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-start justify-center pt-24 px-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800">
          <Search size={16} className="text-slate-500 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to a view, action, or teammate..."
            className="flex-1 bg-transparent outline-none text-slate-100 text-sm placeholder-slate-500"
          />
          <kbd className="font-mono text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 flex-shrink-0">Esc</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto py-2">
          {flatItems.length === 0 && (
            <p className="text-center text-sm text-slate-500 py-8">No matches for "{query}"</p>
          )}
          {flatItems.map((item, idx) => {
            const showGroupHeader = item.groupLabel !== renderedGroupLabel;
            renderedGroupLabel = item.groupLabel;
            return (
              <React.Fragment key={item.id}>
                {showGroupHeader && (
                  <div className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">{item.groupLabel}</div>
                )}
                <button
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => runItem(item)}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm text-left transition-colors ${idx === activeIndex ? '' : 'text-slate-300 hover:bg-slate-800/60'}`}
                  style={idx === activeIndex ? { backgroundColor: `${theme.accent}26`, color: theme.accentLight } : undefined}
                >
                  <span style={idx === activeIndex ? { color: theme.accentLight } : undefined} className={idx === activeIndex ? '' : 'text-slate-500'}>{item.icon}</span>
                  {item.label}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
