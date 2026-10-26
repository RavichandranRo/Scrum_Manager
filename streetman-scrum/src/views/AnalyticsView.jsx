import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Line
} from 'recharts';
import { durationToHours, formatDate, getTodayString } from '../lib/utils';

export default function AnalyticsView({ data, currentUserProfile }) {
  const userEntries = useMemo(
    () => data.filter(d => d.userId === currentUserProfile.id).sort((a, b) => new Date(a.date) - new Date(b.date)),
    [data, currentUserProfile]
  );

  const userStats = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const trendData = last7Days.map(date => {
      const entry = userEntries.find(e => e.date === date);
      let hrs = 0;
      if (entry && entry.status !== 'LEAVE') {
        (entry.todayActuals || []).forEach(t => hrs += durationToHours(t.actualTime || t.time));
      }
      return { name: formatDate(date).slice(0, 6), date, Hours: Number(hrs.toFixed(1)) };
    });

    let totalHoursMonth = 0;
    const currentMonth = getTodayString().slice(0, 7);
    userEntries.filter(e => e.date.startsWith(currentMonth)).forEach(e => {
      if (e.status !== 'LEAVE') (e.todayActuals || []).forEach(t => totalHoursMonth += durationToHours(t.actualTime || t.time));
    });

    // --- SUBMISSION STREAK ---
    // Counts consecutive workdays (Mon-Fri) with a submission, walking back from today.
    // Weekends are skipped rather than breaking the streak. If today hasn't been
    // submitted yet, it's skipped too (rather than zeroing an in-progress streak).
    const entryDates = new Set(userEntries.map(e => e.date));
    let currentStreak = 0;
    const cursor = new Date();
    if (!entryDates.has(getTodayString())) cursor.setDate(cursor.getDate() - 1);
    while (true) {
      const dow = cursor.getDay();
      if (dow === 0 || dow === 6) { cursor.setDate(cursor.getDate() - 1); continue; }
      const dStr = cursor.toISOString().split('T')[0];
      if (entryDates.has(dStr)) {
        currentStreak++;
        cursor.setDate(cursor.getDate() - 1);
      } else break;
    }

    return { trendData, totalHoursMonth: totalHoursMonth.toFixed(1), entriesCount: userEntries.length, currentStreak };
  }, [userEntries]);

  // --- CONTRIBUTION HEATMAP: last 14 weeks, GitHub-style ---
  const heatmapWeeks = useMemo(() => {
    const byDate = {};
    userEntries.forEach(e => {
      let hrs = 0;
      if (e.status !== 'LEAVE') (e.todayActuals || []).forEach(t => hrs += durationToHours(t.actualTime || t.time));
      byDate[e.date] = { status: e.status, hours: hrs };
    });

    const totalWeeks = 14;
    const today = new Date();
    const end = new Date(today);
    end.setDate(end.getDate() + (6 - end.getDay())); // align to end-of-week (Saturday)
    const start = new Date(end);
    start.setDate(start.getDate() - (totalWeeks * 7 - 1));

    const weeks = [];
    const cursor = new Date(start);
    for (let w = 0; w < totalWeeks; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const dStr = cursor.toISOString().split('T')[0];
        week.push({ date: dStr, dow: cursor.getDay(), isFuture: cursor > today, entry: byDate[dStr] || null });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(week);
    }
    return weeks;
  }, [userEntries]);

  const heatmapCellClass = (day) => {
    if (day.isFuture) return 'bg-transparent';
    if (!day.entry) {
      return (day.dow === 0 || day.dow === 6)
        ? 'bg-transparent'
        : 'bg-slate-100 dark:bg-slate-700/40';
    }
    if (day.entry.status === 'LEAVE') return 'bg-amber-400 dark:bg-amber-600/80';
    const h = day.entry.hours;
    if (h >= 6) return 'bg-teal-700 dark:bg-teal-400';
    if (h >= 3) return 'bg-teal-500 dark:bg-teal-600';
    if (h > 0) return 'bg-teal-300 dark:bg-teal-800';
    return 'bg-teal-100 dark:bg-teal-900/50';
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-center gap-6 justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-gradient-to-br from-teal-500 to-cyan-700 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg">
            {currentUserProfile.name.charAt(0)}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{currentUserProfile.name}</h2>
            <p className="text-slate-500 dark:text-slate-400">{currentUserProfile.team} • {currentUserProfile.role}</p>
          </div>
        </div>
        <div className="flex gap-4 flex-wrap justify-center">
          <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-xl text-center border border-blue-100 dark:border-blue-800/50">
            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{userStats.totalHoursMonth}h</p>
            <p className="text-xs font-bold text-blue-800 dark:text-blue-300 uppercase mt-1">This Month</p>
          </div>
          <div className="bg-green-50 dark:bg-green-900/30 p-4 rounded-xl text-center border border-green-100 dark:border-green-800/50">
            <p className="text-3xl font-bold text-green-600 dark:text-green-400">{userStats.entriesCount}</p>
            <p className="text-xs font-bold text-green-800 dark:text-green-300 uppercase mt-1">Total Submissions</p>
          </div>
          <div className="bg-orange-50 dark:bg-orange-900/30 p-4 rounded-xl text-center border border-orange-100 dark:border-orange-800/50">
            <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 flex items-center justify-center gap-1">
              {userStats.currentStreak}{userStats.currentStreak > 0 && <span className="text-xl">🔥</span>}
            </p>
            <p className="text-xs font-bold text-orange-800 dark:text-orange-300 uppercase mt-1">Day Streak</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6">Last 7 Days Burn-down</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={userStats.trendData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} dy={10} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ stroke: '#8b5cf6', strokeWidth: 2, strokeDasharray: '4 4' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Line type="monotone" dataKey="Hours" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 5, fill: '#8b5cf6', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 8 }} animationDuration={1500} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Contribution Heatmap</h3>
        <div className="flex gap-1 overflow-x-auto pb-2">
          {heatmapWeeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((day, di) => (
                <div
                  key={di}
                  title={`${day.date}${day.entry ? (day.entry.status === 'LEAVE' ? ' — On Leave' : ` — ${day.entry.hours.toFixed(1)}h logged`) : ''}`}
                  className={`w-3 h-3 rounded-sm ${heatmapCellClass(day)}`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-sm bg-slate-100 dark:bg-slate-700/40" />
            <div className="w-3 h-3 rounded-sm bg-teal-100 dark:bg-teal-900/50" />
            <div className="w-3 h-3 rounded-sm bg-teal-300 dark:bg-teal-800" />
            <div className="w-3 h-3 rounded-sm bg-teal-500 dark:bg-teal-600" />
            <div className="w-3 h-3 rounded-sm bg-teal-700 dark:bg-teal-400" />
          </div>
          <span>More</span>
          <span className="flex items-center gap-1 ml-3"><div className="w-3 h-3 rounded-sm bg-amber-400 dark:bg-amber-600/80" /> On Leave</span>
        </div>
      </div>
    </div>
  );
}
