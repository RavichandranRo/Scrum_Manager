import React, { useState, useMemo, useEffect } from 'react';
import {
  KanbanSquare,
  ChevronLeft,
  ChevronRight,
  Filter,
  User,
  Tag,
  Search,
  AlertTriangle,
  Clock
} from 'lucide-react';
import { inputBase, MEMBER_TEAMS, getProjectColor } from '../lib/constants';
import { getTodayString } from '../lib/utils';
import { saveDailyStatus } from '../lib/api';
import Avatar from '../components/Avatar';
import TaskTextWithJira from '../components/TaskTextWithJira';

export default function KanbanView({ data, users, theme, setStatusData, currentUserProfile, showNotification, recordAudit }) {
  const [filterDate, setFilterDate] = useState(getTodayString());
  // Filters are remembered per device.
  const readFilter = (key) => {
    try { return localStorage.getItem(key) || 'ALL'; } catch { return 'ALL'; }
  };
  const [teamFilter, setTeamFilter] = useState(() => readFilter('scrum_kanban_team'));
  const [memberFilter, setMemberFilter] = useState(() => readFilter('scrum_kanban_member'));
  const [projectFilter, setProjectFilter] = useState(() => readFilter('scrum_kanban_project'));
  useEffect(() => {
    try {
      localStorage.setItem('scrum_kanban_team', teamFilter);
      localStorage.setItem('scrum_kanban_member', memberFilter);
      localStorage.setItem('scrum_kanban_project', projectFilter);
    } catch { /* storage unavailable */ }
  }, [teamFilter, memberFilter, projectFilter]);
  const [searchQuery, setSearchQuery] = useState('');
  const [draggingTask, setDraggingTask] = useState(null);

  const shiftKanbanDate = (deltaDays) => {
    const d = new Date(filterDate);
    d.setDate(d.getDate() + deltaDays);
    setFilterDate(d.toISOString().split('T')[0]);
  };

  const dayData = useMemo(() => {
    return data.filter(d => {
      if (d.date !== filterDate || d.status === 'LEAVE') return false;
      if (teamFilter !== 'ALL' && d.team !== teamFilter) return false;
      if (memberFilter !== 'ALL' && d.userId !== memberFilter) return false;
      return true;
    });
  }, [data, filterDate, teamFilter, memberFilter]);

  const uniqueProjects = useMemo(() => {
    const set = new Set();
    data.forEach(d => {
      (d.todayPlan || []).forEach(t => t.project && set.add(t.project));
      (d.todayActuals || []).forEach(t => t.project && set.add(t.project));
    });
    return Array.from(set).filter(Boolean);
  }, [data]);

  const matchesFilters = (task) => {
    if (projectFilter !== 'ALL' && (task.project || 'Others') !== projectFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const inTask = (task.task || '').toLowerCase().includes(q);
      const inUser = (task.userName || '').toLowerCase().includes(q);
      const inJira = (task.jiraId || '').toLowerCase().includes(q);
      if (!inTask && !inUser && !inJira) return false;
    }
    return true;
  };

  const columns = useMemo(() => {
    const cols = {
      'To Do (Plan)': [],
      'In Progress': [],
      'Blocked': [],
      'Completed': []
    };

    dayData.forEach(userDoc => {
      (userDoc.todayPlan || []).forEach((task, pIdx) => {
        if (!task.task?.trim()) return;
        const item = { ...task, userName: userDoc.userName, userId: userDoc.userId, docId: userDoc.id, planIndex: pIdx };
        if (matchesFilters(item)) cols['To Do (Plan)'].push(item);
      });
      (userDoc.todayActuals || []).forEach((task, aIdx) => {
        if (!task.task?.trim()) return;
        const item = { ...task, userName: userDoc.userName, userId: userDoc.userId, docId: userDoc.id, actualIndex: aIdx };
        if (!matchesFilters(item)) return;
        if (task.status === 'Blocked' || task.isBlocked) cols['Blocked'].push(item);
        else if (task.status === 'In Progress') cols['In Progress'].push(item);
        else cols['Completed'].push(item);
      });
    });
    return cols;
  }, [dayData, projectFilter, searchQuery]);

  const handleMoveTask = async (task, targetColumn) => {
    if (!task || !task.userId) return;
    const userDoc = data.find(d => d.date === filterDate && d.userId === task.userId);
    if (!userDoc) {
      showNotification?.('error', 'Cannot find matching daily record.');
      return;
    }

    const currentActuals = [...(userDoc.todayActuals || [])];
    const taskTextNorm = (task.task || '').trim().toLowerCase();
    const existingActualIndex = currentActuals.findIndex(a => (a.task || '').trim().toLowerCase() === taskTextNorm);

    let updatedActuals = [...currentActuals];

    if (targetColumn === 'To Do (Plan)') {
      // Remove from actuals if it was there so it remains purely in plan
      if (existingActualIndex > -1) {
        updatedActuals.splice(existingActualIndex, 1);
      }
    } else {
      const newStatus = targetColumn === 'In Progress' ? 'In Progress' : (targetColumn === 'Blocked' ? 'Blocked' : 'Completed');
      const isBlocked = targetColumn === 'Blocked';

      if (existingActualIndex > -1) {
        updatedActuals[existingActualIndex] = {
          ...updatedActuals[existingActualIndex],
          status: newStatus,
          isBlocked,
          blockerReason: isBlocked ? (updatedActuals[existingActualIndex].blockerReason || 'Blocked on dependency') : ''
        };
      } else {
        updatedActuals.push({
          task: task.task,
          project: task.project || 'Others',
          customProject: task.customProject || '',
          hours: task.hours || '0',
          minutes: task.minutes || '0',
          priority: task.priority || 'Medium',
          status: newStatus,
          isBlocked,
          blockerReason: isBlocked ? 'Blocked on dependency' : '',
          jiraId: task.jiraId || ''
        });
      }
    }

    const updatedDoc = {
      ...userDoc,
      todayActuals: updatedActuals,
      updatedAt: new Date().toISOString()
    };

    try {
      const res = await saveDailyStatus(updatedDoc);
      if (!res.ok) throw new Error("Server error");

      setStatusData?.(prev => prev.map(d => d.id === userDoc.id ? updatedDoc : d));
      showNotification?.('success', `Moved to ${targetColumn}`);
      recordAudit?.({
        userName: currentUserProfile?.name || task.userName,
        action: 'Updated Kanban Status',
        targetDate: filterDate,
        details: `Moved "${task.task}" to ${targetColumn}`
      });
    } catch (err) {
      showNotification?.('error', 'Failed to persist Kanban update.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 h-full flex flex-col">
      {/* Header and Controls */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm shrink-0 space-y-3">
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <KanbanSquare style={{ color: theme.accentLight }} /> Interactive Kanban Board
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Drag cards or use quick-move to change status in real time.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Date:</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => shiftKanbanDate(-1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                title="Previous Day"
              >
                <ChevronLeft size={16} />
              </button>
              <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className={inputBase} />
              <button
                onClick={() => setFilterDate(getTodayString())}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  filterDate === getTodayString()
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200'
                }`}
              >
                Today
              </button>
              <button
                onClick={() => shiftKanbanDate(1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                title="Next Day"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
          <div className="flex items-center gap-1.5">
            <Filter size={14} className="text-slate-400" />
            <span className="font-semibold text-slate-500 dark:text-slate-400">Team:</span>
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Teams</option>
              {MEMBER_TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <User size={14} className="text-slate-400" />
            <span className="font-semibold text-slate-500 dark:text-slate-400">Member:</span>
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Members</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <Tag size={14} className="text-slate-400" />
            <span className="font-semibold text-slate-500 dark:text-slate-400">Project:</span>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Projects</option>
              {uniqueProjects.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div className="relative ml-auto w-full sm:w-56">
            <Search size={13} className="absolute left-2.5 top-2 text-slate-400" />
            <input
              type="text"
              placeholder="Search card or JIRA..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded pl-7 pr-6 py-1 text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 text-xs">✕</button>
            )}
          </div>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex overflow-x-auto gap-6 pb-4 items-start flex-1 min-h-[500px]">
        {Object.entries(columns).map(([colName, tasks]) => (
          <div
            key={colName}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (draggingTask) {
                handleMoveTask(draggingTask, colName);
                setDraggingTask(null);
              }
            }}
            className={`flex-1 min-w-[300px] w-80 bg-slate-100 dark:bg-slate-800/50 rounded-xl p-4 border transition-colors flex flex-col max-h-[80vh] ${
              colName === 'Blocked'
                ? 'border-red-200 dark:border-red-900/30'
                : colName === 'Completed'
                ? 'border-green-200 dark:border-green-900/30'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <div className="flex justify-between items-center mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${
                  colName === 'To Do (Plan)' ? 'bg-blue-500' :
                  colName === 'In Progress' ? 'bg-amber-500' :
                  colName === 'Blocked' ? 'bg-red-500' : 'bg-green-500'
                }`} />
                <h3 className="font-bold text-slate-700 dark:text-slate-200 text-sm flex items-center gap-1.5">
                  {colName}
                  {colName === 'Blocked' && tasks.length > 0 && (
                    <span className="relative flex h-2 w-2 ml-0.5" title="Active blockers present">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                  )}
                </h3>
              </div>
              <span className="bg-white dark:bg-slate-700 text-xs font-bold px-2 py-0.5 rounded shadow-sm text-slate-600 dark:text-slate-300">
                {tasks.length}
              </span>
            </div>

            <div className="overflow-y-auto pr-1 space-y-3 flex-1 hide-scrollbar">
              {tasks.length === 0 && (
                <div className="text-center text-slate-400 dark:text-slate-500 text-xs py-10 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  Drop tasks here
                </div>
              )}
              {tasks.map((task, idx) => {
                const projectColor = getProjectColor(task.project);
                return (
                  <div
                    key={`${task.userId}-${idx}`}
                    draggable={true}
                    onDragStart={() => setDraggingTask(task)}
                    onDragEnd={() => setDraggingTask(null)}
                    className={`bg-white dark:bg-slate-800 p-3.5 rounded-xl shadow-sm border border-l-4 ${projectColor.border} hover:shadow-md transition-all cursor-grab active:cursor-grabbing group`}
                  >
                    <div className="flex justify-between items-start mb-2 gap-2">
                      <span className={`text-[10px] font-mono font-bold ${projectColor.text} ${projectColor.bg} px-2 py-0.5 rounded`}>
                        {task.project || 'General'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {task.priority && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            task.priority === 'High' || task.priority === 'Critical'
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                          }`}>
                            {task.priority}
                          </span>
                        )}
                        {/* Quick Move Selector */}
                        <select
                          value={colName}
                          onChange={(e) => handleMoveTask(task, e.target.value)}
                          aria-label="Move task status"
                          className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded px-1.5 py-0.5 border border-slate-200 dark:border-slate-600 focus:outline-none cursor-pointer hover:bg-slate-200 transition-colors"
                        >
                          <option value="To Do (Plan)">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Blocked">Blocked</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    </div>

                    <p className="text-sm text-slate-800 dark:text-slate-200 font-medium mb-2.5 leading-snug">
                      <TaskTextWithJira text={task.task} jiraId={task.jiraId} />
                    </p>

                    {task.blockerReason && (
                      <div className="text-xs bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-2 rounded-lg mb-2.5 flex gap-1.5 border border-red-100 dark:border-red-900/30">
                        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                        <span className="leading-tight">{task.blockerReason}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                        <Avatar name={task.userName} size="xs" />
                        <span className="truncate max-w-[120px]">{task.userName}</span>
                      </div>
                      {task.time && (
                        <div className="flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          <Clock size={11} /> {task.time}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
