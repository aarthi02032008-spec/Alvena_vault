import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  ExternalLink,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { useWallet } from '../contexts/WalletContext';
import { PageTransition } from '../components/ui/PageTransition';
import { StatusBadge } from '../components/ui/Badges';
import { formatDateTime, formatRelativeTime, getEtherscanTxUrl, shortenAddress } from '../lib/utils';

export const ActivityPage: React.FC = () => {
  const { transactions, pendingTxs, loginHistory } = useWallet();
  const [filter, setFilter] = useState<'all' | 'transfers' | 'multisig' | 'security'>('all');

  const events = useMemo(() => {
    const txEvents = transactions.map((tx) => ({
      id: `tx-${tx.id}`,
      category: tx.transactionType.includes('Multi-Sig') ? 'multisig' : 'transfers',
      title: `${tx.transactionType} · ${tx.amount} ETH`,
      detail:
        tx.transactionType === 'Receive'
          ? `Received from ${shortenAddress(tx.sender)}`
          : `Sent to ${shortenAddress(tx.receiver)}`,
      timestamp: tx.timestamp,
      status: tx.status,
      href: getEtherscanTxUrl(tx.transactionHash),
      icon: tx.transactionType === 'Receive' ? ArrowDownLeft : ArrowUpRight,
      accent:
        tx.transactionType === 'Receive'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
          : 'bg-orange-50 border-orange-200 text-[#FF6A00]',
    }));

    const msigEvents = pendingTxs
      .filter((p) => p.status !== 'Executed')
      .map((p) => ({
        id: `msig-${p.id}`,
        category: 'multisig',
        title: `Proposal #${p.nonce}: ${p.description}`,
        detail: `${p.numConfirmations ?? p.approvals.length}/${p.threshold} owner confirmations`,
        timestamp: p.createdAt,
        status: p.status,
        href: undefined,
        icon: ShieldCheck,
        accent: 'bg-amber-50 border-amber-200 text-[#B85E00]',
      }));

    const authEvents = loginHistory.map((log) => ({
      id: `auth-${log.id}`,
      category: 'security',
      title: `Signed in via ${log.provider === 'google' ? 'Google Auth' : 'MetaMask'}`,
      detail: `${log.email || 'MetaMask Account'}${
        log.walletAddress ? ` · ${shortenAddress(log.walletAddress)}` : ''
      }`,
      timestamp: log.timestamp,
      status: 'Confirmed' as const,
      href: undefined,
      icon: KeyRound,
      accent: 'bg-slate-50 border-slate-200 text-slate-600',
    }));

    return [...txEvents, ...msigEvents, ...authEvents]
      .sort((a, b) => {
        const ta = new Date(a.timestamp).getTime() || 0;
        const tb = new Date(b.timestamp).getTime() || 0;
        return tb - ta;
      })
      .filter((ev) => filter === 'all' || ev.category === filter);
  }, [filter, loginHistory, pendingTxs, transactions]);

  return (
    <PageTransition className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-alvena-ink">
            Activity Feed
          </h1>
          <p className="text-sm text-alvena-muted mt-0.5">
            Unified audit trail of real transfers, multi-sig governance, and sign-in events
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-[16px] bg-white/85 border border-orange-100">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'transfers', label: 'Transfers' },
              { id: 'multisig', label: 'Multi-Sig' },
              { id: 'security', label: 'Security' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-3.5 py-1.5 rounded-[12px] text-xs font-semibold transition-all ${
                filter === f.id
                  ? 'bg-gradient-to-r from-[#FDB813] to-[#FF6A00] text-white shadow-sm'
                  : 'text-alvena-muted hover:text-alvena-ink'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card p-6 sm:p-8 bg-white/85">
        {events.length > 0 ? (
          <div className="relative space-y-5 before:content-[''] before:absolute before:left-[19px] before:top-3 before:bottom-3 before:w-px before:bg-orange-200/70">
            {events.map((ev) => {
              const Icon = ev.icon;
              return (
                <div key={ev.id} className="relative flex items-start gap-4 pl-0">
                  <div
                    className={`relative z-10 w-10 h-10 rounded-[14px] border flex items-center justify-center shrink-0 shadow-sm ${ev.accent}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0 rounded-[16px] border border-orange-100/90 bg-white/80 hover:border-orange-200 p-4 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-alvena-ink truncate">{ev.title}</p>
                        <p className="text-xs text-alvena-muted mt-0.5">{ev.detail}</p>
                      </div>
                      <StatusBadge status={ev.status} />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-alvena-muted">
                      {ev.timestamp && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTime(ev.timestamp)} · {formatDateTime(ev.timestamp)}
                        </span>
                      )}
                      {ev.href && (
                        <a
                          href={ev.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#C95A00] hover:underline"
                        >
                          Etherscan <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-12 text-alvena-muted text-sm flex flex-col items-center gap-2">
            <Activity className="w-8 h-8 text-orange-300" />
            <p className="font-semibold text-alvena-ink">No activity yet.</p>
            <p className="text-xs text-alvena-muted">
              On-chain transactions, multi-sig proposals, and Firestore logins will appear here.
            </p>
          </div>
        )}
      </div>
    </PageTransition>
  );
};
