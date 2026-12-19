import React from 'react';
import { cn } from '../../lib/utils';
import type { ApprovalStatus, TransactionStatus } from '../../types/wallet';

export const NetworkBadge: React.FC<{ label?: string; className?: string }> = ({
  label = 'Sepolia Testnet',
  className,
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-2 rounded-full border border-orange-200/90 bg-gradient-to-r from-[#FFF9F0] to-[#FFF2E2] px-3 py-1.5 text-xs font-semibold text-[#C95A00] shadow-sm',
      className
    )}
  >
    <span className="relative flex h-2 w-2">
      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF9800] opacity-75" />
      <span className="relative inline-flex rounded-full h-2 w-2 bg-gradient-to-r from-[#FDB813] to-[#FF6A00]" />
    </span>
    {label}
  </span>
);

export const StatusBadge: React.FC<{ status: TransactionStatus | ApprovalStatus }> = ({ status }) => {
  const styles: Record<string, string> = {
    Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Executed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    'Ready to Execute': 'bg-amber-50 text-[#B85E00] border-amber-300',
    Pending: 'bg-orange-50 text-[#CC6500] border-orange-200',
    'Pending Approval': 'bg-orange-50 text-[#CC6500] border-orange-200',
    Queued: 'bg-slate-50 text-slate-600 border-slate-200',
    Failed: 'bg-rose-50 text-rose-700 border-rose-200',
    Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  const dotStyles: Record<string, string> = {
    Confirmed: 'bg-emerald-500',
    Executed: 'bg-emerald-500',
    'Ready to Execute': 'bg-[#FF9800]',
    Pending: 'bg-[#FF9800] animate-pulse',
    'Pending Approval': 'bg-[#FF9800] animate-pulse',
    Queued: 'bg-slate-400',
    Failed: 'bg-rose-500',
    Rejected: 'bg-rose-500',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        styles[status] || styles.Queued
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', dotStyles[status] || dotStyles.Queued)} />
      {status}
    </span>
  );
};
