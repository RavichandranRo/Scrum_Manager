import React, { useState, useMemo, useEffect } from 'react';
import {
  Coffee,
  RefreshCw,
  Clock,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Lock,
  PlusCircle,
  Copy,
  X
} from 'lucide-react';
import {
  PROJECT_OPTIONS,
  inputBase,
  activeProfileKey
} from '../lib/constants';
import {
  getTodayString,
  checkTimeWindows,
  parseTaskListFromText,
  extractJiraId,
  getDraftKey,
  formatDate,
  generateId,
  fireConfetti
} from '../lib/utils';
import { saveDailyStatus } from '../lib/api';
import AutoResizeTextarea from '../components/AutoResizeTextarea';
import TimeInput from '../components/TimeInput';
import { Skeleton } from '../components/ui';

export default function InputView({ currentUserProfile, existingData, customProjects, setCustomProjects, setStatusData, recordAudit, showConfirm, showNotification }) {
  const [inputDate, setInputDate] = useState(getTodayString());
  const [loading, setLoading] = useState(true);
  const [isDirty, setIsDirty] = useState(false);

  const { isDayStartOpen, isDayEndOpen } = checkTimeWindows(inputDate);
  const [earlyActualsUnlocked, setEarlyActualsUnlocked] = useState(false);
  const effectiveIsDayEndOpen = isDayEndOpen || earlyActualsUnlocked;

  const existingEntry = existingData.find(d => d.date === inputDate && d.userId === currentUserProfile.id);
  const previousEntry = existingData.filter(d => d.userId === currentUserProfile.id && d.date < inputDate).sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  const isUpdateMode = !!existingEntry;
  const isOnLeave = existingEntry?.status === 'LEAVE';

  const isKarthika = currentUserProfile.name === 'Karthika S';
  const [showNextDay, setShowNextDay] = useState(false);

  const [formData, setFormData] = useState({
    yesterdayWork: [],
    todayPlan: [],
    todayActuals: [],
    nextDayPlan: []
  });

  const planTotalMinutes = useMemo(() => {
    return (formData.todayPlan || []).reduce((acc, t) => {
      const h = parseFloat(t.hours) || 0;
      const m = parseFloat(t.minutes) || 0;
      return acc + Math.round(h * 60 + m);
    }, 0);
  }, [formData.todayPlan]);

  const actualTotalMinutes = useMemo(() => {
    return (formData.todayActuals || []).reduce((acc, t) => {
      const h = parseFloat(t.hours) || 0;
      const m = parseFloat(t.minutes) || 0;
      return acc + Math.round(h * 60 + m);
    }, 0);
  }, [formData.todayActuals]);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [draftRestored, setDraftRestored] = useState(false);
  // When the form was last auto-saved as a local draft, for the save bar.
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const shiftInputDate = (deltaDays) => {
    const d = new Date(inputDate);
    d.setDate(d.getDate() + deltaDays);
    const newDateStr = d.toISOString().split('T')[0];
    if (newDateStr <= getTodayString()) {
      setInputDate(newDateStr);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const form = document.getElementById('daily-status-form');
        if (form) {
          e.preventDefault();
          form.requestSubmit();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const allProjectOptions = useMemo(() => {
    const base = [...PROJECT_OPTIONS];
    const custom = (customProjects || []).filter(p => !base.includes(p));
    const othersIdx = base.indexOf('Others');
    if (othersIdx > -1) {
      base.splice(othersIdx, 0, ...custom);
      return base;
    }
    return [...base, ...custom];
  }, [customProjects]);

  const createTaskItem = (section) => ({
    task: '',
    project: '',
    customProject: '',
    hours: '0',
    minutes: '0',
    priority: 'Medium',
    status: section === 'todayActuals' ? 'Completed' : undefined,
    isBlocked: false,
    blockerReason: '',
    jiraId: ''
  });

  const normalizeProjectValue = (project, customProject) => {
    if (project === 'Others') return customProject.trim() || 'Others';
    return project || '';
  };

  const handleTaskPaste = (section, index, event) => {
    const pastedText = event.clipboardData.getData('text');
    const items = parseTaskListFromText(pastedText);
    if (items.length <= 1) return;

    event.preventDefault();
    setIsDirty(true);
    const currentSection = [...formData[section]];
    currentSection[index].task = items[0];
    const newTasks = items.slice(1).map(() => createTaskItem(section));
    newTasks.forEach((task, idx) => {
      task.task = items[idx + 1];
    });
    const newSection = [...currentSection.slice(0, index + 1), ...newTasks, ...currentSection.slice(index + 1)];
    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
  };

  useEffect(() => {
    setIsDirty(false);
    setLoading(true);
  }, [inputDate]);

  useEffect(() => {
    if (isDirty) return;

    const parseTime = (timeStr) => {
      if (!timeStr) return { hours: '0', minutes: '0' };
      const str = String(timeStr).trim().toLowerCase();
      let h = '0'; let m = '0';
      const hMatch = str.match(/(\d+(\.\d+)?)\s*h/);
      const mMatch = str.match(/(\d+(\.\d+)?)\s*m/);
      if (hMatch) h = hMatch[1];
      if (mMatch) m = mMatch[1];
      if (!hMatch && !mMatch && /^\d+(\.\d+)?$/.test(str)) h = str;
      return { hours: h, minutes: m };
    };

    const formatLoadedTask = (t, isActuals = false) => {
      const parsedTime = parseTime(isActuals ? (t.actualTime || t.time) : t.time);
      const isKnownProject = allProjectOptions.includes(t.project);
      return {
        ...t,
        hours: parsedTime.hours,
        minutes: parsedTime.minutes,
        project: isKnownProject ? t.project : (t.project ? 'Others' : ''),
        customProject: !isKnownProject && t.project ? t.project : '',
        jiraId: t.jiraId || extractJiraId(t.task),
        isBlocked: !!(t.blockerReason && t.blockerReason.trim().length > 0)
      };
    };

    if (existingEntry) {
      setFormData({
        yesterdayWork: (existingEntry.yesterdayWork || []).map(t => formatLoadedTask(t, false)),
        todayPlan: (existingEntry.todayPlan || []).map(t => formatLoadedTask(t, false)),
        todayActuals: existingEntry.todayActuals?.length > 0
          ? existingEntry.todayActuals.map(t => formatLoadedTask(t, true))
          : (existingEntry.todayPlan || []).map(p => ({
            ...formatLoadedTask(p, false),
            status: 'Completed',
            isBlocked: false,
            blockerReason: ''
          })),
        nextDayPlan: (existingEntry.nextDayPlan || []).map(t => formatLoadedTask(t, false))
      });
      setShowNextDay(!!existingEntry.nextDayPlan && existingEntry.nextDayPlan.length > 0);
    } else {
      const draftRaw = (() => {
        try { return localStorage.getItem(getDraftKey(currentUserProfile.id, inputDate)); }
        catch { return null; }
      })();
      const draft = draftRaw ? (() => { try { return JSON.parse(draftRaw); } catch { return null; } })() : null;

      if (draft) {
        setFormData(draft);
        setShowNextDay(!!draft.nextDayPlan && draft.nextDayPlan.length > 0 && draft.nextDayPlan.some(t => (t.task || '').trim()));
        setDraftRestored(true);
        setLoading(false);
        return;
      }
      setDraftRestored(false);

      const prevActuals = previousEntry?.todayActuals?.length > 0
        ? previousEntry.todayActuals
        : (previousEntry?.todayPlan || []);
      const autoYesterday = prevActuals
        .filter((task) => (task.task || '').trim())
        .map((t) => ({
          ...formatLoadedTask(t, true),
          status: 'Completed',
          isBlocked: false,
          blockerReason: ''
        }));

      const autoToday = (previousEntry?.nextDayPlan || [])
        .filter(task => (task.task || '').trim())
        .map(t => formatLoadedTask(t, false));

      setFormData({
        yesterdayWork: autoYesterday.length > 0 ? autoYesterday : [createTaskItem('yesterdayWork')],
        todayPlan: autoToday.length > 0 ? autoToday : [createTaskItem('todayPlan')],
        todayActuals: [],
        nextDayPlan: existingEntry?.nextDayPlan?.length > 0 ? existingEntry.nextDayPlan.map(t => formatLoadedTask(t, false)) : [createTaskItem('nextDayPlan')]
      });
      setShowNextDay(false);
    }
    setLoading(false);
  }, [existingEntry, previousEntry, currentUserProfile.id, inputDate, isDirty, allProjectOptions, reloadTick]);

  // Warn before closing or reloading the tab with unsaved edits. Drafts are only
  // auto-saved for new entries, so edits to an existing entry (e.g. evening
  // actuals) would otherwise be lost without notice.
  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  // --- DRAFT AUTO-SAVE ---
  // While the user is actively editing an unsubmitted entry, quietly persist the form
  // to localStorage every couple of seconds so a refresh/crash doesn't lose their typing.
  useEffect(() => {
    if (!isDirty || isUpdateMode || loading) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(getDraftKey(currentUserProfile.id, inputDate), JSON.stringify(formData));
        setDraftSavedAt(new Date());
      } catch { /* storage unavailable — silently skip */ }
    }, 1500);
    return () => clearTimeout(timer);
  }, [formData, isDirty, isUpdateMode, loading, currentUserProfile.id, inputDate]);

  const handleTaskChange = (section, index, field, value) => {
    setIsDirty(true);
    const newSection = [...formData[section]];
    newSection[index][field] = value;
    if (field === 'task') {
      newSection[index].jiraId = extractJiraId(value);
    }
    if (field === 'project' && value !== 'Others') {
      newSection[index].customProject = '';
    }

    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
  };

  const addTask = (section) => {
    setIsDirty(true);
    const newSection = [...formData[section], createTaskItem(section)];
    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
  };

  const removeTask = (section, index) => {
    if (formData[section].length <= 1) {
      showNotification('error', "You must have at least one task in this section.");
      return;
    }
    setIsDirty(true);
    const newSection = formData[section].filter((_, i) => i !== index);
    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
  };

  const duplicateTask = (section, index) => {
    setIsDirty(true);
    const taskToClone = { ...formData[section][index] };
    const newSection = [
      ...formData[section].slice(0, index + 1),
      taskToClone,
      ...formData[section].slice(index + 1)
    ];
    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
    showNotification('info', 'Task duplicated');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isDayStartOpen && !effectiveIsDayEndOpen) {
      showNotification('error', "Status window is closed. You can submit only during allowed day-start/day-end timings.");
      return;
    }
    const blockedWithoutReason = formData.todayActuals.some(
      (task) => task.isBlocked && !(task.blockerReason || '').trim()
    );
    if (blockedWithoutReason) {
      showNotification('error', "Please provide a blocker reason for all checked blocked tasks before saving.");
      return;
    }
    const confirmed = await showConfirm(`Are you sure you want to submit your status for ${formatDate(inputDate)}?`, 'Submit Status');
    if (!confirmed) return;

    setSubmitting(true);
    setMessage(null);
    const now = new Date().toISOString();

    const formatSavedTask = (t, isActuals = false) => {
      const finalProject = normalizeProjectValue(t.project, t.customProject);
      const payload = {
        task: t.task,
        project: finalProject,
        priority: t.priority,
        status: t.status || 'Completed',
        blockerReason: t.isBlocked ? t.blockerReason : '',
        jiraId: t.jiraId || extractJiraId(t.task)
      };
      const h = parseFloat(t.hours || 0);
      const m = parseInt(t.minutes || 0, 10);
      const timeStrParts = [];
      if (h > 0) timeStrParts.push(`${h}h`);
      if (m > 0) timeStrParts.push(`${m}m`);
      const finalTimeStr = timeStrParts.length > 0 ? timeStrParts.join(' ') : '0h';

      if (isActuals) payload.actualTime = finalTimeStr;
      else payload.time = finalTimeStr;

      return payload;
    };

    const newCustomProjects = new Set(customProjects || []);
    const checkCustom = (t) => {
      if (t.project === 'Others' && t.customProject?.trim()) newCustomProjects.add(t.customProject.trim());
      else if (t.project && !allProjectOptions.includes(t.project)) newCustomProjects.add(t.project.trim());
    };
    formData.yesterdayWork.forEach(checkCustom);
    formData.todayPlan.forEach(checkCustom);
    formData.todayActuals.forEach(checkCustom);
    if (isKarthika && showNextDay) formData.nextDayPlan.forEach(checkCustom);
    if (newCustomProjects.size > (customProjects || []).length) {
      setCustomProjects(Array.from(newCustomProjects));
    }

    try {
      const payload = {
        id: isUpdateMode ? existingEntry.id : generateId(),
        userId: currentUserProfile.id,
        userName: currentUserProfile.name,
        team: currentUserProfile.team,
        date: inputDate,
        yesterdayWork: formData.yesterdayWork.map(t => formatSavedTask(t, false)),
        todayPlan: formData.todayPlan.map(t => formatSavedTask(t, false)),
        todayActuals: isUpdateMode ? formData.todayActuals.map(t => formatSavedTask(t, true)) : [],
        nextDayPlan: (isKarthika && showNextDay) ? formData.nextDayPlan.map(t => formatSavedTask(t, false)) : undefined,
        approved: false,
        updatedAt: now
      };

      if (!isUpdateMode) payload.createdAt = now;

      const res = await saveDailyStatus(payload);

      if (!res.ok) throw new Error("Server rejected the save");

      if (isUpdateMode) {
        setStatusData(prev => prev.map(record => record.id === payload.id ? payload : record));
        recordAudit({
          userName: currentUserProfile.name,
          action: 'Updated Status',
          targetDate: payload.date,
          details: `Updated status with ${payload.todayPlan.length} plan item(s) and ${payload.todayActuals.length} actual item(s).`
        });
      } else {
        setStatusData(prev => [payload, ...prev]);
        recordAudit({ // Audit for new submission
          userName: currentUserProfile.name,
          action: 'Submitted New Status',
          targetDate: payload.date,
          details: `Submitted status with ${payload.todayPlan.length} plan item(s).`
        });
      }

      setIsDirty(false);
      try { localStorage.removeItem(getDraftKey(currentUserProfile.id, inputDate)); } catch { /* ignore */ }
      showNotification('success', 'Status Saved Successfully!');
      fireConfetti();
    } catch (err) { // Catch and display any errors during submission
      console.error(err);
      showNotification('error', 'Failed to save status: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Ctrl/Cmd+S triggers the same save flow as the Save button.
  useEffect(() => {
    const onShortcutSave = () => handleSubmit({ preventDefault: () => {} });
    window.addEventListener('scrumman:save', onShortcutSave);
    return () => window.removeEventListener('scrumman:save', onShortcutSave);
  });

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto w-full space-y-4" aria-busy="true" aria-label="Loading your status">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-14 rounded-xl" />
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    );
  }

  if (isOnLeave) {
    return (
      <div className="max-w-xl mx-auto mt-20 text-center p-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg border-2 border-amber-100 dark:border-amber-900/50 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Coffee size={64} className="mx-auto text-amber-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">You are marked as On Leave</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2">Enjoy your time off! No status updates required for this day.</p>
      </div>
    );
  }

  // Expanded Container Width
  return (
    <div className="max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      {draftRestored && (
        <div className="mb-4 flex items-center justify-between gap-3 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800/50 text-teal-800 dark:text-teal-300 text-sm rounded-lg px-4 py-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
          <span className="flex items-center gap-2"><RefreshCw size={14} /> Restored your unsaved draft for this day.</span>
          <button
            onClick={() => {
              try { localStorage.removeItem(getDraftKey(currentUserProfile.id, inputDate)); } catch { /* ignore */ }
              setDraftRestored(false);
              setReloadTick(t => t + 1); // forces the load effect to re-run and fall back to normal defaults
            }}
            className="text-xs font-semibold underline underline-offset-2 hover:text-teal-900 dark:hover:text-teal-200 flex-shrink-0"
          >
            Discard draft
          </button>
        </div>
      )}
      <div className="bg-white dark:bg-slate-800 shadow-xl rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
        <div className="bg-slate-50 dark:bg-slate-700/50 px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
              {isUpdateMode ? <Clock className="text-amber-600" /> : <CalendarCheck className="text-teal-600" />}
              {isUpdateMode ? 'Update Status' : 'New Status Entry'}
            </h2>
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Date:</span>
              <button
                type="button"
                onClick={() => shiftInputDate(-1)}
                className="p-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                title="Previous day"
              >
                <ChevronLeft size={14} />
              </button>
              <input
                type="date"
                value={inputDate}
                onChange={(e) => setInputDate(e.target.value)}
                max={getTodayString()}
                className="border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-teal-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => setInputDate(getTodayString())}
                className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                  inputDate === getTodayString()
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                disabled={inputDate >= getTodayString()}
                onClick={() => shiftInputDate(1)}
                className="p-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                title="Next day"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
          <span className="text-sm font-medium bg-slate-200 dark:bg-slate-600 px-3 py-1 rounded-full text-slate-700 dark:text-slate-100">{currentUserProfile.name}</span>
        </div>

        <form onSubmit={handleSubmit} id="daily-status-form" className="p-6 space-y-8">
          {/* Daily Workday Target Progress Meter */}
          {(() => {
            const targetMinutes = 480; // 8 hours standard
            const activeMinutes = isUpdateMode ? actualTotalMinutes : planTotalMinutes;
            const progressPct = Math.min(Math.round((activeMinutes / targetMinutes) * 100), 100);
            const diffMinutes = activeMinutes - targetMinutes;
            return (
              <div className="bg-slate-50 dark:bg-slate-700/40 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Clock size={16} className="text-teal-600 dark:text-teal-400" />
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {isUpdateMode ? 'Daily Logged Progress' : 'Planned Hours Progress'}:
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                      {(activeMinutes / 60).toFixed(1)}h / 8.0h
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeMinutes < targetMinutes ? (
                      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-2.5 py-0.5 rounded-full">
                        {Math.floor((targetMinutes - activeMinutes) / 60)}h {(targetMinutes - activeMinutes) % 60}m remaining
                      </span>
                    ) : activeMinutes === targetMinutes ? (
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/40 px-2.5 py-0.5 rounded-full">
                        ✓ 8.0h Workday Complete
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/40 px-2.5 py-0.5 rounded-full">
                        +{Math.floor(diffMinutes / 60)}h {diffMinutes % 60}m Overtime
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      (Press <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded text-[10px] font-mono">Ctrl+Enter</kbd> to save)
                    </span>
                  </div>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full transition-all duration-500 ${
                      activeMinutes < targetMinutes
                        ? 'bg-amber-500'
                        : activeMinutes === targetMinutes
                        ? 'bg-emerald-500'
                        : 'bg-blue-600'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            );
          })()}
          {message && (
            <div className={`p-4 rounded-lg text-sm font-medium flex items-center gap-2 ${message.type === 'success' ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'}`}>
              {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              {message.text}
            </div>
          )}

          <div className={`space-y-4 rounded-2xl p-6 border-2 shadow-md transition-all duration-300 hover:scale-[1.01] card-elevation ${!isDayStartOpen ? 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700 opacity-70' : 'bg-gradient-to-br from-blue-50 to-blue-50/50 dark:from-blue-900/10 dark:to-slate-900/20 border-blue-200 dark:border-blue-800/40'}`}>
            <div className="flex items-center justify-between border-b border-slate-300 dark:border-slate-600 pb-2">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                1. Day Start Plan
                {!isDayStartOpen && <span className="text-xs bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 px-2 py-0.5 rounded flex items-center gap-1"><Lock size={10} /> Locked</span>}
              </h3>
              {isDayStartOpen && <button type="button" onClick={() => addTask('yesterdayWork')} className="inline-flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-bold hover:bg-blue-50 dark:hover:bg-blue-900/20 px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95"><PlusCircle size={16} /> Add Task</button>}
            </div>

            <div className="flex items-center justify-between mt-2 flex-wrap gap-2">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Yesterday's Work</p>
              {previousEntry?.todayPlan?.length > 0 && isDayStartOpen && (
                <button
                  type="button"
                  onClick={() => {
                    const prevTasks = previousEntry.todayPlan
                      .filter(t => (t.task || '').trim())
                      .map(t => ({
                        ...t,
                        hours: t.hours || '0',
                        minutes: t.minutes || '0',
                        priority: t.priority || 'Medium',
                        status: 'Completed',
                        isBlocked: false,
                        blockerReason: ''
                      }));
                    if (prevTasks.length > 0) {
                      setIsDirty(true);
                      setFormData(prev => ({ ...prev, yesterdayWork: prevTasks }));
                      showNotification('success', `Copied ${prevTasks.length} task(s) from previous plan.`);
                    }
                  }}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 px-2.5 py-1 rounded-md font-semibold flex items-center gap-1.5 transition-colors"
                  title="Populate yesterday's work from your previous day's plan"
                >
                  <Copy size={12} /> Copy from Yesterday's Plan
                </button>
              )}
            </div>
            {formData.yesterdayWork.map((item, idx) => {
              const isLeaveTask = item.task && /\b(leave|pto|sick)\b/i.test(item.task);
              return (
                <div key={idx} className="flex flex-wrap items-start gap-3 bg-white dark:bg-slate-800 p-3 rounded border border-slate-200 dark:border-slate-700 animate-in slide-in-from-left-4 duration-300">
                  <AutoResizeTextarea disabled={!isDayStartOpen} placeholder="What did you finish?" value={item.task} onPaste={(e) => handleTaskPaste('yesterdayWork', idx, e)} onChange={(e) => handleTaskChange('yesterdayWork', idx, 'task', e.target.value)} className={`flex-1 min-w-[260px] md:min-w-[320px] ${inputBase}`} required />
                  {!isLeaveTask && (
                activeProfileKey !== 'new_hires' && (
                  <>
                    <select disabled={!isDayStartOpen} value={item.project} onChange={(e) => handleTaskChange('yesterdayWork', idx, 'project', e.target.value)} className={`w-32 ${inputBase}`} required>
                      <option value="" disabled>Select project</option>
                      {allProjectOptions.map((projectName) => <option key={projectName} value={projectName}>{projectName}</option>)}
                    </select>
                    {item.project === 'Others' && (
                      <input
                        disabled={!isDayStartOpen}
                        type="text"
                        value={item.customProject}
                        onChange={(e) => handleTaskChange('yesterdayWork', idx, 'customProject', e.target.value)}
                        placeholder="Specify project"
                        className={`w-40 ${inputBase}`}
                        required
                      />
                    )}
                  </>
                )
                  )}
                  {(item.jiraId || item.task.toUpperCase().includes('JIRA')) && (
                    <input
                      type="text"
                      disabled={!isDayStartOpen}
                      placeholder="JIRA ID (e.g., ABC-123)"
                      value={item.jiraId || ''}
                      onChange={(e) => handleTaskChange('yesterdayWork', idx, 'jiraId', e.target.value.toUpperCase())}
                      className={`w-28 text-xs placeholder:text-slate-400 text-center text-slate-700 dark:text-slate-200 ${inputBase}`}
                      title="Automatically detected from task text or enter manually"
                    />
                  )}
                  {!isLeaveTask && (
                    <TimeInput hours={item.hours} minutes={item.minutes} onHoursChange={(e) => handleTaskChange('yesterdayWork', idx, 'hours', e.target.value)} onMinutesChange={(e) => handleTaskChange('yesterdayWork', idx, 'minutes', e.target.value)} disabled={!isDayStartOpen} />
                  )}
                  <select disabled={!isDayStartOpen} value={item.priority || 'Medium'} onChange={(e) => handleTaskChange('yesterdayWork', idx, 'priority', e.target.value)} className={`w-28 min-w-[105px] ${inputBase}`}>
                    <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
                  </select>
                  {isDayStartOpen && (
                    <div className="ml-auto shrink-0 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => duplicateTask('yesterdayWork', idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors"
                        title="Duplicate task"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTask('yesterdayWork', idx)}
                        className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        title="Remove task"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}

            <div className="flex justify-between items-center mt-4 border-t border-slate-200 dark:border-slate-700 pt-4 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Today's Plan</p>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300">
                  Planned: {Math.floor(planTotalMinutes / 60)}h {planTotalMinutes % 60}m
                </span>
              </div>
              {isDayStartOpen && <button type="button" onClick={() => addTask('todayPlan')} className="inline-flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-bold hover:bg-blue-50 dark:hover:bg-blue-900/20 px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95"><PlusCircle size={16} /> Add Plan Item</button>}
            </div>
            {formData.todayPlan.map((item, idx) => {
              const isLeaveTask = item.task && /\b(leave|pto|sick)\b/i.test(item.task);
              return (
                <div key={idx} className="flex flex-wrap items-start gap-3 bg-white dark:bg-slate-800 p-3 rounded border border-slate-200 dark:border-slate-700 animate-in slide-in-from-left-4 duration-300">
                  <AutoResizeTextarea disabled={!isDayStartOpen} placeholder="Planned task..." value={item.task} onPaste={(e) => handleTaskPaste('todayPlan', idx, e)} onChange={(e) => handleTaskChange('todayPlan', idx, 'task', e.target.value)} className={`flex-1 min-w-[260px] md:min-w-[320px] ${inputBase}`} required />
                  {!isLeaveTask && (
                activeProfileKey !== 'new_hires' && (
                  <>
                    <select disabled={!isDayStartOpen} value={item.project} onChange={(e) => handleTaskChange('todayPlan', idx, 'project', e.target.value)} className={`w-32 ${inputBase}`} required>
                      <option value="" disabled>Select project</option>
                      {allProjectOptions.map((projectName) => <option key={projectName} value={projectName}>{projectName}</option>)}
                    </select>
                    {item.project === 'Others' && (
                      <input
                        disabled={!isDayStartOpen}
                        type="text"
                        value={item.customProject}
                        onChange={(e) => handleTaskChange('todayPlan', idx, 'customProject', e.target.value)}
                        placeholder="Specify project"
                        className={`w-40 ${inputBase}`}
                        required
                      />
                    )}
                  </>
                )
                  )}
                  {(item.jiraId || item.task.toUpperCase().includes('JIRA')) && (
                    <input
                      type="text"
                      disabled={!isDayStartOpen}
                      placeholder="JIRA ID (e.g., ABC-123)"
                      value={item.jiraId || ''}
                      onChange={(e) => handleTaskChange('todayPlan', idx, 'jiraId', e.target.value.toUpperCase())}
                      className={`w-28 text-xs placeholder:text-slate-400 text-center text-slate-700 dark:text-slate-200 ${inputBase}`}
                      title="Automatically detected from task text or enter manually"
                    />
                  )}
                  {!isLeaveTask && (
                    <TimeInput hours={item.hours} minutes={item.minutes} onHoursChange={(e) => handleTaskChange('todayPlan', idx, 'hours', e.target.value)} onMinutesChange={(e) => handleTaskChange('todayPlan', idx, 'minutes', e.target.value)} disabled={!isDayStartOpen} />
                  )}
                  <select disabled={!isDayStartOpen} value={item.priority || 'Medium'} onChange={(e) => handleTaskChange('todayPlan', idx, 'priority', e.target.value)} className={`w-28 min-w-[105px] ${inputBase}`}>
                    <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
                  </select>
                  {isDayStartOpen && (
                    <div className="ml-auto shrink-0 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => duplicateTask('todayPlan', idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors"
                        title="Duplicate task"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTask('todayPlan', idx)}
                        className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        title="Remove task"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {isUpdateMode && (
            <div className={`space-y-4 rounded-2xl p-6 border-2 shadow-md transition-all duration-300 hover:scale-[1.01] card-elevation ${!effectiveIsDayEndOpen ? 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700 opacity-70' : 'bg-gradient-to-br from-green-50 to-green-50/50 dark:from-green-900/10 dark:to-slate-900/20 border-green-200 dark:border-green-800/40'}`}>
              <div className="flex items-center justify-between border-b border-slate-300 dark:border-slate-600 pb-2 flex-wrap gap-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-lg font-bold text-green-900 dark:text-green-400 flex items-center gap-2">
                    2. Day End Actuals
                  </h3>
                  {!isDayEndOpen && !earlyActualsUnlocked && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded flex items-center gap-1 font-medium">
                        <Clock size={11} /> Opens at 5 PM
                      </span>
                      <button
                        type="button"
                        onClick={() => setEarlyActualsUnlocked(true)}
                        className="text-xs text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-900/30 border border-teal-200 dark:border-teal-800 px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 hover:bg-teal-100 transition-colors"
                        title="Unlock early if completing shift or logging work before 5 PM"
                      >
                        ⚡ Unlock Early Entry
                      </button>
                    </div>
                  )}
                  {earlyActualsUnlocked && !isDayEndOpen && (
                    <span className="text-xs bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 px-2 py-0.5 rounded flex items-center gap-1 font-medium">
                      ⚡ Early Entry Unlocked
                    </span>
                  )}
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300">
                    Logged: {Math.floor(actualTotalMinutes / 60)}h {actualTotalMinutes % 60}m
                  </span>
                </div>
                {effectiveIsDayEndOpen && <button type="button" onClick={() => addTask('todayActuals')} className="inline-flex items-center gap-2 text-sm text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 font-medium hover:bg-green-50 dark:hover:bg-green-900/20 px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95"><PlusCircle size={16} /> Add Actual Item</button>}
              </div>

              {formData.todayActuals.map((item, idx) => {
                const isLeaveTask = item.task && /\b(leave|pto|sick)\b/i.test(item.task);
                return (
                  <div key={idx} className="flex flex-wrap items-start gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-green-200 dark:border-green-800/50 shadow-sm hover:shadow-md transition-all duration-200 hover:border-green-300 dark:hover:border-green-600 animate-in slide-in-from-left-4 duration-300">
                    <AutoResizeTextarea disabled={!effectiveIsDayEndOpen} placeholder="Actual task done" value={item.task} onPaste={(e) => handleTaskPaste('todayActuals', idx, e)} onChange={(e) => handleTaskChange('todayActuals', idx, 'task', e.target.value)} className={`flex-1 min-w-[260px] md:min-w-[320px] ${inputBase}`} />
                    {!isLeaveTask && (
                    activeProfileKey !== 'new_hires' && (
                      <>
                        <select disabled={!effectiveIsDayEndOpen} value={item.project} onChange={(e) => handleTaskChange('todayActuals', idx, 'project', e.target.value)} className={`w-32 ${inputBase}`}>
                          <option value="" disabled>Select project</option>
                          {allProjectOptions.map((projectName) => <option key={projectName} value={projectName}>{projectName}</option>)}
                        </select>
                        {item.project === 'Others' && (
                          <input
                            disabled={!effectiveIsDayEndOpen}
                            type="text"
                            value={item.customProject}
                            onChange={(e) => handleTaskChange('todayActuals', idx, 'customProject', e.target.value)}
                            placeholder="Specify project"
                            className={`w-40 ${inputBase}`}
                            required
                          />
                        )}
                      </>
                    )
                    )}
                    {(item.jiraId || item.task.toUpperCase().includes('JIRA')) && (
                      <input
                        type="text"
                        disabled={!effectiveIsDayEndOpen}
                        placeholder="JIRA ID (e.g., ABC-123)"
                        value={item.jiraId || ''}
                        onChange={(e) => handleTaskChange('todayActuals', idx, 'jiraId', e.target.value.toUpperCase())}
                        className={`w-28 text-xs placeholder:text-slate-400 text-center text-slate-700 dark:text-slate-200 ${inputBase}`}
                        title="Automatically detected from task text or enter manually"
                      />
                    )}
                    <select disabled={!effectiveIsDayEndOpen} value={item.priority || 'Medium'} onChange={(e) => handleTaskChange('todayActuals', idx, 'priority', e.target.value)} className={`w-28 min-w-[105px] ${inputBase}`}>
                      <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
                    </select>
                    <select disabled={!effectiveIsDayEndOpen} value={item.status} onChange={(e) => handleTaskChange('todayActuals', idx, 'status', e.target.value)} className={`w-32 ${inputBase}`}>
                      <option value="In Progress">In Progress</option><option value="Completed">Completed</option><option value="Blocked">Blocked</option>
                    </select>
                    {!isLeaveTask && (
                      <TimeInput hours={item.hours} minutes={item.minutes} onHoursChange={(e) => handleTaskChange('todayActuals', idx, 'hours', e.target.value)} onMinutesChange={(e) => handleTaskChange('todayActuals', idx, 'minutes', e.target.value)} disabled={!effectiveIsDayEndOpen} />
                    )}

                    <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer shrink-0 whitespace-nowrap">
                      <input type="checkbox" checked={item.isBlocked} onChange={(e) => handleTaskChange('todayActuals', idx, 'isBlocked', e.target.checked)} disabled={!effectiveIsDayEndOpen} className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 bg-white dark:bg-slate-800 w-4 h-4" />
                      Blocked
                    </label>
                    {effectiveIsDayEndOpen && (
                      <div className="ml-auto shrink-0 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => duplicateTask('todayActuals', idx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors"
                          title="Duplicate task"
                        >
                          <Copy size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTask('todayActuals', idx)}
                          className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          title="Remove task"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    )}

                    {item.isBlocked && (
                      <input disabled={!effectiveIsDayEndOpen} type="text" placeholder="Explain the blocker..." value={item.blockerReason} onChange={(e) => handleTaskChange('todayActuals', idx, 'blockerReason', e.target.value)} className={`w-full mt-1 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 ${inputBase}`} required />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {isKarthika && (
            <div className={`space-y-4 rounded-2xl p-6 border-2 shadow-md transition-all duration-300 hover:scale-[1.01] card-elevation bg-purple-50/50 dark:bg-purple-900/10 border-purple-200 dark:border-purple-800/40`}>
              <div className="flex items-center justify-between border-b border-purple-200 dark:border-purple-800/60 pb-2">
                <h3 className="text-lg font-bold text-purple-900 dark:text-purple-400 flex items-center gap-2">
                  3. Next Day's Status
                </h3>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm font-semibold text-purple-700 dark:text-purple-300 cursor-pointer">
                    <input type="checkbox" checked={showNextDay} onChange={e => setShowNextDay(e.target.checked)} className="rounded border-purple-300 text-purple-600 focus:ring-purple-500 bg-white dark:bg-slate-800 w-4 h-4" />
                    Would you like to add next day's status?
                  </label>
                  {showNextDay && <button type="button" onClick={() => addTask('nextDayPlan')} className="inline-flex items-center gap-2 text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-bold hover:bg-purple-100 dark:hover:bg-purple-900/40 px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95"><PlusCircle size={16} /> Add Plan Item</button>}
                </div>
              </div>

              {showNextDay && formData.nextDayPlan.map((item, idx) => {
                const isLeaveTask = item.task && /\b(leave|pto|sick)\b/i.test(item.task);
                return (
                  <div key={idx} className="flex flex-wrap items-start gap-3 bg-white dark:bg-slate-800 p-3 rounded border border-purple-200 dark:border-purple-700 transition-all animate-in slide-in-from-left-4 duration-300">
                    <AutoResizeTextarea placeholder="Next day's planned task..." value={item.task} onPaste={(e) => handleTaskPaste('nextDayPlan', idx, e)} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'task', e.target.value)} className={`flex-1 min-w-[260px] md:min-w-[320px] ${inputBase}`} required />
                    {!isLeaveTask && (
                    activeProfileKey !== 'new_hires' && (
                      <>
                        <select value={item.project} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'project', e.target.value)} className={`w-32 ${inputBase}`} required>
                          <option value="" disabled>Select project</option>
                          {allProjectOptions.map((projectName) => <option key={projectName} value={projectName}>{projectName}</option>)}
                        </select>
                        {item.project === 'Others' && (
                          <input type="text" value={item.customProject} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'customProject', e.target.value)} placeholder="Specify project" className={`w-40 ${inputBase}`} required />
                        )}
                      </>
                    )
                    )}
                    {(item.jiraId || item.task.toUpperCase().includes('JIRA')) && (
                      <input type="text" placeholder="JIRA ID" value={item.jiraId || ''} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'jiraId', e.target.value.toUpperCase())} className={`w-28 text-xs placeholder:text-slate-400 text-center text-slate-700 dark:text-slate-200 ${inputBase}`} title="JIRA ID" />
                    )}
                    {!isLeaveTask && <TimeInput hours={item.hours} minutes={item.minutes} onHoursChange={(e) => handleTaskChange('nextDayPlan', idx, 'hours', e.target.value)} onMinutesChange={(e) => handleTaskChange('nextDayPlan', idx, 'minutes', e.target.value)} disabled={false} />}
                    <select value={item.priority || 'Medium'} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'priority', e.target.value)} className={`w-28 min-w-[105px] ${inputBase}`}>
                      <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
                    </select>
                    <div className="ml-auto shrink-0 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => duplicateTask('nextDayPlan', idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors"
                        title="Duplicate task"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTask('nextDayPlan', idx)}
                        className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        title="Remove task"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Sticky save bar: stays visible while scrolling long task lists. */}
          <div className="sticky bottom-0 z-sticky -mx-6 -mb-6 px-6 py-3 border-t border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 backdrop-blur flex items-center justify-end gap-4 rounded-b-2xl">
            <span className="mr-auto text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2" aria-live="polite">
              {isDirty
                ? (draftSavedAt && !isUpdateMode
                  ? <>Draft saved on this device · {draftSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</>
                  : <>Unsaved changes</>)
                : <>All changes saved</>}
              <kbd className="hidden sm:inline font-mono text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5">Ctrl+Enter</kbd>
            </span>
            <button
              type="submit"
              disabled={submitting || (!isDayStartOpen && !effectiveIsDayEndOpen)}
              className={`px-8 py-3 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95 ripple-button ${submitting || (!isDayStartOpen && !effectiveIsDayEndOpen) ? 'bg-slate-400 dark:bg-slate-600 cursor-not-allowed opacity-60' : 'bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 dark:from-teal-500 dark:to-teal-600'}`}
            >
              {submitting ? '⏳ Saving...' : '✓ Save Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
