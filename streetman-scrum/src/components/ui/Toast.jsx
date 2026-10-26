import React from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { IconButton } from './IconButton';

const TONES = {
  success: {
    icon: CheckCircle2,
    iconClass: 'text-status-success',
    badgeClass: 'bg-status-success-bg',
  },
  error: {
    icon: AlertCircle,
    iconClass: 'text-status-danger',
    badgeClass: 'bg-status-danger-bg',
  },
  warning: {
    icon: AlertTriangle,
    iconClass: 'text-status-warning',
    badgeClass: 'bg-status-warning-bg',
  },
  info: {
    icon: Info,
    iconClass: 'text-status-info',
    badgeClass: 'bg-status-info-bg',
  },
};

/**
 * Toast notification card primitive.
 * Multi-modal notification card combining distinct semantic icons, titles, and tone tokens.
 *
 * @param {Object} props
 * @param {'success' | 'error' | 'warning' | 'info'} [props.tone='info']
 * @param {React.ReactNode} [props.title]
 * @param {React.ReactNode} [props.message]
 * @param {React.ReactNode} [props.action]
 * @param {function} [props.onDismiss]
 * @param {string} [props.dismissLabel='Dismiss notification']
 * @param {string} [props.className='']
 */
export function Toast({
  tone = 'info',
  title,
  message,
  action,
  onDismiss,
  dismissLabel = 'Dismiss notification',
  className = '',
  ...props
}) {
  const role = tone === 'error' ? 'alert' : 'status';
  const toneConfig = TONES[tone] || TONES.info;
  const ToneIcon = toneConfig.icon;

  return (
    <div
      role={role}
      className={cn(
        'bg-surface-card border border-border-default rounded-md shadow-overlay p-3.5',
        'flex items-start gap-3 text-text-primary max-w-sm w-full',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5',
          toneConfig.badgeClass,
          toneConfig.iconClass
        )}
        aria-hidden="true"
      >
        <ToneIcon size={16} />
      </div>

      <div className="min-w-0 flex-1 pt-0.5">
        {title && (
          <h5 className="text-sm font-semibold text-text-primary leading-tight">
            {title}
          </h5>
        )}

        {message && (
          <div className="text-xs text-text-secondary mt-1 leading-normal">
            {message}
          </div>
        )}

        {action && (
          <div className="mt-2.5 flex items-center gap-2">
            {action}
          </div>
        )}
      </div>

      {onDismiss && (
        <div className="shrink-0 -mr-1 -mt-1">
          <IconButton
            variant="ghost"
            size="sm"
            label={dismissLabel}
            onClick={onDismiss}
            icon={<X size={14} />}
          />
        </div>
      )}
    </div>
  );
}

export default Toast;
