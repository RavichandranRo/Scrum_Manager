# StreetMan Scrum Automation: Codebase Map & Refactoring Plan

> **Target File:** `streetman-scrum/src/App.jsx` (Total: 6,453 lines)  
> **Purpose:** Structural dependency mapping and safe, leaf-first modularization plan.  
> **Status:** Read-only analysis. No codebase files modified during this mapping.

---

## 1. Top-Level Symbols Map (Constants, Functions, Components & Hooks)

| # | Symbol / Entity | Kind | Line Range | Approx Lines | Direct Dependencies (Imports, Constants, Components, Globals) |
|---|-----------------|------|------------|--------------|---------------------------------------------------------------|
| 1 | **Imports** | Module Imports | L1 – L12 | 12 | React core (`useState`, `useEffect`, etc.), `lucide-react`, `recharts` |
| 2 | `configError` | Let Variable | L13 – L14 | 2 | None (`null`) |
| 3 | `appId` | String Const | L15 – L20 | 6 | None |
| 4 | `PROJECTS` | Array Const | L21 | 1 | None (*Unused in current code*) |
| 5 | `MEMBER_TEAMS` | Array Const | L22 – L24 | 3 | None |
| 6 | `PROJECT_CATEGORIES` | Object Const | L25 – L32 | 8 | None |
| 7 | `PROJECT_OPTIONS` | Array Const | L33 – L41 | 9 | `PROJECT_CATEGORIES` |
| 8 | `THEME_PRESETS` | Object Const | L42 – L48 | 7 | None |
| 9 | `getTheme` | Pure Function | L49 – L50 | 2 | `THEME_PRESETS` |
| 10 | `PROJECT_COLOR_MAP` | Object Const | L51 – L58 | 8 | None |
| 11 | `getProjectColor` | Pure Function | L59 – L62 | 4 | `PROJECT_COLOR_MAP` |
| 12 | `activeProfileKey` | Const Expression | L63 – L67 | 5 | `window.location.pathname` |
| 13 | `SYSTEM_DATA_STORAGE_KEY` | Const Expression | L68 – L71 | 4 | `activeProfileKey` |
| 14 | `JIRA_PATTERN` | RegExp Const | L72 – L75 | 4 | None |
| 15 | `DEFAULT_USERS` | Array Const | L76 – L95 | 20 | None |
| 16 | `NEW_HIRE_USERS` | Array Const | L96 – L105 | 10 | None |
| 17 | `PROFILES` | Object Const | L106 – L118 | 13 | `DEFAULT_USERS`, `NEW_HIRE_USERS` |
| 18 | `activeProfile` | Const Expression | L119 | 1 | `PROFILES`, `activeProfileKey` |
| 19 | `PROFILE_BACKEND_URL` | String Const | L120 | 1 | `activeProfile.url` |
| 20 | `USERS_DATA` | Array Const | L121 – L123 | 3 | `activeProfile.users` |
| 21 | `generateId` | Function | L124 – L130 | 7 | `crypto.randomUUID`, `Date.now()`, `Math.random()` |
| 22 | `formatDate` | Function | L131 – L136 | 6 | `Date.prototype.toLocaleDateString` |
| 23 | `getTodayString` | Function | L137 | 1 | `Date.prototype.toISOString` |
| 24 | `getPreviousDateString` | Function | L138 – L143 | 6 | `Date.prototype` (*Unused in current code*) |
| 25 | `checkTimeWindows` | Function | L144 – L153 | 10 | `Date.prototype.getHours` |
| 26 | `parseDurationToMinutes`| Function | L154 – L166 | 13 | Regex parsing of `h`/`m` duration strings |
| 27 | `toExcelColumn` | Function | L167 – L176 | 10 | None (*Unused in current code*) |
| 28 | `durationToHours` | Function | L177 | 1 | `parseDurationToMinutes` |
| 29 | `formatMinutesToDuration`| Function | L178 – L186 | 9 | Math floor / modulo (*Unused in current code*) |
| 30 | `parseTaskListFromText` | Function | L187 – L197 | 11 | Regex cleaning of bulleted lines |
| 31 | `extractJiraId` | Function | L198 – L205 | 8 | `JIRA_PATTERN` |
| 32 | `JIRA_BASE_URL` | String Const | L206 – L209 | 4 | None |
| 33 | `TaskTextWithJira` | React Component | L210 – L228 | 19 | `extractJiraId`, `JIRA_BASE_URL`, Lucide `ExternalLink` |
| 34 | `getISTString` | Function | L229 – L236 | 8 | `Date.prototype.toLocaleString` with `Asia/Kolkata` timeZone |
| 35 | `getWeekStartDate` | Function | L237 – L244 | 8 | `Date.prototype` (*Unused in current code*) |
| 36 | `buildOutlookEmailHtml` | Function | L245 – L345 | 101 | `formatDate`, HTML string builder with inline tables |
| 37 | `inputBase` | String Const | L346 – L348 | 3 | Tailwind CSS class string |
| 38 | `materialDesignStyles` | String Const | L349 – L428 | 80 | Raw CSS style tag template string (*Unused in current code*) |
| 39 | `AutoResizeTextarea` | React Component | L429 – L474 | 46 | React `useRef`, `useCallback`, `useLayoutEffect`, `useEffect` |
| 40 | `TimeInput` | React Component | L475 – L548 | 74 | React `useState`, `useRef`, `useEffect`, Lucide `Clock` |
| 41 | `TOAST_STYLES` | Object Const | L549 – L555 | 7 | None |
| 42 | `ToastCard` | React Component | L556 – L577 | 22 | `TOAST_STYLES`, Lucide `CheckCircle2`, `AlertTriangle`, `X` |
| 43 | `ToastStack` | React Component | L578 – L588 | 11 | `ToastCard` |
| 44 | `AppModal` | React Component | L589 – L652 | 64 | React `useRef`, `useEffect`, Lucide `AlertTriangle`, `X` |
| 45 | `CommandPalette` | React Component | L653 – L744 | 92 | React `useState`, `useRef`, `useMemo`, `useEffect`, Lucide `Search`, `ArrowRight`, `X` |
| 46 | `KeyboardShortcutsModal`| React Component | L745 – L785 | 41 | Lucide `X` |
| 47 | `QuickActionsBar` | React Component | L786 – L818 | 33 | React `useState`, Lucide `PlusCircle`, `X` (*Unused in render*) |
| 48 | `SIDEBAR_NAV_ITEMS` | Array Const | L819 – L827 | 9 | Lucide icons |
| 49 | `SidebarNav` | React Component | L828 – L1012 | 185 | `SIDEBAR_NAV_ITEMS`, `Avatar` *(defined lower at L1847)*, Lucide icons |
| 50 | **`App` (Root)** | React Component | L1013 – L1812 | 800 | Manages all app state, storage, auth, renders chrome & active views |
| 51 | `ErrorScreen` | React Component | L1813 – L1822 | 10 | Lucide `AlertTriangle` *(called inside App at L1520)* |
| 52 | `getDraftKey` | Pure Function | L1823 – L1828 | 6 | Template string for draft localStorage key |
| 53 | `AVATAR_PALETTE` | Array Const | L1829 – L1838 | 10 | None |
| 54 | `getAvatarColor` | Pure Function | L1839 – L1843 | 5 | `AVATAR_PALETTE`, deterministic string char code hash |
| 55 | `getInitials` | Pure Function | L1844 – L1845 | 2 | String split & uppercase initials |
| 56 | `AVATAR_SIZES` | Object Const | L1846 | 1 | Tailwind dimension classes |
| 57 | `Avatar` | React Component | L1847 – L1861 | 15 | `getAvatarColor`, `getInitials`, `AVATAR_SIZES` |
| 58 | `AnimatedCounter` | React Component | L1862 – L1883 | 22 | React `useState`, `useEffect`, `requestAnimationFrame` |
| 59 | `CircularProgress` | React Component | L1884 – L1907 | 24 | `AnimatedCounter` |
| 60 | `Sparkline` | React Component | L1908 – L1927 | 20 | Pure SVG path rendering |
| 61 | `fireConfetti` | Function | L1928 – L1969 | 42 | Canvas DOM element creation, physics animation loop |
| 62 | `STAT_CARD_THEMES` | Object Const | L1970 – L1976 | 7 | None |
| 63 | `GlassStatCard` | React Component | L1977 – L2002 | 26 | `STAT_CARD_THEMES`, `AnimatedCounter` |
| 64 | **`InputView`** | React View Component | L2003 – L2918 | 916 | Form submission, actuals/plans, draft management, backend API |
| 65 | **`DashboardView`** | React View Component | L2919 – L4221 | 1303 | Team overview, stats, digest formatting, teams webhook, email script |
| 66 | **`ReportsView`** | React View Component | L4222 – L5093 | 872 | Sprint/monthly aggregation, charts, `window.ExcelJS` spreadsheet |
| 67 | **`AuditLogsView`** | React View Component | L5094 – L5544 | 451 | Filterable audit event table, inspector modal, pagination |
| 68 | **`AdminView`** | React View Component | L5545 – L5787 | 243 | Team roster, custom projects, PIN resetting, Scrum Master assignment |
| 69 | **`KanbanView`** | React View Component | L5788 – L6152 | 365 | Status column drag-and-drop, project color left borders, member filters |
| 70 | **`AnalyticsView`** | React View Component | L6153 – L6323 | 171 | Recharts line and bar visualizations of planned vs. actual hours |
| 71 | **`TimelineView`** | React View Component | L6324 – L6453 | 130 | Chronological submission history feed with animated daily nodes |

---

## 2. Shared Dependencies (Pieces Used by More Than One View)

The following components, helpers, and constants are consumed across multiple views and must be extracted into shared common modules:

| Shared Item | Kind | Used in Views / Components |
|---|---|---|
| `formatDate` | Util | **6 Views + Helpers**: `InputView`, `DashboardView`, `ReportsView`, `AuditLogsView`, `AnalyticsView`, `TimelineView`, `buildOutlookEmailHtml` |
| `getTodayString` | Util | **6 Views + App**: `InputView`, `DashboardView`, `AuditLogsView`, `AdminView`, `KanbanView`, `AnalyticsView`, root `App` |
| `inputBase` | Constant | **6 Views**: `InputView`, `DashboardView`, `ReportsView`, `AuditLogsView`, `AdminView`, `KanbanView` |
| `TaskTextWithJira` | Component | **4 Views**: `DashboardView`, `ReportsView`, `KanbanView`, `TimelineView` |
| `Avatar` | Component | **3 Views + Nav + Root**: `ReportsView`, `KanbanView`, `TimelineView`, `SidebarNav`, `App` (Login & Mobile header) |
| `MEMBER_TEAMS` | Constant | **3 Views + Root**: `AdminView`, `KanbanView`, `TimelineView`, `App` |
| `PROFILE_BACKEND_URL` | Constant | **3 Views + Root**: `InputView`, `DashboardView`, `KanbanView`, root `App` |
| `durationToHours` | Util | **3 Views**: `DashboardView`, `ReportsView`, `AnalyticsView` |
| `generateId` | Util | **2 Views + Root**: `InputView`, `DashboardView`, root `App` |
| `fireConfetti` | Util | **2 Views + Root**: `InputView`, `ReportsView`, root `App` (`handleChangePin`) |

---

## 3. Root `App` Component: Top-Level State, Effects & Props Distribution

### Top-Level State (`useState` / `useRef` / `useMemo`)

| State / Ref / Memo | Line | Initial / Derived Value | Purpose |
|---|---|---|---|
| `[user, setUser]` | L1014 | `null` | Mock session flag (initially set to `{ id: 'sqlite-local-user' }`) |
| `[activeTab, setActiveTab]` | L1015 | `'login'` | Currently visible tab view (`login`, `input`, `dashboard`, `kanban`, etc.) |
| `[paletteOpen, setPaletteOpen]` | L1016 | `false` | Controls `CommandPalette` open/closed state |
| `[themeKey, setThemeKey]` | L1017 | `localStorage.getItem('scrum_theme') \|\| 'midnight'` | Active brand accent theme |
| `[sidebarPinned, setSidebarPinned]` | L1024 | `localStorage.getItem('scrum_sidebar_pinned') !== 'false'` | Controls sidebar collapsed vs expanded |
| `[currentUserProfile, setCurrentUserProfile]` | L1030 | `null` | Active logged-in team member object |
| `[mobileNavOpen, setMobileNavOpen]` | L1031 | `false` | Mobile sliding navigation drawer state |
| `[shortcutsOpen, setShortcutsOpen]` | L1032 | `false` | Controls `KeyboardShortcutsModal` |
| `[loginSearch, setLoginSearch]` | L1047 | `''` | Search query on profile login selector |
| `[loginTeamFilter, setLoginTeamFilter]` | L1048 | `'ALL'` | Team filter on profile login selector |
| `[modalState, setModalState]` | L1049 | `{ open: false, mode: 'confirm', ... }` | Reusable modal dialog state (`showConfirm` / `showPrompt`) |
| `modalResolver` | L1050 | `useRef(null)` | Promise resolver reference for modal interactions |
| `defaultSystemData` | L1051 | `useMemo(...)` | Default configuration snapshot (teams, users, reminder settings) |
| `systemDataRef` | L1060 | `useRef(defaultSystemData)` | Synchronous cache ref preventing state tearing during async syncs |
| `[appConfigState, setAppConfigState]` | L1105 | `defaultSystemData.appConfig` | System settings (e.g. `currentScrumMasterId`) |
| `[auditLogsState, setAuditLogsState]` | L1115 | `defaultSystemData.auditLogs` | In-memory audit event log array |
| `[usersState, setUsersState]` | L1125 | `defaultSystemData.users` | Master team member roster with roles and PINs |
| `[customProjects, setCustomProjectsState]` | L1135 | `defaultSystemData.customProjects` | User-added project names |
| `[teamsState, setTeamsStateInternal]` | L1144 | `defaultSystemData.teams` | Master list of team names |
| `[teamsReminderConfig, setTeamsReminderConfigState]`| L1153 | `defaultSystemData.teamsReminderConfig`| Scheduled reminder webhook parameters |
| `[reminderTriggers, setReminderTriggersState]` | L1162 | `defaultSystemData.reminderTriggers` | Tracking flags for triggered daily reminders |
| `[statusData, setStatusData]` | L1172 | `[]` | Master array of all submitted daily scrum entries |
| `[authError, setAuthError]` | L1174 | `null` | Authentication error screen message |
| `[dbError, setDbError]` | L1175 | `null` | Connection failure banner message |
| `[toasts, setToasts]` | L1176 | `[]` | Toast notification queue |
| `paletteGroups` | L1453 | `useMemo(...)` | Command palette searchable options list |
| `_quickActions` | L1496 | `useMemo(...)` | Action button descriptors |

---

### Root `useEffect` Execution Hooks

1. **L1021 (`[themeKey]`):** Persists selected theme to `localStorage.getItem('scrum_theme')`.
2. **L1027 (`[sidebarPinned]`):** Persists sidebar pinned state to `localStorage.getItem('scrum_sidebar_pinned')`.
3. **L1034 (`[]`):** Global window keyboard listener for `?` (or `Shift + /`) to open shortcuts modal.
4. **L1236 (`[]`):** Initializes local user session (`setUser({ id: 'sqlite-local-user' })`).
5. **L1242 (`[user]`):** Data hydration from SQLite server (`/api/daily-status` and `/api/system-data`) with LocalStorage fallback.
6. **L1350 (`[usersState]`):** Auto-restores last logged-in profile from `localStorage.getItem('scrum_active_user_id')`.
7. **L1431 (`[currentUserProfile]`):** Global hotkey listener:
   - `Ctrl+K`: Toggle Command Palette.
   - `Ctrl+S`: Dispatches `scrumman:save` custom event.
   - `Ctrl+E`: Dispatches `scrumman:export` custom event.
   - `Ctrl+M`: Dispatches `scrumman:mail` custom event.
   - `Ctrl+D`: Navigates to Dashboard.
   - `Ctrl+L`: Triggers Logout.

---

### Props Passed to Views from Root `App`

```mermaid
flowchart TD
    App["Root App (App.jsx)"]
    
    App -->|currentUserProfile, existingData, customProjects, setCustomProjects, setStatusData, recordAudit, showConfirm, showNotification| InputView["InputView (L1713)"]
    App -->|data, loggedInUser, assignedSM, users, theme, canManage, setStatusData, recordAudit, showConfirm, showNotification, teamsReminderConfig, setTeamsReminderConfig, reminderTriggers, markReminderTriggered| DashboardView["DashboardView (L1727)"]
    App -->|data, users, theme, setStatusData, currentUserProfile, showNotification, recordAudit| KanbanView["KanbanView (L1752)"]
    App -->|data, currentUserProfile| AnalyticsView["AnalyticsView (L1762)"]
    App -->|data| TimelineView["TimelineView (L1763)"]
    App -->|data, showNotification, users| ReportsView["ReportsView (L1764)"]
    App -->|data, showNotification| AuditLogsView["AuditLogsView (L1765)"]
    App -->|users, setUsers, projectsState, setProjects, teamsState, setTeams, appConfigState, setAppConfig, currentUserProfile, recordAudit, handleChangePin, showNotification, showConfirm| AdminView["AdminView (L1767)"]
```

---

## 4. Circular & Tangled Dependencies (Refactoring Risks)

During static analysis, several critical tangled dependencies and architectural hazards were identified:

### 1. Inverted Hoisting / Forward-References in Single File
- `Avatar` is defined at **L1847**, but used earlier at **L958** (`SidebarNav`), **L1606** (`App` login screen), and **L1698** (`App` mobile header).
- `ErrorScreen` is defined at **L1813**, but instantiated at **L1520** and **L1521** (`App`).
- `fireConfetti` is defined at **L1928**, but called at **L1422** (`handleChangePin` in `App`).
- All 8 views (`InputView` through `TimelineView`) are defined between **L2003 – L6453**, yet referenced inside `App` at **L1713 – L1767**.
- *Risk:* In ES modules, splitting into files requires leaf components (`Avatar`, `ErrorScreen`, `fireConfetti`) to be extracted first to prevent `ReferenceError` during bundle evaluation.

### 2. Global Event Bus via Custom Window Events
- `App` dispatches DOM custom events:
  - `window.dispatchEvent(new CustomEvent('scrumman:save'))`
  - `window.dispatchEvent(new CustomEvent('scrumman:export'))`
  - `window.dispatchEvent(new CustomEvent('scrumman:mail'))`
- `InputView`, `ReportsView`, and `DashboardView` register independent `window.addEventListener('scrumman:...')` listeners.
- *Risk:* If views are split or unmounted without matching `removeEventListener` cleanup, listeners will leak or trigger multiple times.

### 3. Direct View-Level Backend Network Calls
- Rather than delegating API mutations to root or an API client service:
  - `InputView` directly calls `fetch(`${PROFILE_BACKEND_URL}/api/daily-status`, ...)` (L2357).
  - `DashboardView` directly calls `fetch(`${PROFILE_BACKEND_URL}/api/daily-status`, ...)` (L3003, L3042).
  - `DashboardView` directly posts to Microsoft Teams webhook URLs.
- *Risk:* `PROFILE_BACKEND_URL` is tightly coupled to top-level URL inspection. Changing the profile or server config requires updating multiple scattered fetch call sites unless extracted to an API client service.

### 4. Direct Global DOM & CDN Dependencies
- `ReportsView` relies directly on `window.ExcelJS` (loaded via CDN `<script>` tag in `index.html`) rather than an npm package import.
- `activeProfileKey` inspects `window.location.pathname` synchronously at module evaluation time.

### 5. Dead / Unused Code Floating in File
The following top-level symbols are declared but never invoked or rendered:
- `PROJECTS` (L21) – superseded by `PROJECT_CATEGORIES`.
- `getPreviousDateString` (L138) – uncalled.
- `toExcelColumn` (L167) – uncalled.
- `formatMinutesToDuration` (L178) – uncalled.
- `getWeekStartDate` (L237) – uncalled.
- `materialDesignStyles` (L349) – raw style block template string never injected.
- `QuickActionsBar` (L786) – fully functional component defined but commented out / omitted from root render.

---

## 5. Proposed Extraction Order (Leaf-First)

To guarantee zero regression and avoid temporal-dead-zone issues, files should be extracted in strict leaf-to-root order:

### Phase 1: Pure Constants & Configuration (Zero Dependencies)
Extract pure data objects and configuration that depend on nothing else:
- `src/constants/teams.js`
  - `DEFAULT_USERS`, `NEW_HIRE_USERS`, `MEMBER_TEAMS`
  - `activeProfileKey`, `SYSTEM_DATA_STORAGE_KEY`, `PROFILES`, `activeProfile`, `PROFILE_BACKEND_URL`, `USERS_DATA`
- `src/constants/projects.js`
  - `PROJECT_CATEGORIES`, `PROJECT_OPTIONS`, `PROJECT_COLOR_MAP`, `getProjectColor`
- `src/constants/theme.js`
  - `THEME_PRESETS`, `getTheme`
- `src/constants/jira.js`
  - `JIRA_PATTERN`, `JIRA_BASE_URL`
- `src/constants/navigation.js`
  - `SIDEBAR_NAV_ITEMS`
- `src/constants/styles.js`
  - `inputBase`, `TOAST_STYLES`, `AVATAR_PALETTE`, `AVATAR_SIZES`, `STAT_CARD_THEMES`

### Phase 2: Pure Utilities (Depends Only on Phase 1)
Extract independent utility functions:
- `src/utils/id.js` (`generateId`)
- `src/utils/date.js` (`formatDate`, `getTodayString`, `getISTString`, `checkTimeWindows`)
- `src/utils/duration.js` (`parseDurationToMinutes`, `durationToHours`)
- `src/utils/jira.js` (`extractJiraId`)
- `src/utils/tasks.js` (`parseTaskListFromText`, `getDraftKey`)
- `src/utils/avatar.js` (`getAvatarColor`, `getInitials`)
- `src/utils/confetti.js` (`fireConfetti`)
- `src/utils/emailTemplate.js` (`buildOutlookEmailHtml`)

### Phase 3: Atomic Shared UI Components (Leaf Components)
Small standalone UI components that depend only on utilities and icons:
- `src/components/ui/ErrorScreen.jsx`
- `src/components/ui/Avatar.jsx`
- `src/components/ui/TaskTextWithJira.jsx`
- `src/components/ui/AutoResizeTextarea.jsx`
- `src/components/ui/TimeInput.jsx`
- `src/components/ui/AnimatedCounter.jsx`
- `src/components/ui/CircularProgress.jsx`
- `src/components/ui/Sparkline.jsx`
- `src/components/ui/GlassStatCard.jsx`

### Phase 4: Composite Modals & Navigation Overlays
Components that wrap atomic widgets:
- `src/components/feedback/ToastCard.jsx` & `ToastStack.jsx`
- `src/components/modal/AppModal.jsx`
- `src/components/modal/KeyboardShortcutsModal.jsx`
- `src/components/navigation/CommandPalette.jsx`
- `src/components/navigation/SidebarNav.jsx`

### Phase 5: Individual View Modules (Independent Peers)
Extract each view into its own file. Order of extraction (simplest to most complex):
1. `src/views/TimelineView.jsx` (~130 lines)
2. `src/views/AnalyticsView.jsx` (~171 lines)
3. `src/views/AdminView.jsx` (~243 lines)
4. `src/views/KanbanView.jsx` (~365 lines)
5. `src/views/AuditLogsView.jsx` (~451 lines)
6. `src/views/ReportsView.jsx` (~872 lines)
7. `src/views/InputView.jsx` (~916 lines)
8. `src/views/DashboardView.jsx` (~1,303 lines)

### Phase 6: API Service Layer & Custom Hooks
Extract shared network persistence and state logic:
- `src/services/scrumApi.js` (`fetchStatuses`, `fetchSystemData`, `syncSystemData`, `saveDailyStatus`)
- `src/hooks/useScrumState.js` (Encapsulates data hydration, ref caching, and fallback)

### Phase 7: Clean Root `App.jsx`
Replace the monolithic 6,453-line file with a clean orchestrator (~250 lines) that imports the views and components, handles authentication gating, and manages the active tab routing.
