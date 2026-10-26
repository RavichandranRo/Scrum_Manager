import React, { useMemo } from 'react';
import {
  PlusCircle, Users, KanbanSquare, Activity, GitCommit,
  FileSpreadsheet, History, UserCog, Lock, LogOut, User, Mail
} from 'lucide-react';

export function usePaletteConfig({
  currentUserProfile,
  isAdmin,
  isScrumMaster,
  usersState,
  setActiveTab,
  handleLogin,
  handleLogout,
  handleChangePin,
}) {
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
  }, [currentUserProfile, isAdmin, isScrumMaster]);

  return { paletteGroups, quickActions };
}

export default usePaletteConfig;
