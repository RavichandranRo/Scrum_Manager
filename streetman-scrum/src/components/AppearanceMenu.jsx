import React, { useState, useRef, useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import { Sun, Moon, Monitor, Check } from 'lucide-react';
import { THEME_PRESETS } from '../theme/themes';
import { Button } from './ui/Button';
import { IconButton } from './ui/IconButton';

const MODE_OPTIONS = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
];

const ACCENT_KEYS = Object.keys(THEME_PRESETS);

/**
 * Appearance menu popup controlling color scheme mode and brand accent preset.
 *
 * @param {Object} props
 * @param {'light' | 'dark' | 'system'} props.mode
 * @param {Function} props.setMode
 * @param {string} props.themeKey
 * @param {Function} props.setThemeKey
 * @param {boolean} [props.expanded=false]
 */
export const AppearanceMenu = ({
  mode,
  setMode,
  themeKey,
  setThemeKey,
  expanded = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState({});
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const modeGroupTitleId = useId();
  const accentGroupTitleId = useId();

  // Determine which icon represents the active mode setting
  const ActiveModeIcon = mode === 'dark' ? Moon : mode === 'light' ? Sun : Monitor;

  // Reposition popover relative to trigger bounding rect
  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = 240;
    const gap = 8;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Horizontal positioning
    let left;
    if (!expanded) {
      // Collapsed sidebar: open to the right of the trigger
      left = rect.right + gap;
      if (left + popoverWidth > viewportWidth - gap) {
        left = Math.max(gap, rect.left - popoverWidth - gap);
      }
    } else {
      // Expanded sidebar: align left with trigger button
      left = rect.left;
      if (left + popoverWidth > viewportWidth - gap) {
        left = Math.max(gap, viewportWidth - popoverWidth - gap);
      }
    }
    if (left < gap) left = gap;

    // Vertical positioning: check space below vs above
    const spaceBelow = viewportHeight - rect.bottom;
    const spaceAbove = rect.top;

    const style = {
      position: 'fixed',
      left: `${left}px`,
      width: `${popoverWidth}px`,
    };

    if (spaceBelow >= 320 || spaceBelow >= spaceAbove) {
      style.top = `${rect.bottom + gap}px`;
      style.maxHeight = `${Math.max(160, spaceBelow - gap * 2)}px`;
    } else {
      style.bottom = `${viewportHeight - rect.top + gap}px`;
      style.maxHeight = `${Math.max(160, spaceAbove - gap * 2)}px`;
    }

    setPopoverStyle(style);
  }, [expanded]);

  const toggleMenu = () => {
    if (!isOpen) {
      updatePosition();
      setIsOpen(true);
    } else {
      setIsOpen(false);
      triggerRef.current?.focus();
    }
  };

  const closeMenu = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  // Close on outside click or Esc
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (e) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target)
      ) {
        closeMenu();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu();
      }
    };

    const handleResize = () => updatePosition();

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleResize, true);
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize, true);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, updatePosition]);

  // Keyboard navigation within radio groups
  const handleModeKeyDown = (e, currentIdx) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIdx = (currentIdx + 1) % MODE_OPTIONS.length;
      setMode(MODE_OPTIONS[nextIdx].value);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIdx = (currentIdx - 1 + MODE_OPTIONS.length) % MODE_OPTIONS.length;
      setMode(MODE_OPTIONS[prevIdx].value);
    }
  };

  const handleAccentKeyDown = (e, currentIdx) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIdx = (currentIdx + 1) % ACCENT_KEYS.length;
      setThemeKey(ACCENT_KEYS[nextIdx]);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIdx = (currentIdx - 1 + ACCENT_KEYS.length) % ACCENT_KEYS.length;
      setThemeKey(ACCENT_KEYS[prevIdx]);
    }
  };

  return (
    <div className="relative w-full">
      {expanded ? (
        <Button
          ref={triggerRef}
          variant="ghost"
          size="sm"
          leftIcon={<ActiveModeIcon size={16} className="shrink-0" />}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          aria-label="Appearance settings"
          onClick={toggleMenu}
          className="w-full justify-start text-text-secondary hover:text-text-primary hover:bg-surface-subtle"
        >
          <span className="flex-1 text-left text-xs font-medium truncate">Appearance</span>
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 border border-border-default"
            style={{ backgroundColor: THEME_PRESETS[themeKey]?.swatch }}
            aria-hidden="true"
          />
        </Button>
      ) : (
        <IconButton
          ref={triggerRef}
          variant="ghost"
          size="md"
          label="Appearance settings"
          icon={<ActiveModeIcon size={18} className="shrink-0" />}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          onClick={toggleMenu}
          className="text-text-secondary hover:text-text-primary hover:bg-surface-subtle mx-auto"
        />
      )}

      {isOpen && typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Appearance settings"
            style={popoverStyle}
            className="z-dropdown bg-surface-card border border-border-default rounded-md shadow-overlay p-3 text-text-primary overflow-y-auto overscroll-contain animate-in fade-in duration-150"
          >
            {/* Mode Radiogroup Section */}
            <div className="mb-3">
              <p
                id={modeGroupTitleId}
                className="text-2xs font-semibold uppercase tracking-wider text-text-muted px-1 mb-1.5"
              >
                Mode
              </p>
              <div
                role="radiogroup"
                aria-labelledby={modeGroupTitleId}
                className="space-y-0.5"
              >
                {MODE_OPTIONS.map((opt, idx) => {
                  const isSelected = mode === opt.value;
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => setMode(opt.value)}
                      onKeyDown={(e) => handleModeKeyDown(e, idx)}
                      className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-sm text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        isSelected
                          ? 'bg-accent-subtle text-accent font-semibold'
                          : 'text-text-secondary hover:text-text-primary hover:bg-surface-subtle'
                      }`}
                    >
                      <Icon size={14} className="shrink-0" aria-hidden="true" />
                      <span className="flex-1 text-left">{opt.label}</span>
                      {isSelected && (
                        <Check size={14} className="text-accent shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-border-subtle my-2" />

            {/* Accent Radiogroup Section */}
            <div>
              <p
                id={accentGroupTitleId}
                className="text-2xs font-semibold uppercase tracking-wider text-text-muted px-1 mb-1.5"
              >
                Accent
              </p>
              <div
                role="radiogroup"
                aria-labelledby={accentGroupTitleId}
                className="space-y-0.5"
              >
                {ACCENT_KEYS.map((key, idx) => {
                  const isSelected = themeKey === key;
                  const preset = THEME_PRESETS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => setThemeKey(key)}
                      onKeyDown={(e) => handleAccentKeyDown(e, idx)}
                      className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-sm text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        isSelected
                          ? 'bg-accent-subtle text-accent font-semibold'
                          : 'text-text-secondary hover:text-text-primary hover:bg-surface-subtle'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-border-default"
                        style={{ backgroundColor: preset.swatch }}
                        aria-hidden="true"
                      />
                      <span className="flex-1 text-left">{preset.name}</span>
                      {isSelected && (
                        <Check size={14} className="text-accent shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default AppearanceMenu;
