import React, { useState, useEffect, useMemo } from 'react';
import {
  Search, Filter, ChevronDown, User, History, Users, Activity, Clock,
  Calendar, Tag, PlusCircle, Trash2, Edit3, UserCog, ChevronLeft, ChevronRight, X
} from 'lucide-react';
import { inputBase } from '../lib/constants';
import { formatDate, getTodayString, getISTString } from '../lib/utils';
import { exportAuditLogsAsExcel } from '../lib/excel';

export default function AuditLogsView({ data, showNotification }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAction, setSelectedAction] = useState('all');
  const [selectedUser, setSelectedUser] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'timestamp', direction: 'desc' });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [detailModalLog, setDetailModalLog] = useState(null);

  const sortedLogs = [...data].sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

  const filteredLogs = sortedLogs.filter(log => {
    const matchesSearch = !searchTerm ||
      log.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = selectedAction === 'all' || log.action === selectedAction;
    const matchesUser = selectedUser === 'all' || log.userName === selectedUser;

    return matchesSearch && matchesAction && matchesUser;
  });

  const uniqueActions = [...new Set(data.map(log => log.action).filter(Boolean))];
  const uniqueUsers = [...new Set(data.map(log => log.userName).filter(Boolean))];

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedAction, selectedUser, pageSize]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const sortedFilteredLogs = [...filteredLogs].sort((a, b) => {
    let aVal = a[sortConfig.key] || '';
    let bVal = b[sortConfig.key] || '';
    if (sortConfig.key === 'timestamp' || sortConfig.key === 'targetDate') {
      aVal = new Date(aVal).getTime() || 0;
      bVal = new Date(bVal).getTime() || 0;
      return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
    } else {
      aVal = String(aVal).toLowerCase();
      bVal = String(bVal).toLowerCase();
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    }
  });

  const totalPages = Math.max(1, Math.ceil(sortedFilteredLogs.length / pageSize));
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedFilteredLogs.slice(start, start + pageSize);
  }, [sortedFilteredLogs, currentPage, pageSize]);

  const exportAuditLogs = async (format = 'xlsx') => {
    if (!filteredLogs.length) {
      showNotification('warning', 'No log entries to export.');
      return;
    }

    if (format === 'csv') {
      const header = ['Timestamp (IST)', 'User', 'Action', 'Target Date', 'Details'];
      const rows = filteredLogs.map((log) => [
        getISTString(log.timestamp),
        log.userName || '',
        log.action || '',
        formatDate(log.targetDate || getTodayString()),
        log.details || ''
      ]);
      const csv = [header, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showNotification('success', 'Audit logs exported as CSV!');
      return;
    }

    if (!window.ExcelJS) {
      showNotification('warning', 'Excel export library is loading. Please wait and try again.');
      return;
    }

    try {
      await exportAuditLogsAsExcel(filteredLogs);
      showNotification('success', 'Audit logs exported as Excel!');
    } catch (err) {
      console.error('Audit export error:', err);
      showNotification('error', 'Failed to export audit logs as Excel.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Audit Logs</h2>
          <p className="text-slate-500 dark:text-slate-400">View and export system activity logs</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow border border-slate-200 dark:border-slate-700 p-6">
        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
            <input
              type="text"
              placeholder="Search logs by user, action, or details..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${inputBase} w-full pl-10`}
            />
          </div>
          <div className="sm:w-56 relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className={`${inputBase} w-full pl-10 appearance-none`}
            >
              <option value="all">All Actions</option>
              {uniqueActions.map(action => (
                <option key={action} value={action}>{action}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
          </div>
          <div className="sm:w-56 relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className={`${inputBase} w-full pl-10 appearance-none`}
            >
              <option value="all">All Users</option>
              {uniqueUsers.map(user => (
                <option key={user} value={user}>{user}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => exportAuditLogs('csv')}
              disabled={!filteredLogs.length}
              className={`px-4 py-2 rounded font-medium transition ${filteredLogs.length
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-slate-400 cursor-not-allowed text-slate-200'
                }`}
            >
              Export CSV
            </button>
            <button
              onClick={() => exportAuditLogs('xlsx')}
              disabled={!filteredLogs.length}
              className={`px-4 py-2 rounded font-medium transition ${filteredLogs.length
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-slate-400 cursor-not-allowed text-slate-200'
                }`}
            >
              Export Excel
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
            <div className="bg-slate-100 dark:bg-slate-700 p-3 rounded-lg text-slate-600 dark:text-slate-300"><History size={20} /></div>
            <div>
              <div className="text-2xl font-bold text-slate-800 dark:text-white">{data.length}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Logs</div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
            <div className="bg-blue-100 dark:bg-blue-900/50 p-3 rounded-lg text-blue-600 dark:text-blue-400"><Search size={20} /></div>
            <div>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{filteredLogs.length}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Filtered</div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
            <div className="bg-green-100 dark:bg-green-900/50 p-3 rounded-lg text-green-600 dark:text-green-400"><Users size={20} /></div>
            <div>
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">{uniqueUsers.length}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Active Users</div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
            <div className="bg-purple-100 dark:bg-purple-900/50 p-3 rounded-lg text-purple-600 dark:text-purple-400"><Activity size={20} /></div>
            <div>
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{uniqueActions.length}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Action Types</div>
            </div>
          </div>
        </div>

        {/* Logs Table */}
        {/* Isolated stacking context: local z-10 / z-20 / z-30 table sticky layers are scoped to this container and do not leak globally */}
        <div className="overflow-x-auto overflow-y-auto max-h-[600px] relative isolate border border-slate-200 dark:border-slate-700 rounded-lg">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-20 shadow-sm bg-slate-100 dark:bg-slate-700">
              <tr>
                <th onClick={() => handleSort('timestamp')} className="sticky top-0 left-0 z-30 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-r border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                  <div className="flex items-center gap-1.5"><Clock size={14} /> Timestamp {sortConfig.key === 'timestamp' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
                <th onClick={() => handleSort('userName')} className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  <div className="flex items-center gap-1.5"><User size={14} /> User {sortConfig.key === 'userName' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
                <th onClick={() => handleSort('action')} className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  <div className="flex items-center gap-1.5"><Activity size={14} /> Action {sortConfig.key === 'action' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
                <th onClick={() => handleSort('targetDate')} className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  <div className="flex items-center gap-1.5"><Calendar size={14} /> Target Date {sortConfig.key === 'targetDate' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
                <th onClick={() => handleSort('details')} className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  <div className="flex items-center gap-1.5"><Tag size={14} /> Details {sortConfig.key === 'details' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    {data.length === 0 ? 'No audit logs available.' : 'No logs match the current filters.'}
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setDetailModalLog(log)}
                    className="border-b border-slate-200 dark:border-slate-600 hover:bg-teal-50/50 dark:hover:bg-slate-700/60 cursor-pointer transition-colors"
                    title="Click to view full log details"
                  >
                    <td className="sticky left-0 z-10 bg-white dark:bg-slate-800 px-4 py-3 text-sm text-slate-600 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                      {getISTString(log.timestamp)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-800 dark:text-white">
                      {log.userName || 'Unknown'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border ${log.action?.includes('Created') || log.action?.includes('Submitted') || log.action?.includes('Added')
                        ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800/50'
                        : log.action?.includes('Updated') || log.action?.includes('Assigned') || log.action?.includes('Changed')
                          ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/50'
                          : log.action?.includes('Deleted') || log.action?.includes('Removed') || log.action?.includes('Unapproved')
                            ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50'
                            : log.action?.includes('Logged In')
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/50'
                              : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                        }`}>
                        {log.action?.includes('Created') || log.action?.includes('Added') || log.action?.includes('Submitted') ? <PlusCircle size={12} /> :
                          log.action?.includes('Deleted') || log.action?.includes('Removed') ? <Trash2 size={12} /> :
                            log.action?.includes('Updated') || log.action?.includes('Changed') ? <Edit3 size={12} /> :
                              log.action?.includes('Logged') ? <Activity size={12} /> :
                                log.action?.includes('Assigned') ? <UserCog size={12} /> :
                                  <Tag size={12} />}
                        {log.action || 'Unknown'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                      {formatDate(log.targetDate || getTodayString())}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 max-w-xs truncate font-mono text-[11px]" title={log.details}>
                      {log.details || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-50 dark:bg-slate-800/80 border border-t-0 border-slate-200 dark:border-slate-700 rounded-b-lg text-xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
            <span className="ml-2">
              Showing {sortedFilteredLogs.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, sortedFilteredLogs.length)} of {sortedFilteredLogs.length} logs
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
              title="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="font-semibold text-slate-700 dark:text-slate-200 px-2">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
              title="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Log Detail Modal */}
      {detailModalLog && (
        <div
          className="fixed inset-0 bg-black/60 z-modal flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setDetailModalLog(null); }}
        >
          <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-700 pb-3">
              <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <History size={18} className="text-teal-600" /> Audit Log Details
              </h3>
              <button onClick={() => setDetailModalLog(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="font-semibold text-slate-400 uppercase text-[10px]">Timestamp</span>
                  <p className="text-slate-800 dark:text-slate-200 font-mono mt-0.5">{getISTString(detailModalLog.timestamp)}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 uppercase text-[10px]">User</span>
                  <p className="text-slate-800 dark:text-slate-200 font-bold mt-0.5">{detailModalLog.userName}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="font-semibold text-slate-400 uppercase text-[10px]">Action</span>
                  <p className="text-slate-800 dark:text-slate-200 font-medium mt-0.5">{detailModalLog.action}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 uppercase text-[10px]">Target Date</span>
                  <p className="text-slate-800 dark:text-slate-200 mt-0.5">{formatDate(detailModalLog.targetDate)}</p>
                </div>
              </div>
              <div>
                <span className="font-semibold text-slate-400 uppercase text-[10px]">Details</span>
                <div className="mt-1 p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-mono text-xs max-h-60 overflow-y-auto">
                  {detailModalLog.details || 'No additional details.'}
                </div>
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setDetailModalLog(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-200 font-medium text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
