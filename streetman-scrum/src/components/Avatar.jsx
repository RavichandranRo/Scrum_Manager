import React from 'react';
import { getAvatarColor, getInitials } from '../lib/utils';
import { AVATAR_SIZES } from '../lib/constants';

export const Avatar = ({ name, size = 'sm', online = null, className = '' }) => {
  const color = getAvatarColor(name);
  return (
    <div className={`relative inline-flex flex-shrink-0 ${className}`}>
      <div className={`${AVATAR_SIZES[size]} ${color.bg} rounded-full flex items-center justify-center text-white font-bold ring-2 ${color.ring} shadow-sm`}>
        {getInitials(name)}
      </div>
      {online !== null && (
        <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-800 ${online ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      )}
    </div>
  );
};

export default Avatar;
