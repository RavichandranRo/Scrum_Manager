import React, { useRef, useEffect } from 'react';
import { Modal, Button, Input } from './ui';

export const AppModal = ({
  open,
  type,
  title,
  message,
  inputValue,
  placeholder,
  inputType,
  onChange,
  onClose,
  onSubmit,
}) => {
  const inputRef = useRef(null);

  useEffect(() => {
    if (open && type === 'prompt') {
      const raf = requestAnimationFrame(() => {
        inputRef.current?.select?.();
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [open, type]);

  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onSubmit?.();
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title || 'Confirmation'}
      dismissible={true}
      initialFocusRef={type === 'prompt' ? inputRef : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onSubmit}>
            Confirm
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {message && <p className="text-sm text-text-secondary leading-normal">{message}</p>}
        {type === 'prompt' && (
          <Input
            ref={inputRef}
            type={inputType || 'text'}
            value={inputValue}
            placeholder={placeholder || ''}
            onChange={(e) => onChange?.(e.target.value)}
            onKeyDown={handleInputKeyDown}
          />
        )}
      </div>
    </Modal>
  );
};

export default AppModal;
