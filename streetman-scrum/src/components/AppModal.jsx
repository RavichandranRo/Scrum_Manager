import React, { useRef, useEffect } from 'react';
import { X } from 'lucide-react';

export const AppModal = ({ open, type, title, message, inputValue, placeholder, inputType, onChange, onClose, onSubmit }) => {
  const inputRef = useRef(null);

  useEffect(() => {
    if (open && type === 'prompt' && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [open, type]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter' && type === 'prompt') {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, onSubmit, type]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[9998] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title || 'Confirmation'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300">{message}</p>
          {type === 'prompt' && (
            <input
              ref={inputRef}
              type={inputType || 'text'}
              value={inputValue}
              placeholder={placeholder || ''}
              onChange={(e) => onChange(e.target.value)}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200 dark:focus:ring-teal-500/20"
            />
          )}
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-700">
          <button onClick={onClose} className="px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition">Cancel</button>
          <button onClick={onSubmit} className="px-4 py-2 rounded-2xl bg-teal-600 text-white hover:bg-teal-700 transition">Confirm</button>
        </div>
      </div>
    </div>
  );
};

export default AppModal;
