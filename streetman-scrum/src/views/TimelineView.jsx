import React, { useState, useMemo } from 'react';
import { GitCommit, Filter, Search, CheckCircle2 } from 'lucide-react';
import { MEMBER_TEAMS } from '../lib/constants';
import { formatDate } from '../lib/utils';
import Avatar from '../components/Avatar';
import TaskTextWithJira from '../components/TaskTextWithJira';

export default function TimelineView({ data }) {
  const [hideEmpty, setHideEmpty] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState('ALL');

  const timelineData = useMemo(() => {
    const grouped = data.reduce((acc, entry) => {
      if (teamFilter !== 'ALL' && entry.team !== teamFilter) return acc;
      if (hideEmpty && entry.status !== 'LEAVE' && (!entry.todayActuals || entry.todayActuals.length === 0)) {
        return acc;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = (entry.userName || '').toLowerCase().includes(q);
        const matchesTask = (entry.todayActuals || []).some(t => (t.task || '').toLowerCase().includes(q));
        if (!matchesName && !matchesTask) return acc;
      }
      if (!acc[entry.date]) acc[entry.date] = [];
      acc[entry.date].push(entry);
      return acc;
    }, {});
    return Object.entries(grouped).sort((a, b) => new Date(b[0]) - new Date(a[0])).slice(0, 14); // Last 14 active days
  }, [data, hideEmpty, searchQuery, teamFilter]);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white flex items-center justify-center gap-3">
          <GitCommit className="text-teal-500" size={32} /> Historical Timeline
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Chronological feed of team updates over the last 14 active days.</p>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Filter size={13} className="text-slate-400" />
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

          <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={hideEmpty}
              onChange={(e) => setHideEmpty(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-3.5 h-3.5"
            />
            Hide Empty Submissions (0 tasks)
          </label>
        </div>

        <div className="relative w-full sm:w-60">
          <Search size={13} className="absolute left-2.5 top-2 text-slate-400" />
          <input
            type="text"
            placeholder="Search member or task..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded pl-7 pr-6 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 text-xs">✕</button>
          )}
        </div>
      </div>

      {timelineData.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400">
          No timeline activity matches the current filters.
        </div>
      ) : (
        <div className="relative border-l-2 border-teal-200 dark:border-teal-800/50 ml-4 md:ml-8 space-y-10">
          {timelineData.map(([date, entries], index) => (
            <div key={date} className="relative pl-8 md:pl-12 animate-in slide-in-from-bottom-8 fill-mode-both" style={{ animationDelay: `${index * 100}ms` }}>
              <div className="absolute -left-[9px] top-1 w-4 h-4">
                {index === 0 && <span className="absolute inset-0 rounded-full bg-teal-400 opacity-75 animate-ping" />}
                <div className="relative w-4 h-4 bg-teal-500 rounded-full ring-4 ring-white dark:ring-slate-900 shadow-sm"></div>
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4 bg-white dark:bg-slate-800 inline-block px-4 py-1.5 rounded-full shadow-sm border border-slate-100 dark:border-slate-700">
                {formatDate(date)}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                {entries.map(entry => (
                  <div key={entry.id} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={entry.userName} size="sm" />
                        <span className="font-bold text-slate-700 dark:text-slate-200 text-sm">{entry.userName}</span>
                      </div>
                      {entry.status === 'LEAVE' ? (
                        <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded font-bold">LEAVE</span>
                      ) : (
                        <span className="text-xs text-slate-500 font-medium">{entry.todayActuals?.length || 0} tasks</span>
                      )}
                    </div>
                    {entry.status !== 'LEAVE' && (
                      <ul className="space-y-1.5">
                        {(entry.todayActuals || []).slice(0, 3).map((t, i) => (
                          <li key={i} className="text-sm text-slate-600 dark:text-slate-400 truncate flex items-center gap-2">
                            <CheckCircle2 size={12} className={t.status === 'Completed' ? 'text-green-500' : 'text-slate-400'} /> <TaskTextWithJira text={t.task} jiraId={t.jiraId} />
                          </li>
                        ))}
                        {(entry.todayActuals?.length > 3) && (
                          <li className="text-xs text-teal-500 font-medium italic mt-1">+ {entry.todayActuals.length - 3} more</li>
                        )}
                        {(!entry.todayActuals || entry.todayActuals.length === 0) && (
                          <li className="text-xs text-slate-400 italic">No actual tasks recorded</li>
                        )}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
