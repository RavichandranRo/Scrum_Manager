import React, { useMemo, useState } from 'react';
import { OctagonAlert, CircleCheck, ExternalLink, Clock, UserPlus, RotateCcw, Search } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { Button, EmptyState } from '../components/ui';
import { collectBlockers, daysBetween } from '../lib/blockers';
import { formatDate, getTodayString } from '../lib/utils';
import { JIRA_BASE_URL } from '../lib/constants';

const ageBadge = (age) =>
  age >= 5
    ? 'bg-status-danger-bg text-status-danger'
    : age >= 2
      ? 'bg-status-warning-bg text-status-warning'
      : 'bg-surface-subtle text-text-secondary';

/**
 * Every blocker reported in daily statuses, grouped across days. Scrum Masters
 * and admins can resolve any blocker and assign an owner; members can resolve
 * their own. Resolution state is shared through system data (blockerTracker).
 * A resolved blocker that is reported again after it was resolved re-opens.
 */
export default function BlockersView({
  data,
  users,
  currentUserProfile,
  canManage,
  blockerTracker = {},
  setBlockerTracker,
  recordAudit,
  showNotification,
}) {
  const [tab, setTab] = useState('open');
  const [search, setSearch] = useState('');
  const [team, setTeam] = useState('ALL');
  const today = getTodayString();

  const blockers = useMemo(
    () =>
      collectBlockers(data).map((b) => {
        const tracked = blockerTracker[b.key] || {};
        const reopened = tracked.status === 'resolved' && tracked.resolvedAt && b.lastSeen > tracked.resolvedAt.slice(0, 10);
        return {
          ...b,
          status: tracked.status === 'resolved' && !reopened ? 'resolved' : 'open',
          reopened,
          owner: tracked.owner || '',
          resolvedBy: tracked.resolvedBy,
          resolvedAt: tracked.resolvedAt,
          age: daysBetween(b.firstSeen, today),
        };
      }),
    [data, blockerTracker, today]
  );

  const teams = useMemo(() => ['ALL', ...new Set(blockers.map((b) => b.team).filter(Boolean))], [blockers]);

  const visible = blockers.filter((b) => {
    if (b.status !== tab || (team !== 'ALL' && b.team !== team)) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return [b.userName, b.task, b.reason, b.jiraId, b.project, b.owner].some((v) => (v || '').toLowerCase().includes(q));
  });

  const openCount = blockers.filter((b) => b.status === 'open').length;
  const staleCount = blockers.filter((b) => b.status === 'open' && b.age >= 5).length;
  const resolvedCount = blockers.length - openCount;

  const updateEntry = (key, patch) =>
    setBlockerTracker((prev) => ({ ...prev, [key]: { ...(prev[key] || {}), ...patch } }));

  const resolve = (b) => {
    const previous = blockerTracker[b.key];
    updateEntry(b.key, { status: 'resolved', resolvedBy: currentUserProfile.name, resolvedAt: new Date().toISOString() });
    recordAudit?.({
      userName: currentUserProfile.name,
      action: 'Resolved Blocker',
      targetDate: b.lastSeen,
      details: `${b.userName}: ${b.reason}`,
    });
    showNotification('success', `Blocker resolved for ${b.userName}.`, {
      action: {
        label: 'Undo',
        onClick: () => setBlockerTracker((prev) => ({ ...prev, [b.key]: previous || { status: 'open' } })),
      },
    });
  };

  const reopen = (b) => {
    updateEntry(b.key, { status: 'open', resolvedBy: null, resolvedAt: null });
    showNotification('info', `Blocker re-opened for ${b.userName}.`);
  };

  const canAct = (b) => canManage || String(b.userId) === String(currentUserProfile.id);

  const stat = (value, label, tone) => (
    <div className="bg-surface-card border border-border-subtle rounded-xl px-4 py-2">
      <p className={`text-xl font-bold tabular-nums ${tone}`}>{value}</p>
      <p className="text-2xs uppercase tracking-wide text-text-muted font-semibold">{label}</p>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text-primary flex items-center gap-2">
            <OctagonAlert className="text-status-danger" /> Blocker Tracker
          </h2>
          <p className="text-text-muted text-sm mt-1">
            Every blocker reported in daily statuses, grouped across days. Resolve them here once they are cleared.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
          {stat(openCount, 'Open', 'text-status-danger')}
          {stat(staleCount, '5+ days old', 'text-status-warning')}
          {stat(resolvedCount, 'Resolved', 'text-status-success')}
        </div>
      </div>

      <div className="bg-surface-card border border-border-subtle rounded-xl shadow-sm">
        <div className="p-3 sm:p-4 border-b border-border-subtle flex flex-wrap items-center gap-3">
          <div role="tablist" className="flex bg-surface-subtle rounded-lg p-1">
            {[['open', `Open (${openCount})`], ['resolved', `Resolved (${resolvedCount})`]].map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${tab === id ? 'bg-surface-card text-text-primary shadow-sm' : 'text-text-muted hover:text-text-primary'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            className="text-xs border border-border-default bg-surface-card text-text-primary rounded-lg px-2 py-1.5"
            aria-label="Filter by team"
          >
            {teams.map((t) => <option key={t} value={t}>{t === 'ALL' ? 'All teams' : t}</option>)}
          </select>
          <div className="relative flex-1 min-w-[180px] sm:max-w-xs ml-auto">
            <Search size={14} className="absolute left-3 top-2.5 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search person, task, reason, Jira…"
              aria-label="Search blockers"
              className="w-full text-xs border border-border-default bg-surface-card text-text-primary placeholder:text-text-muted rounded-lg pl-8 pr-3 py-2"
            />
          </div>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            className="py-12"
            icon={tab === 'open' ? <CircleCheck className="text-status-success" /> : <OctagonAlert />}
            title={tab === 'open' ? (search || team !== 'ALL' ? 'No open blockers match your filters' : 'No open blockers') : 'Nothing resolved yet'}
            description={tab === 'open'
              ? 'Blockers reported in daily statuses appear here automatically.'
              : 'Resolved blockers are listed here so you can re-open them if they come back.'}
          />
        ) : (
          <ul className="divide-y divide-border-subtle">
            {visible.map((b) => (
              <li key={b.key} className="p-3 sm:p-4 flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <Avatar name={b.userName} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-text-primary">{b.userName}</span>
                      <span className="text-xs text-text-muted">{b.team}</span>
                      {b.project && (
                        <span className="text-2xs font-mono font-bold px-1.5 py-0.5 rounded bg-surface-subtle text-text-secondary">{b.project}</span>
                      )}
                      {b.jiraId && (
                        <a
                          href={`${JIRA_BASE_URL}${b.jiraId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-2xs font-mono font-bold px-1.5 py-0.5 rounded bg-accent-subtle text-accent inline-flex items-center gap-1 hover:underline"
                        >
                          {b.jiraId} <ExternalLink size={10} />
                        </a>
                      )}
                      {b.reopened && (
                        <span className="text-2xs font-semibold px-1.5 py-0.5 rounded bg-status-warning-bg text-status-warning">Reported again</span>
                      )}
                    </div>
                    <p className="text-sm text-status-danger mt-1 font-medium break-words">{b.reason}</p>
                    {b.task && <p className="text-xs text-text-muted mt-0.5 break-words">Task: {b.task}</p>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:justify-end lg:w-[440px] shrink-0">
                  {b.status === 'open' ? (
                    <span
                      className={`text-xs font-semibold px-2 py-1 rounded-md inline-flex items-center gap-1 ${ageBadge(b.age)}`}
                      title={`First reported ${formatDate(b.firstSeen)}, last ${formatDate(b.lastSeen)}`}
                    >
                      <Clock size={12} /> {b.age === 0 ? 'Today' : `${b.age} day${b.age === 1 ? '' : 's'} open`} · {b.reports} report{b.reports === 1 ? '' : 's'}
                    </span>
                  ) : (
                    <span className="text-xs text-text-muted">
                      Resolved by {b.resolvedBy || '—'}{b.resolvedAt ? ` · ${formatDate(b.resolvedAt.slice(0, 10))}` : ''}
                    </span>
                  )}
                  {b.status === 'open' && (
                    <label className="inline-flex items-center gap-1 text-xs text-text-muted">
                      <UserPlus size={13} aria-hidden="true" />
                      <select
                        value={b.owner}
                        disabled={!canManage}
                        onChange={(e) => updateEntry(b.key, { owner: e.target.value })}
                        className="text-xs border border-border-default bg-surface-card text-text-primary rounded-md px-1.5 py-1 max-w-[150px]"
                        aria-label={`Owner for ${b.userName}'s blocker`}
                      >
                        <option value="">Unassigned</option>
                        {users.map((u) => <option key={u.id} value={u.name}>{u.name}</option>)}
                      </select>
                    </label>
                  )}
                  {canAct(b) && (b.status === 'open' ? (
                    <Button size="sm" onClick={() => resolve(b)} leftIcon={<CircleCheck size={14} />}>Resolve</Button>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => reopen(b)} leftIcon={<RotateCcw size={14} />}>Re-open</Button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
