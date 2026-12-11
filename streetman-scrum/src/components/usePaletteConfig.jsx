import React, { useMemo } from 'react';
import {
  PlusCircle, Users, KanbanSquare, OctagonAlert, Activity, GitCommit,
  FileSpreadsheet, History, UserCog, Lock, LogOut, User, Mail,
  Sun, Moon, Monitor, Palette
} from 'lucide-react';
import { THEME_PRESETS } from '../theme/themes';

export function usePaletteConfig({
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
}) {
  const paletteGroups = useMemo(() => {
    if (!currentUserProfile) return [];
    const navItems = [
      { id: 'nav-input', label: 'Daily Input', icon: <PlusCircle size={15} />, onSelect: () => setActiveTab('input') },
      { id: 'nav-dashboard', label: 'Scrum Board', icon: <Users size={15} />, onSelect: () => setActiveTab('dashboard') },
      { id: 'nav-kanban', label: 'Kanban', icon: <KanbanSquare size={15} />, onSelect: () => setActiveTab('kanban') },
      { id: 'nav-blockers', label: 'Blockers', icon: <OctagonAlert size={15} />, onSelect: () => setActiveTab('blockers') },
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

    const appearanceItems = [
      {
        id: 'theme-light',
        label: `Theme: Light${mode === 'light' ? ' (current)' : ''}`,
        icon: <Sun size={15} />,
        onSelect: () => setMode?.('light'),
      },
      {
        id: 'theme-dark',
        label: `Theme: Dark${mode === 'dark' ? ' (current)' : ''}`,
        icon: <Moon size={15} />,
        onSelect: () => setMode?.('dark'),
      },
      {
        id: 'theme-system',
        label: `Theme: System (Auto)${mode === 'system' ? ' (current)' : ''}`,
        icon: <Monitor size={15} />,
        onSelect: () => setMode?.('system'),
      },
      ...Object.entries(THEME_PRESETS).map(([key, t]) => ({
        id: `accent-${key}`,
        label: `Accent: ${t.name}${themeKey === key ? ' (current)' : ''}`,
        icon: <Palette size={15} />,
        onSelect: () => setThemeKey?.(key),
      })),
    ];

    const actionItems = [
      { id: 'action-pin', label: 'Change PIN', icon: <Lock size={15} />, onSelect: () => handleChangePin(currentUserProfile) },
      { id: 'action-logout', label: 'Sign Out', icon: <LogOut size={15} />, onSelect: handleLogout },
    ];

    const groups = [
      { label: 'Navigate', items: navItems },
      { label: 'Appearance', items: appearanceItems },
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
  }, [currentUserProfile, isAdmin, isScrumMaster, usersState, mode, setMode, themeKey, setThemeKey, setActiveTab, handleChangePin, handleLogout, handleLogin]);

  const quickActions = useMemo(() => {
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
  }, [currentUserProfile, isAdmin, isScrumMaster, setActiveTab, handleChangePin]);

  return { paletteGroups, quickActions };
}

export default usePaletteConfig;
