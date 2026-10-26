import React, { useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect } from 'react';
// SQLite migration note:
// Firebase imports intentionally commented per request (do not remove).
import {
  LayoutDashboard, PlusCircle, Users, FileSpreadsheet, Copy, Mail, MessageSquare,
  LogOut, X, ChevronDown, ChevronRight, ChevronLeft, CheckCircle2, AlertTriangle, Lock, ShieldCheck, UserCog,
  Clock, CalendarCheck, WifiOff, CloudLightning, Database, RefreshCw, Send, Activity,
  Calendar, Tag, Trash2, Edit3, User, ExternalLink, Download, Bell, Coffee, History, Search, Filter,
  ImageIcon, Layers, GitCommit, KanbanSquare, Menu, ArrowRight
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';

import {
  fetchDailyStatus,
  fetchSystemData,
  saveSystemData,
  saveDailyStatus,
  postToTeamsWebhook,
} from './lib/api';
import {
  normalizeSystemData,
  getSystemDataBackup,
  saveSystemDataBackup,
  mergeSystemData,
} from './lib/storage';
import {
  generateExcelReport,
  exportAuditLogsAsExcel,
} from './lib/excel';
import { TaskTextWithJira } from './components/TaskTextWithJira';
import { AutoResizeTextarea } from './components/AutoResizeTextarea';
import { TimeInput } from './components/TimeInput';
import { ToastCard } from './components/ToastCard';
import { ToastStack } from './components/ToastStack';
import { AppModal } from './components/AppModal';
import { CommandPalette } from './components/CommandPalette';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { QuickActionsBar } from './components/QuickActionsBar';
import { SidebarNav, SIDEBAR_NAV_ITEMS } from './components/SidebarNav';
import { ErrorScreen } from './components/ErrorScreen';
import { Avatar } from './components/Avatar';
import { AnimatedCounter } from './components/AnimatedCounter';
import { CircularProgress } from './components/CircularProgress';
import { Sparkline } from './components/Sparkline';
import { GlassStatCard } from './components/GlassStatCard';
import AuditLogsView from './views/AuditLogsView';
import TimelineView from './views/TimelineView';
import AnalyticsView from './views/AnalyticsView';
import AdminView from './views/AdminView';
import KanbanView from './views/KanbanView';
import ReportsView from './views/ReportsView';
import InputView from './views/InputView';
import DashboardView from './views/DashboardView';
import { THEME_PRESETS, getTheme } from './theme/themes';
import {
  PROJECTS,
  MEMBER_TEAMS,
  PROJECT_CATEGORIES,
  PROJECT_OPTIONS,
  PROJECT_COLOR_MAP,
  getProjectColor,
  activeProfileKey,
  SYSTEM_DATA_STORAGE_KEY,
  JIRA_PATTERN,
  DEFAULT_USERS,
  NEW_HIRE_USERS,
  PROFILES,
  activeProfile,
  PROFILE_BACKEND_URL,
  USERS_DATA,
  JIRA_BASE_URL,
  inputBase,
  materialDesignStyles,
  TOAST_STYLES,
  AVATAR_PALETTE,
  AVATAR_SIZES,
  STAT_CARD_THEMES,
} from './lib/constants';
import {
  generateId,
  formatDate,
  getTodayString,
  getPreviousDateString,
  checkTimeWindows,
  parseDurationToMinutes,
  toExcelColumn,
  durationToHours,
  formatMinutesToDuration,
  parseTaskListFromText,
  extractJiraId,
  getISTString,
  getWeekStartDate,
  buildOutlookEmailHtml,
  getDraftKey,
  getAvatarColor,
  getInitials,
  fireConfetti,
} from './lib/utils';

let configError = null;

const appId = "streetman-scrum-automation";
// OLD SERVER CONFIGURATION (kept for reference, but not used)
// --- NEW SERVER CONFIGURATION ---
// const BACKEND_URL = 'http://192.168.26.210:3001';

// --- MAIN APP COMPONENT ---
export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('login');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [themeKey, setThemeKey] = useState(() => {
    try { return localStorage.getItem('scrum_theme') || 'midnight'; } catch { return 'midnight'; }
  });
  const theme = getTheme(themeKey);
  useEffect(() => {
    try { localStorage.setItem('scrum_theme', themeKey); } catch { /* ignore */ }
  }, [themeKey]);
  const [sidebarPinned, setSidebarPinned] = useState(() => {
    try { return localStorage.getItem('scrum_sidebar_pinned') === 'true'; } catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem('scrum_sidebar_pinned', String(sidebarPinned)); } catch { /* ignore */ }
  }, [sidebarPinned]);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = document.activeElement?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setShortcutsOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const [loginSearch, setLoginSearch] = useState('');
  const [loginTeamFilter, setLoginTeamFilter] = useState('ALL');
  const [modalState, setModalState] = useState({ open: false, mode: 'confirm', title: '', message: '', inputValue: '', placeholder: '', inputType: 'text' });
  const modalResolver = useRef(null);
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

  const [statusData, setStatusData] = useState([]);

  const [authError, setAuthError] = useState(null);
  const [dbError, setDbError] = useState(null);
  const [toasts, setToasts] = useState([]);

  const showNotification = (type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev, { id, type, message }]);
    const timer = setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
    return timer;
  };

  const dismissToast = (id) => setToasts(prev => prev.filter(t => t.id !== id));

  const closeModal = () => {
    setModalState((prev) => ({ ...prev, open: false }));
    if (modalResolver.current) {
      modalResolver.current(false);
      modalResolver.current = null;
    }
  };

  const showConfirm = (message, title = 'Confirm Action') => new Promise((resolve) => {
    modalResolver.current = resolve;
    setModalState({ open: true, mode: 'confirm', title, message, inputValue: '', placeholder: '', inputType: 'text' });
  });

  const showPrompt = (message, title = 'Enter value', placeholder = '', inputType = 'text') => new Promise((resolve) => {
    modalResolver.current = resolve;
    setModalState({ open: true, mode: 'prompt', title, message, inputValue: '', placeholder, inputType });
  });

  const handleModalSubmit = () => {
    const value = modalState.mode === 'prompt' ? modalState.inputValue : true;
    setModalState((prev) => ({ ...prev, open: false }));
    if (modalResolver.current) {
      modalResolver.current(value);
      modalResolver.current = null;
    }
  };

  const handleModalChange = (value) => {
    setModalState((prev) => ({ ...prev, inputValue: value }));
  };

  const isAdmin = currentUserProfile?.role === 'ADMIN';
  const isScrumMaster = currentUserProfile?.id === appConfigState.currentScrumMasterId || isAdmin;

  const recordAudit = ({ userName, action, targetDate, details }) => {
    const entry = {
      id: generateId(),
      timestamp: new Date().toISOString(),
      userName,
      action,
      targetDate: targetDate || getTodayString(),
      details: details || ''
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  // --- AUTH LOADING ---
  useEffect(() => {
    if (configError) return;
    setUser({ id: 'sqlite-local-user' });
  }, []);

  // --- DATA LOADING FROM SERVER ---
  useEffect(() => {
    if (!user) return;

    const fetchStatuses = async () => {
      try {
        const data = await fetchDailyStatus();
        setStatusData(data);
        setDbError(null);
      } catch (err) {
        console.error("Fetch error:", err); // Log the actual error for debugging
        setDbError("Could not connect to database server at " + PROFILE_BACKEND_URL);
      }
    };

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

    fetchStatuses();
    loadSystemData();
    const interval = setInterval(() => {
      fetchStatuses();
      fetchSystemData();
    }, 10000);
    return () => clearInterval(interval);
  }, [user, defaultSystemData]);

  // Session persistence auto-restore
  useEffect(() => {
    try {
      const savedUserId = localStorage.getItem('scrum_active_user_id');
      if (savedUserId && !currentUserProfile && usersState?.length) {
        const found = usersState.find(u => String(u.id) === String(savedUserId));
        if (found) {
          setCurrentUserProfile(found);
          setActiveTab('input');
        }
      }
    } catch (e) {}
  }, [usersState]);

  // --- HANDLERS ---
  const handleLogin = async (profile) => {
    const pin = await showPrompt(`Enter PIN for ${profile.name}:`, 'Login PIN', 'PIN', 'password');
    if (!pin || pin !== profile.pin) {
      showNotification('error', "Incorrect credentials. Access Denied.");
      return;
    }
    setCurrentUserProfile(profile);
    try {
      localStorage.setItem('scrum_active_user_id', profile.id);
    } catch (e) {}
    setActiveTab('input');
    recordAudit({
      userName: profile.name,
      action: 'Logged In',
      targetDate: getTodayString(),
      details: `User ${profile.name} logged in`,
    });
  };

  const handleLogout = () => {
    if (currentUserProfile) {
      recordAudit({
        userName: currentUserProfile.name,
        action: 'Logged Out',
        targetDate: getTodayString(),
        details: `User ${currentUserProfile.name} logged out`,
      });
    }
    try {
      localStorage.removeItem('scrum_active_user_id');
    } catch (e) {}
    setCurrentUserProfile(null);
    setActiveTab('login');
  };

  const handleChangePin = async (profile) => {
    const currentPin = await showPrompt(`Enter current PIN for ${profile.name}:`, 'Current PIN', 'Current PIN', 'password');
    if (!currentPin || currentPin !== profile.pin) {
      showNotification('error', 'Incorrect current PIN.');
      return;
    }
    const newPin = await showPrompt(`Enter new PIN for ${profile.name}:`, 'New PIN', 'New PIN', 'password');
    if (!newPin || newPin.trim().length < 3) {
      showNotification('error', 'New PIN must be at least 3 characters.');
      return;
    }
    const updatedUsers = usersState.map((u) => u.id === profile.id ? { ...u, pin: newPin.trim() } : u);
    setUsers(updatedUsers);
    if (currentUserProfile?.id === profile.id) {
      setCurrentUserProfile({ ...profile, pin: newPin.trim() });
    }
    recordAudit({
      userName: currentUserProfile?.name || profile.name,
      action: 'Changed PIN',
      targetDate: getTodayString(),
      details: currentUserProfile?.id === profile.id ? `Self changed PIN.` : `Changed PIN for ${profile.name}`
    });
    showNotification('success', 'PIN updated successfully.');
    fireConfetti();
  };

  // --- KEYBOARD SHORTCUTS: Ctrl/Cmd+K opens the command palette; a few other
  // power-user shortcuts are handled directly here (nav/logout) or dispatched
  // as window events for the relevant view to pick up (save/export/mail),
  // since those actions live inside InputView/ReportsView/DashboardView.
  // Ctrl+R is deliberately NOT hijacked — browser refresh is too strong a
  // user expectation to override.
  useEffect(() => {
    const handler = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();

      if (key === 'k') {
        e.preventDefault();
        if (currentUserProfile) setPaletteOpen(open => !open);
        return;
      }
      if (!currentUserProfile) return;

      if (key === 's') { e.preventDefault(); window.dispatchEvent(new CustomEvent('scrumman:save')); }
      else if (key === 'e') { e.preventDefault(); window.dispatchEvent(new CustomEvent('scrumman:export')); }
      else if (key === 'm') { e.preventDefault(); window.dispatchEvent(new CustomEvent('scrumman:mail')); }
      else if (key === 'd') { e.preventDefault(); setActiveTab('dashboard'); }
      else if (key === 'l') { e.preventDefault(); handleLogout(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentUserProfile]);

  const paletteGroups = useMemo(() => {
    if (!currentUserProfile) return [];
    const navItems = [
      { id: 'nav-input', label: 'Daily Input', icon: <PlusCircle size={15} />, onSelect: () => setActiveTab('input') },
      { id: 'nav-dashboard', label: 'Scrum Board', icon: <Users size={15} />, onSelect: () => setActiveTab('dashboard') },
      { id: 'nav-kanban', label: 'Kanban', icon: <KanbanSquare size={15} />, onSelect: () => setActiveTab('kanban') },
      { id: 'nav-analytics', label: 'My Analytics', icon: <Activity size={15} />, onSelect: () => setActiveTab('analytics') },
      { id: 'nav-timeline', label: 'Timeline', icon: <GitCommit size={15} />, onSelect: () => setActiveTab('timeline') },
      { id: 'nav-reports', label: 'Reports', icon: <FileSpreadsheet size={15} />, onSelect: () => setActiveTab('reports') },
    ];
    if (isScrumMaster || isAdmin) {
      navItems.push({ id: 'nav-logs', label: 'Audit Logs', icon: <History size={15} />, onSelect: () => setActiveTab('logs') });
    }
    if (isAdmin) {
      navItems.push({ id: 'nav-admin', label: 'Admin', icon: <UserCog size={15} />, onSelect: () => setActiveTab('admin') });
    }

    const actionItems = [
      { id: 'action-pin', label: 'Change PIN', icon: <Lock size={15} />, onSelect: () => handleChangePin(currentUserProfile) },
      { id: 'action-logout', label: 'Sign Out', icon: <LogOut size={15} />, onSelect: handleLogout },
    ];

    const groups = [
      { label: 'Navigate', items: navItems },
      { label: 'Actions', items: actionItems },
    ];

    if (isAdmin || isScrumMaster) {
      const switchItems = usersState
        .filter(u => u.id !== currentUserProfile.id)
        .map(u => ({
          id: `switch-${u.id}`,
          label: `Switch to ${u.name}`,
          keywords: u.team,
          icon: <User size={15} />,
          onSelect: () => handleLogin(u)
        }));
      if (switchItems.length > 0) groups.push({ label: 'Switch Account', items: switchItems });
    }

    return groups;
  }, [currentUserProfile, isAdmin, isScrumMaster, usersState]);

  const _quickActions = useMemo(() => {
    if (!currentUserProfile) return [];
    const actions = [
      { id: 'qa-input', label: 'Add Status', icon: <PlusCircle size={16} />, onSelect: () => setActiveTab('input') },
    ];
    if (isScrumMaster || isAdmin) {
      actions.push({
        id: 'qa-mail', label: 'Mail Report', icon: <Mail size={16} />,
        onSelect: () => { setActiveTab('dashboard'); setTimeout(() => window.dispatchEvent(new CustomEvent('scrumman:mail')), 60); }
      });
    }
    actions.push({
      id: 'qa-export', label: 'Export Report', icon: <FileSpreadsheet size={16} />,
      onSelect: () => { setActiveTab('reports'); setTimeout(() => window.dispatchEvent(new CustomEvent('scrumman:export')), 60); }
    });
    actions.push({ id: 'qa-dashboard', label: 'Dashboard', icon: <Users size={16} />, onSelect: () => setActiveTab('dashboard') });
    actions.push({
      id: 'qa-settings', label: 'Settings', icon: <UserCog size={16} />,
      onSelect: () => isAdmin ? setActiveTab('admin') : handleChangePin(currentUserProfile)
    });
    return actions;
  }, [currentUserProfile, isAdmin, isScrumMaster]);

  // --- RENDER ---
  if (configError) return <ErrorScreen title="Config Error" message={configError} />;
  if (authError) return <ErrorScreen title="Auth Failed" message={authError} />;

  if (!user) {
    return (
      <div className="w-screen h-screen flex items-center justify-center bg-slate-50 flex-col gap-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
        <p className="text-slate-500 font-medium">Connecting to StreetMan Secure Server...</p>
      </div>
    );
  }

  // --- LOGIN SCREEN ---
  if (!currentUserProfile || activeTab === 'login') {
    return (
      <>
        <div
          className="w-screen h-screen bg-slate-950 flex items-center justify-center p-4 overflow-hidden"
          style={{
            backgroundImage: `radial-gradient(${theme.accent}1f 1px, transparent 1px)`,
            backgroundSize: '24px 24px',
            '--accent': theme.accent,
            '--accent-light': theme.accentLight,
          }}
        >
          <div className="bg-slate-900 border border-slate-800 max-w-md w-full rounded-lg shadow-2xl p-8">
            <div className="text-center mb-6">
              <div className="w-16 h-16 rounded-lg flex items-center justify-center mx-auto mb-3" style={{ backgroundColor: `${theme.accent}1a`, border: `1px solid ${theme.accent}4d` }}>
                <LayoutDashboard style={{ color: theme.accentLight }} size={32} />
              </div>
              <h1 className="text-2xl font-bold text-slate-100">ScrumMan</h1>
              <p className="text-slate-500 font-mono text-xs uppercase tracking-widest mt-1">Select profile to continue</p>
            </div>

            {/* Profile search & team filters */}
            <div className="mb-3 space-y-2">
              <div className="relative">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search member name or ID..."
                  value={loginSearch}
                  onChange={(e) => setLoginSearch(e.target.value)}
                  className="w-full bg-slate-800/80 border border-slate-700/80 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[color:var(--accent)]"
                />
                {loginSearch && (
                  <button
                    onClick={() => setLoginSearch('')}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-white text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>
              <div className="flex gap-1 overflow-x-auto pb-1 [scrollbar-width:none]">
                {['ALL', ...Array.from(new Set(usersState.map(u => u.team)))].map(t => (
                  <button
                    key={t}
                    onClick={() => setLoginTeamFilter(t)}
                    className={`text-[10px] px-2.5 py-0.5 rounded-full whitespace-nowrap transition-colors font-medium ${
                      loginTeamFilter === t
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {t === 'ALL' ? 'All' : t.replace('StreetMan ', '')}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {usersState
                .filter(u => {
                  if (loginTeamFilter !== 'ALL' && u.team !== loginTeamFilter) return false;
                  if (!loginSearch) return true;
                  const q = loginSearch.toLowerCase();
                  return u.name.toLowerCase().includes(q) || String(u.id).includes(q) || u.team.toLowerCase().includes(q);
                })
                .map(u => (
                <button
                  key={u.id}
                  onClick={() => handleLogin(u)}
                  className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-800 bg-slate-800/40 hover:border-[color:var(--accent)]/50 hover:bg-[color:var(--accent)]/5 hover:-translate-y-0.5 hover:shadow-lg transition-all duration-200 text-left group"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={u.name} size="sm" />
                    <div className="font-mono text-[11px] text-slate-500 group-hover:text-[color:var(--accent-light)] transition-colors w-10 shrink-0">#{u.id}</div>
                    <div>
                      <p className="font-semibold text-slate-200 group-hover:text-[color:var(--accent-light)] transition-colors">{u.name}</p>
                      <p className="text-xs text-slate-500">{u.team}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {u.role === 'ADMIN' && <span className="text-[10px] bg-rose-950/60 text-rose-300 border border-rose-800/60 px-2 py-0.5 rounded font-mono font-bold flex items-center gap-1"><ShieldCheck size={11} /> ADMIN</span>}
                    {u.id === appConfigState.currentScrumMasterId && <span className="text-[10px] bg-amber-900/30 text-amber-400 border border-amber-800/50 px-2 py-0.5 rounded font-mono font-bold">SM</span>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
        <AppModal
          open={modalState.open}
          type={modalState.mode}
          title={modalState.title}
          message={modalState.message}
          inputValue={modalState.inputValue}
          placeholder={modalState.placeholder}
          inputType={modalState.inputType}
          onChange={handleModalChange}
          onClose={closeModal}
          onSubmit={handleModalSubmit}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }
  const assignedScrumMaster = usersState.find(u => u.id === appConfigState.currentScrumMasterId) || currentUserProfile;

  return (
    <div className="w-screen min-h-screen bg-slate-50 dark:bg-slate-900 font-sans text-slate-900 dark:text-slate-100 overflow-x-hidden">
      <SidebarNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isScrumMaster={isScrumMaster}
        isAdmin={isAdmin}
        theme={theme}
        themeKey={themeKey}
        setThemeKey={setThemeKey}
        currentUserProfile={currentUserProfile}
        usersState={usersState}
        handleLogin={handleLogin}
        handleChangePin={handleChangePin}
        handleLogout={handleLogout}
        setPaletteOpen={setPaletteOpen}
        pinned={sidebarPinned}
        setPinned={setSidebarPinned}
        mobileOpen={mobileNavOpen}
        setMobileOpen={setMobileNavOpen}
        serverConnected={!dbError}
        setShortcutsOpen={setShortcutsOpen}
      />

      {/* Mobile Top Header Bar */}
      <div className="md:hidden flex items-center justify-between px-4 py-3 bg-slate-950 border-b border-slate-800 text-white sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileNavOpen(true)}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <span className="font-bold text-white text-base tracking-tight">ScrumMan</span>
            <span className="text-[10px] bg-teal-900/50 text-teal-300 border border-teal-700/50 px-1.5 py-0.5 rounded uppercase font-mono font-semibold">
              {activeTab}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full mr-1 ${!dbError ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)]' : 'bg-red-500 animate-pulse'}`} title={!dbError ? '26.210 Connected' : 'Server Disconnected'} />
          <button
            onClick={() => setShortcutsOpen(true)}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs font-bold leading-none"
            title="Keyboard Shortcuts (?)"
          >
            ?
          </button>
          <button
            onClick={() => setPaletteOpen(true)}
            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800"
            title="Quick jump (Ctrl+K)"
          >
            <Search size={18} />
          </button>
          <div className="flex items-center gap-2 pl-1 border-l border-slate-800">
            <Avatar name={currentUserProfile.name} size="xs" />
          </div>
        </div>
      </div>

      <div className={`${sidebarPinned ? 'md:pl-60' : 'md:pl-16'} pl-0 transition-all duration-300`}>
        {dbError && (
          <div className="w-full bg-red-500 text-white text-center py-2 text-sm flex items-center justify-center gap-2 font-bold shadow-md relative z-30">
            <WifiOff size={16} /> {dbError}
          </div>
        )}

        <main className="w-full flex flex-col items-center py-8 px-4 sm:px-6 lg:px-8">
          <div className="w-full max-w-7xl">
            {activeTab === 'input' && (
              <InputView
              currentUserProfile={currentUserProfile}
              existingData={statusData}
              customProjects={customProjects}
              setCustomProjects={setCustomProjects}
              setStatusData={setStatusData}
              recordAudit={recordAudit}
              showConfirm={showConfirm}
              showNotification={showNotification}
            />
          )}
          
          {activeTab === 'dashboard' && (
            
            <DashboardView
              data={statusData}
              loggedInUser={currentUserProfile}
              assignedSM={assignedScrumMaster}
              users={usersState}
              theme={theme}
              canManage={
    isScrumMaster ||
    isAdmin ||
    (
        activeProfileKey === "new_hires" &&
        ["Harris", "Vigneswaran", "Vishal"].includes(currentUserProfile?.name)
    )
}
              setStatusData={setStatusData}
              recordAudit={recordAudit}
              showConfirm={showConfirm}
              showNotification={showNotification}
              teamsReminderConfig={teamsReminderConfig}
              setTeamsReminderConfig={setTeamsReminderConfig}
              reminderTriggers={reminderTriggers}
              markReminderTriggered={markReminderTriggered}
            />
          )}
          {activeTab === 'kanban' && (
            <KanbanView
              data={statusData}
              users={usersState}
              theme={theme}
              setStatusData={setStatusData}
              currentUserProfile={currentUserProfile}
              showNotification={showNotification}
              recordAudit={recordAudit}
            />
          )}
          {activeTab === 'analytics' && <AnalyticsView data={statusData} currentUserProfile={currentUserProfile} />}
          {activeTab === 'timeline' && <TimelineView data={statusData} />}
          {activeTab === 'reports' && <ReportsView data={statusData} showNotification={showNotification} users={usersState} />}
          {activeTab === 'logs' && (isScrumMaster || isAdmin) && <AuditLogsView data={auditLogsState} showNotification={showNotification} />}
          {activeTab === 'admin' && isAdmin && (
            <AdminView
              users={usersState}
              setUsers={setUsers}
              projectsState={customProjects}
              setProjects={setCustomProjects}
              teamsState={teamsState}
              setTeams={setTeams}
              appConfigState={appConfigState}
              setAppConfig={setAppConfig}
              currentUserProfile={currentUserProfile}
              recordAudit={recordAudit}
              handleChangePin={handleChangePin}
              showNotification={showNotification}
              showConfirm={showConfirm}
            />
          )}

          {!isScrumMaster && !isAdmin && !['input', 'dashboard', 'reports', 'kanban', 'analytics', 'timeline'].includes(activeTab) && (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
              <Lock size={48} className="mb-4 text-slate-300 dark:text-slate-600" />
              <p>Restricted Access. Only Scrum Master/Admin can view this.</p>
            </div>
          )}
        </div>
      </main>
      </div>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} groups={paletteGroups} theme={theme} />
      <KeyboardShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <AppModal
        open={modalState.open}
        type={modalState.mode}
        title={modalState.title}
        message={modalState.message}
        inputValue={modalState.inputValue}
        placeholder={modalState.placeholder}
        inputType={modalState.inputType}
        onChange={handleModalChange}
        onClose={closeModal}
        onSubmit={handleModalSubmit}
      />
    </div>
  );
}

// --- VIEW 1: Input Status ---

// --- VIEW 2: Scrum Dashboard ---

// --- VIEW 3: Reports ---

// --- VIEW 4: Audit Logs ---
// --- VIEW 5: Admin Panel ---

// --- VIEW 6: Kanban Board ---

// --- VIEW 7: Personal Analytics ---

// --- VIEW 8: Timeline View ---
