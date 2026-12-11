# Styling Inventory & Architecture Audit

This document audits the current styling architecture of ScrumMan (`streetman-scrum`), including theming mechanisms, styling patterns, arbitrary Tailwind usage, repeated markup, chart styling, and refactoring blockers.

---

## 1. How Themes Work

### Theme Definition (`src/theme/themes.js`)
Themes are defined as a static JavaScript dictionary of 5 presets in [`src/theme/themes.js`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/theme/themes.js):

```javascript
export const THEME_PRESETS = {
  midnight: { name: 'Midnight', emoji: '🌌', swatch: '#0d9488', accent: '#0d9488', accentDark: '#115e59', accentLight: '#2dd4bf', heroVia: '#042f2e' },
  emerald:  { name: 'Emerald',  emoji: '🟢', swatch: '#10b981', accent: '#10b981', accentDark: '#065f46', accentLight: '#34d399', heroVia: '#064e3b' },
  ocean:    { name: 'Ocean',    emoji: '🔵', swatch: '#0ea5e9', accent: '#0ea5e9', accentDark: '#075985', accentLight: '#38bdf8', heroVia: '#0c4a6e' },
  purple:   { name: 'Purple',   emoji: '🟣', swatch: '#8b5cf6', accent: '#8b5cf6', accentDark: '#5b21b6', accentLight: '#a78bfa', heroVia: '#3b0764' },
  sunset:   { name: 'Sunset',   emoji: '🟠', swatch: '#f97316', accent: '#f97316', accentDark: '#9a3412', accentLight: '#fb923c', heroVia: '#7c2d12' },
};
export const getTheme = (key) => THEME_PRESETS[key] || THEME_PRESETS.midnight;
```

Each preset provides 5 hex color codes:
- `swatch` / `accent`: Primary brand accent (e.g. `#0d9488` for Midnight, `#8b5cf6` for Purple).
- `accentDark`: Darker gradient stop (e.g. `#115e59`).
- `accentLight`: Light accent for text highlights, active icons, badges (e.g. `#2dd4bf`).
- `heroVia`: Middle gradient color stop for the Dashboard hero banner (e.g. `#042f2e`).

### How the `theme` Prop Reaches Components
In [`src/App.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/App.jsx):
1. State is managed via `useState` and persisted to LocalStorage under the key `scrum_theme`:
   ```javascript
   const [themeKey, setThemeKey] = useState(() => {
     try { return localStorage.getItem('scrum_theme') || 'midnight'; } catch { return 'midnight'; }
   });
   const theme = getTheme(themeKey);
   ```
2. The `theme` object is drilled down via React props to only **5 specific components**:
   - `<SidebarNav theme={theme} themeKey={themeKey} setThemeKey={setThemeKey} ... />`
   - `<DashboardView theme={theme} ... />`
   - `<KanbanView theme={theme} ... />`
   - `<LoginView theme={theme} ... />`
   - `<CommandPalette theme={theme} ... />`
3. **The other 5 views do not receive `theme` at all**:
   - `InputView`, `ReportsView`, `AnalyticsView`, `TimelineView`, `AuditLogsView`, and `AdminView` receive no theme props and instead hardcode Tailwind's default `teal-*` classes.

### How Theme Colors Are Applied
Themes are applied using a hybrid of three competing mechanisms:

1. **Inline Styles with Hex Opacity Suffixes (Primary Theming Method)**:
   Elements directly bind CSS properties to strings constructed by appending 2-character hex opacity suffixes to `theme.accent`:
   - `${theme.accent}26` (~15% opacity background in `CommandPalette.jsx` and `SidebarNav.jsx`)
   - `${theme.accent}33` (20% opacity border and glow in `DashboardView.jsx` and `QuickActionsBar.jsx`)
   - `${theme.accent}4d` (30% opacity border in `LoginView.jsx`)
   - `${theme.accent}1a` (10% opacity glow in `DashboardView.jsx`)
   - `${theme.accent}55` (33% opacity border in `SidebarNav.jsx`)
   - `${theme.accent}1f` (12% opacity radial dots in `LoginView.jsx`)
   - Dynamic gradients: `linear-gradient(to bottom right, #0f172a, ${theme.heroVia}, #0f172a)`

2. **Scoped CSS Custom Properties + Arbitrary Tailwind Classes**:
   In [`LoginView.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/views/LoginView.jsx) and [`QuickActionsBar.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/components/QuickActionsBar.jsx), the root element defines CSS variables inline:
   ```jsx
   style={{ '--accent': theme.accent, '--accent-light': theme.accentLight }}
   ```
   Nested children then style themselves via arbitrary Tailwind class syntax:
   - `focus:border-[color:var(--accent)]`
   - `hover:border-[color:var(--accent)]/50`
   - `hover:bg-[color:var(--accent)]/5`
   - `group-hover:text-[color:var(--accent-light)]`
   *(Note: These variables exist only on those two local subtrees; they are not declared on `:root` or `body`.)*

3. **Global Constants in [`src/lib/constants.js`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/lib/constants.js)**:
   - `inputBase`: A static, un-themed Tailwind class string shared across 6 views (`border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 ... focus:ring-teal-500 focus:border-teal-500 rounded-lg ...`). It hardcodes `teal-500` regardless of the active theme preset.
   - `materialDesignStyles`: An unreferenced string containing `@keyframes ripple` and `.ripple-button` CSS intended for `<style>` injection.
   - `STAT_CARD_THEMES`: Hardcoded Tailwind gradient/color pairings (`blue`, `green`, `orange`, `red`) used by `GlassStatCard`.
   - `TOAST_STYLES`: Hardcoded status palettes (`emerald`, `red`, `amber`, `blue`) for toasts.
   - `AVATAR_PALETTE`: An array of 8 fixed background/ring pairs (`bg-teal-500`, `bg-cyan-500`, `bg-violet-500`, etc.) assigned via name hashing.

4. **CSS Files (`index.css` & `App.css`)**:
   - `index.css`: Contains only `@import "tailwindcss";`, `:root { color-scheme: light dark; background-color: #f8fafc; }`, and global `body` typography. Contains zero CSS theme variables.
   - `App.css`: Contains 42 lines of default Vite boilerplate (`.logo`, `#root`, `@keyframes logo-spin`). It is completely unimported and unused.

---

## 2. Styling Inventory Metrics

Counts of hardcoded hex/rgb colors, inline `style={{}}` declarations, and arbitrary Tailwind utility classes (`w-[...]`, `text-[...]`, `min-w-[...]`, `z-[...]`, etc.) per file:

### Views (`src/views/`)

| File | Hardcoded Colors | Inline `style={{}}` | Arbitrary Tailwind | Key Arbitrary Classes Observed |
|---|:---:|:---:|:---:|---|
| `AdminView.jsx` | 0 | 0 | 0 | None (relies on `${inputBase}`) |
| `AnalyticsView.jsx` | 5 (4 hex, 1 rgb) | 0 | 1 | `text-[11px]` |
| `AuditLogsView.jsx` | 2 (2 rgb) | 0 | 13 | `text-[10px]`, `text-[11px]`, `max-h-[600px]`, `shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]` |
| `DashboardView.jsx` | 6 (5 hex, 1 rgb) | 7 | 23 | `text-[10px]`, `text-[11px]`, `min-h-[100px]`, `min-h-[220px]`, `max-h-[90vh]` |
| `InputView.jsx` | 0 | 1 | 20 | `text-[10px]`, `text-[11px]`, `min-w-[105px]`, `min-w-[260px]`, `min-w-[320px]`, `scale-[1.01]` |
| `KanbanView.jsx` | 0 | 1 | 8 | `text-[10px]`, `text-[11px]`, `min-w-[300px]`, `max-w-[120px]`, `min-h-[500px]`, `max-h-[80vh]` |
| `LoginView.jsx` | 0 | 3 | 9 | `border-[color:var(--accent)]`, `bg-[color:var(--accent)]`, `text-[color:var(--accent-light)]`, `text-[10px]`, `text-[11px]` |
| `ReportsView.jsx` | 19 (16 hex, 3 rgb) | 1 | 7 | `h-[350px]`, `max-h-[65vh]`, `max-h-[85vh]`, `text-[10px]` |
| `TimelineView.jsx` | 0 | 1 | 2 | `-left-[9px]`, `text-[10px]` |
| **Subtotal (Views)** | **32** | **14** | **83** | |

### Components (`src/components/`)

| File | Hardcoded Colors | Inline `style={{}}` | Arbitrary Tailwind | Key Arbitrary Classes Observed |
|---|:---:|:---:|:---:|---|
| `AnimatedCounter.jsx` | 0 | 0 | 0 | Standard utilities |
| `AppModal.jsx` | 0 | 0 | 1 | `z-[9998]` |
| `AutoResizeTextarea.jsx` | 0 | 1 | 0 | Dynamic `minHeight` |
| `Avatar.jsx` | 0 | 0 | 0 | Uses `AVATAR_PALETTE` |
| `CircularProgress.jsx` | 2 (1 hex, 1 rgb) | 2 | 1 | `text-[9px]`, SVG stroke math |
| `CommandPalette.jsx` | 0 | 2 | 3 | `z-[10000]`, `text-[10px]` |
| `ErrorScreen.jsx` | 0 | 0 | 0 | Standard utilities |
| `GlassStatCard.jsx` | 0 | 0 | 3 | `p-[1.5px]`, `rounded-[15px]`, `text-[10px]` |
| `KeyboardShortcutsModal.jsx` | 0 | 0 | 1 | `z-[10000]` |
| `LoadingScreen.jsx` | 0 | 0 | 0 | Hardcoded `border-teal-600` |
| `MobileHeader.jsx` | 1 (1 rgb) | 0 | 2 | `text-[10px]`, `shadow-[0_0_6px_rgba(16,185,129,0.7)]` |
| `QuickActionsBar.jsx` | 0 | 4 | 2 | `z-[9000]`, `border-[color:var(--accent)]` |
| `SidebarNav.jsx` | 1 (1 rgb) | 5 | 7 | `text-[9px]`, `text-[10px]`, `text-[11px]`, `shadow-[0_0_8px_rgba(16,185,129,0.7)]` |
| `Sparkline.jsx` | 1 (1 hex) | 1 | 0 | Default `#0d9488` stroke |
| `TaskTextWithJira.jsx` | 0 | 0 | 1 | `text-[10px]` |
| `TimeInput.jsx` | 0 | 0 | 4 | `text-[10px]` |
| `ToastCard.jsx` | 0 | 1 | 0 | Animation duration |
| `ToastStack.jsx` | 0 | 0 | 1 | `z-[9999]` |
| `usePaletteConfig.jsx` | 0 | 0 | 0 | Hook logic |
| **Subtotal (Components)** | **5** | **16** | **23** | |
| **TOTALS (Combined)** | **37** | **30** | **106** | |

---

## 3. Repeated UI Patterns (Copy-Pasted Markup Inventory)

### 1. Primary Action Buttons
- **`DashboardView.jsx` (Line 767)**:
  ```jsx
  <button onClick={() => setShowEmailModal(true)} className="flex items-center gap-2 px-3 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors active:scale-95">
  ```
- **`InputView.jsx` (Line 925)**:
  ```jsx
  <button type="submit" disabled={isSubmitting} className="w-full sm:w-auto px-6 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg text-sm shadow-md transition-all duration-200 flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50">
  ```
- **`AdminView.jsx` (Line 218)**:
  ```jsx
  <button onClick={handleAddTeam} className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-medium rounded-lg text-sm shadow-sm transition-colors flex items-center gap-1.5 active:scale-95">
  ```

### 2. Form Inputs & Select Controls
- **`AdminView.jsx` (Line 217)**:
  ```jsx
  <input type="text" placeholder="New Team Name" className={`flex-1 ${inputBase}`} value={newTeam} onChange={e => setNewTeam(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddTeam()} />
  ```
- **`AuditLogsView.jsx` (Line 131)**:
  ```jsx
  <input type="text" placeholder="Search logs..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`${inputBase} w-full pl-10`} />
  ```
- **`LoginView.jsx` (Line 42) [Without `inputBase`]**:
  ```jsx
  <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search team member or ID..." className="w-full bg-slate-800/80 border border-slate-700/80 rounded-lg pl-8 pr-7 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-[color:var(--accent)]" />
  ```
- **`AppModal.jsx` (Line 42) [Without `inputBase`]**:
  ```jsx
  <input autoFocus type={inputType} value={inputValue} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500" />
  ```

### 3. Container & Dashboard Cards
- **`DashboardView.jsx` (Line 746)**:
  ```jsx
  <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
  ```
- **`AnalyticsView.jsx` (Line 136)**:
  ```jsx
  <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700">
  ```
- **`InputView.jsx` (Line 583)**:
  ```jsx
  <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 md:p-6 mb-6">
  ```

### 4. Status Badges & Pills
- **`AdminView.jsx` (Line 176) & `LoginView.jsx` (Line 93)**:
  ```jsx
  <span className="text-[10px] bg-rose-950/60 text-rose-300 border border-rose-800/60 px-2 py-0.5 rounded font-mono font-bold flex items-center gap-1"><ShieldCheck size={11} /> ADMIN</span>
  ```
- **`AdminView.jsx` (Line 177) & `LoginView.jsx` (Line 94)**:
  ```jsx
  <span className="text-[10px] bg-amber-900/30 text-amber-400 border border-amber-800/50 px-2 py-0.5 rounded font-mono font-bold">SM</span>
  ```
- **`MobileHeader.jsx` (Line 21)**:
  ```jsx
  <span className="text-[10px] bg-teal-900/50 text-teal-300 border border-teal-700/50 px-1.5 py-0.5 rounded uppercase font-mono font-semibold">{activeTab}</span>
  ```

### 5. Tables & Grids
- **`DashboardView.jsx` (Lines 782–787)**:
  ```jsx
  <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700">
    <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-semibold text-xs uppercase tracking-wider">
  ```
- **`AuditLogsView.jsx` (Lines 160–166)**:
  ```jsx
  <table className="w-full text-left text-xs text-slate-600 dark:text-slate-300">
    <thead className="bg-slate-50 dark:bg-slate-800/50 sticky top-0 border-b border-slate-200 dark:border-slate-700 font-semibold text-slate-700 dark:text-slate-200">
  ```
- **`ReportsView.jsx` (Lines 376–380)**:
  ```jsx
  <table className="w-full text-left border-collapse text-xs">
    <thead className="bg-slate-100 dark:bg-slate-800">
  ```

### 6. Modal Overlays & Dialogs
- **`AppModal.jsx` (Lines 31–33)**:
  ```jsx
  <div className="fixed inset-0 z-[9998] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl">
  ```
- **`KeyboardShortcutsModal.jsx` (Lines 12–14)**:
  ```jsx
  <div className="fixed inset-0 z-[10000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl">
  ```
- **`DashboardView.jsx` (Line 1175) [Inlined custom dialog]**:
  ```jsx
  <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl">
  ```

### 7. Empty States
- **`TimelineView.jsx` (Line 78)**:
  ```jsx
  <div className="text-center py-12 text-slate-400 flex flex-col items-center gap-2">
    <CheckCircle2 size={32} className="text-slate-300 dark:text-slate-600" />
    <p>No updates matching the current filters.</p>
  </div>
  ```
- **`AuditLogsView.jsx` (Line 235)**:
  ```jsx
  <div className="text-center py-12 text-slate-400 dark:text-slate-500">
    <History size={36} className="mx-auto mb-2 opacity-50" />
    <p>No audit logs found matching criteria.</p>
  </div>
  ```
- **`KanbanView.jsx` (Line 215)**:
  ```jsx
  <div className="h-32 flex flex-col items-center justify-center text-slate-400 text-xs italic">
    <p>No tasks in this lane</p>
  </div>
  ```

### 8. Loading Spinners
- **`LoadingScreen.jsx` (Lines 5–7)**:
  ```jsx
  <div className="w-screen h-screen flex items-center justify-center bg-slate-50 flex-col gap-4">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
    <p className="text-slate-500 font-medium">Connecting to StreetMan Secure Server...</p>
  </div>
  ```
- **`DashboardView.jsx` (Line 680)**:
  ```jsx
  <div className="flex items-center justify-center p-12">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
  </div>
  ```
- **`ReportsView.jsx` (Line 240)**:
  ```jsx
  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-teal-600 mr-2"></div>
  ```

### 9. Section Headers
- **`AdminView.jsx` (Lines 108–112)**:
  ```jsx
  <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-700">
    <div>
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
        <UserCog className="text-teal-600" /> Admin Control Panel
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage users, teams, and system configurations.</p>
    </div>
  </div>
  ```
- **`AnalyticsView.jsx` (Lines 85–89)**:
  ```jsx
  <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 border-b border-slate-200 dark:border-slate-700">
    <div>
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
        <Activity className="text-teal-600" /> Personal Analytics
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Track your personal velocity, streaks, and work trends.</p>
    </div>
  </div>
  ```
- **`ReportsView.jsx` (Lines 245–249)**:
  ```jsx
  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
    <div>
      <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center gap-2">
        <FileSpreadsheet className="text-teal-600" /> Monthly Reports & Analytics
      </h2>
      <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">Export attendance, task breakdowns, and consolidated Excel sheets.</p>
    </div>
  </div>
  ```

---

## 4. Typography, Radii, and Shadows

### Fonts & Font Families
1. **Base Sans Font**:
   - Declared in `src/index.css`:
     ```css
     font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
     ```
   - Utility: `font-sans` (set on root in `App.jsx`)
2. **Monospace Font**:
   - Utility: `font-mono` (used for IDs `#{u.id}`, timestamps, durations, ticket IDs, badges)
3. **Font Weights**:
   - `font-normal` (400)
   - `font-medium` (500)
   - `font-semibold` (600)
   - `font-bold` (700)

### Font Sizes in Use
- **Standard Tailwind**:
  - `text-xs` (12px)
  - `text-sm` (14px)
  - `text-base` (16px)
  - `text-lg` (18px)
  - `text-xl` (20px)
  - `text-2xl` (24px)
  - `text-3xl` (30px)
- **Arbitrary Pixel Font Sizes** *(Heavily used to circumvent standard Tailwind scales)*:
  - `text-[9px]` (Circular progress meter, avatar tags)
  - `text-[10px]` (Micro badges, timestamp labels, time increment buttons, Jira chips)
  - `text-[11px]` (Secondary stats, table subheads, ID markers)

### Distinct Border Radius Values
- `rounded-sm` (2px)
- `rounded` (4px)
- `rounded-md` (6px)
- `rounded-lg` (8px — primary input & button radius)
- `rounded-xl` (12px — standard card container radius)
- `rounded-2xl` (16px — modal dialogs, hero card)
- `rounded-3xl` (24px — blurred ambient light halos)
- `rounded-full` (9999px — pills, circular progress, avatars)
- Directional variants: `rounded-b-lg`, `rounded-t-2xl`
- Arbitrary: `rounded-[15px]` (`GlassStatCard.jsx`)

### Distinct Shadow Values
- `shadow-sm` (Cards, small action buttons)
- `shadow` (Standard elevation)
- `shadow-md` (Hover states on cards and dropdowns)
- `shadow-lg` (Hero card, floating quick actions)
- `shadow-xl` (Flyouts)
- `shadow-2xl` (Modals: `AppModal`, `CommandPalette`, `KeyboardShortcutsModal`)
- `shadow-inner` (Input wells)
- **Arbitrary Glows & Sticky Shadows**:
  - `shadow-[0_0_6px_rgba(16,185,129,0.7)]` (Online pulse dot in `MobileHeader.jsx`)
  - `shadow-[0_0_8px_rgba(16,185,129,0.7)]` (Online status indicator in `SidebarNav.jsx`)
  - `shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]` (Sticky table column divider in `AuditLogsView.jsx`)
  - `shadow-[2px_0_5px_-2px_rgba(0,0,0,0.05)]` (Dark-mode sticky table column divider in `AuditLogsView.jsx`)

---

## 5. Tailwind CSS v4 Configuration

### Configuration Mechanism
Tailwind v4 is installed via npm (`"tailwindcss": "^4.2.2"` and `"@tailwindcss/postcss": "^4.1.18"`).

**Key Findings:**
1. **No Configuration File**:
   - There is **no `tailwind.config.js` or `tailwind.config.ts`** anywhere in the project.
2. **No `@theme` Directive in CSS**:
   - [`src/index.css`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/index.css) does **NOT** contain any `@theme` block.
3. **Exact CSS Entrypoint (`src/index.css`)**:
   ```css
   @import "tailwindcss";

   :root {
     color-scheme: light dark;
     background-color: #f8fafc;
   }

   body {
     margin: 0;
     min-height: 100vh;
     font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
     background-color: #f8fafc;
     color: #0f172b;
   }
   ```
4. **PostCSS Configuration (`postcss.config.js`)**:
   ```javascript
   export default {
     plugins: {
       '@tailwindcss/postcss': {},
     },
   };
   ```

**Conclusion:** Tailwind v4 runs in default, unconfigured mode. All custom design tokens, arbitrary pixel sizes (`text-[10px]`, `z-[10000]`), and color palettes currently bypass Tailwind's theme system.

---

## 6. Complete Charts Inventory

| Location | Chart Type / Component | Container / Dimensions | Purpose / Data | Colours Used |
|---|---|---|---|---|
| [`AnalyticsView.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/views/AnalyticsView.jsx#L138-L148) | **`LineChart`** (Recharts) | `<ResponsiveContainer>` (h-72 w-full) | "Last 7 Days Burn-down" (User's daily logged hours) | **Line Stroke:** `#8b5cf6`<br>**Dot Fill:** `#8b5cf6`<br>**Dot Stroke:** `#fff`<br>**Tooltip Cursor:** `#8b5cf6`<br>**Tooltip Shadow:** `rgb(0 0 0 / 0.1)`<br>**Grid:** `strokeOpacity={0.3}` |
| [`AnalyticsView.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/views/AnalyticsView.jsx#L152-L172) | **Contribution Heatmap** (Custom CSS flex grid) | Scrollable flex row with 53 weeks | Annual standup submission attendance | **Empty:** `bg-slate-100 dark:bg-slate-700/40`<br>**Leave:** `bg-amber-400 dark:bg-amber-600/80`<br>**<3h:** `bg-teal-100 dark:bg-teal-900/50`<br>**3–6h:** `bg-teal-500 dark:bg-teal-600`<br>**≥6h:** `bg-teal-700 dark:bg-teal-400` |
| [`ReportsView.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/views/ReportsView.jsx#L310-L321) | **`BarChart`** (Recharts) | `<ResponsiveContainer>` (h-[350px] w-full) | "Hours by Team Member" (Monthly consolidated team hours) | **Bar Fill:** `#0d9488`<br>**Tooltip Cursor:** `rgba(13, 148, 136, 0.1)`<br>**Tooltip Shadow:** `rgb(0 0 0 / 0.1)`<br>**Grid:** `strokeOpacity={0.5}`<br>**Export PNG Canvas:** `#1e293b`, `#ffffff`, `#0d9488`, `#cbd5e1`, `#334155` |
| [`ReportsView.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/views/ReportsView.jsx#L332-L352) | **`PieChart`** / Donut (Recharts) | `<ResponsiveContainer>` (h-[350px] w-full) | "Time Allocation by Project" (Hours percentage per project) | **Slices (COLORS):**<br>`#0d9488` (Teal)<br>`#f59e0b` (Amber)<br>`#8b5cf6` (Purple)<br>`#ef4444` (Red)<br>`#0ea5e9` (Sky)<br>`#ec4899` (Pink)<br>`#84cc16` (Lime)<br>`#64748b` (Slate)<br>**Tooltip Shadow:** `rgb(0 0 0 / 0.1)` |
| [`DashboardView.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/views/DashboardView.jsx#L724) / [`Sparkline.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/components/Sparkline.jsx) | **`Sparkline`** (SVG Polyline) | 100 × 32 px | 7-day velocity micro-trend | **Stroke:** `theme.accentLight` (fallback default: `#0d9488`) |
| [`DashboardView.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/views/DashboardView.jsx#L727) / [`CircularProgress.jsx`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/components/CircularProgress.jsx) | **`CircularProgress`** (SVG Radial Donut) | 104 × 104 px | Team standup submission progress percentage | **Progress Stroke:** `theme.accentLight` (fallback default: `#0d9488`)<br>**Track Stroke:** `rgba(255,255,255,0.12)` (fallback default: `rgba(148,163,184,0.2)`) |

---

## 7. Blockers & Risks for a Theme Refactor

Any theme refactoring effort must address the following structural blockers:

1. **Hex Opacity String Concatenation (`${theme.accent}26`, `${theme.accent}33`, etc.)**:
   - The app applies opacity by appending 2-character hex strings to 6-digit hex color strings (e.g. `backgroundColor: \`${theme.accent}26\``).
   - If themes are refactored to use standard CSS custom properties (e.g. `var(--color-primary)`), `hsl()`, `rgb()`, or `oklch()`, string concatenation will result in invalid CSS syntax (e.g. `var(--color-primary)26`), causing backgrounds and borders to disappear.

2. **Prop Drilling & "Split Theme Personality"**:
   - Only 5 components (`LoginView`, `SidebarNav`, `DashboardView`, `KanbanView`, `CommandPalette`) accept the `theme` prop.
   - The rest of the application (`InputView`, `ReportsView`, `AuditLogsView`, `AnalyticsView`, `AdminView`, `TimelineView`, `LoadingScreen`, `TimeInput`) has hardcoded `teal-*` classes.
   - Currently, switching to "Purple" or "Sunset" only skins ~20% of the UI chrome, leaving all input forms, buttons, reports, and admin panels in Teal.

3. **Locally Scoped CSS Custom Properties (`--accent`)**:
   - Custom properties `--accent` and `--accent-light` are injected locally into inline `style` objects on `<LoginView>` and `<QuickActionsBar>`.
   - Child elements invoke them via arbitrary Tailwind utilities: `hover:border-[color:var(--accent)]/50`.
   - These variables do not exist on `:root` or `body`. Any attempt to reuse these classes elsewhere in the app will result in missing styles.

4. **Hardcoded Color Constants (`inputBase`)**:
   - `inputBase` in `src/lib/constants.js` hardcodes `focus:ring-teal-500 focus:border-teal-500 dark:focus:ring-teal-400`.
   - Because 6 different views import this raw string directly, form focus rings cannot adapt to user themes without refactoring `inputBase` into a dynamic helper or CSS variable.

5. **Recharts & HTML5 Canvas Color Decoupling**:
   - Recharts (`BarChart`, `PieChart`, `LineChart`) and the PNG export helper `downloadChartAsPNG` in `ReportsView.jsx` require explicit hex colors passed as JavaScript props or canvas API drawing calls (`ctx.fillStyle = '#0d9488'`).
   - They cannot read Tailwind utility classes directly. A refactor must provide a utility to resolve active CSS variables into hex/rgb values at runtime (`getComputedStyle`).

6. **Dark Mode Inconsistency (`.dark` class absence)**:
   - While `dark:` utility variants appear hundreds of times across every file, and `ReportsView.jsx` explicitly checks `document.documentElement.classList.contains('dark')`, **no code in the repository ever toggles or adds the `dark` class to `document.documentElement`**.
   - Dark mode currently relies purely on system media query fallback, meaning user-level theme or dark mode toggling is non-functional.

7. **Lack of Tailwind v4 `@theme` Integration**:
   - Because Tailwind v4's `@theme` directive is not utilized in `src/index.css`, developers have relied on over 100 arbitrary Tailwind values (`text-[10px]`, `z-[10000]`, `min-w-[260px]`, `shadow-[0_0_6px_rgba(...)]`).
   - Defining a cohesive `@theme` block with font scales, z-indices, radii, and semantic color channels (`--color-accent-*`) is a prerequisite for a clean, maintainable theme system.
