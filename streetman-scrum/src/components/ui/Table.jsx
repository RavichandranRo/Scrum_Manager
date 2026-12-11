import React from 'react';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';
import { cn } from '../../lib/cn';

const TableContext = React.createContext({
  density: 'comfortable',
  stickyHeader: false,
  stickyFirstColumn: false,
});

/**
 * Data table container.
 * Renders an overflow-x-auto scroll container around semantic table markup.
 *
 * @param {Object} props
 * @param {'comfortable' | 'compact'} [props.density='comfortable']
 * @param {boolean} [props.stickyHeader=false]
 * @param {boolean} [props.stickyFirstColumn=false]
 * @param {string} [props.maxHeight] - Optional container max height class (e.g. 'max-h-96').
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function Table({
  density = 'comfortable',
  stickyHeader = false,
  stickyFirstColumn = false,
  maxHeight,
  className = '',
  children,
  ...props
}) {
  return (
    <TableContext.Provider value={{ density, stickyHeader, stickyFirstColumn }}>
      <div
        className={cn(
          'w-full overflow-x-auto relative border border-border-default rounded-md bg-surface-card',
          maxHeight && cn(maxHeight, 'overflow-y-auto'),
          className
        )}
      >
        <table className="w-full text-left border-collapse text-text-primary" {...props}>
          {children}
        </table>
      </div>
    </TableContext.Provider>
  );
}

/**
 * Table header row container.
 *
 * @param {Object} props
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function THead({ className = '', children, ...props }) {
  const { stickyHeader } = React.useContext(TableContext);

  return (
    <thead
      className={cn(
        'bg-surface-subtle text-text-secondary border-b border-border-default',
        stickyHeader && 'sticky top-0 z-sticky bg-surface-subtle',
        className
      )}
      {...props}
    >
      {children}
    </thead>
  );
}

/**
 * Table body container.
 *
 * @param {Object} props
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function TBody({ className = '', children, ...props }) {
  return (
    <tbody
      className={cn('divide-y divide-border-subtle bg-surface-card', className)}
      {...props}
    >
      {children}
    </tbody>
  );
}

/**
 * Table row primitive.
 *
 * @param {Object} props
 * @param {boolean} [props.hoverable=true]
 * @param {boolean} [props.selected=false]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function TR({
  hoverable = true,
  selected = false,
  className = '',
  children,
  ...props
}) {
  return (
    <tr
      className={cn(
        'transition-colors duration-150',
        hoverable && 'hover:bg-surface-subtle',
        selected && 'bg-accent-subtle/50',
        className
      )}
      {...props}
    >
      {children}
    </tr>
  );
}

/**
 * Table column header cell.
 * Supports keyboard-accessible column sorting with aria-sort.
 *
 * @param {Object} props
 * @param {boolean} [props.numeric=false]
 * @param {boolean} [props.sortable=false]
 * @param {'asc' | 'desc' | null} [props.sortDirection=null]
 * @param {function} [props.onSort]
 * @param {boolean} [props.stickyFirst=false]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function TH({
  numeric = false,
  sortable = false,
  sortDirection = null,
  onSort,
  stickyFirst = false,
  className = '',
  children,
  ...props
}) {
  const { density, stickyFirstColumn } = React.useContext(TableContext);
  const isFirstSticky = stickyFirst || stickyFirstColumn;

  const ariaSort = sortable
    ? sortDirection === 'asc'
      ? 'ascending'
      : sortDirection === 'desc'
      ? 'descending'
      : 'none'
    : undefined;

  const sortIcon = sortable ? (
    sortDirection === 'asc' ? (
      <ChevronUp size={14} className="text-accent shrink-0" aria-hidden="true" />
    ) : sortDirection === 'desc' ? (
      <ChevronDown size={14} className="text-accent shrink-0" aria-hidden="true" />
    ) : (
      <ChevronsUpDown size={14} className="text-text-muted shrink-0 opacity-60" aria-hidden="true" />
    )
  ) : null;

  return (
    <th
      aria-sort={ariaSort}
      className={cn(
        'font-semibold tracking-wider uppercase select-none',
        density === 'compact' ? 'px-2.5 py-1.5 text-2xs' : 'px-3.5 py-2.5 text-xs',
        numeric ? 'text-right tabular-nums' : 'text-left',
        isFirstSticky && 'sticky left-0 z-sticky bg-surface-subtle border-r border-border-subtle',
        className
      )}
      {...props}
    >
      {sortable ? (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            'inline-flex items-center gap-1 font-inherit uppercase text-inherit cursor-pointer',
            'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent rounded-xs',
            numeric && 'ml-auto justify-end'
          )}
        >
          {children}
          {sortIcon}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

/**
 * Standard table data cell.
 *
 * @param {Object} props
 * @param {boolean} [props.numeric=false]
 * @param {boolean} [props.stickyFirst=false]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function TD({
  numeric = false,
  stickyFirst = false,
  className = '',
  children,
  ...props
}) {
  const { density, stickyFirstColumn } = React.useContext(TableContext);
  const isFirstSticky = stickyFirst || stickyFirstColumn;

  return (
    <td
      className={cn(
        density === 'compact' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-3 text-sm',
        numeric ? 'text-right tabular-nums' : 'text-left',
        isFirstSticky && 'sticky left-0 z-sticky bg-surface-card border-r border-border-subtle',
        className
      )}
      {...props}
    >
      {children}
    </td>
  );
}

Table.Head = THead;
Table.Body = TBody;
Table.Row = TR;
Table.HeaderCell = TH;
Table.Cell = TD;

export default Table;
