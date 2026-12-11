// --- TEAM CONFIGURATION ---
export const PROJECTS = ['SMNGUI', 'Hardware', 'Core', 'SandC', 'AWS', 'CST'];
export const MEMBER_TEAMS = ['StreetMan QA', 'StreetMan Dev', 'Hardware', 'StreetMan NexGen Dev'];

// PROJECT MAPPING FOR EXPORT
export const PROJECT_CATEGORIES = {
  'Hardware': 'Hardware',
  'SMNGUI': 'SMNGUI',
  'Core': 'Core',
  'SandC': 'SandC',
  'AWS': 'AWS',
  'CST': 'CST'
};
export const PROJECT_OPTIONS = [...Object.keys(PROJECT_CATEGORIES), 'Others'];

export const PROJECT_COLOR_MAP = {
  'SMNGUI': { border: 'border-l-teal-500', text: 'text-teal-400', bg: 'bg-teal-600/10' },
  'Hardware': { border: 'border-l-orange-500', text: 'text-orange-400', bg: 'bg-orange-600/10' },
  'Core': { border: 'border-l-sky-500', text: 'text-sky-400', bg: 'bg-sky-600/10' },
  'SandC': { border: 'border-l-purple-500', text: 'text-purple-400', bg: 'bg-purple-600/10' },
  'AWS': { border: 'border-l-yellow-500', text: 'text-yellow-500', bg: 'bg-yellow-600/10' },
  'CST': { border: 'border-l-pink-500', text: 'text-pink-400', bg: 'bg-pink-600/10' },
};
export const getProjectColor = (project) => PROJECT_COLOR_MAP[project] || { border: 'border-l-slate-500', text: 'text-slate-400', bg: 'bg-slate-600/10' };

// Determined early (only depends on the URL, not on PROFILES) so it can safely
// be used by SYSTEM_DATA_STORAGE_KEY below without a temporal-dead-zone error.
export const activeProfileKey =
    typeof window !== 'undefined' && window.location.pathname.startsWith("/Interns2026")
        ? "new_hires"
        : "default";

// Link people are sent to in reminders: the address the app is open on, plus the
// /Interns2026 path for the new-hire profile.
export const APP_URL = typeof window !== 'undefined'
    ? `${window.location.origin}${activeProfileKey === 'new_hires' ? '/Interns2026' : ''}/`
    : 'https://192.168.26.210:3000/';

export const SYSTEM_DATA_STORAGE_KEY =
    activeProfileKey === "new_hires"
        ? "scrum_newhire_system_data_backup"
        : "scrum_system_data_backup";
export const JIRA_PATTERN = /[A-Z]{2,}-\d+/g;

// HARDCODED TEAM MEMBERS
// --- USER & PROFILE CONFIGURATION ---
export const DEFAULT_USERS = [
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

export const NEW_HIRE_USERS = [
  { id: '1549', name: 'Harris', team: 'New Hires', role: 'MEMBER', pin: 'Harris' },
  { id: '1550', name: 'Vigneswaran', team: 'New Hires', role: 'MEMBER', pin: 'Vigneswaran' },
  { id: '1551', name: 'Vishal', team: 'New Hires', role: 'MEMBER', pin: 'Vishal' },

  { id: 'Gobi', name: 'Gobi S', team: 'StreetMan Dev', role: 'ADMIN', pin: 'Gobi' },
  { id: 'Shanmugam', name: 'Shanmugam S', team: 'StreetMan Dev', role: 'ADMIN', pin: 'Shanmugam' },
  { id: 'Ravi', name: 'Ravichandran C', team: 'StreetMan QA', role: 'ADMIN', pin: 'Ravi' }
];

export const PROFILES = {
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

export const activeProfile = PROFILES[activeProfileKey] || PROFILES.default;
// VITE_API_URL (or VITE_API_URL_NEW_HIRES for the /Interns2026 profile) overrides
// the hardcoded LAN address, e.g. for local development against localhost:3001.
const envApiUrl = activeProfileKey === 'new_hires'
  ? import.meta.env?.VITE_API_URL_NEW_HIRES
  : import.meta.env?.VITE_API_URL;
export const PROFILE_BACKEND_URL = (envApiUrl || activeProfile.url).replace(/\/$/, '');
export const USERS_DATA = activeProfile.users;

// Set this to your Jira instance to make ticket chips clickable, e.g. 'https://yourcompany.atlassian.net/browse/'
// Left blank, ticket IDs still render as a highlighted chip — just not a hyperlink.
export const JIRA_BASE_URL = 'https://dhyan.atlassian.net/browse/';

// --- GLOBAL STYLES ---
export const inputBase = "border border-border-default bg-surface-card text-text-primary text-sm px-3 py-2 outline-none transition-all duration-300 focus:ring-2 focus:ring-accent focus:ring-offset-1 focus:ring-offset-surface-card focus:border-accent rounded-lg disabled:bg-surface-subtle disabled:text-text-muted disabled:cursor-not-allowed placeholder:text-text-muted shadow-sm hover:shadow-md";

// Material Design CSS animations (injected into page head)
export const materialDesignStyles = `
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

// --- TOAST STACK (replaces the old single Notification component) ---
export const TOAST_STYLES = {
  success: { bg: 'bg-emerald-50 dark:bg-emerald-900/30', border: 'border-emerald-200 dark:border-emerald-700', icon: '✓', iconBg: 'bg-emerald-100 dark:bg-emerald-800', text: 'text-emerald-800 dark:text-emerald-200', title: 'text-emerald-900 dark:text-emerald-100', bar: 'bg-emerald-500' },
  error: { bg: 'bg-red-50 dark:bg-red-900/30', border: 'border-red-200 dark:border-red-700', icon: '✕', iconBg: 'bg-red-100 dark:bg-red-800', text: 'text-red-800 dark:text-red-200', title: 'text-red-900 dark:text-red-100', bar: 'bg-red-500' },
  warning: { bg: 'bg-amber-50 dark:bg-amber-900/30', border: 'border-amber-200 dark:border-amber-700', icon: '!', iconBg: 'bg-amber-100 dark:bg-amber-800', text: 'text-amber-800 dark:text-amber-200', title: 'text-amber-900 dark:text-amber-100', bar: 'bg-amber-500' },
  info: { bg: 'bg-blue-50 dark:bg-blue-900/30', border: 'border-blue-200 dark:border-blue-700', icon: 'ℹ', iconBg: 'bg-blue-100 dark:bg-blue-800', text: 'text-blue-800 dark:text-blue-200', title: 'text-blue-900 dark:text-blue-100', bar: 'bg-blue-500' },
};

// Deterministic color for an avatar, derived from the name so the same person
// always gets the same color across every view.
export const AVATAR_PALETTE = [
  { bg: 'bg-teal-500', ring: 'ring-teal-500/30' },
  { bg: 'bg-cyan-500', ring: 'ring-cyan-500/30' },
  { bg: 'bg-violet-500', ring: 'ring-violet-500/30' },
  { bg: 'bg-fuchsia-500', ring: 'ring-fuchsia-500/30' },
  { bg: 'bg-rose-500', ring: 'ring-rose-500/30' },
  { bg: 'bg-amber-500', ring: 'ring-amber-500/30' },
  { bg: 'bg-lime-500', ring: 'ring-lime-500/30' },
  { bg: 'bg-sky-500', ring: 'ring-sky-500/30' },
];

export const AVATAR_SIZES = { xs: 'w-6 h-6 text-[10px]', sm: 'w-8 h-8 text-xs', md: 'w-10 h-10 text-sm', lg: 'w-14 h-14 text-lg' };

export const STAT_CARD_THEMES = {
  blue: { grad: 'from-blue-500 to-cyan-500', icon: 'text-blue-500 dark:text-blue-400', value: 'text-blue-700 dark:text-blue-300' },
  green: { grad: 'from-emerald-500 to-teal-500', icon: 'text-emerald-500 dark:text-emerald-400', value: 'text-emerald-700 dark:text-emerald-300' },
  orange: { grad: 'from-orange-500 to-amber-500', icon: 'text-orange-500 dark:text-orange-400', value: 'text-orange-700 dark:text-orange-300' },
  red: { grad: 'from-rose-500 to-red-500', icon: 'text-red-500 dark:text-red-400', value: 'text-red-700 dark:text-red-300' },
};
