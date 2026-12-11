import React, { useRef, useCallback, useLayoutEffect, useEffect } from 'react';

export const AutoResizeTextarea = ({ value, onChange, onPaste, placeholder, disabled, className = '', ...props }) => {
  const textareaRef = useRef(null);

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const borderOffset = (el.offsetHeight || 0) - (el.clientHeight || 0);
    const scrollH = el.scrollHeight || 0;
    const targetHeight = Math.max(38, scrollH + (borderOffset > 0 ? borderOffset : 2));
    el.style.height = `${targetHeight}px`;
  }, []);

  useLayoutEffect(() => {
    adjustHeight();
  }, [value, adjustHeight]);

  useEffect(() => {
    adjustHeight();
    const handleResize = () => adjustHeight();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [adjustHeight]);

  const handleInput = () => {
    adjustHeight();
  };

  return (
    <textarea
      ref={textareaRef}
      rows={1}
      value={value ?? ''}
      onChange={onChange}
      onInput={handleInput}
      onPaste={onPaste}
      placeholder={placeholder}
      disabled={disabled}
      style={{ transition: 'none' }}
      className={`resize-none overflow-hidden !transition-none ${className}`}
      {...props}
    />
  );
};

export default AutoResizeTextarea;
