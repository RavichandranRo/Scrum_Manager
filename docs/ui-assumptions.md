# UI Component Assumptions & Specifications

This document records architectural decisions, missing details identified during the Step 3.0 audit of `docs/design-system.md`, and the simplest reasonable implementation choices made for the UI primitives in `src/components/ui/`.

---

## 1. Spinner (`src/components/ui/Spinner.jsx`)

### What Was Missing in Design System Specification
- The design system mentioned `Spinner` in file plans and loading screens, but completely omitted a standalone component specification in Section 3 (no SVG geometry, size tokens, stroke width, or reduced-motion behavior).

### Assumptions & Implementation Choices
1. **Dimensions & Scale**:
   - `sm`: `w-4 h-4` (16px) — matched for compact buttons and inline chips.
   - `md`: `w-5 h-5` (20px) — default size for inputs and standard containers.
   - `lg`: `w-8 h-8` (32px) — for full panel and modal loading screens.
2. **Reduced Motion Adaptation**:
   - Uses `animate-spin` by default. Under `prefers-reduced-motion: reduce`, switches via Tailwind's `motion-reduce:animate-pulse` to a gentle opacity pulse instead of rotation.
3. **Color**:
   - Uses `text-current` with `stroke="currentColor"` and `fill="currentColor"` so the spinner automatically inherits the parent foreground color (e.g. `text-on-accent` inside a primary button, `text-text-muted` inside an input).
4. **Accessibility**:
   - Carries `role="status"` and default `aria-label="Loading"`.

---

## 2. Button (`src/components/ui/Button.jsx`)

### What Was Missing in Design System Specification
- Section 3.1 specified variant class names (`primary`, `secondary`, `ghost`, `danger`), but did not define:
  - An explicit component size scale (`sm`, `md`, `lg` padding and heights).
  - The behavior and layout preservation of the `loading` state.
  - Token replacement for `danger` (the doc specified `bg-rose-600 hover:bg-rose-700`, which conflicts with the rule prohibiting hardcoded color utilities).

### Assumptions & Implementation Choices
1. **Dimensions & Density**:
   - `sm`: `h-8 px-2.5 text-xs rounded-sm gap-1.5` (32px desktop compact action).
   - `md`: `h-9 px-3.5 text-sm rounded-sm gap-2` (36px standard action).
   - `lg`: `h-11 px-4 text-base rounded-md gap-2` (44px touch/primary action).
   - All text sizes remain strictly >= 12px.
2. **Danger Variant Token Mapping**:
   - Replaced hardcoded rose classes with verified semantic tokens: `bg-status-danger hover:opacity-90 text-text-inverse active:scale-[0.98]`.
   - Light mode renders Crimson Red (`#B91C1C`) with pure white text; dark mode renders Coral Red (`#F87171`) with dark text, passing WCAG AAA contrast in both modes.
3. **Loading Width Preservation**:
   - When `loading=true`, content (`children`, `leftIcon`, `rightIcon`) is wrapped with `invisible` while maintaining exact DOM layout dimensions.
   - The `Spinner` is centered absolutely over the button area, preventing layout shift when toggling loading states.
   - Sets `aria-busy="true"` and `disabled={disabled || loading}`.
4. **Default HTML Type**:
   - Set to `type="button"` to avoid accidental form submissions when used inside `<form>` containers.

---

## 3. IconButton (`src/components/ui/IconButton.jsx`)

### What Was Missing in Design System Specification
- Missing dedicated props interface, size scale, and concrete rules for developer accessibility warnings.

### Assumptions & Implementation Choices
1. **Required Accessibility Label**:
   - `label` prop is required. It simultaneously sets `aria-label` and `title`.
   - In development mode (`import.meta.env.DEV`), outputs a `console.warn` if `label` is absent.
2. **Variants**:
   - `ghost`: Transparent background, hover to `bg-surface-subtle`.
   - `secondary`: Subtle surface background with `border-border-default`.
3. **Dimensions & Touch Target**:
   - `sm`: `h-8 w-8 text-xs rounded-sm` (32px visual).
   - `md`: `h-9 w-9 text-sm rounded-sm` (36px visual).
   - Applied `pointer-coarse:min-w-11 pointer-coarse:min-h-11` using Tailwind's pointer variant to enforce >= 44x44px physical touch hit target on coarse pointers (smartphones/tablets).

---

## 4. Input (`src/components/ui/Input.jsx`)

### What Was Missing in Design System Specification
- Section 3.2 showed only an inline `<input>` element snippet without label positioning, hint/error text hierarchy, or leading/trailing icon slot containers.
- The snippet referenced `border-rose-500`, which conflicts with the strict token requirement.

### Assumptions & Implementation Choices
1. **Token Mapping**:
   - Replaced `border-rose-500` with `border-status-danger focus-visible:ring-status-danger`.
2. **Layout & Hierarchy**:
   - Full component wraps an accessible `<label>` (12px `text-2xs font-medium text-text-secondary mb-1`), the input container, and a helper/error note.
   - If `required` is true, renders an asterisk with `aria-hidden="true"`.
3. **Adornments**:
   - `leading` renders on the left with `pl-9` padding on the input.
   - `trailing` renders on the right with `pr-9` padding on the input.
4. **Accessible Descriptions**:
   - Uses `React.useId()` when no explicit `id` is provided.
   - `error` takes visual and screen-reader precedence over `hint`: if `error` is present, `aria-describedby` points to `${inputId}-error` and `aria-invalid="true"` is set.

---

## 5. Select (`src/components/ui/Select.jsx`)

### What Was Missing in Design System Specification
- Mentioned only in the heading of Section 3.2 without any JSX markup, chevron arrow styling, or prop definitions.

### Assumptions & Implementation Choices
1. **Implementation Pattern**:
   - Implemented as a styled native `<select>` element (not a custom headless listbox) to ensure robust cross-platform mobile usability and zero JavaScript overhead.
2. **Chevron Arrow**:
   - Hidden native arrow via `appearance-none`.
   - Rendered an SVG chevron on the right (`pr-9` padding on `<select>`) with `pointer-events-none` and `text-text-muted`.
3. **Accessibility & Form Integration**:
   - Reuses identical label, required indicator, hint/error hierarchy, `aria-describedby`, and `aria-invalid` semantics as `Input`.

---

## 6. Textarea (`src/components/ui/Textarea.jsx`)

### What Was Missing in Design System Specification
- Listed in Section 3.2 heading and file plan as "Auto-resizing themed textarea", but lacked code specification, auto-resize constraints, and default row values.

### Assumptions & Implementation Choices
1. **Rows & Sizing**:
   - Defaults to `rows={3}` with `resize-y` for manual resizing.
2. **Optional Auto-Resize (`autoResize`)**:
   - Supports optional `autoResize` boolean prop.
   - When `autoResize=true`:
     - Disables manual drag handle (`resize-none overflow-hidden`).
     - Adjusts element `style.height` dynamically via `scrollHeight` in `useLayoutEffect` and `onInput`.
   - Preserves compatibility without importing external dependencies or replacing legacy `AutoResizeTextarea`.
3. **Accessibility**:
   - Reuses identical label, hint/error hierarchy, `aria-describedby`, and `aria-invalid` semantics as `Input`.

---

## 7. Badge (`src/components/ui/Badge.jsx`)

### What Was Missing in Design System Specification
- Section 3.4 listed 5 variants, but did not define size scale tokens (`sm` vs `md`), border opacity tokens, or contrast verification rules for subtle backgrounds.

### Assumptions & Implementation Choices
1. **Tones & Prop Aliases**:
   - Supported 6 tones: `neutral`, `success`, `warning`, `danger`, `info`, and `accent`.
   - Accepted both `tone` and `variant` props (with `tone` taking precedence) for backwards and design-doc compatibility.
2. **WCAG AA Compliance**:
   - All tones use verified subtle backgrounds (`bg-status-*-bg` and `bg-accent-subtle`) paired with high-contrast text tokens (`text-status-*` and `text-accent`) with subtle matching borders (`border-status-*/30`).
3. **Accessibility Guardrail**:
   - Added explicit JSDoc reminder: per WCAG 1.4.1, color tone must never be the only indicator of state. Callers should pass an icon and/or descriptive text.
4. **Sizes**:
   - `sm`: `text-2xs px-1.5 py-0.5 rounded-xs` (12px text, 4px radius).
   - `md`: `text-xs px-2 py-0.5 rounded-sm` (12px text, 6px radius).


---

## 8. Card (`src/components/ui/Card.jsx`)

### What Was Missing in Design System Specification
- Section 2.4 specified zero drop shadow and flat 1px border separation, but Section 3 lacked a component specification for `Card` (compound subcomponents, padding tokens, semantic root element).

### Assumptions & Implementation Choices
1. **Compound Structure**:
   - Implemented `Card`, `Card.Header` (`CardHeader`), `Card.Body` (`CardBody`), and `Card.Footer` (`CardFooter`).
2. **Padding Scale**:
   - `padding='none'` (`p-0`), `padding='sm'` (`p-3`), `padding='md'` (`p-4`).
3. **Semantic Element Selection**:
   - Supported `as` prop allowing `div` (default), `section`, or `article`.
4. **Visual Styling**:
   - Flat `bg-surface-card border border-border-default rounded-md text-text-primary`.
   - Headers and footers use `border-border-subtle` dividers.

---

## 9. PageHeader (`src/components/ui/PageHeader.jsx`)

### What Was Missing in Design System Specification
- Layout overview in Section 5 mentioned top headers, but lacked a reusable view-header component specification.

### Assumptions & Implementation Choices
1. **Responsive Behavior**:
   - Uses `flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4` to automatically stack vertically on phone viewports and align horizontally on desktop.
2. **Heading Level Support**:
   - Added `level` prop (`h1` default, `h2` optional). `h1` uses `text-xl font-bold` (20px) while `h2` uses `text-lg font-semibold` (18px).
3. **Slots**:
   - Dedicated slots for `icon` (accent color, shrink-0), `title`, `description` (`text-xs text-text-secondary`), and `actions` (aligns to end on desktop, full-width / natural on mobile).

---

## 10. EmptyState (`src/components/ui/EmptyState.jsx`)

### What Was Missing in Design System Specification
- Mentioned only as a concept in DataTable bullets; lacked a component specification for padding, typography, or compact lane variations.

### Assumptions & Implementation Choices
1. **Density & Compact Mode**:
   - `compact=false`: Standard empty state with `py-12 px-4`, 48px rounded icon circle, and `text-base` headline.
   - `compact=true`: Dense empty state with `py-6 px-3`, 32px rounded icon circle, `text-sm` headline, and `text-2xs` description for use inside table bodies and kanban lanes.
2. **Slots**:
   - Supported `icon`, `title`, `description`, `action` button/link, and arbitrary `children`.

---

## 11. Skeleton (`src/components/ui/Skeleton.jsx`)

### What Was Missing in Design System Specification
- Mentioned in file tree and DataTable notes, but Section 3 contained no JSX specification, animation token mappings, or reduced-motion behavior.

### Assumptions & Implementation Choices
1. **Motion & Accessibility**:
   - Animated with `animate-pulse` by default; automatically switches to static `motion-reduce:animate-none` under `prefers-reduced-motion: reduce`.
   - Structural placeholder divs carry `aria-hidden="true"` with a visually hidden `<span className="sr-only">Loading</span>` label for assistive technologies.
2. **Subcomponents**:
   - `Skeleton`: Base block with `bg-surface-subtle rounded-sm`.
   - `Skeleton.Text`: Multi-line placeholder with staggered widths (`w-3/5` for final line).
   - `Skeleton.Row`: Tabular placeholder with simulated column blocks.

---

## 12. StatCard (`src/components/ui/StatCard.jsx`)

### What Was Missing in Design System Specification
- Listed in Section 7 file plan as "Data-first KPI card without tinted circles", but Section 3 lacked props, layout, and delta direction indicators.

### Assumptions & Implementation Choices
1. **Multi-Modal Delta Indicator**:
   - Per WCAG 1.4.1 and design requirements, delta change must never rely on color alone.
   - Automatically resolves semantic Lucide icons (`TrendingUp` for positive/success, `TrendingDown` for negative/danger, `Minus` for neutral/zero) paired with text inside the verified `Badge` primitive.
2. **Numeric Typography**:
   - Strictly enforces `tabular-nums text-2xl font-bold tracking-tight text-text-primary`.
3. **Optional Slots**:
   - Supported `sparkline` slot at card bottom and `loading` skeleton fallback state.

---

## 13. Tabs (`src/components/ui/Tabs.jsx`)

### What Was Missing in Design System Specification
- Mentioned in architectural decisions ("active tab indicators"), but Section 3 lacked compound components, keyboard interaction rules, and accessibility attributes.

### Assumptions & Implementation Choices
1. **WAI-ARIA Pattern**:
   - Follows W3C Tabs pattern: `role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected`, `aria-controls`, `aria-labelledby`.
2. **Roving Tabindex & Keyboard Navigation**:
   - Selected tab has `tabIndex={0}`; unselected tabs have `tabIndex={-1}`.
   - Left/Right and Home/End navigate and activate horizontal tabs.
   - Up/Down and Home/End navigate vertical tabs.
3. **Controlled & Uncontrolled State**:
   - Supports both controlled (`value`, `onChange`) and uncontrolled (`defaultValue`) modes via `TabsContext`.
4. **Visual Indicator**:
   - Active tab uses `text-accent border-accent font-semibold` with a 2px hairline border.

---

## 14. Table Primitives (`src/components/ui/Table.jsx`)

### What Was Missing in Design System Specification
- Section 3.6 described requirements in bullet points, but lacked component primitives, prop signatures, and sorting indicator UI.

### Assumptions & Implementation Choices
1. **Primitives**:
   - Implemented `Table`, `THead`, `TBody`, `TR`, `TH`, `TD`.
   - Wrapped in an `overflow-x-auto` responsive container with a 1px border.
2. **Density Variants**:
   - `comfortable` (default): 14px body copy (`text-sm`), 12px headers (`text-xs`), standard table padding.
   - `compact`: 12px body copy (`text-xs`), 12px micro headers (`text-2xs`), dense padding for high-frequency logs.
3. **Column Sorting**:
   - `TH` supports `sortable`, `sortDirection` (`'asc' | 'desc' | null`), and `onSort`.
   - Sets standard `aria-sort` (`"ascending" | "descending" | "none"`).
   - Renders a keyboard-operable button with `ChevronUp`, `ChevronDown`, or `ChevronsUpDown` icon.
4. **Numeric Columns**:
   - `numeric` prop on `TH` and `TD` right-aligns content and applies `tabular-nums`.
5. **Sticky Behaviors**:
   - Supports `stickyHeader` on `Table`/`THead` and `stickyFirstColumn` on `Table`/`TH`/`TD`.

---

## 15. Toast (`src/components/ui/Toast.jsx`)

### What Was Missing in Design System Specification
- Mentioned in z-index tokens and file plan, but Section 3 lacked single toast card layout, tone mappings, and dismiss button props.

### Assumptions & Implementation Choices
1. **Multi-Modal Semantic Indicators**:
   - Uses 4 tones: `success`, `error`, `warning`, `info`.
   - Each tone pairs a distinct semantic Lucide icon (`CheckCircle2`, `AlertCircle`, `AlertTriangle`, `Info`) inside a tinted circular badge (`bg-status-*-bg`) with high-contrast icon text (`text-status-*`).
2. **ARIA Role**:
   - `role="alert"` for `error` tone; `role="status"` for `success`, `warning`, and `info`.
3. **Actions & Dismissal**:
   - Optional `action` slot for buttons/links.
   - Dismiss button uses batch A's `IconButton` with required accessible `dismissLabel` ("Dismiss notification" by default).

---

## 16. Modal (`src/components/ui/Modal.jsx`)

### What Was Missing in Design System Specification
- Section 3.5 described requirements in bullet points (focus trapping, Esc, backdrop blur, aria-modal, title/description/footer slots), but omitted:
  - Concrete props API signature (`open`, `onClose`, `size`, `dismissible`, `footer`, `initialFocusRef`).
  - Strict max-width scale dimensions for `sm`, `md`, `lg`.
  - Multi-modal stack hierarchy and nested Esc key event propagation stopping.
  - Multi-modal body scroll-locking counter and layout-shift scrollbar compensation.
  - Drag-selection disambiguation for click-outside dismissal.
  - Motion tokens and reduced-motion fallback rules.

### Assumptions & Implementation Choices
1. **Portal & DOM Hierarchy**:
   - Rendered through React's `createPortal` directly into `document.body` to escape any parent `overflow: hidden`, `transform`, or stacking contexts.
   - Evaluates `if (!open || typeof document === 'undefined') return null;`.
2. **Scrim & Elevation Tokens**:
   - Scrim backdrop uses `fixed inset-0 z-overlay bg-black/60 backdrop-blur-sm` per Section 2.4 overlay elevation rules (using neutral `black/60` to guarantee high contrast across all light and dark theme modes).
   - Dialog viewport uses `fixed inset-0 z-modal flex items-center justify-center p-4 overflow-y-auto`.
   - Panel outline and elevation use `border border-border-default rounded-lg shadow-overlay bg-surface-card text-text-primary`.
3. **Click-Outside Disambiguation**:
   - Tracks `mouseDownOnScrimRef` on `mousedown`. Only calls `onClose` if both `mousedown` and `mouseup` originated on the scrim overlay container. Releasing mouse outside after drag-selecting text inside the dialog will not trigger dismissal.
4. **Stacked Modals & Keyboard Isolation**:
   - Managed via module-level `activeModalStack` array.
   - Global `keydown` handler registered in capture phase checks if the modal is currently on top of the stack (`topModal.id === modalId`). If top and `dismissible=true`, stops event propagation (`e.stopPropagation()` and `e.stopImmediatePropagation()`) and triggers `onClose()`.
   - Modals opened on top of other modals close in strict LIFO order without closing parent dialogs.
   - Non-dismissible modals (`dismissible=false`) ignore Esc and scrim clicks, and omit the header close `IconButton`.
5. **Scroll Locking & Layout Shift Compensation**:
   - Module-level `scrollLockCount` ensures `document.body` overflow is locked upon opening and only restored once the last stacked modal closes.
   - Detects `window.innerWidth - document.documentElement.clientWidth` and applies compensating `paddingRight` to `document.body` to prevent page content shift when the native scrollbar is removed.
6. **Focus Management & Focus Trapping**:
   - On open, moves focus to `initialFocusRef.current` if provided, else queries visible interactive elements (`a[href]`, `button:not([disabled])`, `input:not([disabled])`, `select:not([disabled])`, `textarea:not([disabled])`, `[tabindex]:not([tabindex="-1"])`), else falls back to the panel (`tabIndex={-1}`).
   - Traps Tab and Shift+Tab key navigation strictly within the panel's focusable bounds.
   - On close or unmount, automatically restores focus to the previously active element (`previouslyFocusedElement.focus()`).
7. **Size Presets & Mobile Ergonomics**:
   - `sm`: `max-w-sm` (384px) for alerts and confirmation prompts.
   - `md`: `max-w-lg` (512px, default) for standard forms and input dialogs.
   - `lg`: `max-w-2xl` (672px) for data tables, summaries, and complex sheets.
   - Mobile: Container uses `p-4` with `w-full` panel, ensuring full responsive width with a mandatory 16px safety margin on phone screens.
   - Panel enforces `max-h-[85vh]` with internal `overflow-y-auto` scroll on the modal body.
8. **Typography & Structure**:
   - Header: Title styled with `text-lg font-semibold text-text-primary` (18px) and accessible `aria-labelledby={titleId}`. Optional description rendered with `text-xs text-text-muted` (12px) and `aria-describedby={descId}`.
   - Close action: Rendered with `<IconButton variant="ghost" size="sm" label="Close" icon={<X size={16} />} />`.
   - Footer: Optional slot rendered with `border-t border-border-default bg-surface-subtle/40 rounded-b-lg p-4`.
9. **Motion & Reduced Motion**:
   - Mount animation transitions scrim via `transition-opacity duration-150 ease-out` and panel via `transition-all duration-150 ease-out` from `opacity-0 scale-95` to `opacity-100 scale-100`.
   - Under `prefers-reduced-motion: reduce`, switches immediately to static display via `motion-reduce:transition-none`.
