import React from 'react';
import { cn } from '../../lib/cn';

/**
 * Styled native select element with chevron adornment.
 *
 * @param {Object} props
 * @param {string} [props.label]
 * @param {string} [props.hint]
 * @param {string} [props.error]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.required]
 * @param {string} [props.id]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export const Select = React.forwardRef(function Select(
  {
    label,
    hint,
    error,
    disabled = false,
    required = false,
    id,
    className = '',
    children,
    ...props
  },
  ref
) {
  const generatedId = React.useId();
  const selectId = id || generatedId;
  const hintId = `${selectId}-hint`;
  const errorId = `${selectId}-error`;

  const describedBy = error ? errorId : (hint ? hintId : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={selectId} className="block text-2xs font-medium text-text-secondary mb-1">
          {label}
          {required && (
            <span className="text-status-danger ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative flex items-center">
        <select
          ref={ref}
          id={selectId}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            'w-full text-sm bg-surface-card text-text-primary border rounded-sm pl-3 pr-9 py-2 appearance-none',
            'transition-colors duration-150 cursor-pointer',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface-card',
            'disabled:bg-surface-subtle disabled:text-text-muted disabled:cursor-not-allowed',
            error
              ? 'border-status-danger focus-visible:ring-status-danger'
              : 'border-border-default hover:border-border-strong',
            className
          )}
          {...props}
        >
          {children}
        </select>

        <div
          className="pointer-events-none absolute inset-y-0 right-2.5 text-text-muted flex items-center"
          aria-hidden="true"
        >
          <svg className="w-4 h-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M6 8l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>

      {error ? (
        <p id={errorId} className="text-2xs text-status-danger mt-1 font-medium">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-2xs text-text-muted mt-1">
          {hint}
        </p>
      ) : null}
    </div>
  );
});

export default Select;
