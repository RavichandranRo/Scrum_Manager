import React from 'react';
import { cn } from '../../lib/cn';

/**
 * Text input form control.
 *
 * @param {Object} props
 * @param {string} [props.label]
 * @param {string} [props.hint]
 * @param {string} [props.error]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.required]
 * @param {React.ReactNode} [props.leading]
 * @param {React.ReactNode} [props.trailing]
 * @param {string} [props.id]
 * @param {string} [props.className='']
 */
export const Input = React.forwardRef(function Input(
  {
    label,
    hint,
    error,
    disabled = false,
    required = false,
    leading,
    trailing,
    id,
    className = '',
    ...props
  },
  ref
) {
  const generatedId = React.useId();
  const inputId = id || generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  const describedBy = error ? errorId : (hint ? hintId : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={inputId} className="block text-2xs font-medium text-text-secondary mb-1">
          {label}
          {required && (
            <span className="text-status-danger ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <div className="relative flex items-center">
        {leading && (
          <div className="absolute inset-y-0 left-2.5 text-text-muted flex items-center pointer-events-none" aria-hidden="true">
            {leading}
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            'w-full text-sm bg-surface-card text-text-primary border rounded-sm px-3 py-2',
            'placeholder:text-text-muted transition-colors duration-150',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface-card',
            'disabled:bg-surface-subtle disabled:text-text-muted disabled:cursor-not-allowed',
            error
              ? 'border-status-danger focus-visible:ring-status-danger'
              : 'border-border-default hover:border-border-strong',
            leading && 'pl-9',
            trailing && 'pr-9',
            className
          )}
          {...props}
        />

        {trailing && (
          <div className="absolute inset-y-0 right-2.5 text-text-muted flex items-center">
            {trailing}
          </div>
        )}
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

export default Input;
