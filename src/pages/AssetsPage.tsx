import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { ArrowDownLeft, ArrowUpRight, Coins, TrendingUp, Wallet } from 'lucide-react';
import { useWallet } from '../contexts/WalletContext';
import { fetchEthMarketData } from '../services/market';
import { PageTransition } from '../components/ui/PageTransition';
import { AnimatedCounter } from '../components/ui/AnimatedCounter';
import { formatCurrency } from '../lib/utils';
import type { AssetItem } from '../types/wallet';

export const AssetsPage: React.FC = () => {
  const { wallet } = useWallet();
  const { data: ethMarket } = useQuery({
    queryKey: ['eth-market'],
    queryFn: fetchEthMarketData,
    staleTime: 30000,
  });

  const ethPrice = ethMarket?.priceUsd ?? null;

  // Strictly display actual on-chain assets (ETH from connected Sepolia wallet)
  const assets: AssetItem[] =
    wallet.address && wallet.balanceEth !== null && wallet.balanceEth > 0
      ? [
          {
            symbol: 'ETH',
            name: 'Sepolia Ether',
            balance: wallet.balanceEth,
            priceUsd: ethPrice,
            change24h: ethMarket?.change24h ?? null,
            allocation: 100,
            accent: '#FF9800',
          },
        ]
      : [];

  const totalUsd =
    ethPrice !== null
      ? assets.reduce((sum, a) => sum + (a.priceUsd !== null ? a.balance * a.priceUsd : 0), 0)
      : null;

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-alvena-ink">
            Vault Assets
          </h1>
          <p className="text-sm text-alvena-muted mt-0.5">
            Portfolio allocation and token balances held on Sepolia Testnet
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/receive" className="alvena-btn-secondary px-4 py-2.5 text-sm">
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
            Receive
          </Link>
          <Link to="/send" className="alvena-btn-primary px-4 py-2.5 text-sm">
            <ArrowUpRight className="w-4 h-4" />
            Send Asset
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Portfolio Allocation Donut */}
        <div className="lg:col-span-5 glass-card p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-alvena-muted">
              Total Portfolio Valuation
            </p>
            <h2 className="text-3xl font-extrabold text-alvena-ink mt-2">
              {assets.length > 0 && totalUsd !== null ? (
                <AnimatedCounter value={totalUsd} prefix="$" decimals={2} />
              ) : (
                '—'
              )}
            </h2>
            {assets.length > 0 && ethMarket && (
              <p className="text-xs text-emerald-600 font-semibold mt-1 inline-flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                {ethMarket.change24h >= 0 ? '+' : ''}
                {ethMarket.change24h.toFixed(2)}% (ETH 24h)
              </p>
            )}
          </div>

          <div className="h-[220px] my-4 flex items-center justify-center">
            {assets.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={assets}
                    dataKey="allocation"
                    nameKey="symbol"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={4}
                    strokeWidth={0}
                  >
                    {assets.map((entry) => (
                      <Cell key={entry.symbol} fill={entry.accent} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number) => [`${v}%`, 'Allocation']}
                    contentStyle={{
                      borderRadius: '14px',
                      border: '1px solid #FFE4C2',
                      background: 'rgba(255,255,255,0.96)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full rounded-[18px] border border-dashed border-orange-200 bg-orange-50/30 flex flex-col items-center justify-center text-center p-6">
                <Wallet className="w-8 h-8 text-orange-300 mb-2" />
                <p className="text-sm font-semibold text-alvena-ink">No Assets Found</p>
                <p className="text-xs text-alvena-muted mt-1">
                  {wallet.address
                    ? 'Your connected wallet currently holds no assets on Sepolia.'
                    : 'Wallet not connected.'}
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {assets.map((a) => (
              <div
                key={a.symbol}
                className="flex items-center justify-between rounded-xl bg-orange-50/60 border border-orange-100 px-3 py-2 text-xs"
              >
                <span className="inline-flex items-center gap-2 font-semibold text-alvena-ink">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: a.accent }}
                  />
                  {a.symbol}
                </span>
                <span className="font-bold text-alvena-muted">{a.allocation}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Holdings Table */}
        <div className="lg:col-span-7 glass-card p-6 overflow-hidden">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center">
              <Coins className="w-4 h-4 text-[#FF6A00]" />
            </div>
            <h3 className="text-base font-bold text-alvena-ink">Token Holdings</h3>
          </div>

          {assets.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-orange-100 text-[11px] font-semibold uppercase tracking-wider text-alvena-muted">
                    <th className="pb-3 pr-4">Asset</th>
                    <th className="pb-3 px-4 text-right">Balance</th>
                    <th className="pb-3 px-4 text-right">Price</th>
                    <th className="pb-3 px-4 text-right">24h</th>
                    <th className="pb-3 pl-4 text-right">Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-orange-100/70">
                  {assets.map((asset) => {
                    const valueUsd =
                      asset.priceUsd !== null ? asset.balance * asset.priceUsd : null;
                    return (
                      <tr key={asset.symbol} className="hover:bg-orange-50/40 transition-colors">
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 rounded-[14px] flex items-center justify-center text-white font-extrabold text-xs shadow-sm"
                              style={{ backgroundColor: asset.accent }}
                            >
                              {asset.symbol.slice(0, 3)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-alvena-ink">{asset.symbol}</p>
                              <p className="text-xs text-alvena-muted">{asset.name}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right font-mono text-sm font-semibold text-alvena-ink">
                          {asset.balance.toLocaleString('en-US', { maximumFractionDigits: 6 })}
                        </td>
                        <td className="py-4 px-4 text-right text-sm text-alvena-muted">
                          {asset.priceUsd !== null ? formatCurrency(asset.priceUsd) : '—'}
                        </td>
                        <td className="py-4 px-4 text-right">
                          {asset.change24h !== null ? (
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                                asset.change24h >= 0
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {asset.change24h >= 0 ? '+' : ''}
                              {asset.change24h.toFixed(2)}%
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-4 pl-4 text-right text-sm font-bold text-alvena-ink">
                          {valueUsd !== null ? formatCurrency(valueUsd) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="min-h-[240px] flex flex-col items-center justify-center text-center p-8 rounded-[18px] border border-dashed border-orange-200 bg-orange-50/30">
              <Coins className="w-8 h-8 text-orange-300 mb-2" />
              <p className="text-sm font-semibold text-alvena-ink">No assets available.</p>
              <p className="text-xs text-alvena-muted mt-1">
                {wallet.address
                  ? 'Deposit Sepolia ETH to this address to view live holdings.'
                  : 'Connect MetaMask to fetch your real wallet assets.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
};
