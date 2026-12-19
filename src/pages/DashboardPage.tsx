import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Flame,
  History,
  RefreshCw,
  ShieldCheck,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import { useWallet } from '../contexts/WalletContext';
import { useToast } from '../contexts/ToastContext';
import { fetchEthMarketData, fetchGasTrackerData } from '../services/market';
import { PageTransition } from '../components/ui/PageTransition';
import { AnimatedCounter } from '../components/ui/AnimatedCounter';
import { NetworkBadge, StatusBadge } from '../components/ui/Badges';
import { copyToClipboard, formatCurrency, formatRelativeTime, shortenAddress } from '../lib/utils';

export const DashboardPage: React.FC = () => {
  const {
    wallet,
    transactions,
    pendingTxs,
    isRefreshingBalance,
    refreshBalance,
    connectWallet,
    isMetaMaskConnected,
  } = useWallet();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [chartRange, setChartRange] = useState<'7D' | '30D' | '90D'>('30D');

  const { data: ethMarket, isLoading: isMarketLoading } = useQuery({
    queryKey: ['eth-market'],
    queryFn: fetchEthMarketData,
    refetchInterval: 45000,
    staleTime: 30000,
  });

  const { data: gasTracker, isLoading: isGasLoading } = useQuery({
    queryKey: ['gas-tracker'],
    queryFn: fetchGasTrackerData,
    refetchInterval: 20000,
  });

  const ethPrice = ethMarket?.priceUsd ?? null;
  const currentBalance = wallet.balanceEth;
  const usdTotal =
    currentBalance !== null && ethPrice !== null ? currentBalance * ethPrice : null;

  // Build balance history strictly from real blockchain/Firestore transactions + real current balance
  const chartData = useMemo(() => {
    if (currentBalance === null || !wallet.address) return [];

    const days = chartRange === '7D' ? 7 : chartRange === '30D' ? 30 : 90;
    const cutoff = Date.now() - days * 86400 * 1000;

    const confirmedInRange = transactions
      .filter(
        (tx) =>
          tx.status === 'Confirmed' &&
          !Number.isNaN(new Date(tx.timestamp).getTime()) &&
          new Date(tx.timestamp).getTime() >= cutoff
      )
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    if (confirmedInRange.length === 0) {
      if (currentBalance === 0) return [];
      return [
        {
          date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          eth: Number(currentBalance.toFixed(4)),
          usd: ethPrice !== null ? Number((currentBalance * ethPrice).toFixed(2)) : 0,
        },
      ];
    }

    // Walk backward from real current balance to reconstruct real cumulative curve
    const points: { date: string; eth: number; usd: number }[] = [];
    let running = currentBalance;

    for (let i = confirmedInRange.length - 1; i >= 0; i--) {
      const tx = confirmedInRange[i];
      const d = new Date(tx.timestamp);
      points.unshift({
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        eth: Number(Math.max(0, running).toFixed(4)),
        usd: ethPrice !== null ? Number((Math.max(0, running) * ethPrice).toFixed(2)) : 0,
      });

      const amt = parseFloat(tx.amount) || 0;
      const fee = parseFloat(tx.gasFee) || 0;
      if (tx.transactionType === 'Receive') {
        running -= amt;
      } else {
        running += amt + fee;
      }
    }

    return points;
  }, [chartRange, currentBalance, ethPrice, transactions, wallet.address]);

  const activePending = pendingTxs.filter(
    (p) =>
      p.status === 'Pending Approval' ||
      p.status === 'Ready to Execute' ||
      p.status === 'Queued'
  );

  const handleCopy = async () => {
    if (!wallet.address) {
      showToast('Wallet not connected', 'Connect MetaMask first to copy your address.', 'info');
      return;
    }
    const ok = await copyToClipboard(wallet.address);
    if (ok) {
      setCopied(true);
      showToast('Address copied', shortenAddress(wallet.address, 8, 6), 'success');
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleConnectClick = async () => {
    try {
      await connectWallet();
    } catch (err: unknown) {
      showToast(
        'Connection failed',
        err instanceof Error ? err.message : 'Unable to connect MetaMask.',
        'error'
      );
    }
  };

  const quickActions = [
    {
      label: 'Receive',
      desc: 'QR & vault address',
      icon: ArrowDownLeft,
      onClick: () => navigate('/receive'),
      accent: 'from-emerald-50 to-teal-50 border-emerald-200/70 text-emerald-700',
    },
    {
      label: 'Send',
      desc: 'Transfer Sepolia ETH',
      icon: ArrowUpRight,
      onClick: () => navigate('/send'),
      accent: 'from-[#FDB813] via-[#FF9800] to-[#FF6A00] border-transparent text-white shadow-glow',
      primary: true,
    },
    {
      label: 'History',
      desc: 'View ledger & export',
      icon: History,
      onClick: () => navigate('/transactions'),
      accent: 'from-orange-50 to-amber-50 border-orange-200/70 text-[#C95A00]',
    },
    {
      label: isMetaMaskConnected ? 'Connected' : 'Connect Wallet',
      desc: isMetaMaskConnected ? 'MetaMask synced' : 'Link MetaMask signer',
      icon: Wallet,
      onClick: handleConnectClick,
      accent: 'from-amber-50 to-yellow-50 border-amber-200/80 text-amber-800',
    },
  ];

  return (
    <PageTransition className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-alvena-ink">
            {wallet.name}
          </h1>
          <p className="text-sm text-alvena-muted mt-0.5">
            Real-time treasury overview & multi-signature security telemetry
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <NetworkBadge label={wallet.network} />
          <Link
            to="/multisig"
            className="inline-flex items-center gap-2 rounded-full bg-white border border-orange-200/80 px-3.5 py-1.5 text-xs font-semibold text-alvena-ink hover:bg-orange-50/70 transition-colors shadow-sm"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF6A00]" />
            {wallet.owners.length > 0
              ? `${wallet.threshold}/${wallet.owners.length} Signers`
              : '0 Signers'}
          </Link>
        </div>
      </div>

      {/* Top Hero Balance Card */}
      <div className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#FFFFFF] via-[#FFF9F0] to-[#FFEED6] border border-orange-200/80 shadow-glass p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-24 w-72 h-72 rounded-full bg-gradient-to-br from-[#FDB813]/25 to-[#FF6A00]/20 blur-3xl" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-alvena-muted">
              <span>Total Wallet Balance</span>
              {ethMarket && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-700 normal-case tracking-normal">
                  <TrendingUp className="w-3 h-3" />
                  {ethMarket.change24h >= 0 ? '+' : ''}
                  {ethMarket.change24h.toFixed(2)}%
                </span>
              )}
            </div>

            {wallet.address && currentBalance !== null ? (
              <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <h2 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-alvena-ink">
                  <AnimatedCounter value={currentBalance} decimals={4} suffix=" ETH" />
                </h2>
                {usdTotal !== null && (
                  <span className="text-lg sm:text-xl font-semibold text-alvena-gradient">
                    <AnimatedCounter value={usdTotal} decimals={2} prefix="≈ $" />
                  </span>
                )}
              </div>
            ) : (
              <div className="mt-3">
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-alvena-ink">
                  Wallet not connected.
                </h2>
                <p className="text-sm text-alvena-muted mt-1">
                  Connect MetaMask to view your live Sepolia ETH balance.
                </p>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={handleCopy}
                className="inline-flex items-center gap-2 rounded-full bg-white/90 border border-orange-200/80 px-3.5 py-1.5 text-xs font-mono font-medium text-alvena-ink hover:border-orange-300 transition-colors shadow-sm"
              >
                <span>{wallet.address ? shortenAddress(wallet.address, 8, 6) : 'Not Connected'}</span>
                {wallet.address &&
                  (copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-alvena-muted" />
                  ))}
              </button>
              {wallet.address && (
                <span className="text-xs text-alvena-muted">
                  Nonce <span className="font-semibold text-alvena-ink">#{wallet.nonce}</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={refreshBalance}
              disabled={isRefreshingBalance || !wallet.address}
              className="alvena-btn-secondary px-5 py-3 text-sm"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#FF6A00] ${isRefreshingBalance ? 'animate-spin' : ''}`}
              />
              {isRefreshingBalance ? 'Syncing...' : 'Refresh Balance'}
            </button>
          </div>
        </div>

        {/* Four Action Buttons */}
        <div className="relative z-10 mt-7 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <motion.button
                key={action.label}
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={action.onClick}
                className={`flex items-center gap-3.5 p-4 rounded-[18px] border text-left transition-shadow ${
                  action.primary
                    ? 'bg-gradient-to-r from-[#FDB813] via-[#FF9800] to-[#FF6A00] border-transparent text-white shadow-glow'
                    : 'bg-white/90 hover:bg-white border-orange-100/90 hover:border-orange-200 shadow-soft text-alvena-ink'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0 border bg-gradient-to-br ${
                    action.primary
                      ? 'bg-white/20 border-white/30 text-white'
                      : action.accent
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight">{action.label}</p>
                  <p
                    className={`text-xs mt-0.5 truncate ${
                      action.primary ? 'text-white/85' : 'text-alvena-muted'
                    }`}
                  >
                    {action.desc}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid xl:grid-cols-12 gap-6">
        {/* Wallet Balance Chart */}
        <div className="xl:col-span-8 glass-card p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h3 className="text-base font-bold text-alvena-ink">Wallet Balance Performance</h3>
              <p className="text-xs text-alvena-muted mt-0.5">
                Cumulative ETH balance derived from live Sepolia history
              </p>
            </div>
            <div className="inline-flex items-center gap-1 rounded-full bg-orange-50/90 border border-orange-100 p-1">
              {(['7D', '30D', '90D'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setChartRange(r)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    chartRange === r
                      ? 'bg-gradient-to-r from-[#FDB813] to-[#FF6A00] text-white shadow-sm'
                      : 'text-alvena-muted hover:text-alvena-ink'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[270px] w-full flex items-center justify-center">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="alvenaAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF9800" stopOpacity={0.38} />
                      <stop offset="55%" stopColor="#FDB813" stopOpacity={0.14} />
                      <stop offset="95%" stopColor="#FFFFFF" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,152,0,0.12)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B6259', fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#6B6259', fontSize: 12 }}
                    tickFormatter={(v) => `${v} Ξ`}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid #FFE4C2',
                      backgroundColor: 'rgba(255,255,255,0.96)',
                      boxShadow: '0 10px 30px rgba(255,136,0,0.14)',
                      fontSize: '12px',
                    }}
                    formatter={(value: number, name: string) =>
                      name === 'eth' ? [`${value} ETH`, 'Balance'] : [formatCurrency(value), 'USD']
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="eth"
                    stroke="#FF6A00"
                    strokeWidth={3}
                    fill="url(#alvenaAreaFill)"
                    animationDuration={900}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full rounded-[18px] border border-dashed border-orange-200 bg-orange-50/30 flex flex-col items-center justify-center text-center p-6">
                <Wallet className="w-8 h-8 text-orange-300 mb-2" />
                <p className="text-sm font-semibold text-alvena-ink">No Assets Found</p>
                <p className="text-xs text-alvena-muted mt-1">
                  {wallet.address
                    ? 'No balance history recorded yet for this wallet.'
                    : 'Connect MetaMask to load your on-chain balance chart.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right Telemetry Stack: ETH Price + Gas Tracker */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {/* ETH Price */}
          <div className="glass-card-hover p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-[14px] bg-gradient-to-br from-[#FDB813]/20 to-[#FF6A00]/20 border border-orange-200 flex items-center justify-center">
                  <Zap className="w-5 h-5 text-[#FF6A00]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-alvena-muted">ETH Spot Price</p>
                  <p className="text-[11px] text-alvena-muted/80">
                    {ethMarket ? `Updated ${ethMarket.lastUpdated}` : isMarketLoading ? 'Loading feed...' : 'Feed unavailable'}
                  </p>
                </div>
              </div>
              {ethMarket && (
                <span
                  className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                    ethMarket.change24h >= 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {ethMarket.change24h >= 0 ? '+' : ''}
                  {ethMarket.change24h.toFixed(2)}%
                </span>
              )}
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-alvena-ink">
              {ethMarket ? formatCurrency(ethMarket.priceUsd) : '—'}
            </p>
            <div className="mt-3 pt-3 border-t border-orange-100 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-alvena-muted">Market Cap</p>
                <p className="font-semibold text-alvena-ink mt-0.5">
                  {ethMarket && ethMarket.marketCapBillions > 0
                    ? `$${ethMarket.marketCapBillions}B`
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-alvena-muted">24h Change</p>
                <p className="font-semibold text-alvena-ink mt-0.5">
                  {ethMarket ? `${ethMarket.change24h.toFixed(2)}%` : '—'}
                </p>
              </div>
            </div>
          </div>

          {/* Gas Tracker */}
          <div className="glass-card-hover p-6 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-[14px] bg-orange-50 border border-orange-200 flex items-center justify-center">
                  <Flame className="w-5 h-5 text-[#FF6A00]" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-alvena-muted">Sepolia Gas Tracker</p>
                  <p className="text-[11px] text-alvena-muted/80">
                    {gasTracker
                      ? `Updated ${gasTracker.lastUpdated}`
                      : isGasLoading
                      ? 'Querying Sepolia RPC...'
                      : 'RPC unavailable'}
                  </p>
                </div>
              </div>
              {gasTracker && (
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  {gasTracker.congestion}
                </span>
              )}
            </div>

            {gasTracker ? (
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {[
                  { label: 'Slow', gwei: gasTracker.slowGwei },
                  { label: 'Standard', gwei: gasTracker.standardGwei, active: true },
                  { label: 'Fast', gwei: gasTracker.fastGwei },
                ].map((tier) => (
                  <div
                    key={tier.label}
                    className={`rounded-[14px] p-3 text-center border ${
                      tier.active
                        ? 'bg-gradient-to-br from-[#FFF8EB] to-[#FFEDD4] border-orange-300/80'
                        : 'bg-white/80 border-orange-100'
                    }`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-alvena-muted">
                      {tier.label}
                    </p>
                    <p className="text-base font-extrabold text-alvena-ink mt-1">{tier.gwei}</p>
                    <p className="text-[10px] text-alvena-muted">Gwei</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-4 rounded-[14px] border border-dashed border-orange-200 bg-orange-50/30 py-6 text-center text-xs text-alvena-muted">
                {isGasLoading ? 'Loading live gas fees...' : 'Live gas telemetry unavailable.'}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Activity + Pending Multi-Sig */}
      <div className="grid xl:grid-cols-12 gap-6">
        {/* Recent Activity */}
        <div className="xl:col-span-7 glass-card p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-alvena-ink">Recent Activity</h3>
              <p className="text-xs text-alvena-muted mt-0.5">
                Latest Sepolia transfers & vault executions
              </p>
            </div>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6A00] hover:underline"
            >
              View all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {transactions.length > 0 ? (
            <div className="divide-y divide-orange-100/70">
              {transactions.slice(0, 5).map((tx) => {
                const incoming = tx.transactionType === 'Receive';
                return (
                  <div
                    key={tx.id}
                    className="py-3.5 flex items-center justify-between gap-3 hover:bg-orange-50/40 -mx-2 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0 border ${
                          incoming
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                            : 'bg-orange-50 border-orange-200 text-[#FF6A00]'
                        }`}
                      >
                        {incoming ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-alvena-ink truncate">
                          {tx.transactionType}
                        </p>
                        <p className="text-xs text-alvena-muted font-mono truncate">
                          {incoming
                            ? `From ${shortenAddress(tx.sender)}`
                            : `To ${shortenAddress(tx.receiver)}`}{' '}
                          · {formatRelativeTime(tx.timestamp)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right hidden sm:block">
                        <p
                          className={`text-sm font-bold ${
                            incoming ? 'text-emerald-600' : 'text-alvena-ink'
                          }`}
                        >
                          {incoming ? '+' : '-'}
                          {tx.amount} ETH
                        </p>
                        {ethPrice !== null && (
                          <p className="text-[11px] text-alvena-muted">
                            {formatCurrency(parseFloat(tx.amount) * ethPrice)}
                          </p>
                        )}
                      </div>
                      <StatusBadge status={tx.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="min-h-[160px] flex flex-col items-center justify-center text-center p-6 rounded-[16px] border border-dashed border-orange-200 bg-orange-50/30">
              <History className="w-8 h-8 text-orange-300 mb-2" />
              <p className="text-sm font-semibold text-alvena-ink">No activity yet.</p>
              <p className="text-xs text-alvena-muted mt-1">
                {wallet.address
                  ? 'Transactions for this wallet will appear here automatically.'
                  : 'Connect MetaMask to view on-chain activity.'}
              </p>
            </div>
          )}
        </div>

        {/* Pending Multi-Sig Queue Preview */}
        <div className="xl:col-span-5 glass-card p-6 flex flex-col">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-alvena-ink">Multi-Sig Approval Queue</h3>
              <p className="text-xs text-alvena-muted mt-0.5">
                {activePending.length} transaction{activePending.length === 1 ? '' : 's'} awaiting quorum
              </p>
            </div>
            <Link
              to="/multisig"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6A00] hover:underline"
            >
              Manage <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3 flex-1">
            {activePending.slice(0, 3).map((item) => {
              const confirmations = item.numConfirmations ?? item.approvals.length;
              const pct =
                item.threshold > 0
                  ? Math.min(100, Math.round((confirmations / item.threshold) * 100))
                  : 0;
              return (
                <Link
                  key={item.id}
                  to="/multisig"
                  className="block rounded-[16px] border border-orange-100 bg-gradient-to-br from-white to-[#FFF9F0] p-4 hover:border-orange-300/80 transition-all shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-alvena-ink truncate">
                        #{item.nonce} · {item.description}
                      </p>
                      <p className="text-xs text-alvena-muted mt-0.5">
                        {item.amount} ETH → {shortenAddress(item.receiver)}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] font-semibold mb-1.5">
                      <span className="text-alvena-muted">Confirmations</span>
                      <span className="text-alvena-ink">
                        {confirmations} / {item.threshold}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-orange-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#FDB813] via-[#FF9800] to-[#FF6A00] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
            {activePending.length === 0 && (
              <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center p-6 rounded-[16px] border border-dashed border-orange-200 bg-orange-50/40">
                <ShieldCheck className="w-8 h-8 text-[#FF9800] mb-2" />
                <p className="text-sm font-semibold text-alvena-ink">No pending approvals.</p>
                <p className="text-xs text-alvena-muted mt-1">
                  Queued smart contract proposals will appear here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
};
