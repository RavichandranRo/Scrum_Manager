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
