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
 */
export const ToastCard = ({ type = 'info', message, onDismiss }) => {
  return (
    <div className="pointer-events-auto transition-all duration-300 ease-out motion-reduce:transition-none">
      <Toast
        tone={type}
        title={type ? type.charAt(0).toUpperCase() + type.slice(1) : undefined}
        message={message}
        onDismiss={onDismiss}
      />
    </div>
  );
};

export default ToastCard;
