import React from 'react';
import { Modal, Button } from './ui';

const SHORTCUTS = [
  { key: 'Ctrl + Enter / ⌘ + Enter', desc: 'Save Daily Status form instantly' },
  { key: 'Ctrl + K / ⌘ + K', desc: 'Open Command Palette (Quick jump)' },
  { key: 'Esc', desc: 'Close any open modal, dialog, or drawer' },
  { key: '?', desc: 'Toggle this Keyboard Shortcuts Cheatsheet' },
];

/**
 * Keyboard Shortcuts Cheatsheet Modal.
 *
 * @param {Object} props
 * @param {boolean} props.open - Whether the modal is open.
 * @param {Function} props.onClose - Dismiss callback.
 */
export const KeyboardShortcutsModal = ({ open, onClose }) => {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={
        <span className="inline-flex items-center gap-2">
          <span aria-hidden="true">⌨️</span>
          <span>Keyboard Shortcuts</span>
        </span>
      }
      footer={
        <Button variant="primary" size="sm" onClick={onClose}>
          Got it
        </Button>
      }
    >
      <div className="space-y-3">
        {SHORTCUTS.map((s, idx) => (
          <div
            key={idx}
            className="flex items-center justify-between py-2 border-b border-border-subtle last:border-0 gap-3"
          >
            <span className="text-sm text-text-secondary">{s.desc}</span>
            <kbd className="font-mono text-xs font-semibold tabular-nums bg-surface-subtle text-text-primary px-2 py-1 rounded-sm border border-border-default shadow-xs whitespace-nowrap">
              {s.key}
            </kbd>
          </div>
        ))}
      </div>
    </Modal>
  );
};

export default KeyboardShortcutsModal;
