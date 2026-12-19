import React from 'react';
import { Navigate } from 'react-router-dom';
import { useWallet } from '../../contexts/WalletContext';
import { AlvenaLogo } from '../AlvenaLogo';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoadingSession } = useWallet();

  if (isLoadingSession) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FFFFFF] via-[#FFF9F0] to-[#FFF2E2] flex flex-col items-center justify-center gap-4">
        <div className="animate-pulse">
          <AlvenaLogo size="xl" subtitle="Initializing vault..." />
        </div>
        <div className="w-40 h-1.5 rounded-full bg-orange-100 overflow-hidden">
          <div className="h-full w-1/2 bg-gradient-to-r from-[#FDB813] via-[#FF9800] to-[#FF6A00] rounded-full animate-shimmer" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};
