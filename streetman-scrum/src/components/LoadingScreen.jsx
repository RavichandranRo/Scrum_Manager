import React from 'react';

export const LoadingScreen = () => {
  return (
    <div className="w-screen h-screen flex items-center justify-center bg-slate-50 flex-col gap-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      <p className="text-slate-500 font-medium">Connecting to StreetMan Secure Server...</p>
    </div>
  );
};

export default LoadingScreen;
