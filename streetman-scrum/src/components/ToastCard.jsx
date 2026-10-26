import React from 'react';
import { TOAST_STYLES } from '../lib/constants';

export const ToastCard = ({ type, message, onDismiss }) => {
  const styles = TOAST_STYLES[type] || TOAST_STYLES.info;
  return (
    <div className={`${styles.bg} border ${styles.border} rounded-lg shadow-lg w-80 overflow-hidden animate-in slide-in-from-right-8 fade-in duration-300 pointer-events-auto`}>
      <div className="flex gap-3 p-4">
        <div className={`${styles.iconBg} rounded-full w-9 h-9 flex items-center justify-center flex-shrink-0 font-bold ${styles.title}`}>
          {styles.icon}
        </div>
        <div className="flex-1 py-0.5 min-w-0">
          <p className={`${styles.title} font-semibold text-sm mb-0.5 capitalize`}>{type}</p>
          <p className={`${styles.text} text-sm leading-relaxed break-words`}>{message}</p>
        </div>
        <button onClick={onDismiss} className={`${styles.text} opacity-50 hover:opacity-100 transition-opacity flex-shrink-0 self-start text-lg leading-none`}>&times;</button>
      </div>
      <div className="h-1 w-full bg-black/5 dark:bg-white/5">
        <div className={`h-full ${styles.bar} origin-left`} style={{ animation: 'toastShrink 3.5s linear forwards' }} />
      </div>
      <style>{`@keyframes toastShrink { from { transform: scaleX(1); } to { transform: scaleX(0); } }`}</style>
    </div>
  );
};

export default ToastCard;
