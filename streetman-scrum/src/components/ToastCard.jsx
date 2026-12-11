import React from 'react';
import { Toast } from './ui';
export { TOAST_STYLES } from '../lib/constants';

/**
 * ToastCard adapter wrapping the design system Toast primitive.
 *
 * @param {Object} props
 * @param {'success' | 'error' | 'warning' | 'info'} [props.type='info']
 * @param {string} props.message
 * @param {Function} [props.onDismiss]
 * @param {{ label: string, onClick: Function }} [props.action] Optional button, e.g. Undo. Clicking it also dismisses the toast.
 */
export const ToastCard = ({ type = 'info', message, action, onDismiss }) => {
  return (
    <div className="pointer-events-auto transition-all duration-300 ease-out motion-reduce:transition-none">
      <Toast
        tone={type}
        title={type ? type.charAt(0).toUpperCase() + type.slice(1) : undefined}
        message={message}
        onDismiss={onDismiss}
        action={action ? (
          <button
            type="button"
            onClick={() => { action.onClick?.(); onDismiss?.(); }}
            className="text-xs font-semibold px-2.5 py-1 rounded-md bg-accent text-on-accent hover:bg-accent-hover transition-colors"
          >
            {action.label}
          </button>
        ) : undefined}
      />
    </div>
  );
};

export default ToastCard;
