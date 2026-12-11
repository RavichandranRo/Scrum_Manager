import React from 'react';
import { cn } from '../../lib/cn';

const SIZES = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-8 h-8',
};

/**
 * Spinner primitive.
 * Displays an animated circular SVG that responds to reduced motion preferences.
 *
 * @param {Object} props
 * @param {'sm' | 'md' | 'lg'} [props.size='md'] - Spinner dimensions.
 * @param {string} [props.className=''] - Additional class names.
 * @param {string} [props['aria-label']='Loading'] - Accessible description.
 */
export function Spinner({
  size = 'md',
  className = '',
  'aria-label': ariaLabel = 'Loading',
  ...props
}) {
  return (
    <svg
      role="status"
      aria-label={ariaLabel}
      className={cn(
        'animate-spin motion-reduce:animate-pulse text-current shrink-0',
        SIZES[size] || SIZES.md,
        className
      )}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
      />
    </svg>
  );
}

export default Spinner;
