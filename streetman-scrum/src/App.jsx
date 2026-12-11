import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
// SQLite migration note:
// Firebase imports intentionally commented per request (do not remove).
import { Lock, WifiOff } from 'lucide-react';

import { fetchDailyStatus } from './lib/api';
import { ToastStack } from './components/ToastStack';
import { AppModal } from './components/AppModal';
import { CommandPalette } from './components/CommandPalette';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { SidebarNav } from './components/SidebarNav';
import { MobileHeader } from './components/MobileHeader';
import { usePaletteConfig } from './components/usePaletteConfig';
import { useScrumSystemData } from './lib/useScrumSystemData';
import { ErrorScreen } from './components/ErrorScreen';
import { LoadingScreen } from './components/LoadingScreen';
import { Skeleton } from './components/ui/Skeleton';
import LoginView from './views/LoginView';
import InputView from './views/InputView';
import { getTheme, applyTheme, applyMode, getStoredMode } from './theme/themes';
import {
  activeProfileKey,
  PROFILE_BACKEND_URL,
} from './lib/constants';
import {
  generateId,
  getTodayString,
  fireConfetti,
} from './lib/utils';

// Heavier views (charts, Excel export) load on first visit so the login screen
// and daily input form, which everyone opens, ship a smaller first bundle.
const DashboardView = lazy(() => import('./views/DashboardView'));
const KanbanView = lazy(() => import('./views/KanbanView'));
const AnalyticsView = lazy(() => import('./views/AnalyticsView'));
const TimelineView = lazy(() => import('./views/TimelineView'));
const ReportsView = lazy(() => import('./views/ReportsView'));
const AuditLogsView = lazy(() => import('./views/AuditLogsView'));
const AdminView = lazy(() => import('./views/AdminView'));
const BlockersView = lazy(() => import('./views/BlockersView'));

const ViewFallback = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Loading view">
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-32 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
);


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

  // Elements with role="button" that are not <button>s get Enter/Space
  // activation, like real buttons, for keyboard users.
  useEffect(() => {
    const onKeyDown = (e) => {
      const el = e.target;
      if (!(el instanceof HTMLElement) || el.getAttribute('role') !== 'button' || el.tagName === 'BUTTON') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.click();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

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
  } = useScrumSystemData({ user });

  const [statusData, setStatusData] = useState([]);

  const [authError, setAuthError] = useState(null);
  const [dbError, setDbError] = useState(null);
  const [toasts, setToasts] = useState([]);

  // options.action = { label, onClick } adds a button (e.g. Undo); such toasts
  // stay longer. At most 4 toasts are shown at once.
  const showNotification = (type, message, options = {}) => {
    const { action, duration } = options;
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts(prev => [...prev.slice(-3), { id, type, message, action }]);
    const timer = setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration ?? (action ? 6000 : 3500));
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
    appendAuditLog(entry);
  };

  // --- AUTH LOADING ---
  useEffect(() => {
    setUser({ id: 'sqlite-local-user' });
  }, []);

  // --- DATA LOADING FROM SERVER ---
  // Bumped by "Retry now" in the offline banner to refetch immediately.
  const [retryTick, setRetryTick] = useState(0);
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
  }, [user, retryTick]);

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
      // Remembered after logout too, for "Continue as …" on the login screen.
      localStorage.setItem('scrum_last_user_id', profile.id);
    } catch { /* storage unavailable */ }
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
          <div
            role="alert"
            title={dbError}
            className="w-full bg-status-danger-bg text-status-danger border-b border-status-danger/30 px-4 py-2 text-sm flex flex-wrap items-center justify-center gap-x-3 gap-y-1 relative z-header"
          >
            <span className="flex items-center gap-2 font-semibold"><WifiOff size={16} /> Can't reach the server.</span>
            <span className="text-text-secondary">Retrying every 10 seconds — your unsaved form is kept as a draft on this device.</span>
            <button
              type="button"
              onClick={() => setRetryTick(t => t + 1)}
              className="font-semibold underline underline-offset-2 hover:no-underline"
            >
              Retry now
            </button>
          </div>
        )}

        <main className="w-full flex flex-col items-center py-8 px-4 sm:px-6 lg:px-8">
          <div className="w-full max-w-7xl">
            <Suspense fallback={<ViewFallback />}>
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
          {activeTab === 'blockers' && (
            <BlockersView
              data={statusData}
              users={usersState}
              currentUserProfile={currentUserProfile}
              canManage={isScrumMaster || isAdmin}
              blockerTracker={blockerTracker}
              setBlockerTracker={setBlockerTracker}
              recordAudit={recordAudit}
              showNotification={showNotification}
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

          </Suspense>

          {!isScrumMaster && !isAdmin && !['input', 'dashboard', 'reports', 'kanban', 'blockers', 'analytics', 'timeline'].includes(activeTab) && (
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
