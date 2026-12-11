import React from 'react';
import { createPortal } from 'react-dom';
import ToastCard from './ToastCard';

/**
 * ToastStack container rendering floating notifications into document.body.
 *
 * @param {Object} props
 * @param {Array<{ id: string, type: string, message: string, action?: { label: string, onClick: Function } }>} props.toasts
 * @param {Function} props.onDismiss
 */
export const ToastStack = ({ toasts, onDismiss }) => {
  if (!toasts || toasts.length === 0 || typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-live="polite"
      className="fixed top-4 right-4 sm:top-6 sm:right-6 z-toast flex flex-col gap-3 pointer-events-none max-w-sm w-[calc(100%-2rem)] sm:w-full pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)]"
    >
      {toasts.map((t) => (
        <ToastCard
          key={t.id}
          type={t.type}
          message={t.message}
          action={t.action}
          onDismiss={() => onDismiss?.(t.id)}
        />
      ))}
    </div>,
    document.body
  );
};

export default ToastStack;
