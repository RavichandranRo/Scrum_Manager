import React from 'react';
import { cn } from '../../lib/cn';

const TabsContext = React.createContext(null);

function useTabsContext() {
  const context = React.useContext(TabsContext);
  if (!context) {
    throw new Error('Tabs compound components must be rendered within a <Tabs> provider.');
  }
  return context;
}

/**
 * Accessible tabs primitive.
 * Supports controlled/uncontrolled state, keyboard navigation, and roving tabindex.
 *
 * @param {Object} props
 * @param {string} [props.value] - Controlled active tab value.
 * @param {string} [props.defaultValue] - Uncontrolled initial tab value.
 * @param {function} [props.onChange] - Callback when active tab changes.
 * @param {'horizontal' | 'vertical'} [props.orientation='horizontal']
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function Tabs({
  value,
  defaultValue,
  onChange,
  orientation = 'horizontal',
  className = '',
  children,
  ...props
}) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const isControlled = value !== undefined;
  const activeValue = isControlled ? value : uncontrolledValue;
  const listRef = React.useRef(null);
  const baseId = React.useId();

  const selectTab = React.useCallback(
    (nextValue) => {
      if (!isControlled) {
        setUncontrolledValue(nextValue);
      }
      onChange?.(nextValue);
    },
    [isControlled, onChange]
  );

  return (
    <TabsContext.Provider
      value={{
        activeValue,
        selectTab,
        orientation,
        listRef,
        baseId,
      }}
    >
      <div
        className={cn(
          orientation === 'vertical' ? 'flex gap-6' : 'w-full',
          className
        )}
        {...props}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}

/**
 * Tab list container with role="tablist".
 *
 * @param {Object} props
 * @param {string} [props.aria-label]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function TabList({
  'aria-label': ariaLabel,
  className = '',
  children,
  ...props
}) {
  const { orientation, listRef } = useTabsContext();

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-orientation={orientation}
      aria-label={ariaLabel}
      className={cn(
        orientation === 'vertical'
          ? 'flex flex-col gap-1 border-r border-border-subtle pr-2'
          : 'flex items-center gap-2 border-b border-border-subtle',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/**
 * Individual tab item.
 *
 * @param {Object} props
 * @param {string} props.value - Unique identifier for the tab.
 * @param {boolean} [props.disabled=false]
 * @param {React.ReactNode} [props.icon]
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function Tab({
  value,
  disabled = false,
  icon,
  className = '',
  children,
  ...props
}) {
  const { activeValue, selectTab, orientation, listRef, baseId } = useTabsContext();
  const isSelected = activeValue === value;
  const tabId = `${baseId}-tab-${value}`;
  const panelId = `${baseId}-panel-${value}`;

  const handleKeyDown = (e) => {
    if (disabled) return;
    const tabs = Array.from(
      listRef.current?.querySelectorAll('[role="tab"]:not([disabled])') || []
    );
    const currentIndex = tabs.indexOf(e.currentTarget);
    if (currentIndex === -1) return;

    let nextIndex = null;
    const isHorizontal = orientation === 'horizontal';

    if (
      (isHorizontal && e.key === 'ArrowRight') ||
      (!isHorizontal && e.key === 'ArrowDown')
    ) {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (
      (isHorizontal && e.key === 'ArrowLeft') ||
      (!isHorizontal && e.key === 'ArrowUp')
    ) {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const nextTab = tabs[nextIndex];
      nextTab.focus();
      nextTab.click();
    }
  };

  return (
    <button
      type="button"
      role="tab"
      id={tabId}
      aria-selected={isSelected}
      aria-controls={panelId}
      tabIndex={isSelected ? 0 : -1}
      disabled={disabled}
      onClick={() => !disabled && selectTab(value)}
      onKeyDown={handleKeyDown}
      className={cn(
        'inline-flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors duration-150 select-none cursor-pointer',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-surface-card',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        orientation === 'horizontal' ? '-mb-px border-b-2' : '-mr-px border-r-2',
        isSelected
          ? 'text-accent border-accent font-semibold'
          : 'text-text-secondary hover:text-text-primary border-transparent hover:border-border-strong',
        className
      )}
      {...props}
    >
      {icon && (
        <span className="inline-flex shrink-0" aria-hidden="true">
          {icon}
        </span>
      )}
      {children}
    </button>
  );
}

/**
 * Associated content panel for a tab.
 *
 * @param {Object} props
 * @param {string} props.value - Matches the corresponding Tab's value.
 * @param {string} [props.className='']
 * @param {React.ReactNode} [props.children]
 */
export function TabPanel({
  value,
  className = '',
  children,
  ...props
}) {
  const { activeValue, baseId } = useTabsContext();
  const isSelected = activeValue === value;
  const tabId = `${baseId}-tab-${value}`;
  const panelId = `${baseId}-panel-${value}`;

  if (!isSelected) {
    return null;
  }

  return (
    <div
      role="tabpanel"
      id={panelId}
      aria-labelledby={tabId}
      tabIndex={0}
      className={cn('pt-4 focus-visible:outline-none min-w-0 flex-1', className)}
      {...props}
    >
      {children}
    </div>
  );
}

Tabs.List = TabList;
Tabs.Tab = Tab;
Tabs.Panel = TabPanel;

export default Tabs;
