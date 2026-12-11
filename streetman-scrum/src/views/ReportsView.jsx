import React, { useState, useEffect, useMemo } from 'react';
import {
  FileSpreadsheet,
  Users,
  CalendarCheck,
  Coffee,
  ImageIcon,
  Download,
  X
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { inputBase } from '../lib/constants';
import { durationToHours, formatDate, fireConfetti } from '../lib/utils';
import { generateExcelReport } from '../lib/excel';
import Avatar from '../components/Avatar';
import TaskTextWithJira from '../components/TaskTextWithJira';

export default function ReportsView({ data, showNotification, users }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [isExporting, setIsExporting] = useState(false);
  const [drilldownMember, setDrilldownMember] = useState(null);

  const downloadChartAsPNG = (containerId, filename, titleText, legendData, legendColors) => {
    const container = document.getElementById(containerId);
    if (!container) return showNotification('error', 'Chart not found.');
    const svg = container.querySelector('svg');
    if (!svg) return showNotification('error', 'SVG not found.');

    let svgData = new XMLSerializer().serializeToString(svg);
    // Ensure the SVG namespace is present (required for image rendering)
    if (!svgData.includes('xmlns="http://www.w3.org/2000/svg"')) {
      svgData = svgData.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const svgSize = svg.getBoundingClientRect();
    const titleHeight = titleText ? 40 : 0;

    let legendHeight = 0;
    if (legendData && legendData.length > 0) {
      // Dynamically calculate required lines for the legend
      const tempCanvas = document.createElement('canvas');
      const tctx = tempCanvas.getContext('2d');
      tctx.font = '12px sans-serif';
      let cx = 20;
      let lines = 1;
      legendData.forEach(item => {
        const text = `${item.name} (${item.value}h)`;
        const tw = tctx.measureText(text).width;
        cx += tw + 30;
        if (cx > svgSize.width - 80) {
          cx = 20;
          lines++;
        }
      });
      legendHeight = lines * 20 + 20;
    }

    const canvas = document.createElement('canvas');
    canvas.width = svgSize.width * 2; // Scale by 2 for high DPI displays
    canvas.height = (svgSize.height + titleHeight + legendHeight) * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#1e293b' : '#ffffff';
    ctx.fillRect(0, 0, svgSize.width, svgSize.height + titleHeight + legendHeight);

    if (titleText) {
      ctx.fillStyle = isDark ? '#f8fafc' : '#115e59';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(titleText, svgSize.width / 2, 25);
    }

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, titleHeight);

      if (legendData && legendData.length > 0) {
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        const startY = titleHeight + svgSize.height + 20;
        let currentX = 20;
        let currentY = startY;

        legendData.forEach((item, index) => {
          const color = legendColors ? legendColors[index % legendColors.length] : '#0d9488';
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(currentX + 5, currentY - 4, 5, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
          const text = `${item.name} (${item.value}h)`;
          ctx.fillText(text, currentX + 15, currentY);

          const textWidth = ctx.measureText(text).width;
          currentX += textWidth + 30;

          if (currentX > svgSize.width - 80) {
            currentX = 20;
            currentY += 20;
          }
        });
      }

      const a = document.createElement('a');
      a.download = filename;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgData);
  };



  const filteredData = useMemo(() => {
    return data
      .filter(d => d.date.startsWith(month))
      .filter((doc) => {
        if (doc.status === 'LEAVE') return true;
        return (doc.todayActuals || []).some(t => (t.task || '').trim());
      });
  }, [data, month]);

  const summaryStats = useMemo(() => {
    const members = [...new Set(filteredData.map(d => d.userName))];
    const totalEntries = filteredData.length;
    const leaveEntries = filteredData.filter(d => d.status === 'LEAVE').length;
    const workingEntries = filteredData.filter(d => d.status !== 'LEAVE').length;
    return { members: members.length, totalEntries, workingEntries, leaveEntries };
  }, [filteredData]);

  const memberMonthlySummary = useMemo(() => {
    return (users || []).filter(u => u.role !== 'ADMIN').map(u => {
      const userDocs = filteredData.filter(d => d.userId === u.id);
      let workingDays = 0;
      let leaveDays = 0;
      let totalHours = 0;
      userDocs.forEach(d => {
        if (d.status === 'LEAVE') {
          leaveDays++;
        } else {
          workingDays++;
          const tasks = [...(d.yesterdayWork || []), ...(d.todayActuals || [])];
          tasks.forEach(t => totalHours += durationToHours(t.actualTime || t.time));
        }
      });
      const avgHours = workingDays > 0 ? (totalHours / workingDays).toFixed(1) : '0.0';
      return {
        id: u.id,
        name: u.name,
        team: u.team,
        workingDays,
        leaveDays,
        totalHours: Number(totalHours.toFixed(1)),
        avgHours
      };
    }).sort((a, b) => b.totalHours - a.totalHours);
  }, [users, filteredData]);

  const chartData = useMemo(() => {
    const teamMembers = users ? users.filter(u => u.role !== 'ADMIN').map(u => u.name) : [...new Set(filteredData.map(d => d.userName))];
    return teamMembers.map(memberName => {
      const memberData = filteredData.filter(d => d.userName === memberName && d.status !== 'LEAVE');
      let totalHours = 0;
      memberData.forEach(doc => {
        const tasks = doc.todayActuals || [];
        tasks.forEach(t => {
          totalHours += durationToHours(t.actualTime || t.time);
        });
      });
      return {
        name: memberName,
        hours: Number(totalHours.toFixed(2))
      };
    }).sort((a, b) => b.hours - a.hours);
  }, [filteredData]);

  const projectChartData = useMemo(() => {
    const projectMap = {};
    filteredData.forEach(doc => {
      (doc.todayActuals || []).forEach(t => {
        if (t.task?.trim()) {
          const p = t.project || 'Unassigned';
          projectMap[p] = (projectMap[p] || 0) + durationToHours(t.actualTime || t.time);
        }
      });
    });
    return Object.entries(projectMap)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [filteredData]);

  const COLORS = ['#0d9488', '#f59e0b', '#8b5cf6', '#ef4444', '#0ea5e9', '#ec4899', '#84cc16', '#64748b'];

  const downloadExcel = async () => {
    if (!filteredData.length) {
      showNotification('error', "No valid data found for selected month.");
      return;
    }

    setIsExporting(true);
    try {
      await generateExcelReport(filteredData, month, projectChartData);
      showNotification('success', "Excel report downloaded successfully!");
      fireConfetti();
    } catch (error) {
      console.error('Export error:', error);
      showNotification('error', "Failed to generate Excel report. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  // Ctrl/Cmd+E triggers the same export flow as the Download Excel button.
  useEffect(() => {
    const onShortcutExport = () => downloadExcel();
    window.addEventListener('scrumman:export', onShortcutExport);
    return () => window.removeEventListener('scrumman:export', onShortcutExport);
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Monthly Reports</h2>
          <p className="text-slate-500 dark:text-slate-400">Export detailed Excel reports for selected month</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow border border-slate-200 dark:border-slate-700 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Select Month:</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className={`${inputBase} w-auto`}
            />
          </div>
          <button
            onClick={downloadExcel}
            disabled={isExporting || !filteredData.length}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${isExporting || !filteredData.length
              ? 'bg-slate-400 cursor-not-allowed text-slate-200'
              : 'bg-green-600 hover:bg-green-700 text-white shadow-md hover:shadow-lg'
              }`}
          >
            {isExporting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Exporting...
              </>
            ) : (
              <>
                <FileSpreadsheet size={20} />
                Export Excel Report
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-teal-50 to-teal-100 dark:from-teal-900/40 dark:to-teal-900/10 p-5 rounded-2xl border border-teal-200 dark:border-teal-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center">
            <Users size={24} className="text-teal-600 dark:text-teal-400 mb-2" />
            <div className="text-3xl font-bold text-teal-700 dark:text-teal-300">{summaryStats.members}</div>
            <div className="text-sm font-medium text-teal-600/80 dark:text-teal-400/80 uppercase tracking-wider mt-1 text-center">Team Members</div>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/40 dark:to-blue-900/10 p-5 rounded-2xl border border-blue-200 dark:border-blue-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center">
            <FileSpreadsheet size={24} className="text-blue-600 dark:text-blue-400 mb-2" />
            <div className="text-3xl font-bold text-blue-700 dark:text-blue-300">{summaryStats.totalEntries}</div>
            <div className="text-sm font-medium text-blue-600/80 dark:text-blue-400/80 uppercase tracking-wider mt-1 text-center">Total Entries</div>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/40 dark:to-green-900/10 p-5 rounded-2xl border border-green-200 dark:border-green-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center">
            <CalendarCheck size={24} className="text-green-600 dark:text-green-400 mb-2" />
            <div className="text-3xl font-bold text-green-700 dark:text-green-300">{summaryStats.workingEntries}</div>
            <div className="text-sm font-medium text-green-600/80 dark:text-green-400/80 uppercase tracking-wider mt-1 text-center">Working Days</div>
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/40 dark:to-amber-900/10 p-5 rounded-2xl border border-amber-200 dark:border-amber-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center">
            <Coffee size={24} className="text-amber-600 dark:text-amber-400 mb-2" />
            <div className="text-3xl font-bold text-amber-700 dark:text-amber-300">{summaryStats.leaveEntries}</div>
            <div className="text-sm font-medium text-amber-600/80 dark:text-amber-400/80 uppercase tracking-wider mt-1 text-center">Leave Days</div>
          </div>
        </div>

        {chartData.length > 0 && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Hours by Team Member</h3>
                <button onClick={() => downloadChartAsPNG('bar-chart-container', `Hours_by_Member_${month}.png`, 'Hours by Team Member')} className="text-xs flex items-center gap-1.5 bg-teal-100 text-teal-700 hover:bg-teal-200 px-3 py-1.5 rounded-lg transition-colors font-semibold shadow-sm active:scale-95 dark:bg-teal-900/50 dark:text-teal-300">
                  <ImageIcon size={14} /> Export Image
                </button>
              </div>
              <div id="bar-chart-container" className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-full h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.5} />
                      <XAxis dataKey="name" tick={{ angle: -45, textAnchor: 'end', fontSize: 11 }} interval={0} height={100} />
                      <YAxis label={{ value: 'Hours', angle: -90, position: 'insideLeft', fontSize: 12, offset: -5 }} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => [`${value} hours`, 'Duration']} cursor={{ fill: 'rgba(13, 148, 136, 0.1)' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Bar dataKey="hours" fill="#0d9488" name="Total Hours" barSize={32} radius={[4, 4, 0, 0]} minPointSize={3} animationDuration={1500} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Time Allocation by Project</h3>
                <button onClick={() => downloadChartAsPNG('pie-chart-container', `Time_by_Project_${month}.png`, 'Time Allocation by Project', projectChartData, COLORS)} className="text-xs flex items-center gap-1.5 bg-purple-100 text-purple-700 hover:bg-purple-200 px-3 py-1.5 rounded-lg transition-colors font-semibold shadow-sm active:scale-95 dark:bg-purple-900/50 dark:text-purple-300">
                  <ImageIcon size={14} /> Export Image
                </button>
              </div>
              <div id="pie-chart-container" className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow flex justify-center items-center">
                <div className="w-full h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={projectChartData} cx="50%" cy="50%"
                        innerRadius={80} outerRadius={120}
                        paddingAngle={3} dataKey="value" nameKey="name"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={true}
                        animationDuration={1500}
                      >
                        {projectChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} style={{ outline: 'none' }} className="hover:opacity-80 transition-opacity duration-300 cursor-pointer" />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`${value} hours`, 'Total Time']} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {chartData.length > 0 && memberMonthlySummary.length > 0 && (() => {
          const exportMonthlySummaryCSV = () => {
            if (!memberMonthlySummary.length) return;
            const headers = ['Member', 'Team', 'Working Days', 'Leave Days', 'Total Logged (Hours)', 'Avg Hours/Day'];
            const rows = memberMonthlySummary.map(m => [
              `"${m.name}"`,
              `"${m.team}"`,
              m.workingDays,
              m.leaveDays,
              m.totalHours,
              m.avgHours
            ]);
            const totalWorking = memberMonthlySummary.reduce((acc, m) => acc + m.workingDays, 0);
            const totalLeave = memberMonthlySummary.reduce((acc, m) => acc + m.leaveDays, 0);
            const totalHours = memberMonthlySummary.reduce((acc, m) => acc + m.totalHours, 0).toFixed(1);
            const avgHoursTotal = (memberMonthlySummary.reduce((acc, m) => acc + parseFloat(m.avgHours), 0) / (memberMonthlySummary.length || 1)).toFixed(1);
            rows.push(['"TOTAL"', '""', totalWorking, totalLeave, totalHours, avgHoursTotal]);

            const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", `ScrumMan_Monthly_Summary_${month}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showNotification('success', 'Monthly summary CSV exported!');
          };

          return (
            <div className="mt-8 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center flex-wrap gap-2">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-base">Monthly Member Summary</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Detailed breakdown for {month} • Click any member to inspect daily tasks</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={exportMonthlySummaryCSV}
                    className="text-xs flex items-center gap-1.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:hover:bg-emerald-900/60 px-3 py-1.5 rounded-lg transition-colors font-semibold shadow-sm active:scale-95"
                    title="Export table to CSV"
                  >
                    <Download size={13} /> Export CSV
                  </button>
                  <span className="text-xs font-semibold bg-teal-100 dark:bg-teal-900/40 text-teal-800 dark:text-teal-300 px-2.5 py-1 rounded-full">
                    {memberMonthlySummary.length} Members
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-4 py-3">Member</th>
                      <th className="px-4 py-3">Team</th>
                      <th className="px-4 py-3 text-center">Working Days</th>
                      <th className="px-4 py-3 text-center">Leave Days</th>
                      <th className="px-4 py-3 text-right">Total Logged</th>
                      <th className="px-4 py-3 text-right">Avg Hrs/Day</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {memberMonthlySummary.map(m => (
                      <tr
                        key={m.id}
                        onClick={() => setDrilldownMember(m)}
                        className="hover:bg-teal-50/60 dark:hover:bg-slate-700/50 transition-colors cursor-pointer group"
                        title="Click to view daily task details"
                      >
                        <td className="px-4 py-2.5 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          <Avatar name={m.name} size="xs" />
                          <span className="group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">{m.name}</span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{m.team}</td>
                        <td className="px-4 py-2.5 text-center font-medium text-slate-700 dark:text-slate-300">{m.workingDays}</td>
                        <td className="px-4 py-2.5 text-center">
                          {m.leaveDays > 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">{m.leaveDays}</span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-teal-600 dark:text-teal-400">{m.totalHours}h</td>
                        <td className="px-4 py-2.5 text-right font-medium text-slate-600 dark:text-slate-400">{m.avgHours}h</td>
                      </tr>
                    ))}
                    <tr className="bg-teal-50/60 dark:bg-teal-900/20 font-bold border-t-2 border-teal-600/30">
                      <td className="px-4 py-3 text-teal-900 dark:text-teal-200" colSpan={2}>TOTAL</td>
                      <td className="px-4 py-3 text-center text-teal-900 dark:text-teal-200">
                        {memberMonthlySummary.reduce((acc, m) => acc + m.workingDays, 0)}
                      </td>
                      <td className="px-4 py-3 text-center text-amber-700 dark:text-amber-300">
                        {memberMonthlySummary.reduce((acc, m) => acc + m.leaveDays, 0)}
                      </td>
                      <td className="px-4 py-3 text-right text-teal-700 dark:text-teal-300">
                        {memberMonthlySummary.reduce((acc, m) => acc + m.totalHours, 0).toFixed(1)}h
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                        {(memberMonthlySummary.reduce((acc, m) => acc + parseFloat(m.avgHours), 0) / (memberMonthlySummary.length || 1)).toFixed(1)}h
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* Member Drill-down Modal */}
        {drilldownMember && (
          <div
            className="fixed inset-0 bg-black/60 z-modal flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => setDrilldownMember(null)}
          >
            <div
              className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Avatar name={drilldownMember.name} size="sm" />
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-white text-base">{drilldownMember.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{drilldownMember.team} • {month} Daily Details</p>
                  </div>
                </div>
                <button
                  onClick={() => setDrilldownMember(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[65vh] space-y-3">
                {filteredData
                  .filter(d => d.userId === drilldownMember.id)
                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                  .map(doc => {
                    const isLeave = doc.status === 'LEAVE';
                    let dayHours = 0;
                    const actuals = doc.todayActuals || [];
                    actuals.forEach(t => dayHours += durationToHours(t.actualTime || t.time));
                    return (
                      <div key={doc.date} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-bold text-sm text-slate-800 dark:text-slate-200">{formatDate(doc.date)}</span>
                          {isLeave ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">ON LEAVE</span>
                          ) : (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300">
                              {dayHours.toFixed(1)}h Logged
                            </span>
                          )}
                        </div>
                        {!isLeave && (
                          <div className="space-y-1.5 pl-2">
                            {actuals.map((t, idx) => (
                              <div key={idx} className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                                <span className="text-teal-500 font-bold">•</span>
                                <div className="flex-1">
                                  <span className="font-medium text-slate-800 dark:text-slate-200"><TaskTextWithJira text={t.task} jiraId={t.jiraId} /></span>
                                  <span className="text-[10px] text-slate-400 ml-2">({t.project || 'General'} - {t.actualTime || t.time})</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                {filteredData.filter(d => d.userId === drilldownMember.id).length === 0 && (
                  <p className="text-center text-xs text-slate-400 py-6">No daily entries found for this member in {month}.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {!filteredData.length && (
          <div className="text-center py-8 text-slate-500 dark:text-slate-400">
            <FileSpreadsheet size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p>No data available for the selected month.</p>
            <p className="text-sm">Try selecting a different month or ensure data has been entered.</p>
          </div>
        )}
      </div>
    </div>
  );
}
