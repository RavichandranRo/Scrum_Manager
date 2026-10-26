# ScrumMan Refactor Report

## 1. Line Count of `src/App.jsx`
- **Current Total Lines:** `560` lines (reduced from the original 6,453-line monolith, an ~91.3% reduction).

---

## 2. File Tree of `src/` with Line Counts

```text
src/
├── assets/
│   └── react.svg (1 lines)
├── components/
│   ├── AnimatedCounter.jsx (25 lines)
│   ├── AppModal.jsx (67 lines)
│   ├── AutoResizeTextarea.jsx (48 lines)
│   ├── Avatar.jsx (19 lines)
│   ├── CircularProgress.jsx (28 lines)
│   ├── CommandPalette.jsx (96 lines)
│   ├── ErrorScreen.jsx (14 lines)
│   ├── GlassStatCard.jsx (30 lines)
│   ├── KeyboardShortcutsModal.jsx (45 lines)
│   ├── MobileHeader.jsx (54 lines)
│   ├── QuickActionsBar.jsx (37 lines)
│   ├── SidebarNav.jsx (202 lines)
│   ├── Sparkline.jsx (22 lines)
│   ├── TaskTextWithJira.jsx (26 lines)
│   ├── TimeInput.jsx (77 lines)
│   ├── ToastCard.jsx (26 lines)
│   ├── ToastStack.jsx (15 lines)
│   └── usePaletteConfig.jsx (86 lines)
├── lib/
│   ├── api.js (69 lines)
│   ├── constants.js (203 lines)
│   ├── excel.js (449 lines)
│   ├── storage.js (42 lines)
│   ├── useScrumSystemData.js (215 lines)
│   └── utils.js (251 lines)
├── theme/
│   └── themes.js (16 lines)
├── views/
│   ├── AdminView.jsx (246 lines)
│   ├── AnalyticsView.jsx (181 lines)
│   ├── AuditLogsView.jsx (393 lines)
│   ├── DashboardView.jsx (1297 lines)
│   ├── InputView.jsx (944 lines)
│   ├── KanbanView.jsx (377 lines)
│   ├── LoginView.jsx (102 lines)
│   ├── ReportsView.jsx (544 lines)
│   └── TimelineView.jsx (137 lines)
├── App.css (42 lines)
├── App.jsx (560 lines)
├── ScrumMan.code-workspace (12 lines)
├── index.css (14 lines)
└── main.jsx (10 lines)
```

---

## 3. Complete List of Imports in `src/App.jsx`

`src/App.jsx` currently contains 37 import declarations:

1. **`react`** (L1): `React, useState, useEffect, useMemo, useRef, useCallback, useLayoutEffect`
2. **`lucide-react`** (L4-L10): `LayoutDashboard, PlusCircle, Users, FileSpreadsheet, Copy, Mail, MessageSquare, LogOut, X, ChevronDown, ChevronRight, ChevronLeft, CheckCircle2, AlertTriangle, Lock, ShieldCheck, UserCog, Clock, CalendarCheck, WifiOff, CloudLightning, Database, RefreshCw, Send, Activity, Calendar, Tag, Trash2, Edit3, User, ExternalLink, Download, Bell, Coffee, History, Search, Filter, ImageIcon, Layers, GitCommit, KanbanSquare, Menu, ArrowRight`
3. **`recharts`** (L11): `BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line`
4. **`./lib/api`** (L13-L19): `fetchDailyStatus, fetchSystemData, saveSystemData, saveDailyStatus, postToTeamsWebhook`
5. **`./lib/storage`** (L20-L25): `normalizeSystemData, getSystemDataBackup, saveSystemDataBackup, mergeSystemData`
6. **`./lib/excel`** (L26-L29): `generateExcelReport, exportAuditLogsAsExcel`
7. **`./components/TaskTextWithJira`** (L30): `TaskTextWithJira`
8. **`./components/AutoResizeTextarea`** (L31): `AutoResizeTextarea`
9. **`./components/TimeInput`** (L32): `TimeInput`
10. **`./components/ToastCard`** (L33): `ToastCard`
11. **`./components/ToastStack`** (L34): `ToastStack`
12. **`./components/AppModal`** (L35): `AppModal`
13. **`./components/CommandPalette`** (L36): `CommandPalette`
14. **`./components/KeyboardShortcutsModal`** (L37): `KeyboardShortcutsModal`
15. **`./components/QuickActionsBar`** (L38): `QuickActionsBar`
16. **`./components/SidebarNav`** (L39): `SidebarNav, SIDEBAR_NAV_ITEMS`
17. **`./components/MobileHeader`** (L40): `MobileHeader`
18. **`./components/usePaletteConfig`** (L41): `usePaletteConfig`
19. **`./lib/useScrumSystemData`** (L42): `useScrumSystemData`
20. **`./components/ErrorScreen`** (L43): `ErrorScreen`
21. **`./components/Avatar`** (L44): `Avatar`
22. **`./components/AnimatedCounter`** (L45): `AnimatedCounter`
23. **`./components/CircularProgress`** (L46): `CircularProgress`
24. **`./components/Sparkline`** (L47): `Sparkline`
25. **`./components/GlassStatCard`** (L48): `GlassStatCard`
26. **`./views/AuditLogsView`** (L49): `default: AuditLogsView`
27. **`./views/TimelineView`** (L50): `default: TimelineView`
28. **`./views/AnalyticsView`** (L51): `default: AnalyticsView`
29. **`./views/AdminView`** (L52): `default: AdminView`
30. **`./views/KanbanView`** (L53): `default: KanbanView`
31. **`./views/ReportsView`** (L54): `default: ReportsView`
32. **`./views/InputView`** (L55): `default: InputView`
33. **`./views/DashboardView`** (L56): `default: DashboardView`
34. **`./views/LoginView`** (L57): `default: LoginView`
35. **`./theme/themes`** (L58): `THEME_PRESETS, getTheme`
36. **`./lib/constants`** (L59-L82): `PROJECTS, MEMBER_TEAMS, PROJECT_CATEGORIES, PROJECT_OPTIONS, PROJECT_COLOR_MAP, getProjectColor, activeProfileKey, SYSTEM_DATA_STORAGE_KEY, JIRA_PATTERN, DEFAULT_USERS, NEW_HIRE_USERS, PROFILES, activeProfile, PROFILE_BACKEND_URL, USERS_DATA, JIRA_BASE_URL, inputBase, materialDesignStyles, TOAST_STYLES, AVATAR_PALETTE, AVATAR_SIZES, STAT_CARD_THEMES`
37. **`./lib/utils`** (L83-L102): `generateId, formatDate, getTodayString, getPreviousDateString, checkTimeWindows, parseDurationToMinutes, toExcelColumn, durationToHours, formatMinutesToDuration, parseTaskListFromText, extractJiraId, getISTString, getWeekStartDate, buildOutlookEmailHtml, getDraftKey, getAvatarColor, getInitials, fireConfetti`

---

## 4. Views in `src/views/` Taking More Than 12 Props

Every view in `src/views/` was evaluated for its parameter prop count:

| View Component | Prop Count | Status | Prop List |
|---|---|---|---|
| **`DashboardView.jsx`** | **14 props** | **> 12** | `data, loggedInUser, assignedSM, users, canManage, theme, setStatusData, recordAudit, showConfirm, showNotification, teamsReminderConfig, setTeamsReminderConfig, reminderTriggers, markReminderTriggered` |
| **`AdminView.jsx`** | **13 props** | **> 12** | `users, setUsers, projectsState, setProjects, teamsState, setTeams, appConfigState, setAppConfig, currentUserProfile, recordAudit, showNotification, showConfirm, handleChangePin` |
| `InputView.jsx` | 8 props | <= 12 | `currentUserProfile, existingData, customProjects, setCustomProjects, setStatusData, recordAudit, showConfirm, showNotification` |
| `KanbanView.jsx` | 7 props | <= 12 | `data, users, theme, setStatusData, currentUserProfile, showNotification, recordAudit` |
| `LoginView.jsx` | 4 props | <= 12 | `theme, usersState, appConfigState, handleLogin` |
| `ReportsView.jsx` | 3 props | <= 12 | `data, showNotification, users` |
| `AnalyticsView.jsx` | 2 props | <= 12 | `data, currentUserProfile` |
| `AuditLogsView.jsx` | 2 props | <= 12 | `data, showNotification` |
| `TimelineView.jsx` | 1 prop | <= 12 | `data` |

**Summary:** Only `DashboardView.jsx` (14 props) and `AdminView.jsx` (13 props) take more than 12 props.

---

## 5. Circular Imports Check

- **Tool:** `madge --circular --extensions js,jsx src`
- **Result:**
  ```text
  Processed 37 files (667ms) (1 warning)
  ✔ No circular dependency found!
  ```
- **Finding:** **Zero circular dependencies detected** across all modules in `src/`.

---

## 6. Leftovers in `App.jsx` That Belong in Their Own File

The root `App.jsx` currently retains:

1. **Unused / Legacy Imports (Lines 11–38, 59–102):**
   - The entire `recharts` import line (`BarChart`, `PieChart`, etc.) is no longer used in `App.jsx` (all charting was modularized into `AnalyticsView`, `DashboardView`, and `ReportsView`).
   - `generateExcelReport` and `exportAuditLogsAsExcel` from `./lib/excel`.
   - Approximately 20 unused Lucide icons (`Coffee`, `History`, `Tag`, `Trash2`, `Edit3`, `Filter`, `ArrowRight`, etc.).
   - Constants/helpers now exclusively used within child views (`materialDesignStyles`, `JIRA_PATTERN`, `DEFAULT_USERS`, `NEW_HIRE_USERS`, `PROFILES`, `activeProfile`, `JIRA_BASE_URL`, `toExcelColumn`, `durationToHours`, etc.).
2. **Modal & Toast Context / Hook (Lines 140–180):**
   - Modal state (`modalState`, `modalResolver`, `closeModal`, `showConfirm`, `showPrompt`, `handleModalSubmit`, `handleModalChange`) and toast notifications (`toasts`, `showNotification`, `dismissToast`) can be extracted into a `useDialogs()` / `useNotification()` hook.
3. **Authentication & Session Workflow (Lines 263–324):**
   - `handleLogin`, `handleLogout`, `handleChangePin` (~60 lines of PIN prompt verification and user session switching logic) can live in a custom hook `useAuthWorkflow()`.
4. **Daily Status Polling (Lines 227–248):**
   - `statusData`, `dbError`, and the `fetchDailyStatus` interval can be extracted into a `useDailyStatuses()` hook.
5. **Global Hotkeys Listener (Lines 325–360):**
   - Keyboard navigation shortcuts (`Ctrl+K`, `Ctrl+S`, `Ctrl+E`, `Ctrl+M`, `Ctrl+L`) can be moved into a `useKeyboardShortcuts()` hook.
6. **Loading Screen Markup (Lines 364–374):**
   - Inline spinner rendered when `!user` can be extracted into `src/components/LoadingScreen.jsx`.
7. **Dead Separator Comments (Lines 547–560):**
   - Leftover section markers from previously extracted views (`// --- VIEW 1: Input Status ---`, etc.).
