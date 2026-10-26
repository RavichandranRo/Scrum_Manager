import React from 'react';
import ToastCard from './ToastCard';

export const ToastStack = ({ toasts, onDismiss }) => {
  if (!toasts || toasts.length === 0) return null;
  return (
    <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
      {toasts.map(t => (
        <ToastCard key={t.id} type={t.type} message={t.message} onDismiss={() => onDismiss(t.id)} />
      ))}
    </div>
  );
};

export default ToastStack;
