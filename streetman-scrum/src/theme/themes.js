// PER-PROJECT ACCENT (used for card left-borders + badges so boards can be scanned by project)
// THEME PRESETS: reskins the primary brand chrome (nav, hero dashboard, command
// palette, floating quick-actions, login) via inline styles. The app's semantic
// colors (red=blocked, amber=leave, green=approved, per-project kanban colors,
// per-person avatar colors) intentionally stay fixed across all themes — only
// the "brand accent" changes, since recoloring semantic meaning would hurt
// scannability rather than help it.
export const THEME_PRESETS = {
  midnight: { name: 'Midnight', emoji: '🌌', swatch: '#0d9488', accent: '#0d9488', accentDark: '#115e59', accentLight: '#2dd4bf', heroVia: '#042f2e' },
  emerald: { name: 'Emerald', emoji: '🟢', swatch: '#10b981', accent: '#10b981', accentDark: '#065f46', accentLight: '#34d399', heroVia: '#064e3b' },
  ocean: { name: 'Ocean', emoji: '🔵', swatch: '#0ea5e9', accent: '#0ea5e9', accentDark: '#075985', accentLight: '#38bdf8', heroVia: '#0c4a6e' },
  purple: { name: 'Purple', emoji: '🟣', swatch: '#8b5cf6', accent: '#8b5cf6', accentDark: '#5b21b6', accentLight: '#a78bfa', heroVia: '#3b0764' },
  sunset: { name: 'Sunset', emoji: '🟠', swatch: '#f97316', accent: '#f97316', accentDark: '#9a3412', accentLight: '#fb923c', heroVia: '#7c2d12' },
};

export const getTheme = (key) => THEME_PRESETS[key] || THEME_PRESETS.midnight;

export const getStoredMode = () => {
  try {
    return localStorage.getItem('scrum_mode') || 'system';
  } catch {
    return 'system';
  }
};

export const applyMode = (mode) => {
  const validMode = ['light', 'dark', 'system'].includes(mode) ? mode : 'system';
  try {
    localStorage.setItem('scrum_mode', validMode);
  } catch { /* ignore */ }

  if (typeof document === 'undefined') return validMode;
  const isDark = validMode === 'dark' || (validMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  const effective = isDark ? 'dark' : 'light';
  const root = document.documentElement;
  root.setAttribute('data-mode', effective);
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  return effective;
};

export const applyTheme = (key) => {
  const themeKey = THEME_PRESETS[key] ? key : 'midnight';
  try {
    localStorage.setItem('scrum_theme', themeKey);
  } catch { /* ignore */ }

  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', themeKey);
  }
  return getTheme(themeKey);
};
