import React from 'react';
import { motion } from 'framer-motion';

export const PageTransition: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className,
}) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -8 }}
    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    className={className}
  >
    {children}
  </motion.div>
);

export const CardSkeleton: React.FC<{ className?: string }> = ({ className = 'h-32' }) => (
  <div className={`glass-card p-6 ${className}`}>
    <div className="skeleton-shimmer h-4 w-28 mb-4" />
    <div className="skeleton-shimmer h-8 w-48 mb-3" />
    <div className="skeleton-shimmer h-3 w-36" />
  </div>
);
