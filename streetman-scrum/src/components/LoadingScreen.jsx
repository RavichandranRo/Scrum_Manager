import React from 'react';
import { Spinner } from './ui';

export const LoadingScreen = () => {
  return (
    <div className="w-screen h-screen flex items-center justify-center bg-surface-canvas flex-col gap-4">
      <Spinner size="lg" className="text-accent" />
      <p className="text-text-muted font-medium">Connecting to StreetMan Secure Server...</p>
    </div>
  );
};

export default LoadingScreen;
