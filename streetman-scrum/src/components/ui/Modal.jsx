import React, { useId, useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { IconButton } from './IconButton';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const SIZES = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

// Module-level stack and scroll lock counter for multiple/stacked modals
const activeModalStack = [];
let scrollLockCount = 0;
let originalBodyOverflow = '';
let originalBodyPaddingRight = '';

function lockScroll() {
  if (typeof document === 'undefined') return;
  if (scrollLockCount === 0) {
    originalBodyOverflow = document.body.style.overflow;
    originalBodyPaddingRight = document.body.style.paddingRight;

    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarWidth > 0) {
      const currentPadding = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';
  }
  scrollLockCount++;
}

function unlockScroll() {
  if (typeof document === 'undefined') return;
  scrollLockCount = Math.max(0, scrollLockCount - 1);
  if (scrollLockCount === 0) {
    document.body.style.overflow = originalBodyOverflow;
    document.body.style.paddingRight = originalBodyPaddingRight;
  }
}

/**
 * Accessible Modal primitive dialog.
 * Renders into document.body through createPortal.
 *
 * @param {Object} props
 * @param {boolean} props.open - Whether the modal is open.
 * @param {Function} props.onClose - Callback invoked when closing.
 * @param {React.ReactNode} props.title - Modal title (required).
 * @param {React.ReactNode} [props.description] - Optional subtitle/description.
 * @param {'sm' | 'md' | 'lg'} [props.size='md'] - Max width size preset.
 * @param {boolean} [props.dismissible=true] - False disables Esc and click-outside.
 * @param {React.ReactNode} [props.footer] - Optional footer action slot.
 * @param {React.RefObject} [props.initialFocusRef] - Element to focus on open.
 * @param {string} [props.className=''] - Custom styling on panel.
 * @param {React.ReactNode} props.children - Modal body content.
 */
export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  dismissible = true,
  footer,
  initialFocusRef,
  className = '',
  children,
}) {
  const modalId = useId();
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef(null);
  const mouseDownOnScrimRef = useRef(false);
  const [mounted, setMounted] = useState(false);

  // Mount transition frame
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => {
      cancelAnimationFrame(frame);
      setMounted(false);
    };
  }, [open]);

  // Scroll locking
  useEffect(() => {
    if (!open) return;
    lockScroll();
    return () => {
      unlockScroll();
    };
  }, [open]);

  // Escape key handling with stack management
  useEffect(() => {
    if (!open) return;

    const modalEntry = { id: modalId, onClose, dismissible };
    activeModalStack.push(modalEntry);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        const topModal = activeModalStack[activeModalStack.length - 1];
        if (topModal && topModal.id === modalId) {
          e.stopPropagation();
          e.stopImmediatePropagation?.();
          if (dismissible && onClose) {
            onClose();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      const idx = activeModalStack.findIndex((m) => m.id === modalId);
      if (idx !== -1) {
        activeModalStack.splice(idx, 1);
      }
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, modalId, dismissible, onClose]);

  // Focus trap and initial focus management
  useEffect(() => {
    if (!open) return;

    const previouslyFocusedElement = document.activeElement;

    const timer = setTimeout(() => {
      if (initialFocusRef?.current) {
        initialFocusRef.current.focus();
      } else if (panelRef.current) {
        const focusables = panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR);
        if (focusables.length > 0) {
          focusables[0].focus();
        } else {
          panelRef.current.focus();
        }
      }
    }, 0);

    return () => {
      clearTimeout(timer);
      if (previouslyFocusedElement && typeof previouslyFocusedElement.focus === 'function') {
        previouslyFocusedElement.focus();
      }
    };
  }, [open, initialFocusRef]);

  // Tab key trap inside dialog
  const handlePanelKeyDown = (e) => {
    if (e.key !== 'Tab' || !panelRef.current) return;

    const focusables = Array.from(
      panelRef.current.querySelectorAll(FOCUSABLE_SELECTOR)
    ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);

    if (focusables.length === 0) {
      e.preventDefault();
      panelRef.current.focus();
      return;
    }

    const firstElement = focusables[0];
    const lastElement = focusables[focusables.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === firstElement || document.activeElement === panelRef.current) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  };

  // Click-outside scrim detection: requires both mousedown and mouseup on the overlay
  const handleOverlayMouseDown = (e) => {
    if (e.target === e.currentTarget) {
      mouseDownOnScrimRef.current = true;
    }
  };

  const handleOverlayMouseUp = (e) => {
    if (dismissible && onClose && mouseDownOnScrimRef.current && e.target === e.currentTarget) {
      onClose();
    }
    mouseDownOnScrimRef.current = false;
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <>
      {/* Scrim backdrop */}
      <div
        className={cn(
          'fixed inset-0 z-overlay bg-black/60 backdrop-blur-sm',
          'transition-opacity duration-150 ease-out motion-reduce:transition-none',
          mounted ? 'opacity-100' : 'opacity-0'
        )}
        aria-hidden="true"
      />

      {/* Modal Dialog Viewport Container */}
      <div
        className="fixed inset-0 z-modal flex items-center justify-center p-4 overflow-y-auto"
        onMouseDown={handleOverlayMouseDown}
        onMouseUp={handleOverlayMouseUp}
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descId : undefined}
          tabIndex={-1}
          onKeyDown={handlePanelKeyDown}
          className={cn(
            'w-full bg-surface-card border border-border-default rounded-lg shadow-overlay',
            'flex flex-col max-h-[85vh] outline-none',
            'transition-all duration-150 ease-out motion-reduce:transition-none',
            mounted ? 'opacity-100 scale-100' : 'opacity-0 scale-95',
            SIZES[size] || SIZES.md,
            className
          )}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4 p-4 border-b border-border-default shrink-0">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="text-lg font-semibold text-text-primary leading-tight">
                {title}
              </h2>
              {description && (
                <p id={descId} className="text-xs text-text-muted mt-1 leading-normal">
                  {description}
                </p>
              )}
            </div>

            {dismissible && onClose && (
              <div className="shrink-0 -mr-1 -mt-1">
                <IconButton
                  variant="ghost"
                  size="sm"
                  label="Close"
                  onClick={onClose}
                  icon={<X size={16} />}
                />
              </div>
            )}
          </div>

          {/* Scrollable Body */}
          <div className="p-4 overflow-y-auto flex-1 text-sm text-text-primary">
            {children}
          </div>

          {/* Optional Footer */}
          {footer && (
            <div className="flex items-center justify-end gap-3 p-4 border-t border-border-default bg-surface-subtle/40 rounded-b-lg shrink-0">
              {footer}
            </div>
          )}
        </div>
      </div>
    </>,
    document.body
  );
}

export default Modal;
