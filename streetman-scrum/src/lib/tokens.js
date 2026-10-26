import { useState, useEffect } from 'react';

/**
 * Reads a computed CSS variable from the root <html> element.
 * @param {string} varName - CSS variable name (with or without leading '--')
 * @param {string} fallback - Fallback value if variable is missing
 * @returns {string} The trimmed computed color/value
 */
export function getToken(varName, fallback = '') {
  if (typeof document === 'undefined') return fallback;
  const normalized = varName.startsWith('--') ? varName : `--${varName}`;
  const val = getComputedStyle(document.documentElement).getPropertyValue(normalized).trim();
  return val || fallback;
}

/**
 * Returns the 8-series fixed color-blind safe chart palette.
 * @param {boolean} [forcedDark] - Optional override for dark mode detection
 * @returns {string[]} Array of 8 hex color strings
 */
export function getChartPalette(forcedDark = null) {
  const isDark = forcedDark !== null 
    ? forcedDark 
    : (typeof document !== 'undefined' && document.documentElement.getAttribute('data-mode') === 'dark');

  const fallbackLight = [
    '#0d9488', '#d97706', '#0284c7', '#7c3aed',
    '#be123c', '#059669', '#c2410c', '#475569'
  ];

  const fallbackDark = [
    '#14b8a6', '#fbbf24', '#38bdf8', '#a78bfa',
    '#fb7185', '#34d399', '#fb923c', '#94a3b8'
  ];

  const seriesVars = [
    '--chart-1', '--chart-2', '--chart-3', '--chart-4',
    '--chart-5', '--chart-6', '--chart-7', '--chart-8'
  ];

  return seriesVars.map((v, i) => getToken(v, (isDark ? fallbackDark : fallbackLight)[i]));
}

/**
 * Returns a complete snapshot of colors needed for chart rendering.
 * @returns {object} Chart theme config
 */
export function getChartTheme() {
  const isDark = typeof document !== 'undefined' && document.documentElement.getAttribute('data-mode') === 'dark';
  return {
    isDark,
    accent: getToken('--accent', isDark ? '#14b8a6' : '#0d9488'),
    text: getToken('--text-secondary', isDark ? '#94a3b8' : '#475569'),
    grid: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.06)',
    cardBg: isDark ? '#111827' : '#ffffff',
    tooltipBg: isDark ? '#1f2937' : '#ffffff',
    series: getChartPalette(isDark),
  };
}

/**
 * Subscribes to documentElement attribute mutations (data-mode, data-theme)
 * to re-resolve CSS variables on theme/mode change.
 * @param {Function} callback - Called whenever tokens change
 * @returns {Function} Unsubscribe function
 */
export function subscribeTokens(callback) {
  if (typeof document === 'undefined') return () => {};

  const observer = new MutationObserver((mutations) => {
    for (const m of mutations) {
      if (m.type === 'attributes' && (m.attributeName === 'data-mode' || m.attributeName === 'data-theme' || m.attributeName === 'class')) {
        callback(getChartTheme());
        break;
      }
    }
  });

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-mode', 'data-theme', 'class'],
  });

  return () => observer.disconnect();
}

/**
 * React hook that returns the current chart theme and re-renders on theme/mode changes.
 */
export function useChartTheme() {
  const [theme, setTheme] = useState(() => getChartTheme());

  useEffect(() => {
    setTheme(getChartTheme());
    return subscribeTokens(setTheme);
  }, []);

  return theme;
}
