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

let configError = null;

const appId = "streetman-scrum-automation";
// OLD SERVER CONFIGURATION (kept for reference, but not used)
// --- NEW SERVER CONFIGURATION ---
// const BACKEND_URL = 'http://192.168.26.210:3001';

// --- TEAM CONFIGURATION ---
const PROJECTS = ['SMNGUI', 'Hardware', 'Core', 'SandC', 'AWS', 'CST'];
const MEMBER_TEAMS = ['StreetMan QA', 'StreetMan Dev', 'Hardware', 'StreetMan NexGen Dev'];

// PROJECT MAPPING FOR EXPORT
const PROJECT_CATEGORIES = {
  'Hardware': 'Hardware',
  'SMNGUI': 'SMNGUI',
  'Core': 'Core',
  'SandC': 'SandC',
  'AWS': 'AWS',
  'CST': 'CST'
};
const PROJECT_OPTIONS = [...Object.keys(PROJECT_CATEGORIES), 'Others'];

// PER-PROJECT ACCENT (used for card left-borders + badges so boards can be scanned by project)
// THEME PRESETS: reskins the primary brand chrome (nav, hero dashboard, command
// palette, floating quick-actions, login) via inline styles. The app's semantic
// colors (red=blocked, amber=leave, green=approved, per-project kanban colors,
// per-person avatar colors) intentionally stay fixed across all themes — only
// the "brand accent" changes, since recoloring semantic meaning would hurt
// scannability rather than help it.
const THEME_PRESETS = {
  midnight: { name: 'Midnight', emoji: '🌌', swatch: '#0d9488', accent: '#0d9488', accentDark: '#115e59', accentLight: '#2dd4bf', heroVia: '#042f2e' },
  emerald: { name: 'Emerald', emoji: '🟢', swatch: '#10b981', accent: '#10b981', accentDark: '#065f46', accentLight: '#34d399', heroVia: '#064e3b' },
  ocean: { name: 'Ocean', emoji: '🔵', swatch: '#0ea5e9', accent: '#0ea5e9', accentDark: '#075985', accentLight: '#38bdf8', heroVia: '#0c4a6e' },
  purple: { name: 'Purple', emoji: '🟣', swatch: '#8b5cf6', accent: '#8b5cf6', accentDark: '#5b21b6', accentLight: '#a78bfa', heroVia: '#3b0764' },
  sunset: { name: 'Sunset', emoji: '🟠', swatch: '#f97316', accent: '#f97316', accentDark: '#9a3412', accentLight: '#fb923c', heroVia: '#7c2d12' },
};
const getTheme = (key) => THEME_PRESETS[key] || THEME_PRESETS.midnight;

const PROJECT_COLOR_MAP = {
  'SMNGUI': { border: 'border-l-teal-500', text: 'text-teal-400', bg: 'bg-teal-600/10' },
  'Hardware': { border: 'border-l-orange-500', text: 'text-orange-400', bg: 'bg-orange-600/10' },
  'Core': { border: 'border-l-sky-500', text: 'text-sky-400', bg: 'bg-sky-600/10' },
  'SandC': { border: 'border-l-purple-500', text: 'text-purple-400', bg: 'bg-purple-600/10' },
  'AWS': { border: 'border-l-yellow-500', text: 'text-yellow-500', bg: 'bg-yellow-600/10' },
  'CST': { border: 'border-l-pink-500', text: 'text-pink-400', bg: 'bg-pink-600/10' },
};
const getProjectColor = (project) => PROJECT_COLOR_MAP[project] || { border: 'border-l-slate-500', text: 'text-slate-400', bg: 'bg-slate-600/10' };

// Determined early (only depends on the URL, not on PROFILES) so it can safely
// be used by SYSTEM_DATA_STORAGE_KEY below without a temporal-dead-zone error.
const activeProfileKey =
    window.location.pathname.startsWith("/Interns2026")
        ? "new_hires"
        : "default";

const SYSTEM_DATA_STORAGE_KEY =
    activeProfileKey === "new_hires"
        ? "scrum_newhire_system_data_backup"
        : "scrum_system_data_backup";
const JIRA_PATTERN = /[A-Z]{2,}-\d+/g;

// HARDCODED TEAM MEMBERS
// --- USER & PROFILE CONFIGURATION ---
const DEFAULT_USERS = [
  { id: '1349', name: 'Ravichandran C', team: 'StreetMan QA', role: 'ADMIN', pin: '1349' },
  { id: '1253', name: 'Keerthana M', team: 'StreetMan QA', role: 'MEMBER', pin: '1253' },
  { id: '1266', name: 'Mani Rathinam S', team: 'StreetMan QA', role: 'MEMBER', pin: '1266' },
  { id: '1252', name: 'Karthika S', team: 'StreetMan QA', role: 'MEMBER', pin: '1252' },
  { id: '1342', name: 'Vignesh S', team: 'StreetMan QA', role: 'MEMBER', pin: '1342' },
  { id: '1220', name: 'Shanmugam S', team: 'StreetMan Dev', role: 'MEMBER', pin: '1220' },
  { id: '1312', name: 'Keerthana Sharavanan', team: 'StreetMan Dev', role: 'MEMBER', pin: '1312' },
  { id: '1316', name: 'Gobi S', team: 'StreetMan Dev', role: 'MEMBER', pin: '1316' },
  { id: '1335', name: 'Surendhar S', team: 'StreetMan Dev', role: 'MEMBER', pin: '1335' },
  { id: '1345', name: 'Nithish Kumar M', team: 'StreetMan Dev', role: 'MEMBER', pin: '1345' },
  { id: '1341', name: 'Thinakaran S', team: 'StreetMan Dev', role: 'MEMBER', pin: '1341' },
  { id: '1363', name: 'Balamurugan B', team: 'Hardware', role: 'MEMBER', pin: '1363' },
  { id: '1299', name: 'Kanishka V R', team: 'StreetMan NexGen Dev', role: 'MEMBER', pin: '1299' },
  { id: '1247', name: 'Krithinarayanan G', team: 'StreetMan NexGen Dev', role: 'MEMBER', pin: '1247' },
  { id: '1284', name: 'Sooryaprakash S', team: 'StreetMan NexGen Dev', role: 'MEMBER', pin: '1284' },
  { id: '1181', name: 'Subburam A', team: 'StreetMan NexGen Dev', role: 'MEMBER', pin: '1181' },
  { id: '1329', name: 'Umapathi C', team: 'StreetMan NexGen Dev', role: 'MEMBER', pin: '1329' },
];

const NEW_HIRE_USERS = [
  { id: '1549', name: 'Harris', team: 'New Hires', role: 'MEMBER', pin: 'Harris' },
  { id: '1550', name: 'Vigneswaran', team: 'New Hires', role: 'MEMBER', pin: 'Vigneswaran' },
  { id: '1551', name: 'Vishal', team: 'New Hires', role: 'MEMBER', pin: 'Vishal' },

  { id: 'Gobi', name: 'Gobi S', team: 'StreetMan Dev', role: 'ADMIN', pin: 'Gobi' },
  { id: 'Shanmugam', name: 'Shanmugam S', team: 'StreetMan Dev', role: 'ADMIN', pin: 'Shanmugam' },
  { id: 'Ravi', name: 'Ravichandran C', team: 'StreetMan QA', role: 'ADMIN', pin: 'Ravi' }
];

const PROFILES = {
  default: {
    name: 'Production',
    url: 'http://192.168.26.210:3001',
    users: DEFAULT_USERS,
  },
  new_hires: {
    name: 'New Hires',
    url: 'http://192.168.26.210:3002', // Running on a different port
    users: NEW_HIRE_USERS,
  },
};

const activeProfile = PROFILES[activeProfileKey] || PROFILES.default;
const PROFILE_BACKEND_URL = activeProfile.url;
const USERS_DATA = activeProfile.users;

// --- HELPER FUNCTIONS ---
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try { return crypto.randomUUID(); } catch (e) { }
  }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).substr(2, 9);
};

const formatDate = (date) => {
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric'
  }).replace(/ /g, '-');
};

const getTodayString = () => new Date().toISOString().split('T')[0];
const getPreviousDateString = (dateStr) => {
  const date = new Date(dateStr);
  date.setDate(date.getDate() - 1);
  return date.toISOString().split('T')[0];
};

const checkTimeWindows = (targetDateStr) => {
  const now = new Date();
  const hours = now.getHours();

  return {
    isDayStartOpen: hours < 23, // Day start open until 11:00 PM
    isDayEndOpen: hours >= 17 && hours < 23 // Day end open from 5:00 PM to 11:00 PM
  };
};

const parseDurationToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const value = String(timeStr).trim().toLowerCase();
  if (/^\d+(\.\d+)?$/.test(value)) return Math.round(parseFloat(value) * 60);

  const hoursMatch = value.match(/(\d+(\.\d+)?)\s*h/);
  const minsMatch = value.match(/(\d+(\.\d+)?)\s*m/);
  let totalMinutes = 0;
  if (hoursMatch) totalMinutes += parseFloat(hoursMatch[1]) * 60;
  if (minsMatch) totalMinutes += parseFloat(minsMatch[1]);
  return Math.round(totalMinutes);
};

const toExcelColumn = (index) => {
  let column = '';
  while (index > 0) {
    const remainder = (index - 1) % 26;
    column = String.fromCharCode(65 + remainder) + column;
    index = Math.floor((index - 1) / 26);
  }
  return column;
};

const durationToHours = (timeStr) => parseDurationToMinutes(timeStr) / 60;
const formatMinutesToDuration = (minutes) => {
  if (minutes === 0) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
};

const parseTaskListFromText = (text) => {
  const rawLines = String(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (rawLines.length <= 1) return rawLines;
  const items = rawLines.reduce((acc, line) => {
    const cleaned = line.replace(/^([\u2022\-\*\d+\.]+)\s*/, '').trim();
    if (cleaned) acc.push(cleaned);
    return acc;
  }, []);
  return items.length > 0 ? items : rawLines;
};

const extractJiraId = (text) => {
  if (!text) return '';
  const match = text.match(JIRA_PATTERN);
  return match ? match[0] : '';
};

// Set this to your Jira instance to make ticket chips clickable, e.g. 'https://yourcompany.atlassian.net/browse/'
// Left blank, ticket IDs still render as a highlighted chip — just not a hyperlink.
const JIRA_BASE_URL = 'https://dhyan.atlassian.net/browse/';

// Renders a task's text with its detected Jira ticket ID pulled out into a small chip,
// so ticket references are visually distinct instead of buried in plain text.
const TaskTextWithJira = ({ text, jiraId }) => {
  const id = jiraId || extractJiraId(text);
  if (!id) return <>{text}</>;
  const remainder = text.replace(id, '').replace(/^[\s:\-–]+/, '').trim();
  const chip = (
    <span className="inline-flex items-center font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-600/10 text-teal-700 dark:text-teal-400 border border-teal-600/25 align-middle mr-1.5">
      {id}
    </span>
  );
  return (
    <>
      {JIRA_BASE_URL
        ? <a href={`${JIRA_BASE_URL}${id}`} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>{chip}</a>
        : chip}
      {remainder}
    </>
  );
};

const getISTString = (dateValue = new Date()) => {
  return new Date(dateValue).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric', month: 'short', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  });
};

const getWeekStartDate = (dateStr) => {
  const date = new Date(dateStr);
  const day = date.getDay();
  const diff = date.getDate() - day + (day === 0 ? -6 : 1);
  date.setDate(diff);
  return date.toISOString().split('T')[0];
};

const buildOutlookEmailHtml = (selectedDate, currentSM, dailyData) => {
  const generatedOn = new Date().toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  }) + ' IST';

  let htmlTable = `
    <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 900px; margin: 0 auto; font-family: Segoe UI, Arial, sans-serif; color: #333333; border-collapse: collapse;">
      <!-- Header -->
      <tr>
        <td bgcolor="#115e59" class="email-header" style="background:#115e59; background-color:#115e59; padding:28px 24px 24px 24px; text-align:center; mso-line-height-rule:exactly;">
          <h1 style="margin:0; color:#ffffff !important; font-size:26px; font-weight:700; letter-spacing:0.3px; font-family:Segoe UI,Arial,sans-serif;"><font color="#ffffff">
            🚀 StreetMan Daily Scrum Report
          </font></h1>
          <table cellpadding="0" cellspacing="0" border="0" align="center" style="margin:14px auto 0 auto;">
            <tr>
              <td bgcolor="#0b4a45" class="email-header" style="background:#0b4a45; background-color:#0b4a45; border:1px solid #1a746b; border-radius:20px; padding:6px 16px;">
                <span style="color:#cbd5e1 !important; font-size:13px; font-family:Segoe UI,Arial,sans-serif;"><font color="#cbd5e1">${formatDate(selectedDate)}&nbsp;&nbsp;•&nbsp;&nbsp;SM: ${currentSM?.name || 'N/A'}</font></span>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <!-- Accent bar -->
      <tr>
        <td bgcolor="#0d9488" style="background-color:#0d9488; height:4px; line-height:4px; font-size:0;">&nbsp;</td>
      </tr>

      <!-- Body -->
      <tr>
        <td bgcolor="#ffffff" style="background-color: #ffffff; padding: 20px 24px;">
          <p style="margin: 0 0 16px 0; color: #334155; font-size: 15px;">Hi Team,</p>
          <p style="margin: 0 0 20px 0; color: #334155; font-size: 15px;">Please find the scrum status summary below.</p>

          <table width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; border-collapse: collapse; margin: 20px 0; border: 1px solid #cbd5e1; border-radius: 8px; overflow: hidden;">
            <thead>
              <tr>
                <th bgcolor="#115e59" style="background-color:#115e59; color:#ffffff !important; padding:12px; text-align:left; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; border:1px solid #115e59; font-family:Segoe UI,Arial,sans-serif;">Team Member</th>
                <th bgcolor="#115e59" style="background-color:#115e59; color:#ffffff !important; padding:12px; text-align:left; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; border:1px solid #115e59; font-family:Segoe UI,Arial,sans-serif;">Yesterday's Work</th>
                <th bgcolor="#115e59" style="background-color:#115e59; color:#ffffff !important; padding:12px; text-align:left; font-size:13px; font-weight:700; text-transform:uppercase; letter-spacing:0.4px; border:1px solid #115e59; font-family:Segoe UI,Arial,sans-serif;">Today's Plan</th>
              </tr>
            </thead>
            <tbody>`;

  dailyData.forEach((row, idx) => {
    const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
    const borderColor = '1px solid #e2e8f0';

    if (row.status === 'LEAVE') {
      htmlTable += `<tr>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; font-weight: 600; color: #115e59;">${row.userName}</td>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; text-align: center;" colspan="2">
          <span style="display:inline-block; background-color:#fef3c7; color:#92400e !important; font-weight:600; font-size:12px; padding:5px 14px; border-radius:12px; border:1px solid #fde68a;">🏖️ ON LEAVE</span>
        </td>
      </tr>`;
    } else if (
      (!row.yesterdayWork || row.yesterdayWork.length === 0) &&
      (!row.todayPlan || row.todayPlan.length === 0)
    ) {
      htmlTable += `<tr>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; font-weight: 600; color: #115e59;">${row.userName}</td>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; text-align: center;" colspan="2">
          <span style="display:inline-block; background-color:#fee2e2; color:#991b1b !important; font-weight:600; font-size:12px; padding:5px 14px; border-radius:12px; border:1px solid #fecaca;">⚠️ NOT FILLED</span>
        </td>
      </tr>`;
    } else {
      const yesterday = row.yesterdayWork.length > 0
        ? row.yesterdayWork.map(t => `<li style="margin: 4px 0; color: #333333; font-size: 13px;">${t.task}</li>`).join('')
        : '<li style="margin: 4px 0; color: #999999; font-size: 13px; font-style: italic;">No tasks tracked</li>';
      const today = row.todayPlan.length > 0
        ? row.todayPlan.map(t => `<li style="margin: 4px 0; color: #333333; font-size: 13px;">${t.task}</li>`).join('')
        : '<li style="margin: 4px 0; color: #999999; font-size: 13px; font-style: italic;">No tasks planned</li>';

      htmlTable += `<tr>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; border-left: 3px solid #0d9488; font-weight: 600; color: #115e59; vertical-align: top;">${row.userName}</td>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; vertical-align: top;"><ul style="margin: 0; padding-left: 16px;">${yesterday}</ul></td>
        <td bgcolor="${bg}" style="background-color: ${bg}; padding: 12px; border: ${borderColor}; vertical-align: top;"><ul style="margin: 0; padding-left: 16px;">${today}</ul></td>
      </tr>`;
    }
  });

  htmlTable += `</tbody>
              </table>

              <p style="margin: 20px 0 8px 0; color: #334155; font-size: 15px;">Thanks,</p>
              <p style="margin: 0; color: #334155; font-size: 15px; font-weight: 600;">${currentSM?.name || 'StreetMan Scrum Automation'}</p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td bgcolor="#115e59" class="email-footer" style="background:#115e59; background-color: #115e59; padding: 20px 24px; text-align: center; mso-line-height-rule:exactly;">
              <p style="margin: 0 0 4px 0; font-size: 13px; font-weight: 700; color: #ffffff !important; font-family:Segoe UI,Arial,sans-serif;"><font color="#ffffff">StreetMan Scrum Automation 🤖</font></p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8 !important; font-family:Segoe UI,Arial,sans-serif;"><font color="#94a3b8">Generated on ${generatedOn} &nbsp;•&nbsp; This is an automated message</font></p>
            </td>
          </tr>
        </table>`;

  return htmlTable;
};

// --- GLOBAL STYLES ---
const inputBase = "border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm px-3 py-2 outline-none transition-all duration-300 focus:ring-2 focus:ring-teal-500 focus:ring-offset-1 dark:focus:ring-teal-400 dark:focus:ring-offset-1 focus:border-teal-500 rounded-lg disabled:bg-slate-100 dark:disabled:bg-slate-900 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:cursor-not-allowed placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-sm hover:shadow-md";

// Material Design CSS animations (injected into page head)
const materialDesignStyles = `
  <style>
    @keyframes ripple {
      from {
        background-size: 100% 100%;
      }
      to {
        background-size: 0 0;
      }
    }
    
    @keyframes slideInFromRight {
      from {
        transform: translateX(20px);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    @keyframes slideInFromBottom {
      from {
        transform: translateY(20px);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }
    
    @keyframes fadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
    
    .ripple-button {
      position: relative;
      overflow: hidden;
      background-position: center;
      transition: background 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
    }
    
    .ripple-button::before {
      content: '';
      position: absolute;
      top: 50%;
      left: 50%;
      width: 0;
      height: 0;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.3);
      transform: translate(-50%, -50%);
      pointer-events: none;
    }
    
    .ripple-button:active::before {
      width: 300px;
      height: 300px;
      animation: ripple 0.6s ease-out;
    }
    
    .card-elevation {
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08), 0 4px 8px rgba(0, 0, 0, 0.06);
      transition: box-shadow 0.2s ease;
    }
    
    .card-elevation:hover {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12), 0 8px 16px rgba(0, 0, 0, 0.1);
    }
  </style>
`;

// --- CUSTOM COMPONENTS ---
const AutoResizeTextarea = ({ value, onChange, onPaste, placeholder, disabled, className = '', ...props }) => {
  const textareaRef = useRef(null);

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const borderOffset = (el.offsetHeight || 0) - (el.clientHeight || 0);
    const scrollH = el.scrollHeight || 0;
    const targetHeight = Math.max(38, scrollH + (borderOffset > 0 ? borderOffset : 2));
    el.style.height = `${targetHeight}px`;
  }, []);

  useLayoutEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  useEffect(() => {
    adjustHeight();
    const handleResize = () => adjustHeight();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [adjustHeight]);

  const handleInput = () => {
    adjustHeight();
  };

  return (
    <textarea
      ref={textareaRef}
      rows={1}
      value={value ?? ''}
      onChange={onChange}
      onInput={handleInput}
      onPaste={onPaste}
      placeholder={placeholder}
      disabled={disabled}
      style={{ transition: 'none' }}
      className={`resize-none overflow-hidden !transition-none ${className}`}
      {...props}
    />
  );
};

// Unified Time Input with clamping, fitted width, and quick duration chips
const TimeInput = ({ hours, minutes, onHoursChange, onMinutesChange, disabled }) => {
  const handleHours = (e) => {
    if (e.target.value !== '') {
      let val = parseInt(e.target.value, 10);
      if (val > 24) e.target.value = '24';
      if (val < 0) e.target.value = '0';
    }
    onHoursChange(e);
  };

  const handleMinutes = (e) => {
    if (e.target.value !== '') {
      let val = parseInt(e.target.value, 10);
      if (val > 60) e.target.value = '60';
      if (val < 0) e.target.value = '0';
    }
    onMinutesChange(e);
  };

  const addTime = (addH, addM) => {
    if (disabled) return;
    const currentH = parseInt(hours || '0', 10) || 0;
    const currentM = parseInt(minutes || '0', 10) || 0;
    let totalM = currentH * 60 + currentM + addH * 60 + addM;
    if (totalM > 24 * 60) totalM = 24 * 60;
    const newH = Math.floor(totalM / 60);
    const newM = totalM % 60;
    onHoursChange({ target: { value: String(newH) } });
    onMinutesChange({ target: { value: String(newM) } });
  };

  const setPreset = (h, m) => {
    if (disabled) return;
    onHoursChange({ target: { value: String(h) } });
    onMinutesChange({ target: { value: String(m) } });
  };

  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <div className="flex items-stretch w-max shrink-0 shadow-sm rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 focus-within:ring-2 focus-within:ring-teal-500 overflow-hidden transition-colors">
        <input
          type="number" min="0" max="24" step="1"
          value={hours} onChange={handleHours} disabled={disabled}
          className="w-10 text-center bg-transparent text-slate-900 dark:text-slate-100 p-2 text-sm outline-none disabled:opacity-50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          placeholder="0" title="Hour(s)"
        />
        <div className="flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold px-2 border-l border-r border-slate-300 dark:border-slate-600 whitespace-nowrap">
          Hour(s)
        </div>

        <input
          type="number" min="0" max="60" step="1"
          value={minutes} onChange={handleMinutes} disabled={disabled}
          className="w-10 text-center bg-transparent text-slate-900 dark:text-slate-100 p-2 text-sm outline-none disabled:opacity-50 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          placeholder="0" title="Minute(s)"
        />
        <div className="flex items-center justify-center bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold px-2 border-l border-slate-300 dark:border-slate-600 whitespace-nowrap">
          Min(s)
        </div>
      </div>

      {!disabled && (
        <div className="hidden sm:flex items-center gap-1">
          <button type="button" onClick={() => addTime(0, 30)} className="text-[10px] px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-teal-100 hover:text-teal-700 dark:hover:bg-teal-900/40 dark:hover:text-teal-300 text-slate-600 dark:text-slate-400 font-semibold transition-colors" title="Add 30 minutes">+30m</button>
          <button type="button" onClick={() => addTime(1, 0)} className="text-[10px] px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-teal-100 hover:text-teal-700 dark:hover:bg-teal-900/40 dark:hover:text-teal-300 text-slate-600 dark:text-slate-400 font-semibold transition-colors" title="Add 1 hour">+1h</button>
          <button type="button" onClick={() => addTime(2, 0)} className="text-[10px] px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-teal-100 hover:text-teal-700 dark:hover:bg-teal-900/40 dark:hover:text-teal-300 text-slate-600 dark:text-slate-400 font-semibold transition-colors" title="Add 2 hours">+2h</button>
          <button type="button" onClick={() => setPreset(4, 0)} className="text-[10px] px-1.5 py-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-teal-100 hover:text-teal-700 dark:hover:bg-teal-900/40 dark:hover:text-teal-300 text-slate-600 dark:text-slate-400 font-semibold transition-colors" title="Set to half day (4h)">4h</button>
        </div>
      )}
    </div>
  );
};

// --- TOAST STACK (replaces the old single Notification component) ---
const TOAST_STYLES = {
  success: { bg: 'bg-emerald-50 dark:bg-emerald-900/30', border: 'border-emerald-200 dark:border-emerald-700', icon: '✓', iconBg: 'bg-emerald-100 dark:bg-emerald-800', text: 'text-emerald-800 dark:text-emerald-200', title: 'text-emerald-900 dark:text-emerald-100', bar: 'bg-emerald-500' },
  error: { bg: 'bg-red-50 dark:bg-red-900/30', border: 'border-red-200 dark:border-red-700', icon: '✕', iconBg: 'bg-red-100 dark:bg-red-800', text: 'text-red-800 dark:text-red-200', title: 'text-red-900 dark:text-red-100', bar: 'bg-red-500' },
  warning: { bg: 'bg-amber-50 dark:bg-amber-900/30', border: 'border-amber-200 dark:border-amber-700', icon: '!', iconBg: 'bg-amber-100 dark:bg-amber-800', text: 'text-amber-800 dark:text-amber-200', title: 'text-amber-900 dark:text-amber-100', bar: 'bg-amber-500' },
  info: { bg: 'bg-blue-50 dark:bg-blue-900/30', border: 'border-blue-200 dark:border-blue-700', icon: 'ℹ', iconBg: 'bg-blue-100 dark:bg-blue-800', text: 'text-blue-800 dark:text-blue-200', title: 'text-blue-900 dark:text-blue-100', bar: 'bg-blue-500' },
};

const ToastCard = ({ type, message, onDismiss }) => {
  const styles = TOAST_STYLES[type] || TOAST_STYLES.info;
  return (
    <div className={`${styles.bg} border ${styles.border} rounded-lg shadow-lg w-80 overflow-hidden animate-in slide-in-from-right-8 fade-in duration-300 pointer-events-auto`}>
      <div className="flex gap-3 p-4">
        <div className={`${styles.iconBg} rounded-full w-9 h-9 flex items-center justify-center flex-shrink-0 font-bold ${styles.title}`}>
          {styles.icon}
        </div>
        <div className="flex-1 py-0.5 min-w-0">
          <p className={`${styles.title} font-semibold text-sm mb-0.5 capitalize`}>{type}</p>
          <p className={`${styles.text} text-sm leading-relaxed break-words`}>{message}</p>
        </div>
        <button onClick={onDismiss} className={`${styles.text} opacity-50 hover:opacity-100 transition-opacity flex-shrink-0 self-start text-lg leading-none`}>&times;</button>
      </div>
      <div className="h-1 w-full bg-black/5 dark:bg-white/5">
        <div className={`h-full ${styles.bar} origin-left`} style={{ animation: 'toastShrink 3.5s linear forwards' }} />
      </div>
      <style>{`@keyframes toastShrink { from { transform: scaleX(1); } to { transform: scaleX(0); } }`}</style>
    </div>
  );
};

const ToastStack = ({ toasts, onDismiss }) => {
  if (!toasts || toasts.length === 0) return null;
  return (
    <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
      {toasts.map(t => (
        <ToastCard key={t.id} type={t.type} message={t.message} onDismiss={() => onDismiss(t.id)} />
      ))}
    </div>
  );
};

const AppModal = ({ open, type, title, message, inputValue, placeholder, inputType, onChange, onClose, onSubmit }) => {
  const inputRef = useRef(null);

  useEffect(() => {
    if (open && type === 'prompt' && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [open, type]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter' && type === 'prompt') {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, onSubmit, type]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[9998] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">{title || 'Confirmation'}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-lg">
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300">{message}</p>
          {type === 'prompt' && (
            <input
              ref={inputRef}
              type={inputType || 'text'}
              value={inputValue}
              placeholder={placeholder || ''}
              onChange={(e) => onChange(e.target.value)}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200 dark:focus:ring-teal-500/20"
            />
          )}
        </div>
        <div className="flex justify-end gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-700">
          <button onClick={onClose} className="px-4 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition">Cancel</button>
          <button onClick={onSubmit} className="px-4 py-2 rounded-2xl bg-teal-600 text-white hover:bg-teal-700 transition">Confirm</button>
        </div>
      </div>
    </div>
  );
};

// --- COMMAND PALETTE (Ctrl/Cmd+K) ---
const CommandPalette = ({ open, onClose, groups, theme }) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const flatItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items = [];
    groups.forEach(group => {
      group.items
        .filter(item => !q || item.label.toLowerCase().includes(q) || (item.keywords || '').toLowerCase().includes(q))
        .forEach(item => items.push({ ...item, groupLabel: group.label }));
    });
    return items;
  }, [groups, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => { setActiveIndex(0); }, [query]);

  if (!open) return null;

  const runItem = (item) => {
    if (!item) return;
    item.onSelect();
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') { onClose(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex(i => Math.min(i + 1, flatItems.length - 1)); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex(i => Math.max(i - 1, 0)); return; }
    if (e.key === 'Enter') { e.preventDefault(); runItem(flatItems[activeIndex]); return; }
  };

  let renderedGroupLabel = null;

  return (
    <div className="fixed inset-0 z-[10000] flex items-start justify-center pt-24 px-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-4 duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800">
          <Search size={16} className="text-slate-500 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Jump to a view, action, or teammate..."
            className="flex-1 bg-transparent outline-none text-slate-100 text-sm placeholder-slate-500"
          />
          <kbd className="font-mono text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700 flex-shrink-0">Esc</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto py-2">
          {flatItems.length === 0 && (
            <p className="text-center text-sm text-slate-500 py-8">No matches for "{query}"</p>
          )}
          {flatItems.map((item, idx) => {
            const showGroupHeader = item.groupLabel !== renderedGroupLabel;
            renderedGroupLabel = item.groupLabel;
            return (
              <React.Fragment key={item.id}>
                {showGroupHeader && (
                  <div className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">{item.groupLabel}</div>
                )}
                <button
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => runItem(item)}
                  className={`w-full flex items-center gap-3 px-4 py-2 text-sm text-left transition-colors ${idx === activeIndex ? '' : 'text-slate-300 hover:bg-slate-800/60'}`}
                  style={idx === activeIndex ? { backgroundColor: `${theme.accent}26`, color: theme.accentLight } : undefined}
                >
                  <span style={idx === activeIndex ? { color: theme.accentLight } : undefined} className={idx === activeIndex ? '' : 'text-slate-500'}>{item.icon}</span>
                  {item.label}
                </button>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// --- KEYBOARD SHORTCUTS CHEATSHEET MODAL ---
const KeyboardShortcutsModal = ({ open, onClose }) => {
  if (!open) return null;
  const shortcuts = [
    { key: 'Ctrl + Enter / ⌘ + Enter', desc: 'Save Daily Status form instantly' },
    { key: 'Ctrl + K / ⌘ + K', desc: 'Open Command Palette (Quick jump)' },
    { key: 'Esc', desc: 'Close any open modal, dialog, or drawer' },
    { key: '?', desc: 'Toggle this Keyboard Shortcuts Cheatsheet' },
  ];

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150" onClick={onClose}>
      <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden p-6 animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center pb-4 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2 text-white font-bold text-lg">
            <span>⌨️</span> Keyboard Shortcuts
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3">
          {shortcuts.map((s, idx) => (
            <div key={idx} className="flex items-center justify-between py-2 border-b border-slate-800/60 last:border-0 gap-3">
              <span className="text-sm text-slate-300">{s.desc}</span>
              <kbd className="font-mono text-xs font-semibold bg-slate-800 text-teal-400 px-2 py-1 rounded border border-slate-700 shadow-inner whitespace-nowrap">
                {s.key}
              </kbd>
            </div>
          ))}
        </div>
        <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
          <button onClick={onClose} className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold transition-colors">
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

// --- FLOATING QUICK ACTIONS BAR (mobile-style speed dial) ---
const QuickActionsBar = ({ actions, theme }) => {
  const [open, setOpen] = useState(false);
  if (!actions || actions.length === 0) return null;
  return (
    <div className="fixed bottom-6 right-6 z-[9000] flex flex-col items-end gap-3" style={{ '--accent': theme.accent, '--accent-light': theme.accentLight }}>
      {open && (
        <div className="flex flex-col items-end gap-2 mb-1">
          {actions.map((a, i) => (
            <button
              key={a.id}
              onClick={() => { a.onSelect(); setOpen(false); }}
              className="flex items-center gap-3 bg-slate-900 dark:bg-slate-800 text-white pl-4 pr-2 py-2 rounded-full shadow-lg border border-slate-700 hover:border-[color:var(--accent)]/50 hover:bg-slate-800 transition-all animate-in fade-in slide-in-from-bottom-2 fill-mode-both"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <span className="text-sm font-medium whitespace-nowrap">{a.label}</span>
              <span className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${theme.accent}33`, color: theme.accentLight }}>{a.icon}</span>
            </button>
          ))}
        </div>
      )}
      <button
        onClick={() => setOpen(o => !o)}
        className={`w-14 h-14 rounded-full text-white shadow-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-transform duration-200 ${open ? 'rotate-45' : ''}`}
        style={{ transition: 'transform 0.3s cubic-bezier(0.22, 1, 0.36, 1)', backgroundImage: `linear-gradient(to bottom right, ${theme.accentLight}, ${theme.accentDark})` }}
        title="Quick actions"
      >
        <PlusCircle size={26} />
      </button>
    </div>
  );
};

// --- SIDEBAR NAV (click-to-toggle expand) ---
const SIDEBAR_NAV_ITEMS = [
  { id: 'input', label: 'Daily Input', icon: <PlusCircle size={20} /> },
  { id: 'dashboard', label: 'Scrum Board', icon: <Users size={20} /> },
  { id: 'kanban', label: 'Kanban', icon: <KanbanSquare size={20} /> },
  { id: 'analytics', label: 'My Analytics', icon: <Activity size={20} /> },
  { id: 'timeline', label: 'Timeline', icon: <GitCommit size={20} /> },
  { id: 'reports', label: 'Reports', icon: <FileSpreadsheet size={20} /> },
];

const SidebarNav = ({
  activeTab, setActiveTab, isScrumMaster, isAdmin, theme, themeKey, setThemeKey,
  currentUserProfile, usersState, handleLogin, handleChangePin, handleLogout, setPaletteOpen,
  pinned, setPinned, mobileOpen, setMobileOpen,
  serverConnected = true, setShortcutsOpen
}) => {
  const [accountOpen, setAccountOpen] = useState(false);
  const expanded = pinned;

  const items = [
    ...SIDEBAR_NAV_ITEMS,
    ...((isScrumMaster || isAdmin) ? [{ id: 'logs', label: 'Audit Logs', icon: <History size={20} /> }] : []),
    ...(isAdmin ? [{ id: 'admin', label: 'Admin', icon: <UserCog size={20} /> }] : []),
  ];

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm md:hidden animate-in fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={`fixed left-0 top-0 h-screen bg-slate-950 border-r border-slate-800 z-50 flex flex-col transition-all duration-300 ease-out ${
          mobileOpen ? 'translate-x-0 w-64 shadow-2xl' : '-translate-x-full md:translate-x-0'
        } ${expanded ? 'md:w-60 md:shadow-2xl' : 'md:w-16'}`}
      >
        <div className="flex items-center h-16 px-3 border-b border-slate-800 flex-shrink-0 overflow-hidden">
          <button
            onClick={() => setPinned(p => !p)}
            className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ backgroundColor: `${theme.accent}22`, border: `1px solid ${theme.accent}55` }}
            title={expanded ? 'Click to collapse sidebar' : 'Click to expand sidebar'}
          >
            {expanded
              ? <ChevronDown className="h-5 w-5 -rotate-90" style={{ color: theme.accentLight }} />
              : <LayoutDashboard className="h-5 w-5" style={{ color: theme.accentLight }} />
            }
          </button>
          {expanded && (
            <>
              <span className="font-bold text-white ml-3 whitespace-nowrap">ScrumMan</span>
              <button
                onClick={() => setPinned(p => !p)}
                className="ml-auto text-slate-500 hover:text-slate-200 flex-shrink-0 p-1 hidden md:block"
                title="Collapse sidebar"
              >
                <ChevronDown size={14} className="rotate-180" />
              </button>
            </>
          )}
          {mobileOpen && (
            <button
              onClick={() => setMobileOpen(false)}
              className="ml-auto text-slate-400 hover:text-white p-1 md:hidden"
              title="Close menu"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <button
          onClick={() => { setPaletteOpen(true); if (setMobileOpen) setMobileOpen(false); }}
          className="flex items-center gap-3 mx-2 mt-3 px-2.5 py-2 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition-colors flex-shrink-0 overflow-hidden"
          title={!expanded ? "Quick jump" : undefined}
        >
          <Search size={18} className="flex-shrink-0" />
          {(expanded || mobileOpen) && <span className="text-sm whitespace-nowrap">Quick jump</span>}
          {(expanded || mobileOpen) && <kbd className="ml-auto font-mono text-[9px] bg-slate-800 px-1 py-0.5 rounded border border-slate-700 whitespace-nowrap flex-shrink-0">Ctrl K</kbd>}
        </button>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden mt-2 px-2 space-y-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map(item => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveTab(item.id); if (setMobileOpen) setMobileOpen(false); }}
                title={!expanded ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-lg text-sm font-medium transition-colors overflow-hidden ${active ? '' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'}`}
                style={active ? { backgroundColor: `${theme.accent}26`, color: theme.accentLight } : undefined}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                {(expanded || mobileOpen) && <span className="whitespace-nowrap">{item.label}</span>}
              </button>
            );
          })}
        </nav>

      <div className="px-2 py-2.5 border-t border-slate-800 flex-shrink-0 overflow-hidden">
        {expanded && <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold px-2 mb-1.5 whitespace-nowrap">Theme</p>}
        <div className={`flex gap-1.5 px-2 flex-wrap ${expanded ? '' : 'flex-col items-center gap-2'}`}>
          {Object.entries(THEME_PRESETS).map(([key, t]) => (
            <button
              key={key}
              onClick={() => setThemeKey(key)}
              title={t.name}
              className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 flex-shrink-0 ${themeKey === key ? 'border-white' : 'border-transparent'}`}
              style={{ backgroundColor: t.swatch }}
            />
          ))}
        </div>
      </div>

      <div className="px-2 py-2 border-t border-slate-800 flex flex-col gap-1 flex-shrink-0">
        <button
          onClick={() => setShortcutsOpen?.(true)}
          title="Keyboard Shortcuts (?)"
          className="w-full flex items-center gap-3 px-2 py-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 text-xs transition-colors"
        >
          <span className="w-5 h-5 flex items-center justify-center font-bold text-xs bg-slate-800 text-slate-300 rounded border border-slate-700">?</span>
          {(expanded || mobileOpen) && <span>Shortcuts</span>}
          {(expanded || mobileOpen) && <kbd className="ml-auto font-mono text-[9px] bg-slate-800 px-1 py-0.5 rounded border border-slate-700">?</kbd>}
        </button>

        <div className="flex items-center gap-2 px-2 py-1 text-[11px] font-medium text-slate-400">
          <span className={`w-2 h-2 rounded-full shrink-0 ${serverConnected ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]' : 'bg-red-500 animate-pulse'}`} />
          {(expanded || mobileOpen) && (
            <span className="truncate">{serverConnected ? '26.210 Online' : 'Offline'}</span>
          )}
        </div>
      </div>

      <div className="relative px-2 py-2 border-t border-slate-800 flex-shrink-0 overflow-visible">
        <button
          onClick={() => setAccountOpen(o => !o)}
          className="w-full flex items-center gap-3 px-1 py-1.5 rounded-lg hover:bg-slate-800 transition-colors overflow-hidden"
        >
          <Avatar name={currentUserProfile.name} size="xs" online />
          {expanded && (
            <div className="text-left min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{currentUserProfile.name}</p>
              <p className="text-[10px] text-slate-500 truncate font-mono">#{currentUserProfile.id}</p>
            </div>
          )}
          {expanded && <ChevronDown size={14} className="text-slate-500 flex-shrink-0" />}
        </button>

        {accountOpen && (
          <div className="absolute bottom-full left-2 mb-2 w-56 bg-white dark:bg-slate-800 rounded-md shadow-xl py-1 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 z-50">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
              <p className="text-sm font-bold">{currentUserProfile.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{currentUserProfile.team}</p>
            </div>

            {(isAdmin || isScrumMaster) && (
              <>
                <div className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase bg-slate-50 dark:bg-slate-700/50">Switch Account</div>
                <div className="max-h-48 overflow-y-auto">
                  {usersState.filter(u => u.id !== currentUserProfile.id).map(u => (
                    <button
                      key={u.id}
                      onClick={() => { handleLogin(u); setAccountOpen(false); }}
                      className="w-full text-left px-4 py-2 text-sm hover:bg-teal-50 dark:hover:bg-slate-700 flex justify-between"
                    >
                      <span>{u.name}</span>
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-100 dark:border-slate-700 my-1"></div>
              </>
            )}
            <button
              onClick={() => { handleChangePin(currentUserProfile); setAccountOpen(false); }}
              className="w-full text-left px-4 py-2 text-sm text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700/30 flex items-center gap-2"
            >
              <Lock size={14} /> Change PIN
            </button>
            <button
              onClick={handleLogout}
              className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 flex items-center gap-2"
            >
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        )}
      </div>
    </aside>
    </>
  );
};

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
  const mergeSystemData = (incoming) => {
    const inc = incoming || {};
    return {
      ...defaultSystemData,
      ...systemDataRef.current,
      ...inc,
      appConfig: {
        ...defaultSystemData.appConfig,
        ...(systemDataRef.current?.appConfig || {}),
        ...(inc.appConfig || {})
      }
    };
  };

  const normalizeSystemData = (raw) => {
    if (!raw) return null;
    if (Array.isArray(raw)) return raw[raw.length - 1] || null;
    if (raw[SYSTEM_DATA_STORAGE_KEY]) return raw[SYSTEM_DATA_STORAGE_KEY];
    if (raw.value && typeof raw.value === 'object') return raw.value;
    if (raw.data && typeof raw.data === 'object') return raw.data;
    return raw;
  };
  // SERVER SYNC HELPER - Gracefully falls back if backend endpoint doesn't exist
  const syncSystemData = async (payload) => {
    const mergedPayload = mergeSystemData(payload);
    systemDataRef.current = mergedPayload;
    try {
      localStorage.setItem('scrum_system_data_backup', JSON.stringify(mergedPayload));
    } catch (e) {}
    try {
      await fetch(`${PROFILE_BACKEND_URL}/api/system-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...mergedPayload,
          [SYSTEM_DATA_STORAGE_KEY]: mergedPayload
        })
      });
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
        const res = await fetch(`${PROFILE_BACKEND_URL}/api/daily-status`);


        if (!res.ok) throw new Error("Failed to fetch data");
        const data = await res.json();
        setStatusData(data);
        setDbError(null);
      } catch (err) {
        console.error("Fetch error:", err); // Log the actual error for debugging
        setDbError("Could not connect to database server at " + PROFILE_BACKEND_URL);
      }
    };

    const fetchSystemData = async () => {
      try { // Attempt to fetch from the server
        const res = await fetch(`${PROFILE_BACKEND_URL}/api/system-data`);
        let normalized = null;
        if (res.ok) {
          const rawData = await res.json();
          normalized = normalizeSystemData(rawData);
        }

        if (!normalized || Object.keys(normalized).length === 0) { // If server data is empty, try local backup
          const localBackup = localStorage.getItem('scrum_system_data_backup');
          if (localBackup) normalized = JSON.parse(localBackup);
        } else {
          // Prevent server restart from wiping out SM assignment
          const localBackupStr = localStorage.getItem('scrum_system_data_backup');
          if (localBackupStr) {
            const localBackup = JSON.parse(localBackupStr);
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

        systemDataRef.current = mergeSystemData(merged);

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
        const localBackup = localStorage.getItem('scrum_system_data_backup');
        if (localBackup) {
          const normalized = JSON.parse(localBackup);
          const merged = {
            ...defaultSystemData,
            ...normalized,
            appConfig: {
              ...defaultSystemData.appConfig,
              ...(normalized?.appConfig || {})
            }
          };
          systemDataRef.current = mergeSystemData(merged);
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
    }; // End of fetchSystemData

    fetchStatuses();
    fetchSystemData();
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

const ErrorScreen = ({ title, message }) => (
  <div className="flex h-screen items-center justify-center bg-slate-50 text-slate-500 flex-col gap-4 p-4">
    <AlertTriangle size={48} className="text-red-500" />
    <div className="text-center max-w-lg bg-white p-6 rounded-xl shadow-lg border-l-4 border-red-500">
      <p className="font-bold text-slate-800 text-xl mb-2">{title}</p>
      <p className="text-sm text-slate-600">{message}</p>
    </div>
  </div>
);

const getDraftKey = (userId, date) => `scrum_draft_${userId}_${date}`;

// --- PREMIUM UI PRIMITIVES ---

// Deterministic color for an avatar, derived from the name so the same person
// always gets the same color across every view.
const AVATAR_PALETTE = [
  { bg: 'bg-teal-500', ring: 'ring-teal-500/30' },
  { bg: 'bg-cyan-500', ring: 'ring-cyan-500/30' },
  { bg: 'bg-violet-500', ring: 'ring-violet-500/30' },
  { bg: 'bg-fuchsia-500', ring: 'ring-fuchsia-500/30' },
  { bg: 'bg-rose-500', ring: 'ring-rose-500/30' },
  { bg: 'bg-amber-500', ring: 'ring-amber-500/30' },
  { bg: 'bg-lime-500', ring: 'ring-lime-500/30' },
  { bg: 'bg-sky-500', ring: 'ring-sky-500/30' },
];
const getAvatarColor = (name = '') => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
};
const getInitials = (name = '') => name.trim().split(/\s+/).map(p => p[0]).slice(0, 2).join('').toUpperCase();

const AVATAR_SIZES = { xs: 'w-6 h-6 text-[10px]', sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-14 h-14 text-lg' };
const Avatar = ({ name, size = 'sm', online = null, className = '' }) => {
  const color = getAvatarColor(name);
  return (
    <div className={`relative inline-flex flex-shrink-0 ${className}`}>
      <div className={`${AVATAR_SIZES[size]} ${color.bg} rounded-full flex items-center justify-center text-white font-bold ring-2 ${color.ring} shadow-sm`}>
        {getInitials(name)}
      </div>
      {online !== null && (
        <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-800 ${online ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      )}
    </div>
  );
};

// Animates a number counting up from its previous value whenever it changes.
const AnimatedCounter = ({ value, duration = 800, decimals = 0, suffix = '' }) => {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);
  useEffect(() => {
    const from = fromRef.current;
    const to = Number(value) || 0;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out cubic
      setDisplay(from + (to - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{display.toFixed(decimals)}{suffix}</>;
};

// Animated SVG ring, e.g. for "Overall Team Progress".
const CircularProgress = ({ percent, size = 96, stroke = 9, color = '#0d9488', trackColor = 'rgba(148,163,184,0.2)', label }) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-bold text-slate-800 dark:text-white"><AnimatedCounter value={clamped} suffix="%" /></span>
        {label && <span className="text-[9px] uppercase tracking-wide text-slate-400 font-semibold">{label}</span>}
      </div>
    </div>
  );
};

// Tiny inline trend line — no library needed, just an SVG polyline.
const Sparkline = ({ values, width = 80, height = 24, color = '#0d9488' }) => {
  if (!values || values.length < 2) return <div style={{ width, height }} />;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - ((v - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={width} cy={height - ((values[values.length - 1] - min) / range) * height} r="2.5" fill={color} />
    </svg>
  );
};

// Lightweight, dependency-free confetti burst. Appends a handful of animated
// squares to the body and removes them once the animation finishes.
const fireConfetti = () => {
  const colors = ['#0d9488', '#22d3ee', '#f59e0b', '#ec4899', '#8b5cf6', '#34d399'];
  const count = 40;
  const container = document.createElement('div');
  container.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:10001;overflow:hidden;';
  document.body.appendChild(container);

  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    const size = 6 + Math.random() * 6;
    const startX = 50 + (Math.random() * 40 - 20);
    const drift = (Math.random() * 200 - 100);
    const duration = 1.4 + Math.random() * 1;
    const delay = Math.random() * 0.2;
    const rotation = Math.random() * 720 - 360;
    piece.style.cssText = `
      position:absolute; top:-5%; left:${startX}%;
      width:${size}px; height:${size}px;
      background:${colors[i % colors.length]};
      border-radius:${Math.random() > 0.5 ? '50%' : '2px'};
      opacity:0.95;
      transform: translateY(0) rotate(0deg);
      animation: confettiFall ${duration}s cubic-bezier(0.35,0.6,0.6,1) ${delay}s forwards;
      --drift: ${drift}px; --rot: ${rotation}deg;
    `;
    container.appendChild(piece);
  }

  if (!document.getElementById('confetti-keyframes')) {
    const style = document.createElement('style');
    style.id = 'confetti-keyframes';
    style.textContent = `
      @keyframes confettiFall {
        to { transform: translateY(105vh) translateX(var(--drift)) rotate(var(--rot)); opacity: 0.3; }
      }
    `;
    document.head.appendChild(style);
  }

  setTimeout(() => container.remove(), 2800);
};

const STAT_CARD_THEMES = {
  blue: { grad: 'from-blue-500 to-cyan-500', icon: 'text-blue-500 dark:text-blue-400', value: 'text-blue-700 dark:text-blue-300' },
  green: { grad: 'from-emerald-500 to-teal-500', icon: 'text-emerald-500 dark:text-emerald-400', value: 'text-emerald-700 dark:text-emerald-300' },
  orange: { grad: 'from-orange-500 to-amber-500', icon: 'text-orange-500 dark:text-orange-400', value: 'text-orange-700 dark:text-orange-300' },
  red: { grad: 'from-rose-500 to-red-500', icon: 'text-red-500 dark:text-red-400', value: 'text-red-700 dark:text-red-300' },
};

const GlassStatCard = ({ icon, label, value, valueSuffix = '', subLabel, trend, trendSuffix, theme = 'blue', decimals = 0, invertTrend = false }) => {
  const t = STAT_CARD_THEMES[theme] || STAT_CARD_THEMES.blue;
  const isGood = typeof trend === 'number' && (invertTrend ? trend < 0 : trend > 0);
  const trendUp = typeof trend === 'number' && trend > 0;
  const resolvedTrendSuffix = trendSuffix !== undefined ? trendSuffix : valueSuffix;
  return (
    <div className={`relative rounded-2xl p-[1.5px] bg-gradient-to-br ${t.grad} shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group`}>
      <div className="h-full w-full rounded-[15px] bg-white/80 dark:bg-slate-800/70 backdrop-blur-md p-5">
        <div className="flex items-center justify-between">
          <p className={`text-xs font-semibold uppercase tracking-wide flex items-center gap-1.5 ${t.icon}`}>{icon} {label}</p>
          {typeof trend === 'number' && trend !== 0 && (
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 ${isGood ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'}`}>
              {trendUp ? '▲' : '▼'} {Math.abs(trend).toFixed(decimals)}{resolvedTrendSuffix}
            </span>
          )}
        </div>
        <div className="flex items-end gap-2 mt-3">
          <div className={`text-3xl font-bold ${t.value}`}><AnimatedCounter value={value} decimals={decimals} suffix={valueSuffix} /></div>
        </div>
        {subLabel && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subLabel}</p>}
      </div>
    </div>
  );
};

// --- VIEW 1: Input Status ---
function InputView({ currentUserProfile, existingData, customProjects, setCustomProjects, setStatusData, recordAudit, showConfirm, showNotification }) {
  const [inputDate, setInputDate] = useState(getTodayString());
  const [loading, setLoading] = useState(true);
  const [isDirty, setIsDirty] = useState(false);

  const { isDayStartOpen, isDayEndOpen } = checkTimeWindows(inputDate);
  const [earlyActualsUnlocked, setEarlyActualsUnlocked] = useState(false);
  const effectiveIsDayEndOpen = isDayEndOpen || earlyActualsUnlocked;

  const existingEntry = existingData.find(d => d.date === inputDate && d.userId === currentUserProfile.id);
  const previousEntry = existingData.filter(d => d.userId === currentUserProfile.id && d.date < inputDate).sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  const isUpdateMode = !!existingEntry;
  const isOnLeave = existingEntry?.status === 'LEAVE';

  const isKarthika = currentUserProfile.name === 'Karthika S';
  const [showNextDay, setShowNextDay] = useState(false);

  const [formData, setFormData] = useState({
    yesterdayWork: [],
    todayPlan: [],
    todayActuals: [],
    nextDayPlan: []
  });

  const planTotalMinutes = useMemo(() => {
    return (formData.todayPlan || []).reduce((acc, t) => {
      const h = parseFloat(t.hours) || 0;
      const m = parseFloat(t.minutes) || 0;
      return acc + Math.round(h * 60 + m);
    }, 0);
  }, [formData.todayPlan]);

  const actualTotalMinutes = useMemo(() => {
    return (formData.todayActuals || []).reduce((acc, t) => {
      const h = parseFloat(t.hours) || 0;
      const m = parseFloat(t.minutes) || 0;
      return acc + Math.round(h * 60 + m);
    }, 0);
  }, [formData.todayActuals]);

  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [draftRestored, setDraftRestored] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const shiftInputDate = (deltaDays) => {
    const d = new Date(inputDate);
    d.setDate(d.getDate() + deltaDays);
    const newDateStr = d.toISOString().split('T')[0];
    if (newDateStr <= getTodayString()) {
      setInputDate(newDateStr);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const form = document.getElementById('daily-status-form');
        if (form) {
          e.preventDefault();
          form.requestSubmit();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const allProjectOptions = useMemo(() => {
    const base = [...PROJECT_OPTIONS];
    const custom = (customProjects || []).filter(p => !base.includes(p));
    const othersIdx = base.indexOf('Others');
    if (othersIdx > -1) {
      base.splice(othersIdx, 0, ...custom);
      return base;
    }
    return [...base, ...custom];
  }, [customProjects]);

  const createTaskItem = (section) => ({
    task: '',
    project: '',
    customProject: '',
    hours: '0',
    minutes: '0',
    priority: 'Medium',
    status: section === 'todayActuals' ? 'Completed' : undefined,
    isBlocked: false,
    blockerReason: '',
    jiraId: ''
  });

  const normalizeProjectValue = (project, customProject) => {
    if (project === 'Others') return customProject.trim() || 'Others';
    return project || '';
  };

  const handleTaskPaste = (section, index, event) => {
    const pastedText = event.clipboardData.getData('text');
    const items = parseTaskListFromText(pastedText);
    if (items.length <= 1) return;

    event.preventDefault();
    setIsDirty(true);
    const currentSection = [...formData[section]];
    currentSection[index].task = items[0];
    const newTasks = items.slice(1).map(() => createTaskItem(section));
    newTasks.forEach((task, idx) => {
      task.task = items[idx + 1];
    });
    const newSection = [...currentSection.slice(0, index + 1), ...newTasks, ...currentSection.slice(index + 1)];
    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
  };

  useEffect(() => {
    setIsDirty(false);
    setLoading(true);
  }, [inputDate]);

  useEffect(() => {
    if (isDirty) return;

    const parseTime = (timeStr) => {
      if (!timeStr) return { hours: '0', minutes: '0' };
      const str = String(timeStr).trim().toLowerCase();
      let h = '0'; let m = '0';
      const hMatch = str.match(/(\d+(\.\d+)?)\s*h/);
      const mMatch = str.match(/(\d+(\.\d+)?)\s*m/);
      if (hMatch) h = hMatch[1];
      if (mMatch) m = mMatch[1];
      if (!hMatch && !mMatch && /^\d+(\.\d+)?$/.test(str)) h = str;
      return { hours: h, minutes: m };
    };

    const formatLoadedTask = (t, isActuals = false) => {
      const parsedTime = parseTime(isActuals ? (t.actualTime || t.time) : t.time);
      const isKnownProject = allProjectOptions.includes(t.project);
      return {
        ...t,
        hours: parsedTime.hours,
        minutes: parsedTime.minutes,
        project: isKnownProject ? t.project : (t.project ? 'Others' : ''),
        customProject: !isKnownProject && t.project ? t.project : '',
        jiraId: t.jiraId || extractJiraId(t.task),
        isBlocked: !!(t.blockerReason && t.blockerReason.trim().length > 0)
      };
    };

    if (existingEntry) {
      setFormData({
        yesterdayWork: (existingEntry.yesterdayWork || []).map(t => formatLoadedTask(t, false)),
        todayPlan: (existingEntry.todayPlan || []).map(t => formatLoadedTask(t, false)),
        todayActuals: existingEntry.todayActuals?.length > 0
          ? existingEntry.todayActuals.map(t => formatLoadedTask(t, true))
          : (existingEntry.todayPlan || []).map(p => ({
            ...formatLoadedTask(p, false),
            status: 'Completed',
            isBlocked: false,
            blockerReason: ''
          })),
        nextDayPlan: (existingEntry.nextDayPlan || []).map(t => formatLoadedTask(t, false))
      });
      setShowNextDay(!!existingEntry.nextDayPlan && existingEntry.nextDayPlan.length > 0);
    } else {
      const draftRaw = (() => {
        try { return localStorage.getItem(getDraftKey(currentUserProfile.id, inputDate)); }
        catch { return null; }
      })();
      const draft = draftRaw ? (() => { try { return JSON.parse(draftRaw); } catch { return null; } })() : null;

      if (draft) {
        setFormData(draft);
        setShowNextDay(!!draft.nextDayPlan && draft.nextDayPlan.length > 0 && draft.nextDayPlan.some(t => (t.task || '').trim()));
        setDraftRestored(true);
        setLoading(false);
        return;
      }
      setDraftRestored(false);

      const prevActuals = previousEntry?.todayActuals?.length > 0
        ? previousEntry.todayActuals
        : (previousEntry?.todayPlan || []);
      const autoYesterday = prevActuals
        .filter((task) => (task.task || '').trim())
        .map((t) => ({
          ...formatLoadedTask(t, true),
          status: 'Completed',
          isBlocked: false,
          blockerReason: ''
        }));

      const autoToday = (previousEntry?.nextDayPlan || [])
        .filter(task => (task.task || '').trim())
        .map(t => formatLoadedTask(t, false));

      setFormData({
        yesterdayWork: autoYesterday.length > 0 ? autoYesterday : [createTaskItem('yesterdayWork')],
        todayPlan: autoToday.length > 0 ? autoToday : [createTaskItem('todayPlan')],
        todayActuals: [],
        nextDayPlan: existingEntry?.nextDayPlan?.length > 0 ? existingEntry.nextDayPlan.map(t => formatLoadedTask(t, false)) : [createTaskItem('nextDayPlan')]
      });
      setShowNextDay(false);
    }
    setLoading(false);
  }, [existingEntry, previousEntry, currentUserProfile.id, inputDate, isDirty, allProjectOptions, reloadTick]);

  // --- DRAFT AUTO-SAVE ---
  // While the user is actively editing an unsubmitted entry, quietly persist the form
  // to localStorage every couple of seconds so a refresh/crash doesn't lose their typing.
  useEffect(() => {
    if (!isDirty || isUpdateMode || loading) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(getDraftKey(currentUserProfile.id, inputDate), JSON.stringify(formData));
      } catch { /* storage unavailable — silently skip */ }
    }, 1500);
    return () => clearTimeout(timer);
  }, [formData, isDirty, isUpdateMode, loading, currentUserProfile.id, inputDate]);

  const handleTaskChange = (section, index, field, value) => {
    setIsDirty(true);
    const newSection = [...formData[section]];
    newSection[index][field] = value;
    if (field === 'task') {
      newSection[index].jiraId = extractJiraId(value);
    }
    if (field === 'project' && value !== 'Others') {
      newSection[index].customProject = '';
    }

    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
  };

  const addTask = (section) => {
    setIsDirty(true);
    const newSection = [...formData[section], createTaskItem(section)];
    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
  };

  const removeTask = (section, index) => {
    if (formData[section].length <= 1) {
      showNotification('error', "You must have at least one task in this section.");
      return;
    }
    setIsDirty(true);
    const newSection = formData[section].filter((_, i) => i !== index);
    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
  };

  const duplicateTask = (section, index) => {
    setIsDirty(true);
    const taskToClone = { ...formData[section][index] };
    const newSection = [
      ...formData[section].slice(0, index + 1),
      taskToClone,
      ...formData[section].slice(index + 1)
    ];
    let newFormData = { ...formData, [section]: newSection };
    if (section === 'todayPlan' && !effectiveIsDayEndOpen) {
      newFormData.todayActuals = newSection.map(p => ({ ...p, status: 'Completed', isBlocked: false, blockerReason: '' }));
    }
    setFormData(newFormData);
    showNotification('info', 'Task duplicated');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isDayStartOpen && !effectiveIsDayEndOpen) {
      showNotification('error', "Status window is closed. You can submit only during allowed day-start/day-end timings.");
      return;
    }
    const blockedWithoutReason = formData.todayActuals.some(
      (task) => task.isBlocked && !(task.blockerReason || '').trim()
    );
    if (blockedWithoutReason) {
      showNotification('error', "Please provide a blocker reason for all checked blocked tasks before saving.");
      return;
    }
    const confirmed = await showConfirm(`Are you sure you want to submit your status for ${formatDate(inputDate)}?`, 'Submit Status');
    if (!confirmed) return;

    setSubmitting(true);
    setMessage(null);
    const now = new Date().toISOString();

    const formatSavedTask = (t, isActuals = false) => {
      const finalProject = normalizeProjectValue(t.project, t.customProject);
      const payload = {
        task: t.task,
        project: finalProject,
        priority: t.priority,
        status: t.status || 'Completed',
        blockerReason: t.isBlocked ? t.blockerReason : '',
        jiraId: t.jiraId || extractJiraId(t.task)
      };
      const h = parseFloat(t.hours || 0);
      const m = parseInt(t.minutes || 0, 10);
      const timeStrParts = [];
      if (h > 0) timeStrParts.push(`${h}h`);
      if (m > 0) timeStrParts.push(`${m}m`);
      const finalTimeStr = timeStrParts.length > 0 ? timeStrParts.join(' ') : '0h';

      if (isActuals) payload.actualTime = finalTimeStr;
      else payload.time = finalTimeStr;

      return payload;
    };

    const newCustomProjects = new Set(customProjects || []);
    const checkCustom = (t) => {
      if (t.project === 'Others' && t.customProject?.trim()) newCustomProjects.add(t.customProject.trim());
      else if (t.project && !allProjectOptions.includes(t.project)) newCustomProjects.add(t.project.trim());
    };
    formData.yesterdayWork.forEach(checkCustom);
    formData.todayPlan.forEach(checkCustom);
    formData.todayActuals.forEach(checkCustom);
    if (isKarthika && showNextDay) formData.nextDayPlan.forEach(checkCustom);
    if (newCustomProjects.size > (customProjects || []).length) {
      setCustomProjects(Array.from(newCustomProjects));
    }

    try {
      const payload = {
        id: isUpdateMode ? existingEntry.id : generateId(),
        userId: currentUserProfile.id,
        userName: currentUserProfile.name,
        team: currentUserProfile.team,
        date: inputDate,
        yesterdayWork: formData.yesterdayWork.map(t => formatSavedTask(t, false)),
        todayPlan: formData.todayPlan.map(t => formatSavedTask(t, false)),
        todayActuals: isUpdateMode ? formData.todayActuals.map(t => formatSavedTask(t, true)) : [],
        nextDayPlan: (isKarthika && showNextDay) ? formData.nextDayPlan.map(t => formatSavedTask(t, false)) : undefined,
        approved: false,
        updatedAt: now
      };

      if (!isUpdateMode) payload.createdAt = now;

      const res = await fetch(`${PROFILE_BACKEND_URL}/api/daily-status`, {
        method: 'POST', // Use PUT for updates, POST for new creation
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error("Server rejected the save");

      if (isUpdateMode) {
        setStatusData(prev => prev.map(record => record.id === payload.id ? payload : record));
        recordAudit({
          userName: currentUserProfile.name,
          action: 'Updated Status',
          targetDate: payload.date,
          details: `Updated status with ${payload.todayPlan.length} plan item(s) and ${payload.todayActuals.length} actual item(s).`
        });
      } else {
        setStatusData(prev => [payload, ...prev]);
        recordAudit({ // Audit for new submission
          userName: currentUserProfile.name,
          action: 'Submitted New Status',
          targetDate: payload.date,
          details: `Submitted status with ${payload.todayPlan.length} plan item(s).`
        });
      }

      setIsDirty(false);
      try { localStorage.removeItem(getDraftKey(currentUserProfile.id, inputDate)); } catch { /* ignore */ }
      showNotification('success', 'Status Saved Successfully!');
      fireConfetti();
    } catch (err) { // Catch and display any errors during submission
      console.error(err);
      showNotification('error', 'Failed to save status: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Ctrl/Cmd+S triggers the same save flow as the Save button.
  useEffect(() => {
    const onShortcutSave = () => handleSubmit({ preventDefault: () => {} });
    window.addEventListener('scrumman:save', onShortcutSave);
    return () => window.removeEventListener('scrumman:save', onShortcutSave);
  });

  if (loading) return <div>Loading...</div>;

  if (isOnLeave) {
    return (
      <div className="max-w-xl mx-auto mt-20 text-center p-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg border-2 border-amber-100 dark:border-amber-900/50 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <Coffee size={64} className="mx-auto text-amber-500 mb-4" />
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">You are marked as On Leave</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2">Enjoy your time off! No status updates required for this day.</p>
      </div>
    );
  }

  // Expanded Container Width
  return (
    <div className="max-w-7xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      {draftRestored && (
        <div className="mb-4 flex items-center justify-between gap-3 bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800/50 text-teal-800 dark:text-teal-300 text-sm rounded-lg px-4 py-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
          <span className="flex items-center gap-2"><RefreshCw size={14} /> Restored your unsaved draft for this day.</span>
          <button
            onClick={() => {
              try { localStorage.removeItem(getDraftKey(currentUserProfile.id, inputDate)); } catch { /* ignore */ }
              setDraftRestored(false);
              setReloadTick(t => t + 1); // forces the load effect to re-run and fall back to normal defaults
            }}
            className="text-xs font-semibold underline underline-offset-2 hover:text-teal-900 dark:hover:text-teal-200 flex-shrink-0"
          >
            Discard draft
          </button>
        </div>
      )}
      <div className="bg-white dark:bg-slate-800 shadow-xl rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
        <div className="bg-slate-50 dark:bg-slate-700/50 px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
              {isUpdateMode ? <Clock className="text-amber-600" /> : <CalendarCheck className="text-teal-600" />}
              {isUpdateMode ? 'Update Status' : 'New Status Entry'}
            </h2>
            <div className="flex items-center gap-1.5 mt-2 flex-wrap">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Date:</span>
              <button
                type="button"
                onClick={() => shiftInputDate(-1)}
                className="p-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                title="Previous day"
              >
                <ChevronLeft size={14} />
              </button>
              <input
                type="date"
                value={inputDate}
                onChange={(e) => setInputDate(e.target.value)}
                max={getTodayString()}
                className="border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-teal-500 transition-colors"
              />
              <button
                type="button"
                onClick={() => setInputDate(getTodayString())}
                className={`px-2 py-0.5 rounded text-xs font-semibold transition-colors ${
                  inputDate === getTodayString()
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                disabled={inputDate >= getTodayString()}
                onClick={() => shiftInputDate(1)}
                className="p-1 rounded bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                title="Next day"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
          <span className="text-sm font-medium bg-slate-200 dark:bg-slate-600 px-3 py-1 rounded-full text-slate-700 dark:text-slate-100">{currentUserProfile.name}</span>
        </div>

        <form onSubmit={handleSubmit} id="daily-status-form" className="p-6 space-y-8">
          {/* Daily Workday Target Progress Meter */}
          {(() => {
            const targetMinutes = 480; // 8 hours standard
            const activeMinutes = isUpdateMode ? actualTotalMinutes : planTotalMinutes;
            const progressPct = Math.min(Math.round((activeMinutes / targetMinutes) * 100), 100);
            const diffMinutes = activeMinutes - targetMinutes;
            return (
              <div className="bg-slate-50 dark:bg-slate-700/40 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Clock size={16} className="text-teal-600 dark:text-teal-400" />
                    <span className="font-bold text-slate-700 dark:text-slate-200">
                      {isUpdateMode ? 'Daily Logged Progress' : 'Planned Hours Progress'}:
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white text-sm">
                      {(activeMinutes / 60).toFixed(1)}h / 8.0h
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {activeMinutes < targetMinutes ? (
                      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/40 px-2.5 py-0.5 rounded-full">
                        {Math.floor((targetMinutes - activeMinutes) / 60)}h {(targetMinutes - activeMinutes) % 60}m remaining
                      </span>
                    ) : activeMinutes === targetMinutes ? (
                      <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/40 px-2.5 py-0.5 rounded-full">
                        ✓ 8.0h Workday Complete
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/40 px-2.5 py-0.5 rounded-full">
                        +{Math.floor(diffMinutes / 60)}h {diffMinutes % 60}m Overtime
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      (Press <kbd className="px-1 py-0.5 bg-slate-200 dark:bg-slate-800 rounded text-[10px] font-mono">Ctrl+Enter</kbd> to save)
                    </span>
                  </div>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden">
                  <div
                    className={`h-2.5 rounded-full transition-all duration-500 ${
                      activeMinutes < targetMinutes
                        ? 'bg-amber-500'
                        : activeMinutes === targetMinutes
                        ? 'bg-emerald-500'
                        : 'bg-blue-600'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            );
          })()}
          {message && (
            <div className={`p-4 rounded-lg text-sm font-medium flex items-center gap-2 ${message.type === 'success' ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800' : 'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'}`}>
              {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
              {message.text}
            </div>
          )}

          <div className={`space-y-4 rounded-2xl p-6 border-2 shadow-md transition-all duration-300 hover:scale-[1.01] card-elevation ${!isDayStartOpen ? 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700 opacity-70' : 'bg-gradient-to-br from-blue-50 to-blue-50/50 dark:from-blue-900/10 dark:to-slate-900/20 border-blue-200 dark:border-blue-800/40'}`}>
            <div className="flex items-center justify-between border-b border-slate-300 dark:border-slate-600 pb-2">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                1. Day Start Plan
                {!isDayStartOpen && <span className="text-xs bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 px-2 py-0.5 rounded flex items-center gap-1"><Lock size={10} /> Locked</span>}
              </h3>
              {isDayStartOpen && <button type="button" onClick={() => addTask('yesterdayWork')} className="inline-flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-bold hover:bg-blue-50 dark:hover:bg-blue-900/20 px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95"><PlusCircle size={16} /> Add Task</button>}
            </div>

            <div className="flex items-center justify-between mt-2 flex-wrap gap-2">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Yesterday's Work</p>
              {previousEntry?.todayPlan?.length > 0 && isDayStartOpen && (
                <button
                  type="button"
                  onClick={() => {
                    const prevTasks = previousEntry.todayPlan
                      .filter(t => (t.task || '').trim())
                      .map(t => ({
                        ...t,
                        hours: t.hours || '0',
                        minutes: t.minutes || '0',
                        priority: t.priority || 'Medium',
                        status: 'Completed',
                        isBlocked: false,
                        blockerReason: ''
                      }));
                    if (prevTasks.length > 0) {
                      setIsDirty(true);
                      setFormData(prev => ({ ...prev, yesterdayWork: prevTasks }));
                      showNotification('success', `Copied ${prevTasks.length} task(s) from previous plan.`);
                    }
                  }}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 px-2.5 py-1 rounded-md font-semibold flex items-center gap-1.5 transition-colors"
                  title="Populate yesterday's work from your previous day's plan"
                >
                  <Copy size={12} /> Copy from Yesterday's Plan
                </button>
              )}
            </div>
            {formData.yesterdayWork.map((item, idx) => {
              const isLeaveTask = item.task && /\b(leave|pto|sick)\b/i.test(item.task);
              return (
                <div key={idx} className="flex flex-wrap items-start gap-3 bg-white dark:bg-slate-800 p-3 rounded border border-slate-200 dark:border-slate-700 animate-in slide-in-from-left-4 duration-300">
                  <AutoResizeTextarea disabled={!isDayStartOpen} placeholder="What did you finish?" value={item.task} onPaste={(e) => handleTaskPaste('yesterdayWork', idx, e)} onChange={(e) => handleTaskChange('yesterdayWork', idx, 'task', e.target.value)} className={`flex-1 min-w-[260px] md:min-w-[320px] ${inputBase}`} required />
                  {!isLeaveTask && (
                activeProfileKey !== 'new_hires' && (
                  <>
                    <select disabled={!isDayStartOpen} value={item.project} onChange={(e) => handleTaskChange('yesterdayWork', idx, 'project', e.target.value)} className={`w-32 ${inputBase}`} required>
                      <option value="" disabled>Select project</option>
                      {allProjectOptions.map((projectName) => <option key={projectName} value={projectName}>{projectName}</option>)}
                    </select>
                    {item.project === 'Others' && (
                      <input
                        disabled={!isDayStartOpen}
                        type="text"
                        value={item.customProject}
                        onChange={(e) => handleTaskChange('yesterdayWork', idx, 'customProject', e.target.value)}
                        placeholder="Specify project"
                        className={`w-40 ${inputBase}`}
                        required
                      />
                    )}
                  </>
                )
                  )}
                  {(item.jiraId || item.task.toUpperCase().includes('JIRA')) && (
                    <input
                      type="text"
                      disabled={!isDayStartOpen}
                      placeholder="JIRA ID (e.g., ABC-123)"
                      value={item.jiraId || ''}
                      onChange={(e) => handleTaskChange('yesterdayWork', idx, 'jiraId', e.target.value.toUpperCase())}
                      className={`w-28 text-xs placeholder:text-slate-400 text-center text-slate-700 dark:text-slate-200 ${inputBase}`}
                      title="Automatically detected from task text or enter manually"
                    />
                  )}
                  {!isLeaveTask && (
                    <TimeInput hours={item.hours} minutes={item.minutes} onHoursChange={(e) => handleTaskChange('yesterdayWork', idx, 'hours', e.target.value)} onMinutesChange={(e) => handleTaskChange('yesterdayWork', idx, 'minutes', e.target.value)} disabled={!isDayStartOpen} />
                  )}
                  <select disabled={!isDayStartOpen} value={item.priority || 'Medium'} onChange={(e) => handleTaskChange('yesterdayWork', idx, 'priority', e.target.value)} className={`w-28 min-w-[105px] ${inputBase}`}>
                    <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
                  </select>
                  {isDayStartOpen && (
                    <div className="ml-auto shrink-0 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => duplicateTask('yesterdayWork', idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors"
                        title="Duplicate task"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTask('yesterdayWork', idx)}
                        className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        title="Remove task"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}

            <div className="flex justify-between items-center mt-4 border-t border-slate-200 dark:border-slate-700 pt-4 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Today's Plan</p>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-300">
                  Planned: {Math.floor(planTotalMinutes / 60)}h {planTotalMinutes % 60}m
                </span>
              </div>
              {isDayStartOpen && <button type="button" onClick={() => addTask('todayPlan')} className="inline-flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-bold hover:bg-blue-50 dark:hover:bg-blue-900/20 px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95"><PlusCircle size={16} /> Add Plan Item</button>}
            </div>
            {formData.todayPlan.map((item, idx) => {
              const isLeaveTask = item.task && /\b(leave|pto|sick)\b/i.test(item.task);
              return (
                <div key={idx} className="flex flex-wrap items-start gap-3 bg-white dark:bg-slate-800 p-3 rounded border border-slate-200 dark:border-slate-700 animate-in slide-in-from-left-4 duration-300">
                  <AutoResizeTextarea disabled={!isDayStartOpen} placeholder="Planned task..." value={item.task} onPaste={(e) => handleTaskPaste('todayPlan', idx, e)} onChange={(e) => handleTaskChange('todayPlan', idx, 'task', e.target.value)} className={`flex-1 min-w-[260px] md:min-w-[320px] ${inputBase}`} required />
                  {!isLeaveTask && (
                activeProfileKey !== 'new_hires' && (
                  <>
                    <select disabled={!isDayStartOpen} value={item.project} onChange={(e) => handleTaskChange('todayPlan', idx, 'project', e.target.value)} className={`w-32 ${inputBase}`} required>
                      <option value="" disabled>Select project</option>
                      {allProjectOptions.map((projectName) => <option key={projectName} value={projectName}>{projectName}</option>)}
                    </select>
                    {item.project === 'Others' && (
                      <input
                        disabled={!isDayStartOpen}
                        type="text"
                        value={item.customProject}
                        onChange={(e) => handleTaskChange('todayPlan', idx, 'customProject', e.target.value)}
                        placeholder="Specify project"
                        className={`w-40 ${inputBase}`}
                        required
                      />
                    )}
                  </>
                )
                  )}
                  {(item.jiraId || item.task.toUpperCase().includes('JIRA')) && (
                    <input
                      type="text"
                      disabled={!isDayStartOpen}
                      placeholder="JIRA ID (e.g., ABC-123)"
                      value={item.jiraId || ''}
                      onChange={(e) => handleTaskChange('todayPlan', idx, 'jiraId', e.target.value.toUpperCase())}
                      className={`w-28 text-xs placeholder:text-slate-400 text-center text-slate-700 dark:text-slate-200 ${inputBase}`}
                      title="Automatically detected from task text or enter manually"
                    />
                  )}
                  {!isLeaveTask && (
                    <TimeInput hours={item.hours} minutes={item.minutes} onHoursChange={(e) => handleTaskChange('todayPlan', idx, 'hours', e.target.value)} onMinutesChange={(e) => handleTaskChange('todayPlan', idx, 'minutes', e.target.value)} disabled={!isDayStartOpen} />
                  )}
                  <select disabled={!isDayStartOpen} value={item.priority || 'Medium'} onChange={(e) => handleTaskChange('todayPlan', idx, 'priority', e.target.value)} className={`w-28 min-w-[105px] ${inputBase}`}>
                    <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
                  </select>
                  {isDayStartOpen && (
                    <div className="ml-auto shrink-0 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => duplicateTask('todayPlan', idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors"
                        title="Duplicate task"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTask('todayPlan', idx)}
                        className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        title="Remove task"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {isUpdateMode && (
            <div className={`space-y-4 rounded-2xl p-6 border-2 shadow-md transition-all duration-300 hover:scale-[1.01] card-elevation ${!effectiveIsDayEndOpen ? 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-700 opacity-70' : 'bg-gradient-to-br from-green-50 to-green-50/50 dark:from-green-900/10 dark:to-slate-900/20 border-green-200 dark:border-green-800/40'}`}>
              <div className="flex items-center justify-between border-b border-slate-300 dark:border-slate-600 pb-2 flex-wrap gap-2">
                <div className="flex items-center gap-3 flex-wrap">
                  <h3 className="text-lg font-bold text-green-900 dark:text-green-400 flex items-center gap-2">
                    2. Day End Actuals
                  </h3>
                  {!isDayEndOpen && !earlyActualsUnlocked && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded flex items-center gap-1 font-medium">
                        <Clock size={11} /> Opens at 5 PM
                      </span>
                      <button
                        type="button"
                        onClick={() => setEarlyActualsUnlocked(true)}
                        className="text-xs text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-900/30 border border-teal-200 dark:border-teal-800 px-2.5 py-1 rounded-md font-semibold flex items-center gap-1 hover:bg-teal-100 transition-colors"
                        title="Unlock early if completing shift or logging work before 5 PM"
                      >
                        ⚡ Unlock Early Entry
                      </button>
                    </div>
                  )}
                  {earlyActualsUnlocked && !isDayEndOpen && (
                    <span className="text-xs bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-300 px-2 py-0.5 rounded flex items-center gap-1 font-medium">
                      ⚡ Early Entry Unlocked
                    </span>
                  )}
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-green-100 dark:bg-green-900/40 text-green-800 dark:text-green-300">
                    Logged: {Math.floor(actualTotalMinutes / 60)}h {actualTotalMinutes % 60}m
                  </span>
                </div>
                {effectiveIsDayEndOpen && <button type="button" onClick={() => addTask('todayActuals')} className="inline-flex items-center gap-2 text-sm text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 font-medium hover:bg-green-50 dark:hover:bg-green-900/20 px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95"><PlusCircle size={16} /> Add Actual Item</button>}
              </div>

              {formData.todayActuals.map((item, idx) => {
                const isLeaveTask = item.task && /\b(leave|pto|sick)\b/i.test(item.task);
                return (
                  <div key={idx} className="flex flex-wrap items-start gap-3 bg-white dark:bg-slate-800 p-4 rounded-xl border border-green-200 dark:border-green-800/50 shadow-sm hover:shadow-md transition-all duration-200 hover:border-green-300 dark:hover:border-green-600 animate-in slide-in-from-left-4 duration-300">
                    <AutoResizeTextarea disabled={!effectiveIsDayEndOpen} placeholder="Actual task done" value={item.task} onPaste={(e) => handleTaskPaste('todayActuals', idx, e)} onChange={(e) => handleTaskChange('todayActuals', idx, 'task', e.target.value)} className={`flex-1 min-w-[260px] md:min-w-[320px] ${inputBase}`} />
                    {!isLeaveTask && (
                    activeProfileKey !== 'new_hires' && (
                      <>
                        <select disabled={!effectiveIsDayEndOpen} value={item.project} onChange={(e) => handleTaskChange('todayActuals', idx, 'project', e.target.value)} className={`w-32 ${inputBase}`}>
                          <option value="" disabled>Select project</option>
                          {allProjectOptions.map((projectName) => <option key={projectName} value={projectName}>{projectName}</option>)}
                        </select>
                        {item.project === 'Others' && (
                          <input
                            disabled={!effectiveIsDayEndOpen}
                            type="text"
                            value={item.customProject}
                            onChange={(e) => handleTaskChange('todayActuals', idx, 'customProject', e.target.value)}
                            placeholder="Specify project"
                            className={`w-40 ${inputBase}`}
                            required
                          />
                        )}
                      </>
                    )
                    )}
                    {(item.jiraId || item.task.toUpperCase().includes('JIRA')) && (
                      <input
                        type="text"
                        disabled={!effectiveIsDayEndOpen}
                        placeholder="JIRA ID (e.g., ABC-123)"
                        value={item.jiraId || ''}
                        onChange={(e) => handleTaskChange('todayActuals', idx, 'jiraId', e.target.value.toUpperCase())}
                        className={`w-28 text-xs placeholder:text-slate-400 text-center text-slate-700 dark:text-slate-200 ${inputBase}`}
                        title="Automatically detected from task text or enter manually"
                      />
                    )}
                    <select disabled={!effectiveIsDayEndOpen} value={item.priority || 'Medium'} onChange={(e) => handleTaskChange('todayActuals', idx, 'priority', e.target.value)} className={`w-28 min-w-[105px] ${inputBase}`}>
                      <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
                    </select>
                    <select disabled={!effectiveIsDayEndOpen} value={item.status} onChange={(e) => handleTaskChange('todayActuals', idx, 'status', e.target.value)} className={`w-32 ${inputBase}`}>
                      <option value="In Progress">In Progress</option><option value="Completed">Completed</option><option value="Blocked">Blocked</option>
                    </select>
                    {!isLeaveTask && (
                      <TimeInput hours={item.hours} minutes={item.minutes} onHoursChange={(e) => handleTaskChange('todayActuals', idx, 'hours', e.target.value)} onMinutesChange={(e) => handleTaskChange('todayActuals', idx, 'minutes', e.target.value)} disabled={!effectiveIsDayEndOpen} />
                    )}

                    <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer shrink-0 whitespace-nowrap">
                      <input type="checkbox" checked={item.isBlocked} onChange={(e) => handleTaskChange('todayActuals', idx, 'isBlocked', e.target.checked)} disabled={!effectiveIsDayEndOpen} className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 bg-white dark:bg-slate-800 w-4 h-4" />
                      Blocked
                    </label>
                    {effectiveIsDayEndOpen && (
                      <div className="ml-auto shrink-0 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => duplicateTask('todayActuals', idx)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors"
                          title="Duplicate task"
                        >
                          <Copy size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTask('todayActuals', idx)}
                          className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          title="Remove task"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    )}

                    {item.isBlocked && (
                      <input disabled={!effectiveIsDayEndOpen} type="text" placeholder="Explain the blocker..." value={item.blockerReason} onChange={(e) => handleTaskChange('todayActuals', idx, 'blockerReason', e.target.value)} className={`w-full mt-1 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 ${inputBase}`} required />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {isKarthika && (
            <div className={`space-y-4 rounded-2xl p-6 border-2 shadow-md transition-all duration-300 hover:scale-[1.01] card-elevation bg-purple-50/50 dark:bg-purple-900/10 border-purple-200 dark:border-purple-800/40`}>
              <div className="flex items-center justify-between border-b border-purple-200 dark:border-purple-800/60 pb-2">
                <h3 className="text-lg font-bold text-purple-900 dark:text-purple-400 flex items-center gap-2">
                  3. Next Day's Status
                </h3>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-sm font-semibold text-purple-700 dark:text-purple-300 cursor-pointer">
                    <input type="checkbox" checked={showNextDay} onChange={e => setShowNextDay(e.target.checked)} className="rounded border-purple-300 text-purple-600 focus:ring-purple-500 bg-white dark:bg-slate-800 w-4 h-4" />
                    Would you like to add next day's status?
                  </label>
                  {showNextDay && <button type="button" onClick={() => addTask('nextDayPlan')} className="inline-flex items-center gap-2 text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-bold hover:bg-purple-100 dark:hover:bg-purple-900/40 px-3 py-1.5 rounded-lg transition-all duration-200 active:scale-95"><PlusCircle size={16} /> Add Plan Item</button>}
                </div>
              </div>

              {showNextDay && formData.nextDayPlan.map((item, idx) => {
                const isLeaveTask = item.task && /\b(leave|pto|sick)\b/i.test(item.task);
                return (
                  <div key={idx} className="flex flex-wrap items-start gap-3 bg-white dark:bg-slate-800 p-3 rounded border border-purple-200 dark:border-purple-700 transition-all animate-in slide-in-from-left-4 duration-300">
                    <AutoResizeTextarea placeholder="Next day's planned task..." value={item.task} onPaste={(e) => handleTaskPaste('nextDayPlan', idx, e)} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'task', e.target.value)} className={`flex-1 min-w-[260px] md:min-w-[320px] ${inputBase}`} required />
                    {!isLeaveTask && (
                    activeProfileKey !== 'new_hires' && (
                      <>
                        <select value={item.project} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'project', e.target.value)} className={`w-32 ${inputBase}`} required>
                          <option value="" disabled>Select project</option>
                          {allProjectOptions.map((projectName) => <option key={projectName} value={projectName}>{projectName}</option>)}
                        </select>
                        {item.project === 'Others' && (
                          <input type="text" value={item.customProject} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'customProject', e.target.value)} placeholder="Specify project" className={`w-40 ${inputBase}`} required />
                        )}
                      </>
                    )
                    )}
                    {(item.jiraId || item.task.toUpperCase().includes('JIRA')) && (
                      <input type="text" placeholder="JIRA ID" value={item.jiraId || ''} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'jiraId', e.target.value.toUpperCase())} className={`w-28 text-xs placeholder:text-slate-400 text-center text-slate-700 dark:text-slate-200 ${inputBase}`} title="JIRA ID" />
                    )}
                    {!isLeaveTask && <TimeInput hours={item.hours} minutes={item.minutes} onHoursChange={(e) => handleTaskChange('nextDayPlan', idx, 'hours', e.target.value)} onMinutesChange={(e) => handleTaskChange('nextDayPlan', idx, 'minutes', e.target.value)} disabled={false} />}
                    <select value={item.priority || 'Medium'} onChange={(e) => handleTaskChange('nextDayPlan', idx, 'priority', e.target.value)} className={`w-28 min-w-[105px] ${inputBase}`}>
                      <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
                    </select>
                    <div className="ml-auto shrink-0 flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => duplicateTask('nextDayPlan', idx)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/30 transition-colors"
                        title="Duplicate task"
                      >
                        <Copy size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTask('nextDayPlan', idx)}
                        className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        title="Remove task"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-4">
            <button
              type="submit"
              disabled={submitting || (!isDayStartOpen && !effectiveIsDayEndOpen)}
              className={`px-8 py-3 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 active:scale-95 ripple-button ${submitting || (!isDayStartOpen && !effectiveIsDayEndOpen) ? 'bg-slate-400 dark:bg-slate-600 cursor-not-allowed opacity-60' : 'bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 dark:from-teal-500 dark:to-teal-600'}`}
            >
              {submitting ? '⏳ Saving...' : '✓ Save Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// --- VIEW 2: Scrum Dashboard ---
function DashboardView({
  data,
  loggedInUser,
  assignedSM,
  users,
  canManage,
  theme = getTheme('midnight'),
  setStatusData,
  recordAudit,
  showConfirm,
  showNotification,
  teamsReminderConfig,
  setTeamsReminderConfig,
  reminderTriggers,
  markReminderTriggered
}) {
  const isManagerView = canManage;
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [dashboardSearch, setDashboardSearch] = useState('');
  const [dashboardTeamFilter, setDashboardTeamFilter] = useState('ALL');
  const [dashboardStatusFilter, setDashboardStatusFilter] = useState('ALL'); // 'ALL' | 'PENDING' | 'SUBMITTED' | 'LEAVE'
  const [generatedContent, setGeneratedContent] = useState(null);

  const shiftDashboardDate = (deltaDays) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + deltaDays);
    setSelectedDate(d.toISOString().split('T')[0]);
  };
  const [teamsWebhookUrl, setTeamsWebhookUrl] = useState(() => {
    try {
      return localStorage.getItem('scrum_teams_webhook_url') || 'https://default414ad49ffdc94181bd7eba81a9cdb7.7f.environment.api.powerplatform.com:443/powerautomate/automations/direct/workflows/3af37b0ffc76482586cb2c84319d8242/triggers/manual/paths/invoke?api-version=1';
    } catch {
      return 'https://default414ad49ffdc94181bd7eba81a9cdb7.7f.environment.api.powerplatform.com:443/powerautomate/automations/direct/workflows/3af37b0ffc76482586cb2c84319d8242/triggers/manual/paths/invoke?api-version=1';
    }
  });
  const [isPostingTeams, setIsPostingTeams] = useState(false);

  const updateTeamsWebhookUrl = (url) => {
    setTeamsWebhookUrl(url);
    try {
      localStorage.setItem('scrum_teams_webhook_url', url);
    } catch {
      // storage quota or unavailable
    }
  };
  const [emailConfig, setEmailConfig] = useState({
    address: 'admin@company.com',
    to: 'smscrum@dhyan.com'
  });

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && generatedContent) {
        setGeneratedContent(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [generatedContent]);

  const dailyData = useMemo(() => {
    return data
      .filter(d => d.date === selectedDate)
      .sort((a, b) => (a.userName || '').localeCompare(b.userName || ''));
  }, [data, selectedDate]);

  const missingUsers = useMemo(() => {
    const submittedIds = dailyData.map(d => d.userId);
    return users.filter(u => {
      const submission = dailyData.find(d => d.userId === u.id);
      const isLeave = submission?.status === 'LEAVE';
      return !submittedIds.includes(u.id) && !isLeave && u.role !== 'ADMIN';
    });
  }, [dailyData]);

  const toggleApproval = async (docId, currentStatus) => {
    const confirmed = await showConfirm(`Are you sure you want to ${currentStatus ? 'Unapprove' : 'Approve'} this status?`, currentStatus ? 'Unapprove Status' : 'Approve Status');
    if (!confirmed) return;

    const recordToUpdate = data.find(r => r.id === docId);
    if (!recordToUpdate) return;
    const updatedRecord = { ...recordToUpdate, approved: !currentStatus, updatedAt: new Date().toISOString() };

    try {
      const res = await fetch(`${PROFILE_BACKEND_URL}/api/daily-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }, // Ensure correct content type
        body: JSON.stringify(updatedRecord)
      });
      if (!res.ok) throw new Error("Server error");

      setStatusData(prev => prev.map(record => record.id === docId ? updatedRecord : record));
      recordAudit({
        userName: loggedInUser.name,
        action: updatedRecord.approved ? 'Approved Status' : 'Unapproved Status',
        targetDate: updatedRecord.date,
        details: `${updatedRecord.userName} status ${updatedRecord.approved ? 'approved' : 'unapproved'} by ${loggedInUser.name}`
      });
    } catch (err) {
      showNotification('error', "Failed to update approval status.");
    }
  };

  const markAsLeave = async (user) => {
    const confirmed = await showConfirm(`Mark ${user.name} as ON LEAVE for ${formatDate(selectedDate)}?`, 'Mark On Leave');
    if (!confirmed) return;

    const payload = {
      id: generateId(),
      userId: user.id,
      userName: user.name,
      team: user.team,
      date: selectedDate,
      status: 'LEAVE',
      yesterdayWork: [],
      todayPlan: [],
      todayActuals: [],
      approved: true,
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString()
    };

    try {
      const res = await fetch(`${PROFILE_BACKEND_URL}/api/daily-status`, {
        method: 'POST', // Use POST for new creation
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("Server error");

      setStatusData(prev => [payload, ...prev]);
      recordAudit({
        userName: loggedInUser.name, // Record who marked the leave
        action: 'Marked as Leave',
        targetDate: payload.date,
        details: `${loggedInUser.name} marked ${user.name} as on leave.`
      });
    } catch (err) {
      showNotification('error', "Failed to mark as leave.");
    }
  };

  const copyToClipboard = (text) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showNotification('success', 'Copied!')).catch(() => fallbackCopyText(text));
    } else {
      fallbackCopyText(text);
    }
  };

  const fallbackCopyText = (text) => {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    try {
      document.execCommand('copy');
      showNotification('success', 'Copied!');
    } catch {
      showNotification('error', 'Failed to copy');
    }
    document.body.removeChild(textarea);
  };

  const copyHtmlToClipboard = async (elementId) => {
  const node = document.getElementById(elementId);
  if (!node) {
    showNotification('error', 'Content not found');
    return;
  }

  try {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="color-scheme" content="light only">
        <meta name="supported-color-schemes" content="light only">
        <style>
          /* Outlook (new Outlook / Outlook.com / Outlook mobile) auto-dark-mode
             stamps a data-ogsc/data-ogsb attribute on elements it decides to
             re-color. Since our header/footer are intentionally dark already,
             pin the colors back so Outlook can't push them to near-black. */
          [data-ogsc] .email-header, [data-ogsb] .email-header,
          [data-ogsc] .email-footer, [data-ogsb] .email-footer {
            background-color: #115e59 !important;
            color: #ffffff !important;
          }
        </style>
      </head>
      <body style="margin:0; padding:0;">
        ${node.outerHTML}
      </body>
      </html>
    `;

    const textContent = node.innerText;

    if (navigator.clipboard && window.ClipboardItem) {
      const data = [
        new ClipboardItem({
          'text/html': new Blob([htmlContent], { type: 'text/html' }),
          'text/plain': new Blob([textContent], { type: 'text/plain' })
        })
      ];

      await navigator.clipboard.write(data);
      showNotification('success', 'HTML copied successfully!');
    } else {
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = htmlContent;
      document.body.appendChild(tempDiv);

      const range = document.createRange();
      range.selectNode(tempDiv);

      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);

      document.execCommand('copy');

      selection.removeAllRanges();
      document.body.removeChild(tempDiv);

      showNotification('success', 'HTML copied successfully!');
    }
  } catch (err) {
    console.error(err);
    showNotification('error', 'Failed to copy HTML content');
  }
};

  const generateReminderText = () => {
    if (missingUsers.length === 0) return "All members have submitted. Good job!";
    const recipients = teamsReminderConfig.recipients
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const recipientText = recipients.length > 0 ? `Recipients: ${recipients.join(', ')}` : '';
    return `Hello team, awaiting updates from: ${missingUsers.map(u => u.name).join(', ')}. Please submit ASAP.${recipientText ? `\n${recipientText}` : ''}`;
  };

  const weeklyTrend = useMemo(() => {
    const end = new Date(selectedDate);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    const teamUsers = users.filter((u) => u.role !== 'ADMIN');
    const teamMemberIds = new Set(teamUsers.map((u) => u.id));
    const weekData = data.filter((d) => {
      if (!teamMemberIds.has(d.userId)) return false;
      const date = new Date(d.date);
      return date >= start && date <= end;
    });

    const totalDays = 7;
    const expected = teamUsers.length * totalDays;
    const submitted = weekData.length;
    const submittedPct = expected > 0 ? (submitted / expected) * 100 : 0;

    let plannedHours = 0;
    let actualHours = 0;
    let plannedCount = 0;
    let actualCount = 0;
    const blockerMap = {};
    weekData.forEach((entry) => {
      (entry.todayPlan || []).forEach((task) => {
        if ((task.task || '').trim()) {
          plannedHours += durationToHours(task.time);
          plannedCount += 1;
        }
      });
      (entry.todayActuals || []).forEach((task) => {
        if ((task.task || '').trim()) {
          actualHours += durationToHours(task.actualTime || task.time);
          actualCount += 1;
        }
        if ((task.status || '').toLowerCase() === 'blocked' && (task.blockerReason || '').trim()) {
          const blocker = task.blockerReason.trim();
          blockerMap[blocker] = (blockerMap[blocker] || 0) + 1;
        }
      });
    });

    const topBlockers = Object.entries(blockerMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    return {
      submittedPct,
      avgPlannedHours: plannedCount ? plannedHours / plannedCount : 0,
      avgActualHours: actualCount ? actualHours / actualCount : 0,
      topBlockers
    };
  }, [data, selectedDate, users]);

  useEffect(() => {
    if (!loggedInUser) return;
    const interval = setInterval(() => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayKey = `${getTodayString()}-${hhmm}`;
      const triggered = reminderTriggers[todayKey];

      if ((hhmm === '11:30' || hhmm === '18:30') && !triggered && missingUsers.length > 0) { // Check for specific times and if not already triggered
        markReminderTriggered(todayKey);
        copyToClipboard(generateReminderText());
        const recipients = teamsReminderConfig.recipients
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

        if (recipients.length > 0) {
          const subject = encodeURIComponent(`Scrum Reminder - ${formatDate(selectedDate)}`);
          const body = encodeURIComponent(`⏰ Scrum Reminder (${hhmm})\n\n${generateReminderText()}`);
          const mailtoUrl = `mailto:${encodeURIComponent(recipients.join(','))}?subject=${subject}&body=${body}`; // Construct mailto link
          window.open(mailtoUrl, '_blank');
          showNotification('success', `Reminder email draft opened for ${recipients.length} recipient(s).`);
        } else {
          showNotification('info', `Reminder schedule (${hhmm}) triggered for ${missingUsers.length} pending update(s). Configure recipient mail IDs to draft emails.`);
        }
      }
    }, 10000);
    return () => clearInterval(interval);
  }, [loggedInUser, missingUsers, teamsReminderConfig, selectedDate, reminderTriggers, markReminderTriggered]);

  const sendTeamsWebhook = async (type) => {
    if (!teamsWebhookUrl.trim()) {
      showNotification('error', 'Please configure your Microsoft Teams Webhook URL first.');
      return;
    }

    const text = generateTeamsText(type);
    const title = type === 'start'
      ? `Daily Work Plan – ${formatDate(selectedDate)}`
      : `Daily Work Summary – ${formatDate(selectedDate)}`;

    try {
      setIsPostingTeams(true);

      // Attempt 1: Standard plain JSON with markdown text
      let response = await fetch(teamsWebhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text,
          title: title
        })
      });

      // Attempt 2: If standard payload returned 400 Bad Request, try Adaptive Card schema
      if (!response.ok && response.status === 400) {
        response = await fetch(teamsWebhookUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'message',
            attachments: [
              {
                contentType: 'application/vnd.microsoft.card.adaptive',
                content: {
                  $schema: 'http://adaptivecards.io/schemas/adaptive-cards.json',
                  type: 'AdaptiveCard',
                  version: '1.4',
                  body: [
                    { type: 'TextBlock', text: title, weight: 'Bolder', size: 'Medium' },
                    { type: 'TextBlock', text: text, wrap: true }
                  ]
                }
              }
            ]
          })
        });
      }

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('401 Unauthorized – The webhook URL requires OAuth or has expired. Please verify your Teams Webhook / Power Automate URL.');
        }
        if (response.status === 404) {
          throw new Error('404 Not Found – Webhook endpoint was not found.');
        }
        throw new Error(`HTTP ${response.status} ${response.statusText || ''}`);
      }

      showNotification('success', 'Posted to Microsoft Teams successfully! 🎉');
    } catch (error) {
      showNotification('error', `Failed to post to Teams: ${error.message}`);
    } finally {
      setIsPostingTeams(false);
    }
  };

  const downloadPythonScript = () => {
    const reportDate = selectedDate || getTodayString();
    const reportDateLabel = formatDate(reportDate);
    const htmlTable = buildOutlookEmailHtml(reportDate, assignedSM, dailyData);
    // Python script content
    const scriptContent = `#!/usr/bin/env python3
"""
StreetMan Scrum Automation - Outlook Email Sender

This script sends HTML emails via Microsoft Outlook Desktop application.
It includes comprehensive prerequisite checks to ensure the system is properly configured.

Generated on: ${new Date().toISOString()}
Report Date: ${reportDateLabel}
"""

import sys
import platform
import subprocess
import os


def check_python_version():
    """Check if Python version is 3.6 or higher."""
    if sys.version_info < (3, 6):
        print(f"❌ ERROR: Python {sys.version_info.major}.{sys.version_info.minor} is not supported.")
        print("   Required: Python 3.6 or higher")
        print(f"   Current: Python {sys.version}")
        return False
    print(f"✅ Python version: {sys.version.split()[0]}")
    return True


def check_operating_system():
    """Check if running on Windows (required for Outlook integration)."""
    if platform.system() != 'Windows':
        print(f"❌ ERROR: This script requires Windows OS for Outlook integration.")
        print(f"   Current OS: {platform.system()}")
        return False
    print(f"✅ Operating System: {platform.system()} {platform.release()}")
    return True


def check_outlook_installation():
    """Check if Microsoft Outlook is installed."""
    try:
        # Try to find Outlook executable
        outlook_paths = [
            r"C:\\Program Files\\Microsoft Office\\root\\Office16\\OUTLOOK.EXE",
            r"C:\\Program Files (x86)\\Microsoft Office\\root\\Office16\\OUTLOOK.EXE",
            r"C:\\Program Files\\Microsoft Office\\Office16\\OUTLOOK.EXE",
            r"C:\\Program Files (x86)\\Microsoft Office\\Office16\\OUTLOOK.EXE",
            r"C:\\Program Files\\Microsoft Office\\Office15\\OUTLOOK.EXE",
            r"C:\\Program Files (x86)\\Microsoft Office\\Office15\\OUTLOOK.EXE",
        ]

        outlook_found = False
        for path in outlook_paths:
            if os.path.exists(path):
                print(f"✅ Microsoft Outlook found at: {path}")
                outlook_found = True
                break

        if not outlook_found:
            # Try to check via registry or other methods
            try:
                result = subprocess.run(['reg', 'query', r'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\OUTLOOK.EXE'],
                                      capture_output=True, text=True, check=False)
                if result.returncode == 0:
                    print("✅ Microsoft Outlook found in registry")
                    outlook_found = True
            except:
                pass

        if not outlook_found:
            print("❌ ERROR: Microsoft Outlook is not installed or not found in standard locations.")
            print("   Please install Microsoft Office with Outlook.")
            return False

        return True

    except Exception as e:
        print(f"❌ ERROR: Failed to check Outlook installation: {e}")
        return False


def check_pywin32():
    """Check if pywin32 is installed and install if missing."""
    try:
        import win32com.client
        print("✅ pywin32 module found")
        return True
    except ImportError:
        print("❌ pywin32 module is not installed.")
        print("📦 Installing pywin32...")
        try:
            subprocess.check_call([sys.executable, "-m", "pip", "install", "pywin32"])
            print("✅ pywin32 installed successfully")
            return True
        except subprocess.CalledProcessError as e:
            print(f"❌ ERROR: Failed to install pywin32: {e}")
            print("   Try manual installation: pip install pywin32")
            return False


def check_outlook_running():
    """Check if Outlook is running (optional but recommended)."""
    try:
        import win32com.client
        outlook = win32com.client.Dispatch('Outlook.Application')
        # Try to access a property to see if Outlook responds
        version = outlook.Version
        print(f"✅ Outlook is running (Version: {version})")
        return True
    except Exception as e:
        print("⚠️  WARNING: Outlook may not be running or accessible.")
        print("   It's recommended to have Outlook open for better reliability.")
        print("   Error details:", str(e))
        return True  # Don't fail the check, just warn


def run_prerequisite_checks():
    """Run all prerequisite checks."""
    print("🔍 Checking prerequisites for StreetMan Scrum Outlook Email Sender...")
    print("=" * 70)

    checks = [
        check_python_version,
        check_operating_system,
        check_pywin32,
        check_outlook_installation,
        check_outlook_running,
    ]

    all_passed = True
    for check in checks:
        if not check():
            all_passed = False
        print()

    if not all_passed:
        print("❌ Some prerequisites are not met. Please fix the issues above and try again.")
        sys.exit(1)

    print("✅ All prerequisites passed! Ready to send emails via Outlook.")
    print("=" * 70)
    return True


def send_outlook_email(to_emails, subject, html_content):
    """Send email via Outlook."""
    try:
        import win32com.client

        print("🔄 Connecting to Outlook...")
        outlook = win32com.client.Dispatch('Outlook.Application')
        mail = outlook.CreateItem(0)  # 0 = olMailItem

        mail.To = to_emails
        mail.Subject = subject
        mail.HTMLBody = html_content

        # mail.Display()  # Uncomment if you want to preview before sending
        mail.Send()

        print(f"✅ Email sent successfully to {to_emails} via Outlook Desktop!")
        return True

    except Exception as e:
        print(f"❌ Error sending email: {e}")
        print("👉 Note: Ensure Microsoft Outlook is installed and running.")
        print("👉 Try running: pip install pywin32")
        return False


def main():
    """Main function."""
    # Run prerequisite checks first
    run_prerequisite_checks()

    # --- CONFIG ---
    TO_EMAILS = "${emailConfig.to}"
    SUBJECT = "StreetMan Scrum Status - ${reportDateLabel}"

    # --- CONTENT ---
    html_content = """${htmlTable}"""

    # Send email
    if send_outlook_email(TO_EMAILS, SUBJECT, html_content):
        print("\\n🎉 StreetMan Scrum Status email sent successfully!")
        print(f"📅 Report Date: ${reportDateLabel}")
        print(f"📧 Recipients: ${emailConfig.to}")
    else:
        print("\\n❌ Failed to send StreetMan Scrum Status email.")
        sys.exit(1)


if __name__ == '__main__':
    main()
`;

    const blob = new Blob([scriptContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `send_status_${reportDate}_${Date.now()}.py`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadOutlookScript = async () => {
    downloadPythonScript();
  };

  const generateTeamsText = (type) => {
    const header = type === 'start'
      ? `Daily work plan ${formatDate(selectedDate)}:`
      : `Daily work summary ${formatDate(selectedDate)}:`;

    let content = `**${header}**\n\n`;

    dailyData.forEach(userEntry => {
      if (userEntry.status === 'LEAVE') return;

      let tasks = type === 'start' ? (userEntry.todayPlan || []) : (userEntry.todayActuals?.length > 0 ? userEntry.todayActuals : []);
      if (tasks.length === 0) {
        content += `- ${userEntry.userName}: No tasks recorded\n\n`;
      } else {
        content += `- ${userEntry.userName}:\n`;
        tasks.forEach((t) => {
          const duration = t.actualTime || t.time || '';
          content += `  - ${t.task}${t.project ? ` (${t.project})` : ''}${duration ? ` – ${duration}` : ''}${t.blockerReason ? ` (Blocker: ${t.blockerReason})` : ''}${type === 'end' && t.status ? ` (${t.status})` : ''}\n`;
        });
        content += '\n';
      }
    });
    return content; // Return the generated text
  };

  const heroStats = useMemo(() => {
    const eligible = users.filter(u => u.role !== 'ADMIN');
    const present = dailyData.filter(d => d.status !== 'LEAVE').length;
    const onLeave = dailyData.filter(d => d.status === 'LEAVE').length;
    const pending = Math.max(0, eligible.length - present - onLeave);
    const overallPct = eligible.length > 0 ? (present / eligible.length) * 100 : 0;

    let topPerformer = null;
    let topHours = 0;
    dailyData.forEach(d => {
      if (d.status === 'LEAVE') return;
      const hrs = (d.todayActuals || []).reduce((sum, t) => sum + durationToHours(t.actualTime || t.time), 0);
      if (hrs > topHours) { topHours = hrs; topPerformer = d.userName; }
    });

    const last7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      const dStr = d.toISOString().split('T')[0];
      return data.filter(e => e.date === dStr && e.status !== 'LEAVE').length;
    });

    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

    // Previous day (relative to selectedDate) for trend badges on the stat cards below
    const prevDate = new Date(selectedDate);
    prevDate.setDate(prevDate.getDate() - 1);
    const prevDateStr = prevDate.toISOString().split('T')[0];
    const prevDayData = data.filter(d => d.date === prevDateStr);
    const prevPresent = prevDayData.filter(d => d.status !== 'LEAVE').length;
    const prevPct = eligible.length > 0 ? (prevPresent / eligible.length) * 100 : 0;
    const prevApproved = prevDayData.filter(d => d.approved && d.status !== 'LEAVE').length;
    const prevTasks = prevDayData.reduce((sum, d) => sum + ((d.todayActuals || []).length || 0), 0);
    const prevBlocked = prevDayData.reduce((sum, d) => sum + ((d.todayActuals || []).filter(t => t.status === 'Blocked').length || 0), 0);

    return {
      present, onLeave, pending, overallPct, topPerformer, topHours, last7, greeting,
      submissionTrend: overallPct - prevPct,
      approvedTrend: dailyData.filter(d => d.approved && d.status !== 'LEAVE').length - prevApproved,
      tasksTrend: dailyData.reduce((sum, d) => sum + ((d.todayActuals || []).length || 0), 0) - prevTasks,
      blockedTrend: dailyData.reduce((sum, d) => sum + ((d.todayActuals || []).filter(t => t.status === 'Blocked').length || 0), 0) - prevBlocked,
    };
  }, [dailyData, users, data, selectedDate]);

  // Ctrl/Cmd+M jumps straight to the "12 PM Email" panel (managers only — that's
  // the only role that sees it in the UI).
  useEffect(() => {
    const onShortcutMail = () => { if (isManagerView) setGeneratedContent('email'); };
    window.addEventListener('scrumman:mail', onShortcutMail);
    return () => window.removeEventListener('scrumman:mail', onShortcutMail);
  }, [isManagerView]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {isManagerView && (
        <div className="relative overflow-hidden rounded-2xl border shadow-lg" style={{ borderColor: `${theme.accent}33` }}>
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900 to-slate-900" style={{ backgroundImage: `linear-gradient(to bottom right, #0f172a, ${theme.heroVia}, #0f172a)` }} />
          <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full blur-3xl" style={{ backgroundColor: `${theme.accent}33` }} />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full blur-3xl" style={{ backgroundColor: `${theme.accentLight}1a` }} />
          <div className="relative backdrop-blur-sm p-6 md:p-7">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div>
                <p className="text-sm font-medium flex items-center gap-1.5" style={{ color: theme.accentLight }}>👋 {heroStats.greeting}, {(loggedInUser?.name || '').split(' ')[0]}</p>
                <h2 className="text-white text-2xl font-bold mt-1">Team status for {formatDate(selectedDate)}</h2>
                <div className="flex flex-wrap gap-4 mt-4">
                  <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-slate-200 text-sm">Present: <strong className="text-white"><AnimatedCounter value={heroStats.present} /></strong></span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span className="text-slate-200 text-sm">Pending: <strong className="text-white"><AnimatedCounter value={heroStats.pending} /></strong></span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                    <span className="w-2 h-2 rounded-full bg-red-400" />
                    <span className="text-slate-200 text-sm">Leave: <strong className="text-white"><AnimatedCounter value={heroStats.onLeave} /></strong></span>
                  </div>
                  {heroStats.topPerformer && (
                    <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                      <span>🔥</span>
                      <span className="text-slate-200 text-sm">Top: <strong className="text-white">{heroStats.topPerformer}</strong> <span style={{ color: theme.accentLight }}>({heroStats.topHours.toFixed(1)}h)</span></span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-6">
                <div className="text-right hidden md:block">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">7-day trend</p>
                  <Sparkline values={heroStats.last7} color={theme.accentLight} width={100} height={32} />
                </div>
                <div className="bg-white/5 border border-white/10 rounded-2xl p-3">
                  <CircularProgress percent={heroStats.overallPct} color={theme.accentLight} trackColor="rgba(255,255,255,0.12)" label="Team Progress" size={104} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <LayoutDashboard className="text-teal-600" /> Scrum Dashboard
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
            Action Center for Scrum Master <strong>{assignedSM?.name || 'Assigned User'}</strong>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">View Date:</span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => shiftDashboardDate(-1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
              title="Previous Day"
            >
              <ChevronLeft size={16} />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className={inputBase}
            />
            <button
              onClick={() => setSelectedDate(getTodayString())}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                selectedDate === getTodayString()
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200'
              }`}
            >
              Today
            </button>
            <button
              onClick={() => shiftDashboardDate(1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
              title="Next Day"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${isManagerView ? 'md:grid-cols-4' : 'md:grid-cols-2'} gap-4`}>
        {isManagerView && (
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-500 transition cursor-pointer group" onClick={() => setGeneratedContent('email')}>
            <h3 className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400"><Mail size={18} className="text-blue-500" /> 12 PM Email</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">Generate HTML table or Python script.</p>
          </div>
        )}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-500 transition cursor-pointer group" onClick={() => setGeneratedContent('teams-start')}>
          <h3 className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400"><MessageSquare size={18} className="text-purple-500" /> Day Start Post</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Generate "Today's Plan" text for Teams.</p>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-purple-300 dark:hover:border-purple-500 transition cursor-pointer group" onClick={() => setGeneratedContent('teams-end')}>
          <h3 className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400"><MessageSquare size={18} className="text-purple-600" /> Day End Post</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Generate "Today's Actuals" text for Teams.</p>
        </div>
        {isManagerView && (
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 hover:border-red-300 dark:hover:border-red-500 transition cursor-pointer group" onClick={() => setGeneratedContent('reminders')}>
            <h3 className="font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-2 mb-2 group-hover:text-red-600 dark:group-hover:text-red-400"><Bell size={18} className="text-red-500" /> Reminders</h3>
            <div className="flex items-end gap-2">
              <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{missingUsers.length}</span>
              <span className="text-slate-500 dark:text-slate-400 text-xs mb-1">pending</span>
            </div>
          </div>
        )}
      </div>

      {isManagerView && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassStatCard
            icon={<Users size={14} />} label="Daily Submissions" theme="blue"
            value={dailyData.filter(d => d.status !== 'LEAVE').length}
            subLabel={`of ${users.filter(u => u.role !== 'ADMIN').length} team members • ${dailyData.filter(d => d.status === 'LEAVE').length} on leave`}
            trend={heroStats.submissionTrend} trendSuffix="pp" decimals={0}
          />
          <GlassStatCard
            icon={<ShieldCheck size={14} />} label="Approved Today" theme="green"
            value={dailyData.filter(d => d.approved && d.status !== 'LEAVE').length}
            subLabel={`${dailyData.filter(d => !d.approved && d.status !== 'LEAVE').length} pending review`}
            trend={heroStats.approvedTrend}
          />
          <GlassStatCard
            icon={<CheckCircle2 size={14} />} label="Tasks Captured" theme="orange"
            value={dailyData.reduce((sum, d) => sum + ((d.todayActuals || []).length || 0), 0)}
            subLabel="Total actual tasks • Day end entries"
            trend={heroStats.tasksTrend}
          />
          <GlassStatCard
            icon={<AlertTriangle size={14} />} label="Active Blockers" theme="red"
            value={dailyData.reduce((sum, d) => sum + ((d.todayActuals || []).filter(t => t.status === 'Blocked').length || 0), 0)}
            subLabel="Blocked tasks • Today"
            trend={heroStats.blockedTrend} invertTrend
          />
        </div>
      )}

      {isManagerView && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Weekly submission rate</p>
            <p className="text-2xl font-bold text-teal-700 dark:text-teal-400 mt-1">{weeklyTrend.submittedPct.toFixed(1)}%</p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Avg planned vs actual</p>
            <p className="text-sm mt-2 text-slate-700 dark:text-slate-300">
              Planned: <strong>{weeklyTrend.avgPlannedHours.toFixed(2)}h</strong> | Actual: <strong>{weeklyTrend.avgActualHours.toFixed(2)}h</strong>
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Top blockers (weekly)</p>
            <ul className="mt-2 text-sm text-slate-700 dark:text-slate-300 list-disc pl-5">
              {weeklyTrend.topBlockers.length === 0 && <li>No blocker reasons captured</li>}
              {weeklyTrend.topBlockers.map(([reason, count]) => (
                <li key={reason}>{reason} ({count})</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {isManagerView && (
        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
          <h4 className="font-semibold text-slate-700 dark:text-slate-200 mb-2">Role-based reminder schedules</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
            For Scrum Master/Admin sessions, reminders auto-trigger at 11:30 and 18:30 (local browser time) when pending updates exist.
          </p>
          <div className="grid md:grid-cols-3 gap-3">
            <div className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded p-3 text-sm"><strong>11:30</strong> – Day-start reminder</div>
            <div className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600 rounded p-3 text-sm"><strong>18:30</strong> – Day-end reminder</div>
            <button
              onClick={() => copyToClipboard(generateReminderText())}
              className="bg-teal-600 text-white rounded p-3 text-sm font-semibold hover:bg-teal-700"
            >
              Copy current reminder
            </button>
          </div>
          <div className="grid md:grid-cols-2 gap-3 mt-4">
            <input
              type="text"
              value={teamsReminderConfig.recipients}
              onChange={(e) => setTeamsReminderConfig((prev) => ({ ...prev, recipients: e.target.value }))}
              placeholder="Recipient mail IDs (comma-separated)"
              className={`md:col-span-2 ${inputBase}`}
            />
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2">
            Auto-reminder opens an email draft when dashboard is open at 11:30 / 18:30 and recipients are configured.
          </p>
        </div>
      )}

      {isManagerView && (
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow border border-slate-200 dark:border-slate-700 overflow-hidden">
          {/* Dashboard Table Filters */}
          {/* Dashboard Table Filters */}
          <div className="p-4 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-700 flex flex-col gap-3">
            {/* Filter Pills: Teams & Status */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Team:</span>
                {['ALL', ...Array.from(new Set(users.map(u => u.team)))].map(t => (
                  <button
                    key={t}
                    onClick={() => setDashboardTeamFilter(t)}
                    className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors font-medium ${
                      dashboardTeamFilter === t
                        ? 'bg-teal-600 text-white font-semibold'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {t === 'ALL' ? 'All Teams' : t.replace('StreetMan ', '')}
                  </button>
                ))}
              </div>

              {/* Status Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Status:</span>
                {[
                  { id: 'ALL', label: `All (${users.filter(u => u.role !== 'ADMIN').length})` },
                  { id: 'PENDING', label: `Pending (${missingUsers.length})` },
                  { id: 'SUBMITTED', label: `Submitted (${dailyData.filter(d => d.status !== 'LEAVE' && users.some(u => u.id === d.userId && u.role !== 'ADMIN')).length})` },
                  { id: 'LEAVE', label: `Leave (${dailyData.filter(d => d.status === 'LEAVE').length})` },
                ].map(s => (
                  <button
                    key={s.id}
                    onClick={() => setDashboardStatusFilter(s.id)}
                    className={`text-xs px-3 py-1 rounded-full whitespace-nowrap transition-colors font-medium ${
                      dashboardStatusFilter === s.id
                        ? s.id === 'PENDING'
                          ? 'bg-amber-500 text-white font-semibold'
                          : s.id === 'LEAVE'
                          ? 'bg-purple-600 text-white font-semibold'
                          : s.id === 'SUBMITTED'
                          ? 'bg-emerald-600 text-white font-semibold'
                          : 'bg-teal-600 text-white font-semibold'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions & Search Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700/60">
              <div className="flex items-center gap-2">
                {missingUsers.length > 0 && (
                  <button
                    onClick={() => {
                      const names = missingUsers.map(u => `@${u.name}`).join(' ');
                      const msg = `Hi team (${names}), please remember to submit your ScrumMan status for ${formatDate(selectedDate)}: http://192.168.26.210:3000/`;
                      navigator.clipboard.writeText(msg);
                      showNotification('success', `Copied reminder for all ${missingUsers.length} pending members!`);
                    }}
                    className="text-xs bg-amber-500 hover:bg-amber-600 text-white font-semibold px-3 py-1.5 rounded-lg shadow-sm flex items-center gap-1.5 transition-all active:scale-95"
                    title="Copy reminder message for all pending members"
                  >
                    <Bell size={13} /> Nudge All ({missingUsers.length})
                  </button>
                )}
                <button
                  onClick={() => window.print()}
                  className="text-xs bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-colors shadow-sm"
                  title="Print or Save Standup Report as PDF"
                >
                  <Download size={13} /> Print Standup
                </button>
              </div>

              <div className="relative w-full sm:w-64">
                <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search member..."
                  value={dashboardSearch}
                  onChange={(e) => setDashboardSearch(e.target.value)}
                  className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg pl-8 pr-7 py-1 text-xs text-slate-700 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
                {dashboardSearch && (
                  <button
                    onClick={() => setDashboardSearch('')}
                    className="absolute right-2.5 top-1.5 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
              <thead className="bg-slate-50 dark:bg-slate-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Member</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase w-1/3">Day Start Data</th>
                  <th className="px-6 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-400 uppercase w-1/3">Day End Data</th>
                  <th className="px-6 py-3 text-center text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-200 dark:divide-slate-700">
                {users
                  .filter(u => {
                    if (dashboardTeamFilter !== 'ALL' && u.team !== dashboardTeamFilter) return false;
                    const row = dailyData.find(d => d.userId === u.id);
                    const isLeave = row?.status === 'LEAVE';
                    if (dashboardStatusFilter === 'PENDING') {
                      if (row || isLeave || u.role === 'ADMIN') return false;
                    } else if (dashboardStatusFilter === 'SUBMITTED') {
                      if (!row || isLeave) return false;
                    } else if (dashboardStatusFilter === 'LEAVE') {
                      if (!isLeave) return false;
                    }
                    if (!dashboardSearch) return true;
                    const q = dashboardSearch.toLowerCase();
                    return u.name.toLowerCase().includes(q) || String(u.id).includes(q) || u.team.toLowerCase().includes(q);
                  })
                  .map((u) => {
                  const row = dailyData.find(d => d.userId === u.id);
                  const isLeave = row?.status === 'LEAVE';

                  return (
                    <tr key={u.id} className={row?.approved ? 'bg-green-50/30 dark:bg-green-900/10' : (isLeave ? 'bg-amber-50/50 dark:bg-amber-900/10' : (!row ? 'bg-slate-50/50 dark:bg-slate-800/50' : ''))}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`text-sm font-bold ${row ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'}`}>{u.name}</div>
                        {isLeave && <span className="text-[10px] bg-amber-100 dark:bg-amber-900 text-amber-700 dark:text-amber-400 px-2 py-0.5 rounded font-bold mt-1 inline-block">ON LEAVE</span>}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {isLeave ? '-' : row ? (
                          <div className="space-y-2">
                            <div>
                              <p className="text-[11px] uppercase font-bold text-slate-400 dark:text-slate-500 mb-1.5">Yesterday</p>
                              <ul className="list-none pl-0 space-y-2">
                                {(row.yesterdayWork || []).map((t, i) => (
                                  <li key={i} className="bg-slate-50 dark:bg-slate-700/30 p-2.5 rounded-lg border border-slate-200 dark:border-slate-600/50 flex flex-col gap-1.5 hover:shadow-md transition-shadow">
                                    <span className="font-medium text-slate-700 dark:text-slate-200 text-sm leading-snug"><TaskTextWithJira text={t.task} jiraId={t.jiraId} /></span>
                                    <div className="flex flex-wrap gap-1.5">
                                      <span className="text-[10px] font-semibold bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 px-2 py-0.5 rounded-full">{t.project || '-'}</span>
                                      <span className="text-[10px] font-semibold bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full flex items-center gap-1"><Clock size={10} /> {t.time}</span>
                                      {t.priority && <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${t.priority === 'High' || t.priority === 'Critical' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400' : 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300'}`}>{t.priority}</span>}
                                    </div>
                                    {t.blockerReason && <div className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-start gap-1.5 bg-red-50 dark:bg-red-900/20 p-2 rounded"><AlertTriangle size={14} className="shrink-0" /> <span className="leading-tight">{t.blockerReason}</span></div>}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <p className="text-[11px] uppercase font-bold text-slate-400 dark:text-slate-500 mt-3 mb-1.5">Today's Plan</p>
                              <ul className="list-none pl-0 space-y-2">
                                {(row.todayPlan || []).map((t, i) => (
                                  <li key={i} className="bg-slate-50 dark:bg-slate-700/30 p-2.5 rounded-lg border border-slate-200 dark:border-slate-600/50 flex flex-col gap-1.5 hover:shadow-md transition-shadow">
                                    <span className="font-medium text-slate-700 dark:text-slate-200 text-sm leading-snug"><TaskTextWithJira text={t.task} jiraId={t.jiraId} /></span>
                                    <div className="flex flex-wrap gap-1.5">
                                      <span className="text-[10px] font-semibold bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 px-2 py-0.5 rounded-full">{t.project || '-'}</span>
                                      <span className="text-[10px] font-semibold bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full flex items-center gap-1"><Clock size={10} /> {t.time}</span>
                                      {t.priority && <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${t.priority === 'High' || t.priority === 'Critical' ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400' : 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300'}`}>{t.priority}</span>}
                                    </div>
                                    {t.blockerReason && <div className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-start gap-1.5 bg-red-50 dark:bg-red-900/20 p-2 rounded"><AlertTriangle size={14} className="shrink-0" /> <span className="leading-tight">{t.blockerReason}</span></div>}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center p-4 text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 w-full min-h-[100px]">
                            <Clock size={20} className="mb-1 opacity-50" />
                            <span className="text-[10px] font-semibold uppercase tracking-wider">Pending Update</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-300">
                        {isLeave ? '-' : row ? (
                          <ul className="list-none pl-0 space-y-2">
                            {(row.todayActuals || []).length === 0 && <li className="text-xs text-slate-400 dark:text-slate-500 italic p-3 text-center bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-700">No day-end actuals captured</li>}
                            {(row.todayActuals || []).map((t, i) => (
                              <li key={i} className="bg-slate-50 dark:bg-slate-700/30 p-2.5 rounded-lg border border-slate-200 dark:border-slate-600/50 flex flex-col gap-1.5 hover:shadow-md transition-shadow">
                                <span className="font-medium text-slate-700 dark:text-slate-200 text-sm leading-snug"><TaskTextWithJira text={t.task} jiraId={t.jiraId} /></span>
                                <div className="flex flex-wrap gap-1.5">
                                  <span className="text-[10px] font-semibold bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300 px-2 py-0.5 rounded-full">{t.project || '-'}</span>
                                  <span className="text-[10px] font-semibold bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-300 px-2 py-0.5 rounded-full flex items-center gap-1"><Clock size={10} /> {t.actualTime || t.time || '-'}</span>
                                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${t.status === 'Completed' ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400' : t.status === 'Blocked' ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'}`}>
                                    {t.status === 'Completed' ? <CheckCircle2 size={10} /> : t.status === 'Blocked' ? <AlertTriangle size={10} /> : <RefreshCw size={10} />}
                                    {t.status || 'Completed'}
                                  </span>
                                </div>
                                {t.blockerReason && <div className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-start gap-1.5 bg-red-50 dark:bg-red-900/20 p-2 rounded"><AlertTriangle size={14} className="shrink-0" /> <span className="leading-tight">{t.blockerReason}</span></div>}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="flex flex-col items-center justify-center p-4 text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-dashed border-slate-200 dark:border-slate-700 w-full min-h-[100px]">
                            <Clock size={20} className="mb-1 opacity-50" />
                            <span className="text-[10px] font-semibold uppercase tracking-wider">Pending Update</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {isManagerView && row && !isLeave && (
                          <button
                            onClick={() => toggleApproval(row.id, row.approved)}
                            className={`p-2 rounded-full transition-colors ${row.approved ? 'bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900' : 'bg-slate-100 dark:bg-slate-700 text-slate-400 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'}`}
                          >
                            <ShieldCheck size={20} />
                          </button>
                        )}
                        {isManagerView && !row && (
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(`Hi @${u.name}, please remember to update your ScrumMan status for ${formatDate(selectedDate)}: http://192.168.26.210:3000/`);
                                showNotification('success', `Copied reminder for ${u.name} to clipboard!`);
                              }}
                              className="text-xs bg-purple-50 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 px-2 py-1 rounded hover:bg-purple-100 transition-colors flex items-center gap-1 font-semibold"
                              title="Copy reminder message to clipboard"
                            >
                              <Bell size={11} /> Nudge
                            </button>
                            <button
                              onClick={() => markAsLeave(u)}
                              className="text-xs bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400 px-2 py-1 rounded hover:bg-amber-200 dark:hover:bg-amber-900 transition-colors"
                            >
                              Leave
                            </button>
                          </div>
                        )}
                        {!isManagerView && <span className="text-xs text-slate-300 dark:text-slate-600">-</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {generatedContent && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setGeneratedContent(null); }}
        >
          <div className={`bg-white dark:bg-slate-800 rounded-2xl w-full ${generatedContent?.includes('teams') ? 'max-w-2xl' : 'max-w-4xl'} max-h-[90vh] flex flex-col shadow-2xl transition-all duration-200`}>
            <div className="p-4 border-b dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50 rounded-t-2xl">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                {generatedContent === 'email' ? 'Email & Python Automation' :
                  generatedContent === 'reminders' ? 'Send Reminders' :
                  generatedContent === 'teams-start' ? 'Teams Post — Today’s Plan' :
                  generatedContent === 'teams-end' ? 'Teams Post — Day End Actuals' :
                  'Teams Post'}
              </h3>
              <button onClick={() => setGeneratedContent(null)} className="text-slate-500 hover:text-slate-800 dark:hover:text-white"><X size={20} /></button>
            </div>

            <div className="p-6 overflow-y-auto bg-slate-100 dark:bg-slate-900 flex-1">
              {generatedContent === 'reminders' && (
                <div className="bg-white dark:bg-slate-800 p-6 rounded shadow">
                  <h4 className="font-bold mb-4 text-slate-700 dark:text-slate-200">Missing Submissions:</h4>
                  <div className="space-y-3 mb-6">
                    {missingUsers.length === 0 ? <p className="text-green-600 dark:text-green-400">All caught up!</p> : missingUsers.map(u => (
                      <div key={u.id} className="flex items-center justify-between text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-700/50 p-3 rounded border border-slate-100 dark:border-slate-600">
                        <div className="flex items-center gap-2">
                          <AlertTriangle size={14} className="text-amber-500" />
                          <span className="font-medium text-slate-700 dark:text-slate-200">{u.name}</span>
                        </div>
                        <button
                          onClick={() => copyToClipboard(`Hello @${u.name}, gentle reminder to update your scrum status for today.`)}
                          className="text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 hover:bg-teal-50 dark:hover:bg-teal-900/30 text-teal-600 dark:text-teal-400 px-3 py-1.5 rounded flex items-center gap-1 transition"
                          title="Copy reminder for this person"
                        >
                          <Copy size={12} /> Copy
                        </button>
                      </div>
                    ))}
                  </div>
                  {missingUsers.length > 0 && (
                    <button onClick={() => copyToClipboard(generateReminderText())} className="w-full py-3 bg-red-600 text-white rounded font-bold hover:bg-red-700 shadow flex items-center justify-center gap-2 transition">
                      <Bell size={18} /> Copy Group Reminder
                    </button>
                  )}
                </div>
              )}

              {generatedContent === 'email' && (
                <div className="space-y-6">
                  <div className="bg-white dark:bg-slate-800 p-6 rounded shadow border-l-4 border-green-500">
                    <h4 className="font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-2">
                      <Download size={18} className="text-green-600 dark:text-green-400" /> Download Python Script (Outlook)
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">Download a Python script that sends the report using local Outlook Desktop when executed.</p>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <input type="text" placeholder="Your Email" className={inputBase} value={emailConfig.address} onChange={e => setEmailConfig({ ...emailConfig, address: e.target.value })} />
                      <input type="text" placeholder="Recipient Emails (comma separated)" className={`col-span-2 ${inputBase}`} value={emailConfig.to} onChange={e => setEmailConfig({ ...emailConfig, to: e.target.value })} />
                    </div>
                    <div className="space-y-3">
                      <button onClick={downloadOutlookScript} className="w-full py-2 bg-green-600 text-white rounded font-bold hover:bg-green-700 text-sm">Download .py Script</button>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-800 p-6 rounded shadow">
                    <div className="flex justify-between items-center mb-4">
                      <h4 className="font-bold text-slate-700 dark:text-slate-200">Email Preview</h4>
                      <button onClick={() => copyHtmlToClipboard('email-template')} className="text-sm text-teal-600 dark:text-teal-400 hover:underline font-semibold">📋 Copy HTML</button>
                    </div>
                    {/* Rendered directly from buildOutlookEmailHtml so the preview and the copied
                        HTML can never drift out of sync with each other. */}
                    <div
                      id="email-template"
                      className="border dark:border-slate-600 overflow-auto max-h-96 text-slate-800 dark:text-slate-200"
                      style={{ backgroundColor: '#f8fafc' }}
                      dangerouslySetInnerHTML={{ __html: buildOutlookEmailHtml(selectedDate || getTodayString(), assignedSM, dailyData) }}
                    />
                  </div>
                </div>
              )}

              {generatedContent?.includes('teams') && (
                <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm h-full flex flex-col space-y-4">
                  {/* Teams Webhook Configuration & Direct Action */}
                  <div className="bg-slate-50 dark:bg-slate-900/60 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <Send size={13} className="text-purple-600 dark:text-purple-400" />
                        Teams Incoming Webhook / Power Automate URL
                      </label>
                      <span className="text-[11px] text-slate-400">Auto-saved</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={teamsWebhookUrl}
                        onChange={(e) => updateTeamsWebhookUrl(e.target.value)}
                        placeholder="https://... (Teams Webhook or Power Automate URL)"
                        className={`flex-1 text-xs font-mono py-2 ${inputBase}`}
                      />
                      <button
                        onClick={() => sendTeamsWebhook(generatedContent === 'teams-start' ? 'start' : 'end')}
                        disabled={isPostingTeams || !teamsWebhookUrl.trim()}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-400 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-sm active:scale-95 shrink-0"
                      >
                        {isPostingTeams ? (
                          <>
                            <RefreshCw size={13} className="animate-spin" />
                            Posting...
                          </>
                        ) : (
                          <>
                            <Send size={13} />
                            Post to Teams
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Message Content Preview */}
                  <div className="flex-1 flex flex-col min-h-[220px]">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                        Message Preview
                      </span>
                      <span className="text-xs text-slate-400 font-medium">
                        {generatedContent === 'teams-start' ? "Today's Plan" : "Day End Actuals"}
                      </span>
                    </div>
                    <textarea
                      readOnly
                      className="flex-1 w-full p-3.5 font-mono text-xs leading-relaxed resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 shadow-inner focus:outline-none"
                      rows={10}
                      value={generateTeamsText(generatedContent === 'teams-start' ? 'start' : 'end')}
                    />
                  </div>

                  {/* Actions: Copy & Open Teams */}
                  <div className="flex gap-2.5 pt-1">
                    <button
                      onClick={() => copyToClipboard(generateTeamsText(generatedContent === 'teams-start' ? 'start' : 'end'))}
                      className="flex-1 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl font-semibold text-xs shadow-md hover:shadow-lg flex items-center justify-center gap-2 transition active:scale-95"
                    >
                      <Copy size={15} /> Copy Text to Clipboard
                    </button>
                    <a
                      href="https://teams.microsoft.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-2.5 bg-white dark:bg-slate-700 text-slate-700 dark:text-white border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 rounded-xl font-semibold text-xs shadow-sm flex items-center justify-center gap-2 no-underline transition active:scale-95"
                    >
                      <ExternalLink size={15} /> Open Teams App
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- VIEW 3: Reports ---
function ReportsView({ data, showNotification, users }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const [isExporting, setIsExporting] = useState(false);
  const [drilldownMember, setDrilldownMember] = useState(null);

  const downloadChartAsPNG = (containerId, filename, titleText, legendData, legendColors) => {
    const container = document.getElementById(containerId);
    if (!container) return showNotification('error', 'Chart not found.');
    const svg = container.querySelector('svg');
    if (!svg) return showNotification('error', 'SVG not found.');

    let svgData = new XMLSerializer().serializeToString(svg);
    // Ensure the SVG namespace is present (required for image rendering)
    if (!svgData.includes('xmlns="http://www.w3.org/2000/svg"')) {
      svgData = svgData.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }

    const svgSize = svg.getBoundingClientRect();
    const titleHeight = titleText ? 40 : 0;

    let legendHeight = 0;
    if (legendData && legendData.length > 0) {
      // Dynamically calculate required lines for the legend
      const tempCanvas = document.createElement('canvas');
      const tctx = tempCanvas.getContext('2d');
      tctx.font = '12px sans-serif';
      let cx = 20;
      let lines = 1;
      legendData.forEach(item => {
        const text = `${item.name} (${item.value}h)`;
        const tw = tctx.measureText(text).width;
        cx += tw + 30;
        if (cx > svgSize.width - 80) {
          cx = 20;
          lines++;
        }
      });
      legendHeight = lines * 20 + 20;
    }

    const canvas = document.createElement('canvas');
    canvas.width = svgSize.width * 2; // Scale by 2 for high DPI displays
    canvas.height = (svgSize.height + titleHeight + legendHeight) * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);

    const isDark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDark ? '#1e293b' : '#ffffff';
    ctx.fillRect(0, 0, svgSize.width, svgSize.height + titleHeight + legendHeight);

    if (titleText) {
      ctx.fillStyle = isDark ? '#f8fafc' : '#115e59';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(titleText, svgSize.width / 2, 25);
    }

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, titleHeight);

      if (legendData && legendData.length > 0) {
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        const startY = titleHeight + svgSize.height + 20;
        let currentX = 20;
        let currentY = startY;

        legendData.forEach((item, index) => {
          const color = legendColors ? legendColors[index % legendColors.length] : '#0d9488';
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(currentX + 5, currentY - 4, 5, 0, 2 * Math.PI);
          ctx.fill();

          ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
          const text = `${item.name} (${item.value}h)`;
          ctx.fillText(text, currentX + 15, currentY);

          const textWidth = ctx.measureText(text).width;
          currentX += textWidth + 30;

          if (currentX > svgSize.width - 80) {
            currentX = 20;
            currentY += 20;
          }
        });
      }

      const a = document.createElement('a');
      a.download = filename;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgData);
  };

  const styleHeader = (cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } }; // teal-800, matches app brand
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = fullBorder();
  };

  const styleSubHeader = (cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0D9488' } }; // teal-600, one shade lighter than the main header
    cell.alignment = { horizontal: 'center' };
    cell.border = fullBorder();
  };

  const fullBorder = () => ({
    top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
    left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
    bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
    right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
  });

  // ExcelJS has no native "autofit" — this is the standard workaround: measure the
  // longest line in each column's cells (accounting for wrapped multi-line text)
  // and size the column to fit, within sane min/max bounds.
  const autoFitColumns = (sheet, { minWidth = 10, maxWidth = 45, startRow = 1 } = {}) => {
    sheet.columns.forEach((column, colIndex) => {
      let maxLen = column.header ? String(column.header).length : minWidth;
      for (let r = startRow; r <= sheet.rowCount; r++) {
        const cell = sheet.getRow(r).getCell(colIndex + 1);
        if (cell.isMerged && cell.master !== cell) continue; // skip merged-away cells
        const raw = cell.value;
        if (raw === null || raw === undefined) continue;
        const text = raw instanceof Date ? 'dd-mmm-yy' : String(raw.text ?? raw.formula ?? raw);
        const longestLine = text.split('\n').reduce((max, line) => Math.max(max, line.length), 0);
        if (longestLine > maxLen) maxLen = longestLine;
      }
      column.width = Math.min(maxWidth, Math.max(minWidth, maxLen + 3));
    });
  };

  const HOLIDAY_FILL = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFDE68A' } }; // amber-200, matches in-app leave/holiday color
  const HOLIDAY_FONT = { bold: true, color: { argb: 'FF92400E' } }; // amber-800

  const filteredData = useMemo(() => {
    return data
      .filter(d => d.date.startsWith(month))
      .filter((doc) => {
        if (doc.status === 'LEAVE') return true;
        return (doc.todayActuals || []).some(t => (t.task || '').trim());
      });
  }, [data, month]);

  const summaryStats = useMemo(() => {
    const members = [...new Set(filteredData.map(d => d.userName))];
    const totalEntries = filteredData.length;
    const leaveEntries = filteredData.filter(d => d.status === 'LEAVE').length;
    const workingEntries = filteredData.filter(d => d.status !== 'LEAVE').length;
    return { members: members.length, totalEntries, workingEntries, leaveEntries };
  }, [filteredData]);

  const memberMonthlySummary = useMemo(() => {
    return (users || []).filter(u => u.role !== 'ADMIN').map(u => {
      const userDocs = filteredData.filter(d => d.userId === u.id);
      let workingDays = 0;
      let leaveDays = 0;
      let totalHours = 0;
      userDocs.forEach(d => {
        if (d.status === 'LEAVE') {
          leaveDays++;
        } else {
          workingDays++;
          const tasks = [...(d.yesterdayWork || []), ...(d.todayActuals || [])];
          tasks.forEach(t => totalHours += durationToHours(t.actualTime || t.time));
        }
      });
      const avgHours = workingDays > 0 ? (totalHours / workingDays).toFixed(1) : '0.0';
      return {
        id: u.id,
        name: u.name,
        team: u.team,
        workingDays,
        leaveDays,
        totalHours: Number(totalHours.toFixed(1)),
        avgHours
      };
    }).sort((a, b) => b.totalHours - a.totalHours);
  }, [users, filteredData]);

  const chartData = useMemo(() => {
    const teamMembers = users ? users.filter(u => u.role !== 'ADMIN').map(u => u.name) : [...new Set(filteredData.map(d => d.userName))];
    return teamMembers.map(memberName => {
      const memberData = filteredData.filter(d => d.userName === memberName && d.status !== 'LEAVE');
      let totalHours = 0;
      memberData.forEach(doc => {
        const tasks = doc.todayActuals || [];
        tasks.forEach(t => {
          totalHours += durationToHours(t.actualTime || t.time);
        });
      });
      return {
        name: memberName,
        hours: Number(totalHours.toFixed(2))
      };
    }).sort((a, b) => b.hours - a.hours);
  }, [filteredData]);

  const projectChartData = useMemo(() => {
    const projectMap = {};
    filteredData.forEach(doc => {
      (doc.todayActuals || []).forEach(t => {
        if (t.task?.trim()) {
          const p = t.project || 'Unassigned';
          projectMap[p] = (projectMap[p] || 0) + durationToHours(t.actualTime || t.time);
        }
      });
    });
    return Object.entries(projectMap)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .sort((a, b) => b.value - a.value);
  }, [filteredData]);

  const COLORS = ['#0d9488', '#f59e0b', '#8b5cf6', '#ef4444', '#0ea5e9', '#ec4899', '#84cc16', '#64748b'];

  const downloadExcel = async () => {
    if (!filteredData.length) {
      showNotification('error', "No valid data found for selected month.");
      return;
    }

    setIsExporting(true);
    try {
      await generateExcelReport(filteredData, month);
      showNotification('success', "Excel report downloaded successfully!");
      fireConfetti();
    } catch (error) {
      console.error('Export error:', error);
      showNotification('error', "Failed to generate Excel report. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  // Ctrl/Cmd+E triggers the same export flow as the Download Excel button.
  useEffect(() => {
    const onShortcutExport = () => downloadExcel();
    window.addEventListener('scrumman:export', onShortcutExport);
    return () => window.removeEventListener('scrumman:export', onShortcutExport);
  });

  const generateExcelReport = async (data, month) => {
    const workbook = new window.ExcelJS.Workbook();
    const members = [...new Set(data.map(d => d.userName))];

    // Create Summary Sheet
    createSummarySheet(workbook, members, data);

    // Create Project Allocation Sheet
    createProjectSummarySheet(workbook, projectChartData);

    // Create Member Detail Sheets
    members.forEach(memberName => {
      createMemberSheet(workbook, memberName, data.filter(d => d.userName === memberName), month);
    });

    // Download the file
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `StreetMan_Report_${month}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const createSummarySheet = (workbook, members, data) => {
    const summarySheet = workbook.addWorksheet("Summary");
    summarySheet.properties.tabColor = { argb: 'FF115E59' };

    summarySheet.columns = [
      { header: "Employee", key: "name", width: 25, hidden: false },
      { header: "Working Days", key: "workingDays", width: 15, hidden: false },
      { header: "Leave Days", key: "leaveDays", width: 12, hidden: false },
      { header: "Weekend Days", key: "weekendDays", width: 15, hidden: false },
      { header: "Total Hours", key: "totalHours", width: 15, hidden: false },
      { header: "Avg Hours/Day", key: "avgHours", width: 18, hidden: false }
    ];

    const headerRow = summarySheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } };
    headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
    headerRow.height = 20;
    headerRow.eachCell(cell => { cell.border = fullBorder(); });

    members.forEach(memberName => {
      const memberRows = data.filter(d => d.userName === memberName);

      let workingDays = 0;
      let leaveDays = 0;
      let weekendDays = 0;
      let totalHours = 0;

      memberRows.forEach(doc => {
        const date = new Date(doc.date);
        const isWeekend = [0, 6].includes(date.getDay());

        if (isWeekend) {
          weekendDays++;
          return;
        }
        if (doc.status === 'LEAVE') {
          leaveDays++;
          return;
        }

        workingDays++;

        const tasks = [
          ...(doc.yesterdayWork || []),
          ...(doc.todayActuals || [])
        ];

        tasks.forEach(t => {
          totalHours += durationToHours(t.actualTime || t.time);
        });
      });

      const avgHours = workingDays ? totalHours / workingDays : 0;

      const row = summarySheet.addRow({
        name: memberName,
        workingDays,
        leaveDays,
        weekendDays,
        totalHours: Number(totalHours.toFixed(2)),
        avgHours: Number(avgHours.toFixed(2))
      });

      // Zebra striping + full borders + consistent number formatting
      if (row.number % 2 === 0) {
        row.eachCell(cell => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; });
      }
      row.eachCell(cell => { cell.border = fullBorder(); cell.alignment = { ...cell.alignment, vertical: 'middle' }; });
      row.getCell('totalHours').numFmt = '0.00';
      row.getCell('avgHours').numFmt = '0.00';
    });

    // TOTAL ROW
    const lastRow = summarySheet.rowCount + 1;
    const totalRow = summarySheet.addRow({
      name: "TOTAL",
      workingDays: { formula: `SUM(B2:B${lastRow - 1})` },
      leaveDays: { formula: `SUM(C2:C${lastRow - 1})` },
      weekendDays: { formula: `SUM(D2:D${lastRow - 1})` },
      totalHours: { formula: `SUM(E2:E${lastRow - 1})` },
      avgHours: { formula: `AVERAGE(F2:F${lastRow - 1})` }
    });

    totalRow.eachCell(cell => {
      cell.font = { bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCFBF1' } }; // teal-100
      cell.border = { ...fullBorder(), top: { style: 'medium', color: { argb: 'FF115E59' } } };
    });
    totalRow.getCell('totalHours').numFmt = '0.00';
    totalRow.getCell('avgHours').numFmt = '0.00';

    summarySheet.views = [{ state: 'frozen', ySplit: 1 }];
    autoFitColumns(summarySheet);
  };

  const createProjectSummarySheet = (workbook, projectData) => {
    const sheet = workbook.addWorksheet("Project Summary");
    sheet.properties.tabColor = { argb: 'FF0D9488' };

    sheet.columns = [
      { header: "Project", key: "name", width: 25 },
      { header: "Total Hours", key: "hours", width: 15 },
      { header: "Allocation (%)", key: "percentage", width: 15 }
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } };
    headerRow.alignment = { horizontal: 'center', vertical: 'middle' };
    headerRow.height = 20;
    headerRow.eachCell(cell => { cell.border = fullBorder(); });

    const totalHours = projectData.reduce((sum, p) => sum + p.value, 0);

    projectData.forEach(p => {
      const percentage = totalHours ? (p.value / totalHours) * 100 : 0;
      const row = sheet.addRow({
        name: p.name,
        hours: Number(p.value.toFixed(2)),
        percentage: Number(percentage.toFixed(2))
      });
      row.getCell('hours').numFmt = '0.00';
      row.getCell('percentage').numFmt = '0.00"%"';
      if (row.number % 2 === 0) {
        row.eachCell(cell => { cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; });
      }
      row.eachCell(cell => { cell.border = fullBorder(); cell.alignment = { ...cell.alignment, vertical: 'middle' }; });
    });

    // Add Total Row
    const totalRow = sheet.addRow({
      name: "TOTAL",
      hours: Number(totalHours.toFixed(2)),
      percentage: 100
    });
    totalRow.getCell('hours').numFmt = '0.00';
    totalRow.getCell('percentage').numFmt = '0.00"%"';
    totalRow.eachCell(cell => {
      cell.font = { bold: true };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCFBF1' } };
      cell.border = { ...fullBorder(), top: { style: 'medium', color: { argb: 'FF115E59' } } };
    });

    sheet.views = [{ state: 'frozen', ySplit: 1 }];
    autoFitColumns(sheet);
  };

  const createMemberSheet = (workbook, memberName, memberData, month) => {
    const sheet = workbook.addWorksheet(memberName.slice(0, 31));
    sheet.properties.tabColor = { argb: 'FF64748B' };

    const sortedData = memberData.sort((a, b) => new Date(a.date) - new Date(b.date));

    const projects = Array.from(new Set(
      sortedData.flatMap(d =>
        [...(d.yesterdayWork || []), ...(d.todayActuals || [])]
          .filter(t => t.task?.trim())
          .map(t => t.project || 'Unassigned')
      )
    )).sort();

    // ===================== COLUMNS =====================
    const columns = [{ header: 'Date', key: 'date', width: 14 }];
    projects.forEach(p => {
      columns.push({ header: `${p} Task`, width: 35 });
      columns.push({ header: `${p} Duration`, width: 14 });
    });

    sheet.columns = columns;

    // ===================== TITLE (ROW 1) =====================
    const titleCell = sheet.getCell('A1');
    titleCell.value = `${memberName} - ${month}`;
    titleCell.font = { bold: true, size: 14, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    sheet.getRow(1).height = 24;

    // Merge full row for title
    sheet.mergeCells(1, 1, 1, sheet.columnCount);

    // ===================== HEADER ROW 2 =====================
    const header1 = sheet.getRow(2);

    sheet.mergeCells('A2:A3');
    const dateCell = header1.getCell(1);
    dateCell.value = 'Date';
    styleHeader(dateCell);

    let col = 2;
    projects.forEach(p => {
      sheet.mergeCells(2, col, 2, col + 1);

      const c = header1.getCell(col);
      c.value = p;
      styleHeader(c);

      col += 2;
    });

    // ===================== HEADER ROW 3 =====================
    const header2 = sheet.getRow(3);

    col = 2;
    projects.forEach(() => {
      ['Task', 'Duration'].forEach((h, i) => {
        const c = header2.getCell(col + i);
        c.value = h;
        styleSubHeader(c);
      });
      col += 2;
    });

    // ===================== DATA =====================
    sortedData.forEach(doc => {
      const date = new Date(doc.date);
      const isWeekend = [0, 6].includes(date.getDay());

      const row = sheet.addRow({});
      row.getCell(1).value = date;
      row.getCell(1).numFmt = 'dd-mmm-yy';

      // 🟡 HOLIDAY ROW
      if (isWeekend) {
        const lastCol = sheet.columnCount;

        sheet.mergeCells(row.number, 1, row.number, lastCol);

        const c = row.getCell(1);
        c.value = 'WEEKEND';
        c.fill = HOLIDAY_FILL;
        c.font = HOLIDAY_FONT;
        c.alignment = { horizontal: 'center', vertical: 'middle' };

        // BORDER
        c.border = fullBorder();

        return;
      }

      const grouped = {};
      (doc.todayActuals || [])
        .forEach(t => {
          if (!t.task?.trim()) return;
          const p = t.project || 'Unassigned';
          if (!grouped[p]) grouped[p] = [];
          grouped[p].push({
            task: t.task,
            hrs: durationToHours(t.actualTime || t.time)
          });
        });

      let maxLinesInRow = 1;
      projects.forEach((p, i) => {
        const base = 2 + i * 2;
        const tasks = grouped[p] || [];

        const text = tasks.map(t => `• ${t.task}`).join('\n');
        const total = tasks.reduce((s, t) => s + t.hrs, 0);
        maxLinesInRow = Math.max(maxLinesInRow, tasks.length || 1);

        const taskCell = row.getCell(base);
        const durCell = row.getCell(base + 1);

        taskCell.value = text || '-';
        taskCell.alignment = { wrapText: true, vertical: 'top', horizontal: 'left' };

        durCell.value = Number(total.toFixed(2));
        durCell.numFmt = '0.00';
        durCell.alignment = { vertical: 'top', horizontal: 'center' };

        // Borders
        taskCell.border = fullBorder();
        durCell.border = fullBorder();
      });

      row.getCell(1).alignment = { vertical: 'top', horizontal: 'center' };
      row.getCell(1).border = fullBorder();
      // Proportional row height so wrapped multi-task cells are fully visible
      // without waiting on Excel's own re-layout when the file is opened.
      row.height = Math.max(18, Math.min(120, maxLinesInRow * 15));
    });

    sheet.views = [{ state: 'frozen', ySplit: 3 }];
    autoFitColumns(sheet, { startRow: 4, minWidth: 12, maxWidth: 40 });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Monthly Reports</h2>
          <p className="text-slate-500 dark:text-slate-400">Export detailed Excel reports for selected month</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow border border-slate-200 dark:border-slate-700 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Select Month:</label>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className={`${inputBase} w-auto`}
            />
          </div>
          <button
            onClick={downloadExcel}
            disabled={isExporting || !filteredData.length}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${isExporting || !filteredData.length
              ? 'bg-slate-400 cursor-not-allowed text-slate-200'
              : 'bg-green-600 hover:bg-green-700 text-white shadow-md hover:shadow-lg'
              }`}
          >
            {isExporting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Exporting...
              </>
            ) : (
              <>
                <FileSpreadsheet size={20} />
                Export Excel Report
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-teal-50 to-teal-100 dark:from-teal-900/40 dark:to-teal-900/10 p-5 rounded-2xl border border-teal-200 dark:border-teal-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center">
            <Users size={24} className="text-teal-600 dark:text-teal-400 mb-2" />
            <div className="text-3xl font-bold text-teal-700 dark:text-teal-300">{summaryStats.members}</div>
            <div className="text-sm font-medium text-teal-600/80 dark:text-teal-400/80 uppercase tracking-wider mt-1 text-center">Team Members</div>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/40 dark:to-blue-900/10 p-5 rounded-2xl border border-blue-200 dark:border-blue-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center">
            <FileSpreadsheet size={24} className="text-blue-600 dark:text-blue-400 mb-2" />
            <div className="text-3xl font-bold text-blue-700 dark:text-blue-300">{summaryStats.totalEntries}</div>
            <div className="text-sm font-medium text-blue-600/80 dark:text-blue-400/80 uppercase tracking-wider mt-1 text-center">Total Entries</div>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/40 dark:to-green-900/10 p-5 rounded-2xl border border-green-200 dark:border-green-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center">
            <CalendarCheck size={24} className="text-green-600 dark:text-green-400 mb-2" />
            <div className="text-3xl font-bold text-green-700 dark:text-green-300">{summaryStats.workingEntries}</div>
            <div className="text-sm font-medium text-green-600/80 dark:text-green-400/80 uppercase tracking-wider mt-1 text-center">Working Days</div>
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/40 dark:to-amber-900/10 p-5 rounded-2xl border border-amber-200 dark:border-amber-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 flex flex-col items-center justify-center">
            <Coffee size={24} className="text-amber-600 dark:text-amber-400 mb-2" />
            <div className="text-3xl font-bold text-amber-700 dark:text-amber-300">{summaryStats.leaveEntries}</div>
            <div className="text-sm font-medium text-amber-600/80 dark:text-amber-400/80 uppercase tracking-wider mt-1 text-center">Leave Days</div>
          </div>
        </div>

        {chartData.length > 0 && (
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Hours by Team Member</h3>
                <button onClick={() => downloadChartAsPNG('bar-chart-container', `Hours_by_Member_${month}.png`, 'Hours by Team Member')} className="text-xs flex items-center gap-1.5 bg-teal-100 text-teal-700 hover:bg-teal-200 px-3 py-1.5 rounded-lg transition-colors font-semibold shadow-sm active:scale-95 dark:bg-teal-900/50 dark:text-teal-300">
                  <ImageIcon size={14} /> Export Image
                </button>
              </div>
              <div id="bar-chart-container" className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-full h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.5} />
                      <XAxis dataKey="name" tick={{ angle: -45, textAnchor: 'end', fontSize: 11 }} interval={0} height={100} />
                      <YAxis label={{ value: 'Hours', angle: -90, position: 'insideLeft', fontSize: 12, offset: -5 }} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(value) => [`${value} hours`, 'Duration']} cursor={{ fill: 'rgba(13, 148, 136, 0.1)' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Bar dataKey="hours" fill="#0d9488" name="Total Hours" barSize={32} radius={[4, 4, 0, 0]} minPointSize={3} animationDuration={1500} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Time Allocation by Project</h3>
                <button onClick={() => downloadChartAsPNG('pie-chart-container', `Time_by_Project_${month}.png`, 'Time Allocation by Project', projectChartData, COLORS)} className="text-xs flex items-center gap-1.5 bg-purple-100 text-purple-700 hover:bg-purple-200 px-3 py-1.5 rounded-lg transition-colors font-semibold shadow-sm active:scale-95 dark:bg-purple-900/50 dark:text-purple-300">
                  <ImageIcon size={14} /> Export Image
                </button>
              </div>
              <div id="pie-chart-container" className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow flex justify-center items-center">
                <div className="w-full h-[350px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={projectChartData} cx="50%" cy="50%"
                        innerRadius={80} outerRadius={120}
                        paddingAngle={3} dataKey="value" nameKey="name"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={true}
                        animationDuration={1500}
                      >
                        {projectChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} style={{ outline: 'none' }} className="hover:opacity-80 transition-opacity duration-300 cursor-pointer" />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => [`${value} hours`, 'Total Time']} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Legend verticalAlign="bottom" height={36} iconType="circle" />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {chartData.length > 0 && memberMonthlySummary.length > 0 && (() => {
          const exportMonthlySummaryCSV = () => {
            if (!memberMonthlySummary.length) return;
            const headers = ['Member', 'Team', 'Working Days', 'Leave Days', 'Total Logged (Hours)', 'Avg Hours/Day'];
            const rows = memberMonthlySummary.map(m => [
              `"${m.name}"`,
              `"${m.team}"`,
              m.workingDays,
              m.leaveDays,
              m.totalHours,
              m.avgHours
            ]);
            const totalWorking = memberMonthlySummary.reduce((acc, m) => acc + m.workingDays, 0);
            const totalLeave = memberMonthlySummary.reduce((acc, m) => acc + m.leaveDays, 0);
            const totalHours = memberMonthlySummary.reduce((acc, m) => acc + m.totalHours, 0).toFixed(1);
            const avgHoursTotal = (memberMonthlySummary.reduce((acc, m) => acc + parseFloat(m.avgHours), 0) / (memberMonthlySummary.length || 1)).toFixed(1);
            rows.push(['"TOTAL"', '""', totalWorking, totalLeave, totalHours, avgHoursTotal]);

            const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", `ScrumMan_Monthly_Summary_${month}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            showNotification('success', 'Monthly summary CSV exported!');
          };

          return (
            <div className="mt-8 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
              <div className="p-4 bg-slate-50 dark:bg-slate-900/40 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center flex-wrap gap-2">
                <div>
                  <h3 className="font-bold text-slate-800 dark:text-white text-base">Monthly Member Summary</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Detailed breakdown for {month} • Click any member to inspect daily tasks</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={exportMonthlySummaryCSV}
                    className="text-xs flex items-center gap-1.5 bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:hover:bg-emerald-900/60 px-3 py-1.5 rounded-lg transition-colors font-semibold shadow-sm active:scale-95"
                    title="Export table to CSV"
                  >
                    <Download size={13} /> Export CSV
                  </button>
                  <span className="text-xs font-semibold bg-teal-100 dark:bg-teal-900/40 text-teal-800 dark:text-teal-300 px-2.5 py-1 rounded-full">
                    {memberMonthlySummary.length} Members
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-900/60 uppercase font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="px-4 py-3">Member</th>
                      <th className="px-4 py-3">Team</th>
                      <th className="px-4 py-3 text-center">Working Days</th>
                      <th className="px-4 py-3 text-center">Leave Days</th>
                      <th className="px-4 py-3 text-right">Total Logged</th>
                      <th className="px-4 py-3 text-right">Avg Hrs/Day</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {memberMonthlySummary.map(m => (
                      <tr
                        key={m.id}
                        onClick={() => setDrilldownMember(m)}
                        className="hover:bg-teal-50/60 dark:hover:bg-slate-700/50 transition-colors cursor-pointer group"
                        title="Click to view daily task details"
                      >
                        <td className="px-4 py-2.5 font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                          <Avatar name={m.name} size="xs" />
                          <span className="group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">{m.name}</span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{m.team}</td>
                        <td className="px-4 py-2.5 text-center font-medium text-slate-700 dark:text-slate-300">{m.workingDays}</td>
                        <td className="px-4 py-2.5 text-center">
                          {m.leaveDays > 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">{m.leaveDays}</span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-teal-600 dark:text-teal-400">{m.totalHours}h</td>
                        <td className="px-4 py-2.5 text-right font-medium text-slate-600 dark:text-slate-400">{m.avgHours}h</td>
                      </tr>
                    ))}
                    <tr className="bg-teal-50/60 dark:bg-teal-900/20 font-bold border-t-2 border-teal-600/30">
                      <td className="px-4 py-3 text-teal-900 dark:text-teal-200" colSpan={2}>TOTAL</td>
                      <td className="px-4 py-3 text-center text-teal-900 dark:text-teal-200">
                        {memberMonthlySummary.reduce((acc, m) => acc + m.workingDays, 0)}
                      </td>
                      <td className="px-4 py-3 text-center text-amber-700 dark:text-amber-300">
                        {memberMonthlySummary.reduce((acc, m) => acc + m.leaveDays, 0)}
                      </td>
                      <td className="px-4 py-3 text-right text-teal-700 dark:text-teal-300">
                        {memberMonthlySummary.reduce((acc, m) => acc + m.totalHours, 0).toFixed(1)}h
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                        {(memberMonthlySummary.reduce((acc, m) => acc + parseFloat(m.avgHours), 0) / (memberMonthlySummary.length || 1)).toFixed(1)}h
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* Member Drill-down Modal */}
        {drilldownMember && (
          <div
            className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
            onClick={() => setDrilldownMember(null)}
          >
            <div
              className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-3xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <Avatar name={drilldownMember.name} size="sm" />
                  <div>
                    <h3 className="font-bold text-slate-800 dark:text-white text-base">{drilldownMember.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{drilldownMember.team} • {month} Daily Details</p>
                  </div>
                </div>
                <button
                  onClick={() => setDrilldownMember(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-4 overflow-y-auto max-h-[65vh] space-y-3">
                {filteredData
                  .filter(d => d.userId === drilldownMember.id)
                  .sort((a, b) => new Date(a.date) - new Date(b.date))
                  .map(doc => {
                    const isLeave = doc.status === 'LEAVE';
                    let dayHours = 0;
                    const actuals = doc.todayActuals || [];
                    actuals.forEach(t => dayHours += durationToHours(t.actualTime || t.time));
                    return (
                      <div key={doc.date} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-bold text-sm text-slate-800 dark:text-slate-200">{formatDate(doc.date)}</span>
                          {isLeave ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">ON LEAVE</span>
                          ) : (
                            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300">
                              {dayHours.toFixed(1)}h Logged
                            </span>
                          )}
                        </div>
                        {!isLeave && (
                          <div className="space-y-1.5 pl-2">
                            {actuals.map((t, idx) => (
                              <div key={idx} className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                                <span className="text-teal-500 font-bold">•</span>
                                <div className="flex-1">
                                  <span className="font-medium text-slate-800 dark:text-slate-200"><TaskTextWithJira text={t.task} jiraId={t.jiraId} /></span>
                                  <span className="text-[10px] text-slate-400 ml-2">({t.project || 'General'} - {t.actualTime || t.time})</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                {filteredData.filter(d => d.userId === drilldownMember.id).length === 0 && (
                  <p className="text-center text-xs text-slate-400 py-6">No daily entries found for this member in {month}.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {!filteredData.length && (
          <div className="text-center py-8 text-slate-500 dark:text-slate-400">
            <FileSpreadsheet size={48} className="mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p>No data available for the selected month.</p>
            <p className="text-sm">Try selecting a different month or ensure data has been entered.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// --- VIEW 4: Audit Logs ---
function AuditLogsView({ data, showNotification }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAction, setSelectedAction] = useState('all');
  const [selectedUser, setSelectedUser] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'timestamp', direction: 'desc' });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [detailModalLog, setDetailModalLog] = useState(null);

  const sortedLogs = [...data].sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));

  const filteredLogs = sortedLogs.filter(log => {
    const matchesSearch = !searchTerm ||
      log.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAction = selectedAction === 'all' || log.action === selectedAction;
    const matchesUser = selectedUser === 'all' || log.userName === selectedUser;

    return matchesSearch && matchesAction && matchesUser;
  });

  const uniqueActions = [...new Set(data.map(log => log.action).filter(Boolean))];
  const uniqueUsers = [...new Set(data.map(log => log.userName).filter(Boolean))];

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedAction, selectedUser, pageSize]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const sortedFilteredLogs = [...filteredLogs].sort((a, b) => {
    let aVal = a[sortConfig.key] || '';
    let bVal = b[sortConfig.key] || '';
    if (sortConfig.key === 'timestamp' || sortConfig.key === 'targetDate') {
      aVal = new Date(aVal).getTime() || 0;
      bVal = new Date(bVal).getTime() || 0;
      return sortConfig.direction === 'asc' ? aVal - bVal : bVal - aVal;
    } else {
      aVal = String(aVal).toLowerCase();
      bVal = String(bVal).toLowerCase();
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    }
  });

  const totalPages = Math.max(1, Math.ceil(sortedFilteredLogs.length / pageSize));
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return sortedFilteredLogs.slice(start, start + pageSize);
  }, [sortedFilteredLogs, currentPage, pageSize]);

  const exportAuditLogs = async (format = 'xlsx') => {
    if (!filteredLogs.length) {
      showNotification('warning', 'No log entries to export.');
      return;
    }

    if (format === 'csv') {
      const header = ['Timestamp (IST)', 'User', 'Action', 'Target Date', 'Details'];
      const rows = filteredLogs.map((log) => [
        getISTString(log.timestamp),
        log.userName || '',
        log.action || '',
        formatDate(log.targetDate || getTodayString()),
        log.details || ''
      ]);
      const csv = [header, ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showNotification('success', 'Audit logs exported as CSV!');
      return;
    }

    if (!window.ExcelJS) {
      showNotification('warning', 'Excel export library is loading. Please wait and try again.');
      return;
    }

    const workbook = new window.ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Audit Logs');
    sheet.properties.tabColor = { argb: 'FF115E59' };

    sheet.columns = [
      { header: 'Timestamp (IST)', key: 'timestamp', width: 24 },
      { header: 'User', key: 'user', width: 18 },
      { header: 'Action', key: 'action', width: 25 },
      { header: 'Target Date', key: 'targetDate', width: 15 },
      { header: 'Details', key: 'details', width: 40 }
    ];

    const auditBorder = {
      top: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      left: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      bottom: { style: 'thin', color: { argb: 'FFD1D5DB' } },
      right: { style: 'thin', color: { argb: 'FFD1D5DB' } }
    };

    const headerRow = sheet.getRow(1);
    headerRow.height = 20;
    headerRow.eachCell(cell => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF115E59' } };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      cell.border = auditBorder;
    });

    filteredLogs.forEach((log, index) => {
      const row = sheet.addRow({
        timestamp: getISTString(log.timestamp),
        user: log.userName || '',
        action: log.action || '',
        targetDate: formatDate(log.targetDate || getTodayString()),
        details: log.details || ''
      });

      // NOTE: `row.fill = ...` does not actually apply in ExcelJS — fills must be
      // set per-cell via eachCell. The previous version of this export silently
      // had no zebra striping because of this.
      row.eachCell((cell, colNumber) => {
        cell.border = auditBorder;
        cell.alignment = { vertical: 'top', wrapText: colNumber === 5 };
        if (index % 2 === 1) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      });
    });

    // Lightweight autofit: size each column to its longest single line, capped for readability.
    sheet.columns.forEach((column, colIndex) => {
      let maxLen = column.header ? column.header.length : 10;
      for (let r = 1; r <= sheet.rowCount; r++) {
        const val = sheet.getRow(r).getCell(colIndex + 1).value;
        if (val === null || val === undefined) continue;
        const longestLine = String(val).split('\n').reduce((m, l) => Math.max(m, l.length), 0);
        if (longestLine > maxLen) maxLen = longestLine;
      }
      column.width = Math.min(50, Math.max(10, maxLen + 3));
    });

    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification('success', 'Audit logs exported as Excel!');
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Audit Logs</h2>
          <p className="text-slate-500 dark:text-slate-400">View and export system activity logs</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 rounded-xl shadow border border-slate-200 dark:border-slate-700 p-6">
        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
            <input
              type="text"
              placeholder="Search logs by user, action, or details..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${inputBase} w-full pl-10`}
            />
          </div>
          <div className="sm:w-56 relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className={`${inputBase} w-full pl-10 appearance-none`}
            >
              <option value="all">All Actions</option>
              {uniqueActions.map(action => (
                <option key={action} value={action}>{action}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
          </div>
          <div className="sm:w-56 relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
            <select
              value={selectedUser}
              onChange={(e) => setSelectedUser(e.target.value)}
              className={`${inputBase} w-full pl-10 appearance-none`}
            >
              <option value="all">All Users</option>
              {uniqueUsers.map(user => (
                <option key={user} value={user}>{user}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
          </div>
          <div className="flex gap-2 shrink-0">
            <button
              onClick={() => exportAuditLogs('csv')}
              disabled={!filteredLogs.length}
              className={`px-4 py-2 rounded font-medium transition ${filteredLogs.length
                ? 'bg-blue-600 hover:bg-blue-700 text-white'
                : 'bg-slate-400 cursor-not-allowed text-slate-200'
                }`}
            >
              Export CSV
            </button>
            <button
              onClick={() => exportAuditLogs('xlsx')}
              disabled={!filteredLogs.length}
              className={`px-4 py-2 rounded font-medium transition ${filteredLogs.length
                ? 'bg-green-600 hover:bg-green-700 text-white'
                : 'bg-slate-400 cursor-not-allowed text-slate-200'
                }`}
            >
              Export Excel
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
            <div className="bg-slate-100 dark:bg-slate-700 p-3 rounded-lg text-slate-600 dark:text-slate-300"><History size={20} /></div>
            <div>
              <div className="text-2xl font-bold text-slate-800 dark:text-white">{data.length}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Logs</div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
            <div className="bg-blue-100 dark:bg-blue-900/50 p-3 rounded-lg text-blue-600 dark:text-blue-400"><Search size={20} /></div>
            <div>
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{filteredLogs.length}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Filtered</div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
            <div className="bg-green-100 dark:bg-green-900/50 p-3 rounded-lg text-green-600 dark:text-green-400"><Users size={20} /></div>
            <div>
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">{uniqueUsers.length}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Active Users</div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-4">
            <div className="bg-purple-100 dark:bg-purple-900/50 p-3 rounded-lg text-purple-600 dark:text-purple-400"><Activity size={20} /></div>
            <div>
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{uniqueActions.length}</div>
              <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Action Types</div>
            </div>
          </div>
        </div>

        {/* Logs Table */}
        <div className="overflow-x-auto overflow-y-auto max-h-[600px] relative border border-slate-200 dark:border-slate-700 rounded-lg">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-20 shadow-sm bg-slate-100 dark:bg-slate-700">
              <tr>
                <th onClick={() => handleSort('timestamp')} className="sticky top-0 left-0 z-30 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-r border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                  <div className="flex items-center gap-1.5"><Clock size={14} /> Timestamp {sortConfig.key === 'timestamp' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
                <th onClick={() => handleSort('userName')} className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  <div className="flex items-center gap-1.5"><User size={14} /> User {sortConfig.key === 'userName' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
                <th onClick={() => handleSort('action')} className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  <div className="flex items-center gap-1.5"><Activity size={14} /> Action {sortConfig.key === 'action' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
                <th onClick={() => handleSort('targetDate')} className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  <div className="flex items-center gap-1.5"><Calendar size={14} /> Target Date {sortConfig.key === 'targetDate' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
                <th onClick={() => handleSort('details')} className="sticky top-0 z-20 bg-slate-100 dark:bg-slate-700 px-4 py-3 text-left text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-600 cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors">
                  <div className="flex items-center gap-1.5"><Tag size={14} /> Details {sortConfig.key === 'details' ? (sortConfig.direction === 'asc' ? '↑' : '↓') : '↕'}</div>
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                    {data.length === 0 ? 'No audit logs available.' : 'No logs match the current filters.'}
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setDetailModalLog(log)}
                    className="border-b border-slate-200 dark:border-slate-600 hover:bg-teal-50/50 dark:hover:bg-slate-700/60 cursor-pointer transition-colors"
                    title="Click to view full log details"
                  >
                    <td className="sticky left-0 z-10 bg-white dark:bg-slate-800 px-4 py-3 text-sm text-slate-600 dark:text-slate-400 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]">
                      {getISTString(log.timestamp)}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-slate-800 dark:text-white">
                      {log.userName || 'Unknown'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-semibold border ${log.action?.includes('Created') || log.action?.includes('Submitted') || log.action?.includes('Added')
                        ? 'bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800/50'
                        : log.action?.includes('Updated') || log.action?.includes('Assigned') || log.action?.includes('Changed')
                          ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/50'
                          : log.action?.includes('Deleted') || log.action?.includes('Removed') || log.action?.includes('Unapproved')
                            ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50'
                            : log.action?.includes('Logged In')
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800/50'
                              : 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                        }`}>
                        {log.action?.includes('Created') || log.action?.includes('Added') || log.action?.includes('Submitted') ? <PlusCircle size={12} /> :
                          log.action?.includes('Deleted') || log.action?.includes('Removed') ? <Trash2 size={12} /> :
                            log.action?.includes('Updated') || log.action?.includes('Changed') ? <Edit3 size={12} /> :
                              log.action?.includes('Logged') ? <Activity size={12} /> :
                                log.action?.includes('Assigned') ? <UserCog size={12} /> :
                                  <Tag size={12} />}
                        {log.action || 'Unknown'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                      {formatDate(log.targetDate || getTodayString())}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400 max-w-xs truncate font-mono text-[11px]" title={log.details}>
                      {log.details || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-50 dark:bg-slate-800/80 border border-t-0 border-slate-200 dark:border-slate-700 rounded-b-lg text-xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <span>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>
            <span className="ml-2">
              Showing {sortedFilteredLogs.length === 0 ? 0 : (currentPage - 1) * pageSize + 1} - {Math.min(currentPage * pageSize, sortedFilteredLogs.length)} of {sortedFilteredLogs.length} logs
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
              title="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="font-semibold text-slate-700 dark:text-slate-200 px-2">
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-600 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 transition-colors"
              title="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Log Detail Modal */}
      {detailModalLog && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={(e) => { if (e.target === e.currentTarget) setDetailModalLog(null); }}
        >
          <div className="bg-white dark:bg-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-700 pb-3">
              <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
                <History size={18} className="text-teal-600" /> Audit Log Details
              </h3>
              <button onClick={() => setDetailModalLog(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="font-semibold text-slate-400 uppercase text-[10px]">Timestamp</span>
                  <p className="text-slate-800 dark:text-slate-200 font-mono mt-0.5">{getISTString(detailModalLog.timestamp)}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 uppercase text-[10px]">User</span>
                  <p className="text-slate-800 dark:text-slate-200 font-bold mt-0.5">{detailModalLog.userName}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="font-semibold text-slate-400 uppercase text-[10px]">Action</span>
                  <p className="text-slate-800 dark:text-slate-200 font-medium mt-0.5">{detailModalLog.action}</p>
                </div>
                <div>
                  <span className="font-semibold text-slate-400 uppercase text-[10px]">Target Date</span>
                  <p className="text-slate-800 dark:text-slate-200 mt-0.5">{formatDate(detailModalLog.targetDate)}</p>
                </div>
              </div>
              <div>
                <span className="font-semibold text-slate-400 uppercase text-[10px]">Details</span>
                <div className="mt-1 p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 whitespace-pre-wrap font-mono text-xs max-h-60 overflow-y-auto">
                  {detailModalLog.details || 'No additional details.'}
                </div>
              </div>
            </div>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setDetailModalLog(null)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-200 font-medium text-xs transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- VIEW 5: Admin Panel ---
function AdminView({ users, setUsers, projectsState, setProjects, teamsState, setTeams, appConfigState, setAppConfig, currentUserProfile, recordAudit, showNotification, showConfirm, handleChangePin }) {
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

// --- VIEW 6: Kanban Board ---
function KanbanView({ data, users, theme, setStatusData, currentUserProfile, showNotification, recordAudit }) {
  const [filterDate, setFilterDate] = useState(getTodayString());
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [memberFilter, setMemberFilter] = useState('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [draggingTask, setDraggingTask] = useState(null);

  const shiftKanbanDate = (deltaDays) => {
    const d = new Date(filterDate);
    d.setDate(d.getDate() + deltaDays);
    setFilterDate(d.toISOString().split('T')[0]);
  };

  const dayData = useMemo(() => {
    return data.filter(d => {
      if (d.date !== filterDate || d.status === 'LEAVE') return false;
      if (teamFilter !== 'ALL' && d.team !== teamFilter) return false;
      if (memberFilter !== 'ALL' && d.userId !== memberFilter) return false;
      return true;
    });
  }, [data, filterDate, teamFilter, memberFilter]);

  const uniqueProjects = useMemo(() => {
    const set = new Set();
    data.forEach(d => {
      (d.todayPlan || []).forEach(t => t.project && set.add(t.project));
      (d.todayActuals || []).forEach(t => t.project && set.add(t.project));
    });
    return Array.from(set).filter(Boolean);
  }, [data]);

  const matchesFilters = (task) => {
    if (projectFilter !== 'ALL' && (task.project || 'Others') !== projectFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const inTask = (task.task || '').toLowerCase().includes(q);
      const inUser = (task.userName || '').toLowerCase().includes(q);
      const inJira = (task.jiraId || '').toLowerCase().includes(q);
      if (!inTask && !inUser && !inJira) return false;
    }
    return true;
  };

  const columns = useMemo(() => {
    const cols = {
      'To Do (Plan)': [],
      'In Progress': [],
      'Blocked': [],
      'Completed': []
    };

    dayData.forEach(userDoc => {
      (userDoc.todayPlan || []).forEach((task, pIdx) => {
        if (!task.task?.trim()) return;
        const item = { ...task, userName: userDoc.userName, userId: userDoc.userId, docId: userDoc.id, planIndex: pIdx };
        if (matchesFilters(item)) cols['To Do (Plan)'].push(item);
      });
      (userDoc.todayActuals || []).forEach((task, aIdx) => {
        if (!task.task?.trim()) return;
        const item = { ...task, userName: userDoc.userName, userId: userDoc.userId, docId: userDoc.id, actualIndex: aIdx };
        if (!matchesFilters(item)) return;
        if (task.status === 'Blocked' || task.isBlocked) cols['Blocked'].push(item);
        else if (task.status === 'In Progress') cols['In Progress'].push(item);
        else cols['Completed'].push(item);
      });
    });
    return cols;
  }, [dayData, projectFilter, searchQuery]);

  const handleMoveTask = async (task, targetColumn) => {
    if (!task || !task.userId) return;
    const userDoc = data.find(d => d.date === filterDate && d.userId === task.userId);
    if (!userDoc) {
      showNotification?.('error', 'Cannot find matching daily record.');
      return;
    }

    const currentActuals = [...(userDoc.todayActuals || [])];
    const taskTextNorm = (task.task || '').trim().toLowerCase();
    const existingActualIndex = currentActuals.findIndex(a => (a.task || '').trim().toLowerCase() === taskTextNorm);

    let updatedActuals = [...currentActuals];

    if (targetColumn === 'To Do (Plan)') {
      // Remove from actuals if it was there so it remains purely in plan
      if (existingActualIndex > -1) {
        updatedActuals.splice(existingActualIndex, 1);
      }
    } else {
      const newStatus = targetColumn === 'In Progress' ? 'In Progress' : (targetColumn === 'Blocked' ? 'Blocked' : 'Completed');
      const isBlocked = targetColumn === 'Blocked';

      if (existingActualIndex > -1) {
        updatedActuals[existingActualIndex] = {
          ...updatedActuals[existingActualIndex],
          status: newStatus,
          isBlocked,
          blockerReason: isBlocked ? (updatedActuals[existingActualIndex].blockerReason || 'Blocked on dependency') : ''
        };
      } else {
        updatedActuals.push({
          task: task.task,
          project: task.project || 'Others',
          customProject: task.customProject || '',
          hours: task.hours || '0',
          minutes: task.minutes || '0',
          priority: task.priority || 'Medium',
          status: newStatus,
          isBlocked,
          blockerReason: isBlocked ? 'Blocked on dependency' : '',
          jiraId: task.jiraId || ''
        });
      }
    }

    const updatedDoc = {
      ...userDoc,
      todayActuals: updatedActuals,
      updatedAt: new Date().toISOString()
    };

    try {
      const res = await fetch(`${PROFILE_BACKEND_URL}/api/daily-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedDoc)
      });
      if (!res.ok) throw new Error("Server error");

      setStatusData?.(prev => prev.map(d => d.id === userDoc.id ? updatedDoc : d));
      showNotification?.('success', `Moved to ${targetColumn}`);
      recordAudit?.({
        userName: currentUserProfile?.name || task.userName,
        action: 'Updated Kanban Status',
        targetDate: filterDate,
        details: `Moved "${task.task}" to ${targetColumn}`
      });
    } catch (err) {
      showNotification?.('error', 'Failed to persist Kanban update.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 h-full flex flex-col">
      {/* Header and Controls */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm shrink-0 space-y-3">
        <div className="flex flex-col md:flex-row justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <KanbanSquare style={{ color: theme.accentLight }} /> Interactive Kanban Board
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">Drag cards or use quick-move to change status in real time.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Date:</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => shiftKanbanDate(-1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                title="Previous Day"
              >
                <ChevronLeft size={16} />
              </button>
              <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} className={inputBase} />
              <button
                onClick={() => setFilterDate(getTodayString())}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  filterDate === getTodayString()
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200'
                }`}
              >
                Today
              </button>
              <button
                onClick={() => shiftKanbanDate(1)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors"
                title="Next Day"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
          <div className="flex items-center gap-1.5">
            <Filter size={14} className="text-slate-400" />
            <span className="font-semibold text-slate-500 dark:text-slate-400">Team:</span>
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Teams</option>
              {MEMBER_TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <User size={14} className="text-slate-400" />
            <span className="font-semibold text-slate-500 dark:text-slate-400">Member:</span>
            <select
              value={memberFilter}
              onChange={(e) => setMemberFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Members</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <Tag size={14} className="text-slate-400" />
            <span className="font-semibold text-slate-500 dark:text-slate-400">Project:</span>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Projects</option>
              {uniqueProjects.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div className="relative ml-auto w-full sm:w-56">
            <Search size={13} className="absolute left-2.5 top-2 text-slate-400" />
            <input
              type="text"
              placeholder="Search card or JIRA..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded pl-7 pr-6 py-1 text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 text-xs">✕</button>
            )}
          </div>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex overflow-x-auto gap-6 pb-4 items-start flex-1 min-h-[500px]">
        {Object.entries(columns).map(([colName, tasks]) => (
          <div
            key={colName}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (draggingTask) {
                handleMoveTask(draggingTask, colName);
                setDraggingTask(null);
              }
            }}
            className={`flex-1 min-w-[300px] w-80 bg-slate-100 dark:bg-slate-800/50 rounded-xl p-4 border transition-colors flex flex-col max-h-[80vh] ${
              colName === 'Blocked'
                ? 'border-red-200 dark:border-red-900/30'
                : colName === 'Completed'
                ? 'border-green-200 dark:border-green-900/30'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <div className="flex justify-between items-center mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${
                  colName === 'To Do (Plan)' ? 'bg-blue-500' :
                  colName === 'In Progress' ? 'bg-amber-500' :
                  colName === 'Blocked' ? 'bg-red-500' : 'bg-green-500'
                }`} />
                <h3 className="font-bold text-slate-700 dark:text-slate-200 text-sm flex items-center gap-1.5">
                  {colName}
                  {colName === 'Blocked' && tasks.length > 0 && (
                    <span className="relative flex h-2 w-2 ml-0.5" title="Active blockers present">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                    </span>
                  )}
                </h3>
              </div>
              <span className="bg-white dark:bg-slate-700 text-xs font-bold px-2 py-0.5 rounded shadow-sm text-slate-600 dark:text-slate-300">
                {tasks.length}
              </span>
            </div>

            <div className="overflow-y-auto pr-1 space-y-3 flex-1 hide-scrollbar">
              {tasks.length === 0 && (
                <div className="text-center text-slate-400 dark:text-slate-500 text-xs py-10 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  Drop tasks here
                </div>
              )}
              {tasks.map((task, idx) => {
                const projectColor = getProjectColor(task.project);
                return (
                  <div
                    key={`${task.userId}-${idx}`}
                    draggable={true}
                    onDragStart={() => setDraggingTask(task)}
                    onDragEnd={() => setDraggingTask(null)}
                    className={`bg-white dark:bg-slate-800 p-3.5 rounded-xl shadow-sm border border-l-4 ${projectColor.border} hover:shadow-md transition-all cursor-grab active:cursor-grabbing group`}
                  >
                    <div className="flex justify-between items-start mb-2 gap-2">
                      <span className={`text-[10px] font-mono font-bold ${projectColor.text} ${projectColor.bg} px-2 py-0.5 rounded`}>
                        {task.project || 'General'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {task.priority && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            task.priority === 'High' || task.priority === 'Critical'
                              ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                          }`}>
                            {task.priority}
                          </span>
                        )}
                        {/* Quick Move Selector */}
                        <select
                          value={colName}
                          onChange={(e) => handleMoveTask(task, e.target.value)}
                          aria-label="Move task status"
                          className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 rounded px-1.5 py-0.5 border border-slate-200 dark:border-slate-600 focus:outline-none cursor-pointer hover:bg-slate-200 transition-colors"
                        >
                          <option value="To Do (Plan)">To Do</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Blocked">Blocked</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>
                    </div>

                    <p className="text-sm text-slate-800 dark:text-slate-200 font-medium mb-2.5 leading-snug">
                      <TaskTextWithJira text={task.task} jiraId={task.jiraId} />
                    </p>

                    {task.blockerReason && (
                      <div className="text-xs bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 p-2 rounded-lg mb-2.5 flex gap-1.5 border border-red-100 dark:border-red-900/30">
                        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                        <span className="leading-tight">{task.blockerReason}</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
                      <div className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                        <Avatar name={task.userName} size="xs" />
                        <span className="truncate max-w-[120px]">{task.userName}</span>
                      </div>
                      {task.time && (
                        <div className="flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          <Clock size={11} /> {task.time}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- VIEW 7: Personal Analytics ---
function AnalyticsView({ data, currentUserProfile }) {
  const userEntries = useMemo(
    () => data.filter(d => d.userId === currentUserProfile.id).sort((a, b) => new Date(a.date) - new Date(b.date)),
    [data, currentUserProfile]
  );

  const userStats = useMemo(() => {
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const trendData = last7Days.map(date => {
      const entry = userEntries.find(e => e.date === date);
      let hrs = 0;
      if (entry && entry.status !== 'LEAVE') {
        (entry.todayActuals || []).forEach(t => hrs += durationToHours(t.actualTime || t.time));
      }
      return { name: formatDate(date).slice(0, 6), date, Hours: Number(hrs.toFixed(1)) };
    });

    let totalHoursMonth = 0;
    const currentMonth = getTodayString().slice(0, 7);
    userEntries.filter(e => e.date.startsWith(currentMonth)).forEach(e => {
      if (e.status !== 'LEAVE') (e.todayActuals || []).forEach(t => totalHoursMonth += durationToHours(t.actualTime || t.time));
    });

    // --- SUBMISSION STREAK ---
    // Counts consecutive workdays (Mon-Fri) with a submission, walking back from today.
    // Weekends are skipped rather than breaking the streak. If today hasn't been
    // submitted yet, it's skipped too (rather than zeroing an in-progress streak).
    const entryDates = new Set(userEntries.map(e => e.date));
    let currentStreak = 0;
    const cursor = new Date();
    if (!entryDates.has(getTodayString())) cursor.setDate(cursor.getDate() - 1);
    while (true) {
      const dow = cursor.getDay();
      if (dow === 0 || dow === 6) { cursor.setDate(cursor.getDate() - 1); continue; }
      const dStr = cursor.toISOString().split('T')[0];
      if (entryDates.has(dStr)) {
        currentStreak++;
        cursor.setDate(cursor.getDate() - 1);
      } else break;
    }

    return { trendData, totalHoursMonth: totalHoursMonth.toFixed(1), entriesCount: userEntries.length, currentStreak };
  }, [userEntries]);

  // --- CONTRIBUTION HEATMAP: last 14 weeks, GitHub-style ---
  const heatmapWeeks = useMemo(() => {
    const byDate = {};
    userEntries.forEach(e => {
      let hrs = 0;
      if (e.status !== 'LEAVE') (e.todayActuals || []).forEach(t => hrs += durationToHours(t.actualTime || t.time));
      byDate[e.date] = { status: e.status, hours: hrs };
    });

    const totalWeeks = 14;
    const today = new Date();
    const end = new Date(today);
    end.setDate(end.getDate() + (6 - end.getDay())); // align to end-of-week (Saturday)
    const start = new Date(end);
    start.setDate(start.getDate() - (totalWeeks * 7 - 1));

    const weeks = [];
    const cursor = new Date(start);
    for (let w = 0; w < totalWeeks; w++) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const dStr = cursor.toISOString().split('T')[0];
        week.push({ date: dStr, dow: cursor.getDay(), isFuture: cursor > today, entry: byDate[dStr] || null });
        cursor.setDate(cursor.getDate() + 1);
      }
      weeks.push(week);
    }
    return weeks;
  }, [userEntries]);

  const heatmapCellClass = (day) => {
    if (day.isFuture) return 'bg-transparent';
    if (!day.entry) {
      return (day.dow === 0 || day.dow === 6)
        ? 'bg-transparent'
        : 'bg-slate-100 dark:bg-slate-700/40';
    }
    if (day.entry.status === 'LEAVE') return 'bg-amber-400 dark:bg-amber-600/80';
    const h = day.entry.hours;
    if (h >= 6) return 'bg-teal-700 dark:bg-teal-400';
    if (h >= 3) return 'bg-teal-500 dark:bg-teal-600';
    if (h > 0) return 'bg-teal-300 dark:bg-teal-800';
    return 'bg-teal-100 dark:bg-teal-900/50';
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row items-center gap-6 justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-gradient-to-br from-teal-500 to-cyan-700 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-lg">
            {currentUserProfile.name.charAt(0)}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{currentUserProfile.name}</h2>
            <p className="text-slate-500 dark:text-slate-400">{currentUserProfile.team} • {currentUserProfile.role}</p>
          </div>
        </div>
        <div className="flex gap-4 flex-wrap justify-center">
          <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-xl text-center border border-blue-100 dark:border-blue-800/50">
            <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">{userStats.totalHoursMonth}h</p>
            <p className="text-xs font-bold text-blue-800 dark:text-blue-300 uppercase mt-1">This Month</p>
          </div>
          <div className="bg-green-50 dark:bg-green-900/30 p-4 rounded-xl text-center border border-green-100 dark:border-green-800/50">
            <p className="text-3xl font-bold text-green-600 dark:text-green-400">{userStats.entriesCount}</p>
            <p className="text-xs font-bold text-green-800 dark:text-green-300 uppercase mt-1">Total Submissions</p>
          </div>
          <div className="bg-orange-50 dark:bg-orange-900/30 p-4 rounded-xl text-center border border-orange-100 dark:border-orange-800/50">
            <p className="text-3xl font-bold text-orange-600 dark:text-orange-400 flex items-center justify-center gap-1">
              {userStats.currentStreak}{userStats.currentStreak > 0 && <span className="text-xl">🔥</span>}
            </p>
            <p className="text-xs font-bold text-orange-800 dark:text-orange-300 uppercase mt-1">Day Streak</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-6">Last 7 Days Burn-down</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={userStats.trendData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.3} vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} dy={10} />
              <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ stroke: '#8b5cf6', strokeWidth: 2, strokeDasharray: '4 4' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
              <Line type="monotone" dataKey="Hours" stroke="#8b5cf6" strokeWidth={3} dot={{ r: 5, fill: '#8b5cf6', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 8 }} animationDuration={1500} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-4">Contribution Heatmap</h3>
        <div className="flex gap-1 overflow-x-auto pb-2">
          {heatmapWeeks.map((week, wi) => (
            <div key={wi} className="flex flex-col gap-1">
              {week.map((day, di) => (
                <div
                  key={di}
                  title={`${day.date}${day.entry ? (day.entry.status === 'LEAVE' ? ' — On Leave' : ` — ${day.entry.hours.toFixed(1)}h logged`) : ''}`}
                  className={`w-3 h-3 rounded-sm ${heatmapCellClass(day)}`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 mt-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-sm bg-slate-100 dark:bg-slate-700/40" />
            <div className="w-3 h-3 rounded-sm bg-teal-100 dark:bg-teal-900/50" />
            <div className="w-3 h-3 rounded-sm bg-teal-300 dark:bg-teal-800" />
            <div className="w-3 h-3 rounded-sm bg-teal-500 dark:bg-teal-600" />
            <div className="w-3 h-3 rounded-sm bg-teal-700 dark:bg-teal-400" />
          </div>
          <span>More</span>
          <span className="flex items-center gap-1 ml-3"><div className="w-3 h-3 rounded-sm bg-amber-400 dark:bg-amber-600/80" /> On Leave</span>
        </div>
      </div>
    </div>
  );
}

// --- VIEW 8: Timeline View ---
function TimelineView({ data }) {
  const [hideEmpty, setHideEmpty] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [teamFilter, setTeamFilter] = useState('ALL');

  const timelineData = useMemo(() => {
    const grouped = data.reduce((acc, entry) => {
      if (teamFilter !== 'ALL' && entry.team !== teamFilter) return acc;
      if (hideEmpty && entry.status !== 'LEAVE' && (!entry.todayActuals || entry.todayActuals.length === 0)) {
        return acc;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchesName = (entry.userName || '').toLowerCase().includes(q);
        const matchesTask = (entry.todayActuals || []).some(t => (t.task || '').toLowerCase().includes(q));
        if (!matchesName && !matchesTask) return acc;
      }
      if (!acc[entry.date]) acc[entry.date] = [];
      acc[entry.date].push(entry);
      return acc;
    }, {});
    return Object.entries(grouped).sort((a, b) => new Date(b[0]) - new Date(a[0])).slice(0, 14); // Last 14 active days
  }, [data, hideEmpty, searchQuery, teamFilter]);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="text-center mb-6">
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white flex items-center justify-center gap-3">
          <GitCommit className="text-teal-500" size={32} /> Historical Timeline
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">Chronological feed of team updates over the last 14 active days.</p>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-white dark:bg-slate-800 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Filter size={13} className="text-slate-400" />
            <span className="font-semibold text-slate-500 dark:text-slate-400">Team:</span>
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded px-2 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="ALL">All Teams</option>
              {MEMBER_TEAMS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer font-medium text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={hideEmpty}
              onChange={(e) => setHideEmpty(e.target.checked)}
              className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-3.5 h-3.5"
            />
            Hide Empty Submissions (0 tasks)
          </label>
        </div>

        <div className="relative w-full sm:w-60">
          <Search size={13} className="absolute left-2.5 top-2 text-slate-400" />
          <input
            type="text"
            placeholder="Search member or task..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded pl-7 pr-6 py-1 text-slate-700 dark:text-slate-200 focus:outline-none"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 text-xs">✕</button>
          )}
        </div>
      </div>

      {timelineData.length === 0 ? (
        <div className="text-center py-12 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400">
          No timeline activity matches the current filters.
        </div>
      ) : (
        <div className="relative border-l-2 border-teal-200 dark:border-teal-800/50 ml-4 md:ml-8 space-y-10">
          {timelineData.map(([date, entries], index) => (
            <div key={date} className="relative pl-8 md:pl-12 animate-in slide-in-from-bottom-8 fill-mode-both" style={{ animationDelay: `${index * 100}ms` }}>
              <div className="absolute -left-[9px] top-1 w-4 h-4">
                {index === 0 && <span className="absolute inset-0 rounded-full bg-teal-400 opacity-75 animate-ping" />}
                <div className="relative w-4 h-4 bg-teal-500 rounded-full ring-4 ring-white dark:ring-slate-900 shadow-sm"></div>
              </div>
              <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-4 bg-white dark:bg-slate-800 inline-block px-4 py-1.5 rounded-full shadow-sm border border-slate-100 dark:border-slate-700">
                {formatDate(date)}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                {entries.map(entry => (
                  <div key={entry.id} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex items-center gap-2">
                        <Avatar name={entry.userName} size="sm" />
                        <span className="font-bold text-slate-700 dark:text-slate-200 text-sm">{entry.userName}</span>
                      </div>
                      {entry.status === 'LEAVE' ? (
                        <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded font-bold">LEAVE</span>
                      ) : (
                        <span className="text-xs text-slate-500 font-medium">{entry.todayActuals?.length || 0} tasks</span>
                      )}
                    </div>
                    {entry.status !== 'LEAVE' && (
                      <ul className="space-y-1.5">
                        {(entry.todayActuals || []).slice(0, 3).map((t, i) => (
                          <li key={i} className="text-sm text-slate-600 dark:text-slate-400 truncate flex items-center gap-2">
                            <CheckCircle2 size={12} className={t.status === 'Completed' ? 'text-green-500' : 'text-slate-400'} /> <TaskTextWithJira text={t.task} jiraId={t.jiraId} />
                          </li>
                        ))}
                        {(entry.todayActuals?.length > 3) && (
                          <li className="text-xs text-teal-500 font-medium italic mt-1">+ {entry.todayActuals.length - 3} more</li>
                        )}
                        {(!entry.todayActuals || entry.todayActuals.length === 0) && (
                          <li className="text-xs text-slate-400 italic">No actual tasks recorded</li>
                        )}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}