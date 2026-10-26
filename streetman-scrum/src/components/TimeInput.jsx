import React from 'react';

// Unified Time Input with clamping, fitted width, and quick duration chips
export const TimeInput = ({ hours, minutes, onHoursChange, onMinutesChange, disabled }) => {
  const handleHours = (e) => {
    if (e.target.value !== '') {
      let val = parseInt(e.target.value, 10);
      if (val > 24) e.target.value = '24';
      if (val < 0) e.target.value = '0';
    }
    onHoursChange(e);
  };

  const handleMinutes = (e) => {
    if (e.target.value !== '') {
      let val = parseInt(e.target.value, 10);
      if (val > 60) e.target.value = '60';
      if (val < 0) e.target.value = '0';
    }
    onMinutesChange(e);
  };

  const addTime = (addH, addM) => {
    if (disabled) return;
    const currentH = parseInt(hours || '0', 10) || 0;
    const currentM = parseInt(minutes || '0', 10) || 0;
    let totalM = currentH * 60 + currentM + addH * 60 + addM;
    if (totalM > 24 * 60) totalM = 24 * 60;
    const newH = Math.floor(totalM / 60);
    const newM = totalM % 60;
    onHoursChange({ target: { value: String(newH) } });
    onMinutesChange({ target: { value: String(newM) } });
  };

  const setPreset = (h, m) => {
    if (disabled) return;
    onHoursChange({ target: { value: String(h) } });
    onMinutesChange({ target: { value: String(m) } });
  };

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <div className="flex items-stretch w-max shrink-0 shadow-sm rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 focus-within:ring-2 focus-within:ring-teal-500 overflow-hidden transition-colors">
        <input
          type="number" min="0" max="24" step="1"
          value={hours} onChange={handleHours} disabled={disabled}
          className="w-10 text-center bg-transparent text-slate-900 dark:text-slate-100 p-2 text-sm outline-none disabled:opacity-50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          placeholder="0" title="Hour(s)"
        />
        <div className="flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold px-2 border-l border-r border-slate-300 dark:border-slate-600 whitespace-nowrap">
          Hour(s)
        </div>

        <input
          type="number" min="0" max="60" step="1"
          value={minutes} onChange={handleMinutes} disabled={disabled}
          className="w-10 text-center bg-transparent text-slate-900 dark:text-slate-100 p-2 text-sm outline-none disabled:opacity-50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          placeholder="0" title="Minute(s)"
        />
        <div className="flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold px-2 border-l border-r border-slate-300 dark:border-slate-600 whitespace-nowrap">
          Min(s)
        </div>
      </div>

      {!disabled && (
        <div className="hidden sm:flex items-center gap-1">
          <button type="button" onClick={() => addTime(0, 30)} className="text-[10px] px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-teal-100 hover:text-teal-700 dark:hover:bg-teal-900/40 dark:hover:text-teal-300 text-slate-600 dark:text-slate-400 font-semibold transition-colors" title="Add 30 minutes">+30m</button>
          <button type="button" onClick={() => addTime(1, 0)} className="text-[10px] px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-teal-100 hover:text-teal-700 dark:hover:bg-teal-900/40 dark:hover:text-teal-300 text-slate-600 dark:text-slate-400 font-semibold transition-colors" title="Add 1 hour">+1h</button>
          <button type="button" onClick={() => addTime(2, 0)} className="text-[10px] px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-teal-100 hover:text-teal-700 dark:hover:bg-teal-900/40 dark:hover:text-teal-300 text-slate-600 dark:text-slate-400 font-semibold transition-colors" title="Add 2 hours">+2h</button>
          <button type="button" onClick={() => setPreset(4, 0)} className="text-[10px] px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-teal-100 hover:text-teal-700 dark:hover:bg-teal-900/40 dark:hover:text-teal-300 text-slate-600 dark:text-slate-400 font-semibold transition-colors" title="Set to half day (4h)">4h</button>
        </div>
      )}
    </div>
  );
};

export default TimeInput;
