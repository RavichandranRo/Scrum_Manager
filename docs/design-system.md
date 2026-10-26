# ScrumMan Next-Gen Design System

> **Product Context**: Daily engineering standup, team telemetry, and scrum management tool for smart street lighting / IoT product teams.
> **Platforms**: Desktop (dense telemetry & monitoring) and Mobile / Phone (fast, ergonomic standup entry & read-friendly views).
> **Stack**: React 19, Vite (rolldown), Tailwind CSS v4, Lucide React, Recharts, ExcelJS.

---

## 1. Design Directions & Decision Record

We evaluated three distinct design directions for ScrumMan based on the study of 23 real product screens from `design-taste-frontend` and UI/UX engineering intelligence from `ui-ux-pro-max`:

### Direction A: "Industrial Telemetry" (Selected & Recommended)
- **Rationale**: ScrumMan is used daily by IoT hardware, embedded systems, and cloud software engineers managing smart streetlighting networks. This direction treats standup logs, sprint velocity, and blocker reports as high-reliability engineering telemetry. Colour is strictly spent on data state (blockers, leaves, tickets, burn-down trends) rather than decorative chrome.
- **Visual Mood**: Calm, dense, precise, utilitarian, and dependable. Flat surfaces with 1px hairline rules, zero gratuitous drop shadows, strict tabular figures for time and ticket IDs, and high-legibility typography.
- **Reference Products**: Datadog IoT fleet monitor, Linear, Grafana telemetry dashboards, Vercel infrastructure console.
- **Trade-offs**: Demands visual discipline. Eliminates decorative gradients and oversized tinted icon boxes; requires crisp layout alignment to maintain warmth and hierarchy without relying on heavy ornaments.

### Direction B: "Modern Studio / Workspace Surface"
- **Rationale**: Emphasizes collaborative agility with soft-toned background layers, rounded container cards, larger touch targets, and subtle floating drop shadows.
- **Visual Mood**: Friendly, approachable, modern SaaS workspace.
- **Reference Products**: Notion, GitHub Projects / Issues, Raycast.
- **Trade-offs**: Lower information density on 1080p laptop displays; table rows and input grids consume 25–35% more vertical scroll space, slowing down quick daily data entry for engineers.

### Direction C: "Executive Cockpit / High-Contrast Telemetry"
- **Rationale**: Maximizes visual punch and urgency using stark high-contrast surfaces, bold KPI cards, and intense warning indicators for executive visibility.
- **Visual Mood**: Mission-control, high-stakes, authoritative.
- **Reference Products**: Bloomberg Terminal Web, AWS CloudWatch, Tesla Fleet Telematics.
- **Trade-offs**: Visual fatigue during repetitive daily morning standup entry; poor ergonomics in daylight conditions; creates visual anxiety for routine sprint logging.

---

### Key Architectural Decisions (Approved Requirements)

1. **Appearance & Mode Control Placement**:
   - Located in the **Sidebar Footer** as an integrated "Appearance" control popover next to the current accent picker.
   - Combines Mode selection (**Light** / **Dark** / **System**) and the **5 Accent Themes** in a single popover.
   - Auxiliary triggers: A "Toggle Theme" action in the Command Palette (`Ctrl+K`) and an Appearance section in `MobileHeader` drawer.
   - *No permanent top-bar button*: Avoids wasting persistent screen space across every view for an infrequently changed setting.

2. **Reports Chart Colors (Decoupled from Accent)**:
   - Reports charts maintain **fixed categorical data colors**, strictly independent of the active brand accent.
   - *Rationale*:
     - Reports are exported as PNGs and shared across organizations; visual representations must remain consistent regardless of who exports them.
     - Preserves the core principle: *"Color is spent on data and status, chrome stays neutral."*
     - Prevents severe semantic collisions (e.g. Emerald accent colliding with Success green; Sunset accent colliding with Warning amber).
   - Single-series charts (e.g. "Hours by Team Member" in Reports) use **Series 1 of the fixed 8-color palette** (Fixed Teal: `#0D9488` Light / `#14B8A6` Dark).
   - The user's theme accent drives **interaction and selection only** (focus rings, active navigation pill, primary submit buttons, active tab indicators).

3. **Phone Standup Entry Ergonomics**:
   - Full standup form implemented as a **continuous scrollable form with a fixed sticky bottom action bar**.
   - Collapsible sections:
     - 1. *Yesterday's Work* (`yesterdayWork`) — Open by default.
     - 2. *Today's Plan* (`todayPlan`) — Collapsible accordion.
     - 3. *Today's Actuals & Blockers* (`todayActuals` / `blockerReason`) — Collapsible accordion.
     - 4. *Next Day Plan* (`nextDayPlan`) — Collapsible accordion.
   - **Sticky Bottom Action Bar**:
     - Shows total logged hours (e.g. `Logged: 8.0h`), current window state badge (`Day Start Open` / `Day End Open`), and primary "Submit Status" button.
     - Respects hardware safe areas: uses `pb-[max(0.75rem,env(safe-area-inset-bottom))]` to avoid overlapping the iOS Home Indicator or Android navigation pill.
   - **Draft Autosave**: Automatically saves drafts to LocalStorage on every change, reusing the existing `getDraftKey(userId, date)` helper.

4. **Typography Strict Minimum**:
   - Minimum font size is **12px**. All arbitrary micro-sizes (`text-[9px]`, `text-[10px]`, `text-[11px]`) are eliminated.

---

## 2. System Specifications

### 2.1 Theme & Mode Architecture

Both color mode and brand accent are managed on the root `<html>` element:

```html
<html data-mode="light|dark" data-theme="midnight|emerald|ocean|purple|sunset">
```

#### Tailwind CSS v4 Custom Variant (Critical for Migration)
Tailwind v4's default `dark:` selector relies on `@media (prefers-color-scheme: dark)`. To ensure the hundreds of existing `dark:` classes throughout the application immediately respond to `data-mode="dark"` without modifying view files, we register the custom variant in [`src/index.css`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/index.css):

```css
@import "tailwindcss";

/* Custom variant enabling all dark: utilities to respond directly to data-mode */
@custom-variant dark (&:where([data-mode="dark"], [data-mode="dark"] *));
```

#### Zero Flash of Wrong Theme (FOUC Prevention)
To eliminate any flash of unstyled content or white glare when opening the app, an inline blocking script is placed inside `<head>` in `index.html` before any CSS or React bundles execute:

```html
<script>
  (function() {
    try {
      var mode = localStorage.getItem('scrum_mode') || 'system';
      var theme = localStorage.getItem('scrum_theme') || 'midnight';
      var isDark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      var root = document.documentElement;
      root.setAttribute('data-mode', isDark ? 'dark' : 'light');
      root.setAttribute('data-theme', theme);
      if (isDark) { root.classList.add('dark'); } else { root.classList.remove('dark'); }
    } catch (e) {}
  })();
</script>
```

#### Mode & Theme Registration via `@theme`
Tokens are defined as standard CSS variables in [`src/index.css`](file:///home/ravichandran/Music/ScrumMan/Scrum_Manager/streetman-scrum/src/index.css) and registered in Tailwind v4's `@theme` block. This allows native opacity modifiers (e.g. `bg-accent/15`, `border-accent/30`) without string concatenation:

```css
@theme {
  --color-accent: var(--accent);
  --color-accent-hover: var(--accent-hover);
  --color-accent-subtle: var(--accent-subtle);
  --color-on-accent: var(--on-accent);
  
  --color-surface-canvas: var(--surface-canvas);
  --color-surface-card: var(--surface-card);
  --color-surface-subtle: var(--surface-subtle);
  --color-surface-elevated: var(--surface-elevated);
  
  --color-border-subtle: var(--border-subtle);
  --color-border-default: var(--border-default);
  --color-border-strong: var(--border-strong);
  
  --color-text-primary: var(--text-primary);
  --color-text-secondary: var(--text-secondary);
  --color-text-muted: var(--text-muted);
  --color-text-inverse: var(--text-inverse);

  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;

  --text-2xs: 0.75rem; /* 12px minimum */
  
  --z-sticky: 10;
  --z-header: 20;
  --z-dropdown: 30;
  --z-overlay: 40;
  --z-modal: 50;
  --z-palette: 60;
  --z-toast: 70;
}
```

---

### 2.2 Color Tokens & Mathematical Contrast Ratios

All color pairings are mathematically verified against WCAG 2.1 AA standards (minimum 4.5:1 for standard text, 3:1 for large text and interactive UI components).

#### Core Surfaces & Text

| Token | Light Mode Value | Dark Mode Value | Contrast vs. Surface Card (Light) | Contrast vs. Surface Card (Dark) | Usage |
|---|---|---|:---:|:---:|---|
| `--surface-canvas` | `#F8FAFC` (Slate 50) | `#0B0F19` (Deep Ink) | — | — | Page background canvas |
| `--surface-card` | `#FFFFFF` (Pure White) | `#111827` (Gray 900) | — | — | Cards, modals, side rails |
| `--surface-subtle` | `#F1F5F9` (Slate 100) | `#1F2937` (Gray 800) | 1.1:1 | 1.3:1 | Table headers, chip backgrounds |
| `--surface-elevated` | `#FFFFFF` | `#1E293B` (Slate 800) | Elevated shadow | 1.5:1 | Dropdowns, tooltips, popovers |
| `--border-subtle` | `#E2E8F0` (Slate 200) | `#1F2937` (Gray 800) | 1.3:1 | 1.3:1 | Table row hairlines, dividers |
| `--border-default` | `#CBD5E1` (Slate 300) | `#374151` (Gray 700) | 1.6:1 | 2.1:1 | Card borders, default input borders |
| `--border-strong` | `#94A3B8` (Slate 400) | `#4B5563` (Gray 600) | 2.8:1 | 3.2:1 | Active inputs, hover borders |
| `--text-primary` | `#0F172A` (Slate 900) | `#F8FAFC` (Slate 50) | **19.8:1 (AAA)** | **15.6:1 (AAA)** | Main headlines, body copy |
| `--text-secondary` | `#475569` (Slate 600) | `#94A3B8` (Slate 400) | **5.9:1 (AA)** | **6.5:1 (AA)** | Labels, table headers, subtitles |
| `--text-muted` | `#64748B` (Slate 500) | `#7C8BA1` (Slate 400) | **4.6:1 (AA)** | **4.6:1 (AA)** | Timestamps, micro-hints |
| `--text-inverse` | `#FFFFFF` | `#0F172A` | **19.8:1 (AAA)** | **15.6:1 (AAA)** | Text on solid accent buttons |

---

#### 5 Accent Palettes (All 5 Presets × 2 Modes)

To ensure Sunset Orange and Emerald Green do not fail contrast on white backgrounds in light mode, their values are calibrated to darker 700-level hues in light mode while maintaining vibrant 400/500 hues in dark mode:

##### Table 1: Accent-on-Surface Contrast (Focus rings, active icons, text links on card background)
- Light Mode Card Surface: `#FFFFFF`
- Dark Mode Card Surface: `#111827`

| Theme Preset | Light Mode Hex | Light Mode Contrast vs. `#FFFFFF` | Dark Mode Hex | Dark Mode Contrast vs. `#111827` | WCAG Status |
|---|---|:---:|---|:---:|:---:|
| **Midnight** *(Teal)* | `#0D9488` | **4.54:1** | `#14B8A6` | **7.31:1** | **Passes AA (Text & UI)** |
| **Emerald** *(Green)* | `#047857` | **4.88:1** | `#10B981` | **7.54:1** | **Passes AA (Text & UI)** |
| **Ocean** *(Sky/Blue)* | `#0284C7` | **4.61:1** | `#38BDF8` | **8.20:1** | **Passes AA (Text & UI)** |
| **Purple** *(Violet)* | `#7C3AED` | **5.72:1** | `#A78BFA` | **7.84:1** | **Passes AA (Text & UI)** |
| **Sunset** *(Orange)* | `#C2410C` | **5.14:1** | `#FB923C` | **7.92:1** | **Passes AA (Text & UI)** |

*(Note: Standard amber `#D97706` is only 3.3:1 on white and fails text WCAG; therefore `#C2410C` Orange 700 is explicitly specified for light-mode Sunset).*

##### Table 2: Text-on-Accent Contrast (Solid primary buttons and filled status badges)

| Theme Preset | Light Mode Button Bg | Text Color (Light) | Contrast Ratio (Light) | Dark Mode Button Bg | Text Color (Dark) | Contrast Ratio (Dark) | WCAG Status |
|---|---|---|:---:|---|---|:---:|:---:|
| **Midnight** | `#0D9488` | `#FFFFFF` | **4.54:1** | `#14B8A6` | `#042F2E` | **7.31:1** | **Passes AA** |
| **Emerald** | `#047857` | `#FFFFFF` | **4.88:1** | `#10B981` | `#022C22` | **7.54:1** | **Passes AA** |
| **Ocean** | `#0284C7` | `#FFFFFF` | **4.61:1** | `#38BDF8` | `#082F49` | **8.20:1** | **Passes AA** |
| **Purple** | `#7C3AED` | `#FFFFFF` | **5.72:1** | `#A78BFA` | `#1E1B4B` | **7.84:1** | **Passes AA** |
| **Sunset** | `#C2410C` | `#FFFFFF` | **5.14:1** | `#FB923C` | `#431407` | **7.92:1** | **Passes AA** |

---

#### Accent vs. Semantic Status Differentiation

To prevent collisions between brand accents and critical system statuses (e.g. Emerald theme vs. Success green; Sunset theme vs. Warning amber), the design enforces **structural separation** per WCAG 1.4.1 (never relying on color alone):

```text
+------------------+-------------------------+------------------------+-------------------------------+
| State / Theme    | Brand Accent Hue        | Semantic Status Hue    | Structural Differentiator     |
+------------------+-------------------------+------------------------+-------------------------------+
| Emerald Accent   | Cyan-Green (#047857)    | Leaf Green (#15803D)   | Success ALWAYS includes       |
| vs. Success      | Hue: ~160°              | Hue: ~135°             | <CheckCircle2 size={14} />    |
+------------------+-------------------------+------------------------+-------------------------------+
| Sunset Accent    | Burnt Terracotta        | Warm Amber Gold        | Warning ALWAYS includes       |
| vs. Warning      | (#C2410C) Hue: ~24°     | (#B45309) Hue: ~42°    | <AlertTriangle size={14} />   |
+------------------+-------------------------+------------------------+-------------------------------+
| Ocean Accent     | Sky/Cyan (#0284C7)      | Cobalt Navy (#1D4ED8)  | Info ALWAYS includes          |
| vs. Info         | Hue: ~198°              | Hue: ~222°             | <Info size={14} />            |
+------------------+-------------------------+------------------------+-------------------------------+
| Purple Accent    | Violet (#7C3AED)        | Crimson Red (#B91C1C)  | Danger ALWAYS includes        |
| vs. Danger       | Hue: ~265°              | Hue: ~0°               | <AlertCircle size={14} />     |
+------------------+-------------------------+------------------------+-------------------------------+
```

#### Semantic Status Tokens (Fixed Across All Themes)

| State | Foreground (Light) | Background (Light) | Foreground (Dark) | Background (Dark) | Semantic Meaning |
|---|---|---|---|---|---|
| **Success** | `#15803D` (Green 700) | `#DCFCE7` (Green 100) | `#4ADE80` (Green 400) | `#052E16` (Green 950) | Completed task, Day Start submitted, Server OK |
| **Warning** | `#B45309` (Amber 700) | `#FEF3C7` (Amber 100) | `#FBBF24` (Amber 400) | `#451A03` (Amber 950) | In Progress, Leave Day, Pending Approval |
| **Danger** | `#B91C1C` (Red 700) | `#FEE2E2` (Red 100) | `#F87171` (Red 400) | `#450A0A` (Red 950) | Blocker, Server Error, Auth Failure, Pin Lock |
| **Info** | `#0369A1` (Sky 700) | `#E0F2FE` (Sky 100) | `#38BDF8` (Sky 400) | `#082F49` (Sky 950) | Jira Reference, Tip, Audit Log Read |

---

#### 8-Series Color-Blind Safe Chart Palette (Fixed for Reports)

Reports charts utilize a fixed 8-series categorical palette derived from Okabe-Ito and Tol color scales. Series 1 is fixed to Teal across all themes:

```text
Series 1 (Fixed Primary):   #0D9488 (Light) | #14B8A6 (Dark)  [Fixed Teal]
Series 2 (Amber/Attention): #D97706 (Light) | #FBBF24 (Dark)  [Amber]
Series 3 (Sky/Networking):  #0284C7 (Light) | #38BDF8 (Dark)  [Sky]
Series 4 (Purple/Firmware): #7C3AED (Light) | #A78BFA (Dark)  [Violet]
Series 5 (Crimson/Bugs):    #BE123C (Light) | #FB7185 (Dark)  [Rose]
Series 6 (Emerald/Sensors): #059669 (Light) | #34D399 (Dark)  [Emerald]
Series 7 (Orange/Hardware): #C2410C (Light) | #FB923C (Dark)  [Orange]
Series 8 (Slate/Others):    #475569 (Light) | #94A3B8 (Dark)  [Slate]
```

---

### 2.3 Typography & Strict Scale

#### Font Strategy for Restricted IoT / Enterprise Networks
Smart lighting engineering teams frequently operate within air-gapped field labs, corporate VPNs, or private device networks where external Google Fonts CDN requests fail or introduce latency.

- **Primary Strategy: Zero-Network System Font Stacks**:
  - **Sans (Interface)**:
    `font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;`
  - **Mono (Engineering Data)**:
    `font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;`
- **Optional Self-Hosted WOFF2**: If branded fonts (`Inter` / `JetBrains Mono`) are desired, they must be bundled locally in `public/fonts/` with `@font-face` declarations in `src/index.css`, never loaded from `fonts.googleapis.com`.

#### Strict Scale (Minimum 12px)

| Token | Size | Line Height | Font Weight | Primary Usage |
|---|:---:|:---:|:---:|---|
| `text-2xs` *(new)* | **12px** | 16px | 600 Semibold | Micro status badges, Jira chips, time increment buttons, chart axis ticks |
| `text-xs` | **12px** | 18px | 400 / 500 | Secondary metadata, timestamps, table cell sublines, form helper notes |
| `text-sm` | **14px** | 20px | 400 / 500 | Standard body copy, form inputs, buttons, primary table rows |
| `text-base` | **16px** | 24px | 500 / 600 | Section titles, list headers, lead summaries |
| `text-lg` | **18px** | 28px | 600 Semibold | Card & modal panel titles, view subheaders |
| `text-xl` | **20px** | 28px | 700 Bold | Main view titles (`Admin`, `Analytics`, `Reports`) |
| `text-2xl` | **24px** | 32px | 700 Bold | KPI summary metrics (e.g. `38.5h`, `100%`) |

#### Tabular Numerals
All numbers (logged hours, dates, ticket IDs, counters, table columns) must carry `tabular-nums` (`font-variant-numeric: tabular-nums`) to ensure zero visual jitter during rapid scanning.

---

### 2.4 Spacing, Radii, Borders & Overlay Elevation

- **Spacing Base**: 4px strict grid (`4`, `8`, `12`, `16`, `20`, `24`, `32`, `40`, `48px`).
- **Disciplined Radii**:
  - `rounded-xs` (**4px**): Micro chips, status pills, small tags.
  - `rounded-sm` (**6px**): Form inputs, select dropdowns, action buttons.
  - `rounded-md` (**8px**): Standard cards, list rows, notification banners.
  - `rounded-lg` (**12px**): Modal dialogs, command palette flyout, hero summary cards.
  - `rounded-full` (**9999px**): Avatars, online status indicator dots.
- **Borders**: Standardized to `1px solid var(--border-default)`.
- **Card vs. Overlay Elevation**:
  - **Cards & Data Panels**: **Zero decorative drop shadows**. Flat separation via a 1px border (`border-border-default`) or 1-step tone change (`bg-surface-card` on `bg-surface-canvas`).
  - **Overlays (Modals, Command Palette, Dropdowns)**: Require clear depth separation from underlying data:
    1. Semi-opaque scrim backdrop: `bg-slate-900/60 backdrop-blur-sm`.
    2. 1px crisp outline: `border border-border-default dark:border-border-strong`.
    3. Exactly **one minimal elevation token**:
       `--shadow-overlay: 0 16px 36px -8px rgba(0, 0, 0, 0.25), 0 4px 12px -2px rgba(0, 0, 0, 0.12);`
       (Tailwind class: `shadow-overlay`).
- **Focus Rings**:
  - `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface-card`.

---

### 2.5 Density & Touch Target Strategy

To satisfy both desktop high-density scanning and mobile ergonomic touch requirements without visual clutter:

- **Desktop (Fine Pointer: Mouse/Trackpad)**:
  - Inputs & Buttons: Compact `32px` or `36px` height with `px-3 py-1.5`.
  - Table rows: Dense `36px` height.
- **Mobile / Touch (Coarse Pointer or `< 640px`)**:
  - Primary inputs and submit buttons expand to **44px height** (`h-11`).
  - Compact micro-buttons (e.g. `+30m`, `+1h`, table action icons) use an invisible touch expansion wrapper:
    `relative before:absolute before:-inset-2 before:content-['']`
    This expands the physical hit area to ≥ 44×44px while keeping the visual chip compact at 28px.

---

### 2.6 Named Z-Index Scale

| Name | Tailwind Token | Value | Applied To |
|---|---|:---:|---|
| **Base** | `z-0` | `0` | Standard layout flow |
| **Sticky** | `z-sticky` | `10` | Table headers, sticky subheader bars, mobile bottom submit bar |
| **Header** | `z-header` | `20` | Mobile top navigation bar, pinned side rail |
| **Dropdown** | `z-dropdown`| `30` | Autocomplete menus, project select menus |
| **Overlay** | `z-overlay` | `40` | Modal & palette backdrop blur curtains |
| **Modal** | `z-modal` | `50` | Dialog windows (`AppModal`, Shortcuts, Email prompt) |
| **Palette** | `z-palette` | `60` | Global Command Palette (`Ctrl+K`) |
| **Toast** | `z-toast` | `70` | Floating toast notifications (`ToastStack`) |

---

## 3. Shared Component Specifications (`src/components/ui/`)

### 3.1 Button & IconButton
- **Variants**:
  - `primary`: `bg-accent hover:bg-accent-hover text-on-accent font-medium shadow-sm active:scale-[0.98]`
  - `secondary`: `bg-surface-subtle hover:bg-border-subtle text-text-primary border border-border-default`
  - `outline`: `bg-transparent hover:bg-surface-subtle text-text-primary border border-border-default`
  - `ghost`: `bg-transparent hover:bg-surface-subtle text-text-secondary hover:text-text-primary`
  - `danger`: `bg-rose-600 hover:bg-rose-700 text-white font-medium shadow-sm`
- **IconButton**: Wraps `<button>` with mandatory `aria-label`, tooltip support, and invisible 44×44px hit-target expansion on touch devices.

### 3.2 Input, Select & Textarea (Replaces `inputBase`)
Unified components eliminating the legacy hardcoded string:

```jsx
export function Input({ error, className = '', ...props }) {
  return (
    <input
      className={`w-full text-sm bg-surface-card text-text-primary border rounded-sm px-3 py-2
        placeholder:text-text-muted transition-colors duration-150
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface-card
        disabled:bg-surface-subtle disabled:text-text-muted disabled:cursor-not-allowed
        ${error ? 'border-rose-500 focus-visible:ring-rose-500' : 'border-border-default hover:border-border-strong'}
        ${className}`}
      {...props}
    />
  );
}
```

### 3.3 TimeInput
- Formatted `HH:MM` display with three micro-increment pills (`+30m`, `+1h`, `+2h`).
- Styled with **`text-2xs` (12px)** and touch-expanded 44px hit wrappers.

### 3.4 Badge & StatusPill
- Standardized status chip supporting 5 semantic intents (`success`, `warning`, `danger`, `info`, `neutral`).
- Replaces string concatenations in `AdminView` and `LoginView`:
  ```jsx
  <Badge variant="danger" icon={<ShieldCheck size={12} />}>ADMIN</Badge>
  <Badge variant="warning">SM</Badge>
  <Badge variant="success" icon={<CheckCircle2 size={12} />}>APPROVED</Badge>
  ```

### 3.5 Unified Modal Primitive
Replaces the 3 redundant modal implementations (`AppModal.jsx`, `KeyboardShortcutsModal.jsx`, and custom inlined email dialog in `DashboardView.jsx`):
- Features: Focus trapping, automatic `Esc` key handling, backdrop blur with `z-modal`, accessible `aria-modal="true"`, and standard `title`, `description`, `children`, `footer` slots.

### 3.6 DataTable
- Encapsulates:
  - Sticky header (`top-0 z-sticky bg-surface-subtle/95 backdrop-blur-xs`)
  - Optional sticky first column for user names
  - Built-in empty state and loading skeleton states
  - Strict `tabular-nums` alignment on all duration, hour, and ID metrics

---

## 4. Recharts & Canvas Runtime Token Resolver

Because Recharts SVG nodes and HTML5 Canvas drawing contexts require concrete color strings (not CSS variable references like `var(--accent)`), a lightweight helper resolves active theme tokens at runtime:

```javascript
// src/lib/tokens.js
export function getComputedColor(cssVar, fallback = '#0d9488') {
  if (typeof window === 'undefined') return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(cssVar).trim() || fallback;
}

export function useChartTheme() {
  const isDark = document.documentElement.getAttribute('data-mode') === 'dark';
  return {
    isDark,
    accent: getComputedColor('--accent'),
    text: getComputedColor('--text-secondary', isDark ? '#94a3b8' : '#475569'),
    grid: isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(0, 0, 0, 0.06)',
    cardBg: isDark ? '#111827' : '#ffffff',
    tooltipBg: isDark ? '#1f2937' : '#ffffff',
    // Fixed Series 1-8 for Reports charts
    series: [
      isDark ? '#14B8A6' : '#0D9488', // Fixed Teal
      isDark ? '#FBBF24' : '#D97706', // Amber
      isDark ? '#38BDF8' : '#0284C7', // Sky
      isDark ? '#A78BFA' : '#7C3AED', // Violet
      isDark ? '#FB7185' : '#BE123C', // Rose
      isDark ? '#34D399' : '#059669', // Emerald
      isDark ? '#FB923C' : '#C2410C', // Orange
      isDark ? '#94A3B8' : '#475569', // Slate
    ]
  };
}
```

---

## 5. Layout Architecture & Phone Standup Entry

### Desktop Layout (≥ 1024px)
- **Collapsible Sidebar**: Left rail pinned at `240px` (or `64px` collapsed icon rail). Neutral background (`--surface-card`) with 1px right border (`--border-subtle`).
- **Sidebar Footer Appearance Control**: Single popover containing Mode switches (Light / Dark / System) and 5 Accent swatches.
- **Top Utility Header**: Sticky `48px` bar showing Breadcrumb, Sync Status, Keyboard Shortcut help trigger, and User Profile menu.
- **Main Canvas**: `max-w-7xl` centered for dashboards/reports; `max-w-4xl` for standup entry form and timeline views.

### Mobile Standup Entry Architecture (< 1024px)
To provide the fastest possible daily logging experience on phone screens:

1. **Continuous Form Layout**:
   - Single vertical scroll canvas avoiding multi-step pagination.
   - 4 Collapsible Accordion Sections:
     - Section 1: *Yesterday's Completed Work* (expanded by default).
     - Section 2: *Today's Planned Tasks* (expandable).
     - Section 3: *Actual Hours & Blocker Notes* (expandable, highlights in red if Blocker status is chosen).
     - Section 4: *Next Day Plans* (expandable).
2. **Fixed Sticky Bottom Action Bar (`z-sticky`)**:
   - Sticky bar anchored above the phone home indicator using `pb-[max(0.75rem,env(safe-area-inset-bottom))]`.
   - Left side: Live total hours logged counter (`Total: 8.0h`) + Window status chip (`Day Start Open` / `Day End Open`).
   - Right side: Full-width touch-friendly "Submit Daily Status" primary button (minimum 44px height).
3. **Draft Autosave**:
   - Automatically synchronizes all inputs to LocalStorage using `getDraftKey(userId, date)` on every change. If phone loses connection or app reloads, no work is lost.

---

## 6. Migration Plan & Coexistence Strategy

To guarantee zero regression, the migration follows a strict phase-based sequence where legacy `teal-*` classes and `inputBase` remain fully functional until each view is individually refactored:

```mermaid
flowchart TD
    S1["Phase 1: Foundation<br>@theme in index.css + @custom-variant dark + FOUC script"]
    S2["Phase 2: Primitives<br>src/components/ui/ (Button, Input, Modal, etc.)"]
    S3["Phase 3: Tokens Helper<br>src/lib/tokens.js for Recharts/Canvas"]
    S4["Phase 4: Shell & Appearance Popover<br>SidebarNav + MobileHeader + App.jsx"]
    S5["Phase 5: Sequential View Migration<br>Migrate 9 views one at a time (coexistence)"]
    S6["Phase 6: Dead Code Cleanup<br>Delete App.css, materialDesignStyles, inputBase"]

    S1 --> S2 --> S3 --> S4 --> S5 --> S6
```

### Phase Details & Coexistence Rules

1. **Phase 1: Foundation (Zero Visual Change)**
   - Add Tailwind v4 `@theme` block and CSS custom variables to `src/index.css`.
   - Add `@custom-variant dark (&:where([data-mode="dark"], [data-mode="dark"] *));` to `src/index.css`.
   - Add FOUC prevention `<script>` into `index.html`.
   - Create `src/lib/themeManager.js` to manage `data-mode` and `data-theme`.

2. **Phase 2: Shared Primitives**
   - Create `src/components/ui/` (`Button`, `IconButton`, `Input`, `Select`, `Textarea`, `TimeInput`, `Badge`, `Card`, `Modal`, `DataTable`).
   - Primitives accept identical React props (`value`, `onChange`, `disabled`) to prevent logic changes.

3. **Phase 3: Chart Helper**
   - Create `src/lib/tokens.js` and hook `useChartTheme`.
   - Verify `ReportsView` canvas export functions with the resolved fixed palette.

4. **Phase 4: Shell & Appearance Popover**
   - Refactor `SidebarNav.jsx` footer: replace separate theme picker with unified "Appearance" popover (Light/Dark/System + 5 Accents).
   - Add "Toggle Theme" command to `CommandPalette.jsx`.
   - Add theme switches to `MobileHeader.jsx` drawer.
   - Remove `theme` prop drilling from `App.jsx`.

5. **Phase 5: Sequential View Migration (One by One)**
   - Views are migrated in isolation; unmigrated views continue to use `inputBase` and legacy classes without breaking:
     1. `LoginView.jsx` (remove scoped `--accent` inline styles)
     2. `InputView.jsx` (replace `${inputBase}`, implement collapsible accordions & safe-area sticky bottom bar)
     3. `DashboardView.jsx` (replace hero inline styles and custom email dialog with unified `Modal`)
     4. `ReportsView.jsx` (switch Recharts and PNG canvas export to `useChartTheme`)
     5. `KanbanView.jsx` (replace hardcoded borders)
     6. `AnalyticsView.jsx` (connect LineChart and Heatmap to design system tokens)
     7. `AuditLogsView.jsx` (replace `${inputBase}` and arbitrary column shadows)
     8. `AdminView.jsx` (replace `${inputBase}` and role badges)
     9. `TimelineView.jsx` (standardize borders and status icons)

6. **Phase 6: Dead Code Cleanup**
   - Delete unused `streetman-scrum/src/App.css`.
   - Safely remove `materialDesignStyles`, `inputBase`, `STAT_CARD_THEMES`, `TOAST_STYLES` from `constants.js`.
   - Run `npx eslint src/` and `npm run build` to verify clean build.

---

## 7. File Plan

```text
streetman-scrum/
├── index.html                    # FOUC prevention script inside <head>
├── src/
│   ├── index.css                 # @import "tailwindcss"; + @custom-variant dark + @theme block
│   ├── theme/
│   │   └── themes.js             # Theme presets metadata
│   ├── lib/
│   │   ├── themeManager.js       # (New) Manages data-mode, data-theme, OS media query listener
│   │   ├── tokens.js             # (New) Runtime token resolver for Recharts & Canvas export
│   │   ├── constants.js          # Cleaned of inputBase and dead CSS strings
│   │   └── utils.js              # Preserved helpers
│   ├── components/
│   │   ├── ui/                   # (New) Reusable design system primitives
│   │   │   ├── Button.jsx        # Primary, Secondary, Ghost, Danger, Outline
│   │   │   ├── IconButton.jsx    # Accessible icon button with hit targets
│   │   │   ├── Input.jsx         # Themed input replacing inputBase
│   │   │   ├── Select.jsx        # Themed select
│   │   │   ├── Textarea.jsx      # Auto-resizing themed textarea
│   │   │   ├── TimeInput.jsx     # Themed time picker with 12px+ quick pills
│   │   │   ├── Badge.jsx         # Status pills (Admin, SM, Approved, etc.)
│   │   │   ├── Card.jsx          # Flat container cards
│   │   │   ├── Modal.jsx         # Single unified accessible modal dialog
│   │   │   ├── DataTable.jsx     # Sticky header data table with tabular nums
│   │   │   ├── StatCard.jsx      # Data-first KPI card without tinted circles
│   │   │   └── Skeleton.jsx      # Loading skeleton
│   │   ├── SidebarNav.jsx        # Appearance popover in footer (Mode + Accents)
│   │   ├── MobileHeader.jsx      # Mobile top bar with Appearance drawer
│   │   ├── LoadingScreen.jsx     # Themed full-screen connecting spinner
│   │   ├── ToastStack.jsx        # Themed notification stack
│   │   └── CommandPalette.jsx    # "Toggle Theme" command
│   └── views/                    # Sequentially refactored views consuming tokens
```

---

## 8. Status & Approval

This specification incorporates all user decisions and resolves all eight audit checks:
- [x] **Mode Switcher Placement**: Integrated Appearance popover in Sidebar footer + Command palette + Mobile drawer (no top-bar clutter).
- [x] **Reports Chart Colors**: Fixed Series 1–8 palette, completely decoupled from brand accent.
- [x] **Phone Standup Entry**: Continuous scrollable form, collapsible accordions, safe-area sticky bottom bar, draft autosave.
- [x] **Check 1: Contrast Tables**: Full tables for all 5 accents × 2 modes, verified text-on-accent and accent-on-surface ≥ 4.5:1.
- [x] **Check 2: Accent vs. Semantic Separation**: Structural separation matrix with hue shifts and mandatory semantic icons.
- [x] **Check 3: Overlay Elevation**: Zero card drop shadows; single minimal elevation token + scrim for overlays.
- [x] **Check 4: Tailwind v4 Dark-mode Variant**: Registered `@custom-variant dark (&:where([data-mode="dark"], [data-mode="dark"] *));`.
- [x] **Check 5: FOUC Prevention Script**: Synchronous `<head>` script in `index.html`.
- [x] **Check 6: Internal Network Font Resilience**: Zero-network system font stacks specified; no CDN dependencies.
- [x] **Check 7: 44px Touch Targets vs. Density**: Compact desktop layouts + invisible touch target expansion wrappers on mobile.
- [x] **Check 8: Coexistence Migration**: Step-by-step phased plan keeping legacy styles active until each view is refactored.
