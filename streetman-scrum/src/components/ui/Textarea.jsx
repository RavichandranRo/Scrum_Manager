import React from 'react';
import { cn } from '../../lib/cn';

/**
 * Textarea form control with optional auto-resizing.
 *
 * @param {Object} props
 * @param {string} [props.label]
 * @param {string} [props.hint]
 * @param {string} [props.error]
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.required]
 * @param {number} [props.rows=3]
 * @param {boolean} [props.autoResize=false]
 * @param {string} [props.id]
 * @param {string} [props.className='']
 */
export const Textarea = React.forwardRef(function Textarea(
  {
    label,
    hint,
    error,
    disabled = false,
    required = false,
    rows = 3,
    autoResize = false,
    id,
    className = '',
    onInput,
    ...props
  },
  ref
) {
  const generatedId = React.useId();
  const textareaId = id || generatedId;
  const hintId = `${textareaId}-hint`;
  const errorId = `${textareaId}-error`;

  const innerRef = React.useRef(null);
  React.useImperativeHandle(ref, () => innerRef.current);

  const resize = React.useCallback(() => {
    if (autoResize && innerRef.current) {
      innerRef.current.style.height = 'auto';
      innerRef.current.style.height = `${innerRef.current.scrollHeight}px`;
    }
  }, [autoResize]);

  React.useLayoutEffect(() => {
    resize();
  }, [resize, props.value, props.defaultValue]);

  const handleInput = (e) => {
    if (autoResize) {
      resize();
    }
    onInput?.(e);
  };

  const describedBy = error ? errorId : (hint ? hintId : undefined);

  return (
    <div className="w-full">
      {label && (
        <label htmlFor={textareaId} className="block text-2xs font-medium text-text-secondary mb-1">
          {label}
          {required && (
            <span className="text-status-danger ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}

      <textarea
        ref={innerRef}
        id={textareaId}
        rows={rows}
        disabled={disabled}
        required={required}
        onInput={handleInput}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={cn(
          'w-full text-sm bg-surface-card text-text-primary border rounded-sm px-3 py-2',
          'placeholder:text-text-muted transition-colors duration-150',
          autoResize ? 'resize-none overflow-hidden' : 'resize-y',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface-card',
          'disabled:bg-surface-subtle disabled:text-text-muted disabled:cursor-not-allowed',
          error
            ? 'border-status-danger focus-visible:ring-status-danger'
            : 'border-border-default hover:border-border-strong',
          className
        )}
        {...props}
      />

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

export default Textarea;
