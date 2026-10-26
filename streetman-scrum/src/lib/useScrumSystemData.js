import { useState, useEffect, useMemo, useRef } from 'react';
import { USERS_DATA, MEMBER_TEAMS } from './constants';
import { fetchSystemData, saveSystemData } from './api';
import {
  normalizeSystemData,
  getSystemDataBackup,
  saveSystemDataBackup,
  mergeSystemData
} from './storage';

export function useScrumSystemData(options = {}) {
  const { user } = options;

  const defaultSystemData = useMemo(() => ({
    appConfig: { currentScrumMasterId: '1349' },
    auditLogs: [],
    users: USERS_DATA,
    customProjects: [],
    teams: MEMBER_TEAMS,
    teamsReminderConfig: { recipients: '' },
    reminderTriggers: {}
}), [USERS_DATA]);
  const systemDataRef = useRef(defaultSystemData);
  const mergeCurrentSystemData = (incoming) => mergeSystemData(incoming, systemDataRef.current, defaultSystemData);

  // SERVER SYNC HELPER - Gracefully falls back if backend endpoint doesn't exist
  const syncSystemData = async (payload) => {
    const mergedPayload = mergeCurrentSystemData(payload);
    systemDataRef.current = mergedPayload;
    saveSystemDataBackup(mergedPayload);
    try {
      await saveSystemData(mergedPayload);
    } catch (e) {
      // Backend route /api/system-data not configured yet
    }
  };

  // WRAPPED STATE SETTERS (Automatically pushes to backend DB)
  const [appConfigState, setAppConfigState] = useState(defaultSystemData.appConfig);

  const setAppConfig = (value) => {
    setAppConfigState(prev => {
      const newConfig = typeof value === 'function' ? value(prev) : value;
      setTimeout(() => syncSystemData({ appConfig: newConfig }), 0);
      return newConfig;
    });
  };

  const [auditLogsState, setAuditLogsState] = useState(defaultSystemData.auditLogs);

  const setAuditLogs = (value) => {
    setAuditLogsState(prev => {
      const newLogs = typeof value === 'function' ? value(prev) : value;
      setTimeout(() => syncSystemData({ auditLogs: newLogs }), 0);
      return newLogs;
    });
  };

  const [usersState, setUsersState] = useState(defaultSystemData.users);

  const setUsers = (value) => {
    setUsersState(prev => {
      const newUsers = typeof value === 'function' ? value(prev) : value;
      setTimeout(() => syncSystemData({ users: newUsers }), 0);
      return newUsers;
    });
  };

  const [customProjects, setCustomProjectsState] = useState(defaultSystemData.customProjects);
  const setCustomProjects = (value) => {
    setCustomProjectsState(prev => {
      const newProjects = typeof value === 'function' ? value(prev) : value;
      setTimeout(() => syncSystemData({ customProjects: newProjects }), 0);
      return newProjects;
    });
  };

  const [teamsState, setTeamsStateInternal] = useState(defaultSystemData.teams);
  const setTeams = (value) => {
    setTeamsStateInternal(prev => {
      const newTeams = typeof value === 'function' ? value(prev) : value;
      setTimeout(() => syncSystemData({ teams: newTeams }), 0);
      return newTeams;
    });
  };

  const [teamsReminderConfig, setTeamsReminderConfigState] = useState(defaultSystemData.teamsReminderConfig);
  const setTeamsReminderConfig = (value) => {
    setTeamsReminderConfigState(prev => {
      const newConfig = typeof value === 'function' ? value(prev) : value;
      setTimeout(() => syncSystemData({ teamsReminderConfig: newConfig }), 0);
      return newConfig;
    });
  };

  const [reminderTriggers, setReminderTriggersState] = useState(defaultSystemData.reminderTriggers);
  const markReminderTriggered = (key) => {
    setReminderTriggersState((prev) => {
      if (prev[key]) return prev;
      const next = { ...prev, [key]: '1' };
      syncSystemData({ reminderTriggers: next });
      return next;
    });
  };

  useEffect(() => {
    if (!user) return;

      const loadSystemData = async () => {
        try { // Attempt to fetch from the server
          const res = await fetchSystemData();
          let normalized = null;
          if (res.ok) {
            const rawData = await res.json();
            normalized = normalizeSystemData(rawData);
          }
  
          if (!normalized || Object.keys(normalized).length === 0) { // If server data is empty, try local backup
            const localBackup = getSystemDataBackup();
            if (localBackup) normalized = localBackup;
          } else {
            // Prevent server restart from wiping out SM assignment
            const localBackup = getSystemDataBackup();
            if (localBackup) {
              const serverSmId = normalized.appConfig?.currentScrumMasterId;
              const defaultSmId = defaultSystemData.appConfig.currentScrumMasterId;
              const localSmId = localBackup?.appConfig?.currentScrumMasterId;
  
              if ((!serverSmId || serverSmId === defaultSmId) && localSmId && localSmId !== defaultSmId) {
                if (!normalized.appConfig) normalized.appConfig = {};
                normalized.appConfig.currentScrumMasterId = localSmId;
              }
              // Also recover custom projects if server lost them
              if ((!normalized.customProjects || normalized.customProjects.length === 0) && localBackup.customProjects?.length > 0) {
                normalized.customProjects = localBackup.customProjects;
              }
            }
          }
  
          const merged = {
            ...defaultSystemData,
            ...(normalized || {}),
            appConfig: {
              ...defaultSystemData.appConfig,
              ...(normalized?.appConfig || {})
            }
          };
  
          systemDataRef.current = mergeCurrentSystemData(merged);
  
          if (merged.appConfig?.currentScrumMasterId) {
            setAppConfigState(prev => prev.currentScrumMasterId === merged.appConfig.currentScrumMasterId ? prev : { ...prev, ...merged.appConfig });
          }
  
          if (Array.isArray(merged.auditLogs)) setAuditLogsState(merged.auditLogs);
          if (Array.isArray(merged.users) && merged.users.length > 0) setUsersState(merged.users);
          if (Array.isArray(merged.customProjects)) setCustomProjectsState(merged.customProjects);
          if (Array.isArray(merged.teams) && merged.teams.length > 0) setTeamsStateInternal(merged.teams);
          if (merged.teamsReminderConfig) setTeamsReminderConfigState(merged.teamsReminderConfig);
          if (merged.reminderTriggers && typeof merged.reminderTriggers === 'object') setReminderTriggersState(merged.reminderTriggers);
        } catch (err) {
          console.warn("Could not fetch /api/system-data", err); // Log warning if server fetch fails
          const localBackup = getSystemDataBackup();
          if (localBackup) {
            const normalized = localBackup;
            const merged = {
              ...defaultSystemData,
              ...normalized,
              appConfig: {
                ...defaultSystemData.appConfig,
                ...(normalized?.appConfig || {})
              }
            };
            systemDataRef.current = mergeCurrentSystemData(merged);
            if (merged.appConfig?.currentScrumMasterId) {
              setAppConfigState(prev => prev.currentScrumMasterId === merged.appConfig.currentScrumMasterId ? prev : { ...prev, ...merged.appConfig });
            }
            if (Array.isArray(merged.auditLogs)) setAuditLogsState(merged.auditLogs);
            if (Array.isArray(merged.users) && merged.users.length > 0) setUsersState(merged.users);
            if (Array.isArray(merged.customProjects)) setCustomProjectsState(merged.customProjects);
            if (Array.isArray(merged.teams) && merged.teams.length > 0) setTeamsStateInternal(merged.teams);
            if (merged.teamsReminderConfig) setTeamsReminderConfigState(merged.teamsReminderConfig);
            if (merged.reminderTriggers) setReminderTriggersState(merged.reminderTriggers);
          }
        }
      }; // End of loadSystemData

    loadSystemData();
    const interval = setInterval(() => {
      fetchSystemData();
    }, 10000);
    return () => clearInterval(interval);
  }, [user, defaultSystemData]);

  return {
    appConfigState,
    setAppConfig,
    auditLogsState,
    setAuditLogs,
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
    systemDataRef,
    syncSystemData
  };
}

export default useScrumSystemData;
