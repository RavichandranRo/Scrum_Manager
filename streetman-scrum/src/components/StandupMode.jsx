import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Timer, Shuffle, X, TriangleAlert, Flag, Coffee, ChevronLeft, ChevronRight, Play, Pause, CircleCheck, Clock,
} from 'lucide-react';
import { Avatar } from './Avatar';
import { formatDate } from '../lib/utils';

const SECONDS_OPTIONS = [60, 90, 120, 180];
const SECONDS_KEY = 'scrum_standup_seconds';

// 75 -> "1:15"; negative (over time) -> "+0:20".
const formatClock = (seconds) => {
  const abs = Math.max(0, Math.round(Math.abs(seconds)));
  return `${seconds < 0 ? '+' : ''}${Math.floor(abs / 60)}:${String(abs % 60).padStart(2, '0')}`;
};

const blockedTasks = (record) =>
  record
    ? [...(record.todayActuals || []), ...(record.todayPlan || []), ...(record.yesterdayWork || [])]
        .filter((t) => (t.blockerReason || '').trim() || t.status === 'Blocked')
    : [];

const TaskList = ({ title, tasks, empty }) => (
  <section className="bg-surface-card border border-border-subtle rounded-xl p-4 sm:p-5 min-w-0">
    <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3">{title}</h3>
    {tasks.length === 0 ? (
      <p className="text-sm text-text-muted italic">{empty}</p>
    ) : (
      <ul className="space-y-2.5">
        {tasks.map((t, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-accent shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-base sm:text-lg text-text-primary leading-snug break-words">{t.task || '—'}</p>
              <p className="text-xs text-text-muted mt-0.5 flex flex-wrap gap-x-2">
                {t.project && <span className="font-mono font-semibold">{t.project}</span>}
                {t.time && <span>{t.time}</span>}
                {t.status && t.status !== 'Completed' && <span>{t.status}</span>}
              </p>
            </div>
          </li>
        ))}
      </ul>
    )}
  </section>
);

// Written out in full so Tailwind generates every class.
const TIMER_TONES = {
  danger: { box: 'border-status-danger/50 bg-status-danger-bg', text: 'text-status-danger', bar: 'bg-status-danger' },
  warning: { box: 'border-status-warning/50 bg-status-warning-bg', text: 'text-status-warning', bar: 'bg-status-warning' },
  normal: { box: 'border-border-subtle bg-surface-card', text: 'text-text-primary', bar: 'bg-accent' },
};

const Kbd = ({ children }) => (
  <kbd className="font-mono bg-surface-subtle border border-border-subtle rounded px-1">{children}</kbd>
);

/**
 * Full-screen daily standup facilitator: one person at a time with a
 * per-person timer, their yesterday/today items and blockers, then a summary
 * of blockers to follow up and time spent per person.
 *
 * Keys: → / Space / Enter next, ← back, P pause, Esc close.
 */
export default function StandupMode({ open, onClose, date, users = [], records = [] }) {
  const [secondsPerPerson, setSecondsPerPerson] = useState(() => {
    try { return Number(localStorage.getItem(SECONDS_KEY)) || 90; } catch { return 90; }
  });
  const [order, setOrder] = useState([]);
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [timeSpent, setTimeSpent] = useState({});
  const startedAtRef = useRef(null);

  // Everyone except admins with no status, minus people on leave.
  const participants = useMemo(() => {
    const byUser = new Map(records.map((r) => [String(r.userId), r]));
    return users
      .filter((u) => u.role !== 'ADMIN' || byUser.has(String(u.id)))
      .map((u) => ({ user: u, record: byUser.get(String(u.id)) || null }))
      .filter((p) => p.record?.status !== 'LEAVE');
  }, [users, records]);

  const onLeave = useMemo(() => records.filter((r) => r.status === 'LEAVE').map((r) => r.userName), [records]);

  // Reset each time standup mode is opened.
  useEffect(() => {
    if (!open) return;
    setOrder(participants.map((p) => String(p.user.id)));
    setIndex(0);
    setElapsed(0);
    setPaused(false);
    setTimeSpent({});
    startedAtRef.current = Date.now();
    // Only on open: re-running when statuses refresh would restart the standup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    try { localStorage.setItem(SECONDS_KEY, String(secondsPerPerson)); } catch { /* ignore */ }
  }, [secondsPerPerson]);

  const finished = open && order.length > 0 && index >= order.length;
  const current = finished ? null : participants.find((p) => String(p.user.id) === order[index]);

  useEffect(() => {
    if (!open || paused || finished) return;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [open, paused, finished]);

  const move = (step) => {
    if (current) {
      const id = current.user.id;
      setTimeSpent((prev) => ({ ...prev, [id]: (prev[id] || 0) + elapsed }));
    }
    setElapsed(0);
    setPaused(false);
    setIndex((i) => Math.min(Math.max(0, i + step), order.length));
  };

  const shuffleRemaining = () => {
    setOrder((prev) => {
      const rest = prev.slice(index);
      for (let i = rest.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rest[i], rest[j]] = [rest[j], rest[i]];
      }
      return [...prev.slice(0, index), ...rest];
    });
    setElapsed(0);
  };

  // Latest handlers for the key listener, which is registered once per open.
  const keyActions = useRef({});
  keyActions.current = { move, onClose, finished };
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.target instanceof HTMLElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      const { move: go, onClose: close, finished: done } = keyActions.current;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!done) go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key.toLowerCase() === 'p') { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  if (!open || typeof document === 'undefined') return null;

  const remaining = secondsPerPerson - elapsed;
  const progress = Math.min(100, (elapsed / secondsPerPerson) * 100);
  const overTime = remaining < 0;
  const nearlyDone = !overTime && remaining <= 15;
  const record = current?.record;
  const currentBlockers = [...new Map(blockedTasks(record).map((t) => [`${t.task}|${t.blockerReason}`, t])).values()];
  const totalSeconds = Math.round((Date.now() - (startedAtRef.current || Date.now())) / 1000);
  const followUps = [...new Map(
    participants.flatMap((p) =>
      blockedTasks(p.record)
        .filter((t) => (t.blockerReason || '').trim())
        .map((t) => ({ name: p.user.name, reason: t.blockerReason }))
    ).map((b) => [`${b.name}|${b.reason}`, b])
  ).values()];
  const noUpdate = participants.filter((p) => !p.record).map((p) => p.user.name);

  const tone = TIMER_TONES[overTime ? 'danger' : nearlyDone ? 'warning' : 'normal'];

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Standup mode" className="fixed inset-0 z-modal bg-surface-canvas text-text-primary flex flex-col">
      <header className="flex flex-wrap items-center gap-3 px-4 sm:px-6 py-3 border-b border-border-subtle bg-surface-card">
        <div className="flex items-center gap-2 font-bold">
          <Timer size={18} className="text-accent" /> Standup · {formatDate(date)}
        </div>
        <div className="flex items-center gap-1 text-xs text-text-muted" aria-label="Speaking order progress">
          {order.map((id, i) => (
            <span key={id} className={`h-1.5 rounded-full transition-all ${i < index ? 'w-3 bg-accent' : i === index ? 'w-6 bg-accent' : 'w-3 bg-border-default'}`} />
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <label className="text-xs text-text-muted flex items-center gap-1.5">
            Per person
            <select
              value={secondsPerPerson}
              onChange={(e) => setSecondsPerPerson(Number(e.target.value))}
              className="text-xs border border-border-default bg-surface-card rounded-md px-1.5 py-1"
            >
              {SECONDS_OPTIONS.map((s) => <option key={s} value={s}>{s < 120 ? `${s}s` : `${s / 60} min`}</option>)}
            </select>
          </label>
          {!finished && (
            <button onClick={shuffleRemaining} className="p-2 rounded-lg text-text-secondary hover:bg-surface-subtle" title="Shuffle the remaining speakers" aria-label="Shuffle the remaining speakers">
              <Shuffle size={16} />
            </button>
          )}
          <button onClick={onClose} className="p-2 rounded-lg text-text-secondary hover:bg-surface-subtle" title="Close (Esc)" aria-label="Close standup mode">
            <X size={18} />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto">
        {participants.length === 0 ? (
          <div className="h-full flex items-center justify-center p-8 text-center text-text-muted">
            No team members to go through for this date.
          </div>
        ) : finished ? (
          <div className="max-w-3xl mx-auto p-6 sm:p-10 space-y-6">
            <div className="text-center">
              <CircleCheck size={48} className="mx-auto text-status-success" />
              <h2 className="text-2xl sm:text-3xl font-bold mt-3">Standup complete</h2>
              <p className="text-text-muted mt-1">{order.length} people · {formatClock(totalSeconds)} total</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <section className="bg-surface-card border border-border-subtle rounded-xl p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3 flex items-center gap-1.5">
                  <TriangleAlert size={14} className="text-status-danger" /> Blockers to follow up ({followUps.length})
                </h3>
                {followUps.length === 0 ? (
                  <p className="text-sm text-text-muted">None reported. 🎉</p>
                ) : (
                  <ul className="space-y-1.5 text-sm">
                    {followUps.map((b, i) => (
                      <li key={i}><span className="font-semibold">{b.name}:</span> <span className="text-status-danger">{b.reason}</span></li>
                    ))}
                  </ul>
                )}
              </section>
              <section className="bg-surface-card border border-border-subtle rounded-xl p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted mb-3 flex items-center gap-1.5">
                  <Clock size={14} /> Time per person
                </h3>
                <ul className="space-y-1 text-sm">
                  {order.map((id) => {
                    const p = participants.find((x) => String(x.user.id) === id);
                    const spent = timeSpent[id] || 0;
                    return p ? (
                      <li key={id} className="flex justify-between gap-2">
                        <span className="truncate">{p.user.name}</span>
                        <span className={`tabular-nums font-mono ${spent > secondsPerPerson ? 'text-status-warning font-semibold' : 'text-text-muted'}`}>{formatClock(spent)}</span>
                      </li>
                    ) : null;
                  })}
                </ul>
              </section>
            </div>
            {(noUpdate.length > 0 || onLeave.length > 0) && (
              <p className="text-sm text-text-muted text-center">
                {noUpdate.length > 0 && <>No update yet: <span className="text-text-secondary">{noUpdate.join(', ')}</span>. </>}
                {onLeave.length > 0 && <>On leave: <span className="text-text-secondary">{onLeave.join(', ')}</span>.</>}
              </p>
            )}
            <div className="flex justify-center gap-3">
              <button onClick={() => move(-1)} className="px-4 py-2 rounded-lg border border-border-default text-sm font-semibold hover:bg-surface-subtle">Back</button>
              <button onClick={onClose} className="px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-on-accent text-sm font-semibold">Done</button>
            </div>
          </div>
        ) : current && (
          <div key={current.user.id} className="max-w-6xl mx-auto p-4 sm:p-8 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <Avatar name={current.user.name} size="lg" />
                <div className="min-w-0">
                  <p className="text-xs text-text-muted">{index + 1} of {order.length} · {current.user.team}</p>
                  <h2 className="text-2xl sm:text-4xl font-bold truncate">{current.user.name}</h2>
                </div>
              </div>
              <div className={`rounded-2xl border px-5 py-3 text-center min-w-[160px] transition-colors ${tone.box}`}>
                <p className={`text-4xl font-mono font-bold tabular-nums ${tone.text}`} aria-live="off">
                  {formatClock(remaining)}
                </p>
                <div className="h-1.5 bg-border-subtle rounded-full overflow-hidden mt-2">
                  <div className={`h-full transition-[width] duration-1000 ease-linear ${tone.bar}`} style={{ width: `${progress}%` }} />
                </div>
                <p className="text-2xs text-text-muted mt-1.5">{paused ? 'Paused' : overTime ? 'Over time' : 'Remaining'}</p>
              </div>
            </div>

            {record ? (
              <>
                {currentBlockers.length > 0 && (
                  <div className="bg-status-danger-bg border border-status-danger/30 rounded-xl p-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-status-danger mb-2 flex items-center gap-1.5">
                      <Flag size={14} /> Blockers
                    </h3>
                    <ul className="space-y-1">
                      {currentBlockers.map((t, i) => (
                        <li key={i} className="text-sm sm:text-base text-status-danger">
                          <span className="font-semibold">{t.blockerReason || 'Blocked'}</span>
                          {t.task ? <span className="opacity-80"> — {t.task}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="grid md:grid-cols-2 gap-4">
                  <TaskList title="Yesterday" tasks={record.yesterdayWork || []} empty="Nothing listed for yesterday." />
                  <TaskList title="Today's plan" tasks={record.todayPlan || []} empty="No plan listed for today." />
                </div>
              </>
            ) : (
              <div className="bg-status-warning-bg border border-status-warning/30 text-status-warning rounded-xl p-6 flex items-center gap-3">
                <Coffee size={22} />
                <span className="font-semibold">No status submitted yet. Ask for a verbal update, or skip.</span>
              </div>
            )}
          </div>
        )}
      </main>

      {!finished && participants.length > 0 && (
        <footer className="border-t border-border-subtle bg-surface-card px-4 sm:px-6 py-3 flex items-center gap-3">
          <button
            onClick={() => move(-1)}
            disabled={index === 0}
            className="px-3 py-2 rounded-lg border border-border-default text-sm font-semibold hover:bg-surface-subtle disabled:opacity-40 flex items-center gap-1"
          >
            <ChevronLeft size={16} /> Back
          </button>
          <button
            onClick={() => setPaused((p) => !p)}
            className="px-3 py-2 rounded-lg border border-border-default text-sm font-semibold hover:bg-surface-subtle flex items-center gap-1.5"
          >
            {paused ? <Play size={16} /> : <Pause size={16} />} {paused ? 'Resume' : 'Pause'}
          </button>
          <p className="hidden md:block text-xs text-text-muted mx-auto">
            <Kbd>→</Kbd> / <Kbd>Space</Kbd> next · <Kbd>←</Kbd> back · <Kbd>P</Kbd> pause · <Kbd>Esc</Kbd> close
          </p>
          <button
            onClick={() => move(1)}
            className="ml-auto md:ml-0 px-5 py-2 rounded-lg bg-accent hover:bg-accent-hover text-on-accent text-sm font-semibold flex items-center gap-1.5"
          >
            {index === order.length - 1 ? 'Finish' : 'Next'} <ChevronRight size={16} />
          </button>
        </footer>
      )}
    </div>,
    document.body
  );
}
