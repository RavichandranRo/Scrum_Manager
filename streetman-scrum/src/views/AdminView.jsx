import React, { useState } from 'react';
import { UserCog, PlusCircle, Users, X, Layers } from 'lucide-react';
import { MEMBER_TEAMS, inputBase } from '../lib/constants';
import { getTodayString } from '../lib/utils';

export default function AdminView({ users, setUsers, projectsState, setProjects, teamsState, setTeams, appConfigState, setAppConfig, currentUserProfile, recordAudit, showNotification, showConfirm, handleChangePin }) {
  const [newMember, setNewMember] = useState({ id: '', name: '', team: teamsState[0] || 'Default', pin: '' });
  const [newTeam, setNewTeam] = useState('');
  const [newProject, setNewProject] = useState('');

  const handleAssign = async (userId) => {
    const confirmed = await showConfirm("Confirm: Assign this user as the new Weekly Scrum Master?", 'Assign Scrum Master');
    if (!confirmed) return;
    setAppConfig(prev => ({ ...prev, currentScrumMasterId: userId }));
    const assignedUser = users.find(u => u.id === userId);
    recordAudit({
      userName: currentUserProfile.name,
      action: 'Assigned Weekly Scrum Master',
      targetDate: getTodayString(),
      details: `Assigned ${assignedUser?.name || userId} as the new Weekly Scrum Master.`
    });
    showNotification('success', "Scrum Master Updated Successfully!");
  };

  const handleAddMember = () => {
    const payload = {
      id: newMember.id.trim(),
      name: newMember.name.trim(),
      team: newMember.team,
      pin: newMember.pin.trim(),
      role: 'MEMBER'
    };

    if (!payload.id || !payload.name || !payload.pin) {
      showNotification('error', 'Please enter member id, name and PIN.');
      return;
    }
    if (users.some((u) => u.id === payload.id)) {
      showNotification('error', 'Member ID already exists. Use a unique ID.');
      return;
    }
    if (users.some((u) => u.pin === payload.pin)) {
      showNotification('error', 'PIN already used. Use a unique PIN for each member.');
      return;
    }

    setUsers((prev) => [...prev, payload]);
    setNewMember({ id: '', name: '', team: MEMBER_TEAMS[0], pin: '' });
    recordAudit({
      userName: currentUserProfile.name,
      action: 'Added New Member',
      targetDate: getTodayString(),
      details: `Added new member ${payload.name} (ID: ${payload.id}, Team: ${payload.team}).`
    });
    showNotification('success', 'New member added successfully.');
  };

  const handleRemoveMember = async (user) => {
    if (user.role === 'ADMIN') {
      showNotification('error', 'Cannot remove ADMIN user.');
      return;
    }
    if (appConfigState.currentScrumMasterId === user.id) {
      showNotification('error', 'Cannot remove the current Scrum Master. Reassign first.');
      return;
    }
    const confirmed = await showConfirm(`Are you sure you want to remove ${user.name}?`, 'Remove Member');
    if (!confirmed) return;

    setUsers(prev => prev.filter(u => u.id !== user.id));
    recordAudit({
      userName: currentUserProfile.name,
      action: 'Removed Member',
      targetDate: getTodayString(),
      details: `Removed member ${user.name} (ID: ${user.id}).`
    });
    showNotification('success', 'Member removed successfully.');
  };

  const handleAddTeam = () => {
    if (!newTeam.trim()) return;
    if (teamsState.includes(newTeam.trim())) {
      showNotification('error', 'Team already exists.');
      return;
    }
    setTeams(prev => [...prev, newTeam.trim()]);
    setNewTeam('');
    recordAudit({ userName: currentUserProfile.name, action: 'Added Team', details: `Added team ${newTeam.trim()}` });
    showNotification('success', 'Team added.');
  };

  const handleRemoveTeam = async (team) => {
    if (await showConfirm(`Remove team ${team}?`)) {
      setTeams(prev => prev.filter(t => t !== team));
      recordAudit({ userName: currentUserProfile.name, action: 'Removed Team', details: `Removed team ${team}` });
    }
  };

  const handleAddProject = () => {
    if (!newProject.trim()) return;
    if (projectsState.includes(newProject.trim())) {
      showNotification('error', 'Project already exists.');
      return;
    }
    setProjects(prev => [...prev, newProject.trim()]);
    setNewProject('');
    recordAudit({ userName: currentUserProfile.name, action: 'Added Project', details: `Added project ${newProject.trim()}` });
    showNotification('success', 'Project added.');
  };

  const handleRemoveProject = async (project) => {
    if (await showConfirm(`Remove project ${project}?`)) {
      setProjects(prev => prev.filter(p => p !== project));
      recordAudit({ userName: currentUserProfile.name, action: 'Removed Project', details: `Removed project ${project}` });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-teal-900 text-white p-6 rounded-2xl shadow-lg">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <UserCog /> Admin Control Panel
        </h2>
        <p className="text-teal-200 mt-2 text-sm">Manage weekly roles and rotation.</p>
      </div>

      <div className="bg-white dark:bg-slate-800 shadow-xl rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Add New Member</h3>
        <div className="grid md:grid-cols-12 gap-3 mb-5">
          <input
            type="text"
            placeholder="Member ID"
            className={`md:col-span-3 ${inputBase}`}
            value={newMember.id}
            onChange={(e) => setNewMember((prev) => ({ ...prev, id: e.target.value }))}
          />
          <input
            type="text"
            placeholder="Member name"
            className={`md:col-span-3 ${inputBase}`}
            value={newMember.name}
            onChange={(e) => setNewMember((prev) => ({ ...prev, name: e.target.value }))}
          />
          <select
            className={`md:col-span-3 ${inputBase}`}
            value={newMember.team}
            onChange={(e) => setNewMember((prev) => ({ ...prev, team: e.target.value }))}
          >
            {teamsState.map((teamName) => <option key={teamName} value={teamName}>{teamName}</option>)}
          </select>
          <input
            type="password"
            placeholder="Unique PIN"
            className={`md:col-span-3 ${inputBase}`}
            value={newMember.pin}
            onChange={(e) => setNewMember((prev) => ({ ...prev, pin: e.target.value }))}
          />
        </div>
        <div className="flex justify-end">
          <button
            onClick={handleAddMember}
            className="bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white px-6 py-2.5 rounded-lg text-sm font-semibold shadow-md hover:shadow-lg transition-all duration-200 active:scale-95 flex items-center gap-2"
          >
            <PlusCircle size={16} /> Add Member
          </button>
        </div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 mt-6">Manage Members & Assign Scrum Master</h3>
        <div className="space-y-2">
          {users.map(user => (
            <div key={user.id} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-teal-100 dark:bg-teal-900/50 flex items-center justify-center text-teal-700 dark:text-teal-300 font-bold text-xs">
                  {user.name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-slate-800 dark:text-white">{user.name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{user.team}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {appConfigState.currentScrumMasterId === user.id ? (
                  <span className="bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-400 text-xs font-bold px-3 py-1 rounded-full border border-amber-200 dark:border-amber-800">
                    Current Master
                  </span>
                ) : (
                  <button
                    onClick={() => handleAssign(user.id)}
                    className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/30 px-3 py-1.5 rounded transition"
                  >
                    Assign
                  </button>
                )}
                <button
                  onClick={() => handleChangePin(user)}
                  className="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/50 hover:bg-slate-200 dark:hover:bg-slate-600 px-3 py-1.5 rounded transition"
                >
                  Change PIN
                </button>
                {user.role !== 'ADMIN' && (
                  <button
                    onClick={() => handleRemoveMember(user)}
                    className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/50 px-3 py-1.5 rounded transition"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 shadow-xl rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 p-6 mt-6 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2"><Users size={18} /> Manage Teams</h3>
          <div className="flex gap-2 mb-4">
            <input type="text" placeholder="New Team Name" className={`flex-1 ${inputBase}`} value={newTeam} onChange={e => setNewTeam(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddTeam()} />
            <button onClick={handleAddTeam} className="bg-teal-600 text-white px-3 rounded hover:bg-teal-700"><PlusCircle size={16} /></button>
          </div>
          <div className="flex flex-wrap gap-2">
            {teamsState.map(team => (
              <span key={team} className="bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-full text-sm font-semibold flex items-center gap-2">
                {team} <button onClick={() => handleRemoveTeam(team)} className="text-red-400 hover:text-red-600"><X size={14} /></button>
              </span>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2"><Layers size={18} /> Manage Projects</h3>
          <div className="flex gap-2 mb-4">
            <input type="text" placeholder="New Project Name" className={`flex-1 ${inputBase}`} value={newProject} onChange={e => setNewProject(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddProject()} />
            <button onClick={handleAddProject} className="bg-purple-600 text-white px-3 rounded hover:bg-purple-700"><PlusCircle size={16} /></button>
          </div>
          <div className="flex flex-wrap gap-2">
            {projectsState.map(project => (
              <span key={project} className="bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 px-3 py-1.5 rounded-full text-sm font-semibold flex items-center gap-2">
                {project} <button onClick={() => handleRemoveProject(project)} className="text-red-400 hover:text-red-600"><X size={14} /></button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
