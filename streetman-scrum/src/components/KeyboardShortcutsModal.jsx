import React from 'react';
import { X } from 'lucide-react';

// --- KEYBOARD SHORTCUTS CHEATSHEET MODAL ---
export const KeyboardShortcutsModal = ({ open, onClose }) => {
  if (!open) return null;
  const shortcuts = [
    { key: 'Ctrl + Enter / ⌘ + Enter', desc: 'Save Daily Status form instantly' },
    { key: 'Ctrl + K / ⌘ + K', desc: 'Open Command Palette (Quick jump)' },
    { key: 'Esc', desc: 'Close any open modal, dialog, or drawer' },
    { key: '?', desc: 'Toggle this Keyboard Shortcuts Cheatsheet' },
  ];

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150" onClick={onClose}>
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center pb-4 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2 text-white font-bold text-lg">
            <span>⌨️</span> Keyboard Shortcuts
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3">
          {shortcuts.map((s, idx) => (
            <div key={idx} className="flex items-center justify-between py-2 border-b border-slate-800/60 last:border-0 gap-3">
              <span className="text-sm text-slate-300">{s.desc}</span>
              <kbd className="font-mono text-xs font-semibold bg-slate-800 text-teal-400 px-2 py-1 rounded border border-slate-700 shadow-inner whitespace-nowrap">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
        <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
          <button onClick={onClose} className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-colors">
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

export default KeyboardShortcutsModal;
