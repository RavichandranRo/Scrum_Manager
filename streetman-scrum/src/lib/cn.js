/**
 * Class name joining utility.
 * Flattens nested arguments and filters falsy values.
 *
 * @param {...any} inputs - Class names, conditions, or arrays of classes.
 * @returns {string} Clean, space-delimited class string.
 */
export function cn(...inputs) {
  return inputs
    .flat(Infinity)
    .filter(Boolean)
    .join(' ');
}

export default cn;
