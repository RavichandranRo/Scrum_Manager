import React, { useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect } from 'react';
// SQLite migration note:
// Firebase imports intentionally commented per request (do not remove).
import { Lock, WifiOff } from 'lucide-react';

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
import { MobileHeader } from './components/MobileHeader';
import { usePaletteConfig } from './components/usePaletteConfig';
import { useScrumSystemData } from './lib/useScrumSystemData';
import { ErrorScreen } from './components/ErrorScreen';
import { LoadingScreen } from './components/LoadingScreen';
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
import LoginView from './views/LoginView';
import { THEME_PRESETS, getTheme, applyTheme, applyMode, getStoredMode } from './theme/themes';
import {
  activeProfileKey,
  PROFILE_BACKEND_URL,
} from './lib/constants';
import {
  generateId,
  getTodayString,
  fireConfetti,
} from './lib/utils';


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
    applyTheme(themeKey);
  }, [themeKey]);

  const [mode, setMode] = useState(() => getStoredMode());
  useEffect(() => {
    applyMode(mode);
  }, [mode]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = () => {
      if (mode === 'system') {
        applyMode('system');
      }
    };
    media.addEventListener('change', handleMediaChange);
    return () => media.removeEventListener('change', handleMediaChange);
  }, [mode]);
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

  const [modalState, setModalState] = useState({ open: false, mode: 'confirm', title: '', message: '', inputValue: '', placeholder: '', inputType: 'text' });
  const modalResolver = useRef(null);
  const {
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
  } = useScrumSystemData({ user });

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
        console.error("Fetch error:", err);
        setDbError("Could not connect to database server at " + PROFILE_BACKEND_URL);
      }
    };

    fetchStatuses();
    const interval = setInterval(() => {
      fetchStatuses();
    }, 10000);
    return () => clearInterval(interval);
  }, [user]);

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
  const { paletteGroups, quickActions: _quickActions } = usePaletteConfig({
    currentUserProfile,
    isAdmin,
    isScrumMaster,
    usersState,
    setActiveTab,
    handleLogin,
    handleLogout,
    handleChangePin,
    mode,
    setMode,
    themeKey,
    setThemeKey,
  });

  // --- RENDER ---
  if (authError) return <ErrorScreen title="Auth Failed" message={authError} />;

  if (!user) {
    return <LoadingScreen />;
  }

  // --- LOGIN SCREEN ---
  if (!currentUserProfile || activeTab === 'login') {
    return (
      <>
        <LoginView
          theme={theme}
          usersState={usersState}
          appConfigState={appConfigState}
          handleLogin={handleLogin}
        />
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
        mode={mode}
        setMode={setMode}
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
      <MobileHeader
        setMobileNavOpen={setMobileNavOpen}
        activeTab={activeTab}
        dbError={dbError}
        setShortcutsOpen={setShortcutsOpen}
        setPaletteOpen={setPaletteOpen}
        currentUserProfile={currentUserProfile}
      />

      <div className={`${sidebarPinned ? 'md:pl-60' : 'md:pl-16'} pl-0 transition-all duration-300`}>
        {dbError && (
          <div className="w-full bg-red-500 text-white text-center py-2 text-sm flex items-center justify-center gap-2 font-bold shadow-md relative z-header">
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
