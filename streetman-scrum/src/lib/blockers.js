import { extractJiraId } from './utils';

// Task lists in a daily status that can carry a blocker, most recent first.
const BLOCKER_SECTIONS = ['todayActuals', 'todayPlan', 'yesterdayWork'];

const normalize = (value = '') => String(value).trim().replace(/\s+/g, ' ').toLowerCase();

// The same person reporting the same task with the same reason on several
// days is one blocker, so the key ignores the date.
export const blockerKey = (userId, task, reason) => `${userId}|${normalize(task)}|${normalize(reason)}`;

export const isBlockedTask = (task) =>
  !!(task && ((task.blockerReason || '').trim() || task.status === 'Blocked' || task.isBlocked));

// Whole days from `from` to `to` (both YYYY-MM-DD), never negative.
export const daysBetween = (from, to) => {
  const diff = new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`);
  return Math.max(0, Math.round(diff / 86400000));
};

/**
 * Groups every blocked task in the given statuses into one entry per blocker.
 * Newest first by the last day it was reported.
 */
export function collectBlockers(statuses = []) {
  const byKey = new Map();
  for (const status of statuses) {
    if (!status || status.status === 'LEAVE') continue;
    for (const section of BLOCKER_SECTIONS) {
      for (const task of status[section] || []) {
        if (!isBlockedTask(task)) continue;
        const reason = (task.blockerReason || '').trim() || 'Marked as blocked (no reason given)';
        const key = blockerKey(status.userId, task.task, reason);
        const existing = byKey.get(key);
        if (existing) {
          if (!existing.dates.includes(status.date)) existing.dates.push(status.date);
          if (status.date < existing.firstSeen) existing.firstSeen = status.date;
          if (status.date > existing.lastSeen) existing.lastSeen = status.date;
        } else {
          byKey.set(key, {
            key,
            userId: status.userId,
            userName: status.userName,
            team: status.team,
            task: task.task || '',
            reason,
            project: task.project || '',
            jiraId: task.jiraId || extractJiraId(task.task || '') || '',
            firstSeen: status.date,
            lastSeen: status.date,
            dates: [status.date],
          });
        }
      }
    }
  }
  return [...byKey.values()]
    .map((b) => ({ ...b, reports: b.dates.length }))
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen) || a.firstSeen.localeCompare(b.firstSeen));
}
