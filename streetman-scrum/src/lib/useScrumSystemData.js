import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { USERS_DATA, MEMBER_TEAMS } from './constants';
import { fetchSystemData, saveSystemData, appendAuditLogs, checkServerFeatures } from './api';
import {
  normalizeSystemData,
  getSystemDataBackup,
  saveSystemDataBackup,
  mergeSystemData
} from './storage';

const POLL_MS = 10000;
// After a local write, skip applying polled data for this long so a poll that
// was already in flight cannot briefly revert what the user just changed.
const WRITE_SETTLE_MS = 3000;

export function useScrumSystemData(options = {}) {
  const { user } = options;

  const defaultSystemData = useMemo(() => ({
    appConfig: { currentScrumMasterId: '1349' },
    auditLogs: [],
    users: USERS_DATA,
    customProjects: [],
    teams: MEMBER_TEAMS,
    teamsReminderConfig: { recipients: '' },
    reminderTriggers: {},
    // Resolution state for blockers, keyed by blockerKey(): { status, owner, resolvedBy, resolvedAt }.
    blockerTracker: {}
  }), []);
  const systemDataRef = useRef(defaultSystemData);
  const lastWriteAtRef = useRef(0);
  // null = not checked yet, true = server merges partial writes, false = legacy server.
  const serverMergesRef = useRef(null);

  const serverMerges = useCallback(async () => {
    if (serverMergesRef.current === null) {
      // Unreachable (null) is not cached, so the next write asks again.
      serverMergesRef.current = await checkServerFeatures();
    }
    return serverMergesRef.current === true;
  }, []);

  // SERVER SYNC HELPER: keeps a local backup, then sends only the changed keys
  // to a merging server, or the full state to a legacy server that replaces it.
  const syncSystemData = useCallback(async (payload) => {
    const mergedPayload = mergeSystemData(payload, systemDataRef.current, defaultSystemData);
    systemDataRef.current = mergedPayload;
    lastWriteAtRef.current = Date.now();
    saveSystemDataBackup(mergedPayload);
    try {
      await saveSystemData((await serverMerges()) ? payload : mergedPayload);
    } catch {
      // Offline: the local backup above is restored on next load.
    }
  }, [defaultSystemData, serverMerges]);

  const makeSyncedSetter = (setState, key) => (value) => {
    setState(prev => {
      const next = typeof value === 'function' ? value(prev) : value;
      setTimeout(() => syncSystemData({ [key]: next }), 0);
      return next;
    });
  };

  const [appConfigState, setAppConfigState] = useState(defaultSystemData.appConfig);
  const setAppConfig = makeSyncedSetter(setAppConfigState, 'appConfig');

  const [auditLogsState, setAuditLogsState] = useState(defaultSystemData.auditLogs);
  const setAuditLogs = makeSyncedSetter(setAuditLogsState, 'auditLogs');

  // Adds one audit entry. On a merging server it is appended server-side, so two
  // people logging actions at the same time no longer overwrite each other's entries.
  const appendAuditLog = useCallback(async (entry) => {
    setAuditLogsState(prev => [entry, ...prev]);
    const nextLogs = [entry, ...(systemDataRef.current.auditLogs || [])];
    if (!(await serverMerges())) {
      syncSystemData({ auditLogs: nextLogs });
      return;
    }
    systemDataRef.current = { ...systemDataRef.current, auditLogs: nextLogs };
    lastWriteAtRef.current = Date.now();
    saveSystemDataBackup(systemDataRef.current);
    try {
      await appendAuditLogs([entry]);
    } catch {
      // Offline: kept in the local backup.
    }
  }, [serverMerges, syncSystemData]);

  const [usersState, setUsersState] = useState(defaultSystemData.users);
  const setUsers = makeSyncedSetter(setUsersState, 'users');

  const [customProjects, setCustomProjectsState] = useState(defaultSystemData.customProjects);
  const setCustomProjects = makeSyncedSetter(setCustomProjectsState, 'customProjects');

  const [teamsState, setTeamsStateInternal] = useState(defaultSystemData.teams);
  const setTeams = makeSyncedSetter(setTeamsStateInternal, 'teams');

  const [teamsReminderConfig, setTeamsReminderConfigState] = useState(defaultSystemData.teamsReminderConfig);
  const setTeamsReminderConfig = makeSyncedSetter(setTeamsReminderConfigState, 'teamsReminderConfig');

  const [reminderTriggers, setReminderTriggersState] = useState(defaultSystemData.reminderTriggers);
  const markReminderTriggered = (key) => {
    setReminderTriggersState((prev) => {
      if (prev[key]) return prev;
      const next = { ...prev, [key]: '1' };
      setTimeout(() => syncSystemData({ reminderTriggers: next }), 0);
      return next;
    });
  };

  const [blockerTracker, setBlockerTrackerState] = useState(defaultSystemData.blockerTracker);
  const setBlockerTracker = makeSyncedSetter(setBlockerTrackerState, 'blockerTracker');

  const applySystemData = useCallback((normalized) => {
    const merged = {
      ...defaultSystemData,
      ...(normalized || {}),
      appConfig: {
        ...defaultSystemData.appConfig,
        ...(normalized?.appConfig || {})
      }
    };
    systemDataRef.current = mergeSystemData(merged, systemDataRef.current, defaultSystemData);

    setAppConfigState(prev => JSON.stringify(prev) === JSON.stringify(merged.appConfig) ? prev : merged.appConfig);
    if (Array.isArray(merged.auditLogs)) setAuditLogsState(merged.auditLogs);
    if (Array.isArray(merged.users) && merged.users.length > 0) setUsersState(merged.users);
    if (Array.isArray(merged.customProjects)) setCustomProjectsState(merged.customProjects);
    if (Array.isArray(merged.teams) && merged.teams.length > 0) setTeamsStateInternal(merged.teams);
    if (merged.teamsReminderConfig) setTeamsReminderConfigState(merged.teamsReminderConfig);
    if (merged.reminderTriggers && typeof merged.reminderTriggers === 'object') setReminderTriggersState(merged.reminderTriggers);
    if (merged.blockerTracker && typeof merged.blockerTracker === 'object') setBlockerTrackerState(merged.blockerTracker);
  }, [defaultSystemData]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    // Fetches server state. On first load an empty or reset server is patched
    // from the local backup; later polls just apply what the server has.
    const loadSystemData = async ({ initial }) => {
      const startedAt = Date.now();
      try {
        const res = await fetchSystemData();
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        let normalized = normalizeSystemData(await res.json());

        if (initial) {
          const localBackup = getSystemDataBackup();
          if (!normalized || Object.keys(normalized).length === 0) {
            normalized = localBackup;
          } else if (localBackup) {
            // Prevent a server restart from wiping out the SM assignment.
            const serverSmId = normalized.appConfig?.currentScrumMasterId;
            const defaultSmId = defaultSystemData.appConfig.currentScrumMasterId;
            const localSmId = localBackup?.appConfig?.currentScrumMasterId;
            if ((!serverSmId || serverSmId === defaultSmId) && localSmId && localSmId !== defaultSmId) {
              normalized.appConfig = { ...(normalized.appConfig || {}), currentScrumMasterId: localSmId };
            }
            // Also recover custom projects if the server lost them.
            if ((!normalized.customProjects || normalized.customProjects.length === 0) && localBackup.customProjects?.length > 0) {
              normalized.customProjects = localBackup.customProjects;
            }
          }
        }

        // Skip if the user changed something locally while this request was in flight.
        if (cancelled || lastWriteAtRef.current > startedAt - WRITE_SETTLE_MS && !initial) return;
        if (normalized) {
          applySystemData(normalized);
          saveSystemDataBackup(systemDataRef.current);
        }
      } catch (err) {
        if (!initial || cancelled) return;
        console.warn("Could not fetch /api/system-data", err);
        const localBackup = getSystemDataBackup();
        if (localBackup) applySystemData(localBackup);
      }
    };

    loadSystemData({ initial: true });
    const interval = setInterval(() => loadSystemData({ initial: false }), POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [user, defaultSystemData, applySystemData]);

  return {
    appConfigState,
    setAppConfig,
    auditLogsState,
    setAuditLogs,
    appendAuditLog,
    usersState,
    setUsers,
    customProjects,
    setCustomProjects,
    teamsState,
    setTeams,
    teamsReminderConfig,
    setTeamsReminderConfig,
    reminderTriggers,
    markReminderTriggered,
    blockerTracker,
    setBlockerTracker,
    systemDataRef,
    syncSystemData
  };
}

export default useScrumSystemData;
