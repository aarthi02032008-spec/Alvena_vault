import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ExternalLink,
  Plus,
  ShieldCheck,
  Users,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { useWallet } from '../contexts/WalletContext';
import { useToast } from '../contexts/ToastContext';
import { isValidEthereumAddress } from '../lib/web3';
import { fetchEthMarketData } from '../services/market';
import { PageTransition } from '../components/ui/PageTransition';
import { StatusBadge } from '../components/ui/Badges';
import { formatRelativeTime, getEtherscanAddressUrl, getEtherscanTxUrl, shortenAddress } from '../lib/utils';

export const MultiSigPage: React.FC = () => {
  const {
    wallet,
    pendingTxs,
    isMultiSigDeployed,
    isMetaMaskConnected,
    queueMultiSigTx,
    approveMultiSigTx,
    rejectMultiSigTx,
    executeMultiSigTx,
  } = useWallet();
  const { showToast } = useToast();

  const { data: ethMarket } = useQuery({
    queryKey: ['eth-market'],
    queryFn: fetchEthMarketData,
    staleTime: 30000,
  });
  const ethPrice = ethMarket?.priceUsd ?? null;

  const [activeTab, setActiveTab] = useState<'queue' | 'executed' | 'owners'>('queue');
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Queue form
  const [qReceiver, setQReceiver] = useState('');
  const [qAmount, setQAmount] = useState('');
  const [qDesc, setQDesc] = useState('');
  const [qData, setQData] = useState('0x');

  const queuedItems = pendingTxs.filter(
    (p) => p.status === 'Queued' || p.status === 'Pending Approval' || p.status === 'Ready to Execute'
  );
  const executedItems = pendingTxs.filter(
    (p) => p.status === 'Executed' || p.status === 'Rejected'
  );

  const handleQueueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEthereumAddress(qReceiver)) {
      showToast('Invalid address', 'Enter a valid Sepolia Ethereum address.', 'error');
      return;
    }
    if (!qAmount || Number(qAmount) <= 0) {
      showToast('Invalid amount', 'Enter a positive ETH amount.', 'error');
      return;
    }
    try {
      setBusyId('queue');
      await queueMultiSigTx({
        receiver: qReceiver.trim(),
        amount: qAmount.trim(),
        description: qDesc.trim() || 'Smart Contract Transaction',
        data: qData.trim() || '0x',
        estimatedGasEth: null,
      });
      setQReceiver('');
      setQAmount('');
      setQDesc('');
      setQData('0x');
      setShowQueueModal(false);
      setActiveTab('queue');
    } catch (err: unknown) {
      showToast('Submit failed', err instanceof Error ? err.message : 'Transaction rejected.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleApprove = async (txId: string) => {
    try {
      setBusyId(txId);
      await approveMultiSigTx(txId);
    } catch (err: unknown) {
      showToast('Approval failed', err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (txId: string) => {
    try {
      setBusyId(txId);
      await rejectMultiSigTx(txId);
    } catch (err: unknown) {
      showToast('Revoke failed', err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleExecute = async (txId: string) => {
    try {
      setBusyId(txId);
      await executeMultiSigTx(txId, ethPrice);
    } catch (err: unknown) {
      showToast('Execution failed', err instanceof Error ? err.message : 'Error', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-alvena-ink">
            Multi-Signature Vault
          </h1>
          <p className="text-sm text-alvena-muted mt-0.5">
            {isMultiSigDeployed
              ? `Connected contract: ${shortenAddress(wallet.contractAddress, 8, 6)}`
              : 'Configure VITE_ALVENA_MULTISIG_ADDRESS in .env to connect your deployed contract'}
          </p>
        </div>
        <button
          onClick={() => setShowQueueModal(true)}
          disabled={!isMultiSigDeployed || !isMetaMaskConnected}
          className="alvena-btn-primary px-5 py-2.5 text-sm"
        >
          <Plus className="w-4 h-4" />
          Queue Transaction
        </button>
      </div>

      {/* Policy Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: 'Confirmation Threshold',
            value:
              wallet.owners.length > 0
                ? `${wallet.threshold} of ${wallet.owners.length} Owners`
                : 'Not configured',
            icon: ShieldCheck,
            sub: 'On-chain quorum requirement',
          },
          {
            label: 'Pending Approval',
            value: `${queuedItems.length} Active`,
            icon: Zap,
            sub: `${pendingTxs.filter((p) => p.status === 'Ready to Execute').length} ready to execute`,
          },
          {
            label: 'Authorized Signers',
            value: `${wallet.owners.length} Addresses`,
            icon: Users,
            sub: isMultiSigDeployed ? 'Loaded from Sepolia contract' : 'No contract connected',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="glass-card-hover p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-[16px] bg-gradient-to-br from-[#FDB813]/20 via-[#FF9800]/15 to-[#FF6A00]/20 border border-orange-200/80 flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 text-[#FF6A00]" />
              </div>
              <div>
                <p className="text-xs font-semibold text-alvena-muted">{card.label}</p>
                <p className="text-lg font-extrabold text-alvena-ink mt-0.5">{card.value}</p>
                <p className="text-[11px] text-alvena-muted">{card.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-[18px] bg-white/80 border border-orange-100 shadow-sm">
        {[
          { id: 'queue', label: `Pending Approval (${queuedItems.length})` },
          { id: 'executed', label: `Executed & History (${executedItems.length})` },
          { id: 'owners', label: `Owners & Threshold (${wallet.owners.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as 'queue' | 'executed' | 'owners')}
            className={`px-4 py-2 rounded-[13px] text-xs sm:text-sm font-semibold transition-all ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-[#FDB813] via-[#FF9800] to-[#FF6A00] text-white shadow-glow'
                : 'text-alvena-muted hover:text-alvena-ink hover:bg-orange-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          {queuedItems.map((tx) => {
            const confirmations = tx.numConfirmations ?? tx.approvals.length;
            const canExecute = tx.threshold > 0 && confirmations >= tx.threshold;
            const alreadyApproved =
              tx.confirmedByCurrent ||
              tx.approvals.some((a) => a.toLowerCase() === wallet.address.toLowerCase());
            const pct =
              tx.threshold > 0
                ? Math.min(100, Math.round((confirmations / tx.threshold) * 100))
                : 0;

            return (
              <motion.div key={tx.id} layout className="glass-card p-6 bg-white/90 space-y-5">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="rounded-lg bg-orange-100/80 px-2.5 py-0.5 font-mono text-xs font-bold text-[#C95A00]">
                        Tx #{tx.nonce}
                      </span>
                      <StatusBadge status={tx.status} />
                      {tx.createdAt && (
                        <span className="text-xs text-alvena-muted">
                          {formatRelativeTime(tx.createdAt)}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-alvena-ink">{tx.description}</h3>
                    <p className="text-xs font-mono text-alvena-muted">
                      To: <span className="text-alvena-ink font-semibold">{tx.receiver}</span>
                    </p>
                  </div>

                  <div className="md:text-right shrink-0">
                    <p className="text-2xl font-extrabold text-alvena-ink">{tx.amount} ETH</p>
                    {tx.estimatedGasEth && (
                      <p className="text-xs text-alvena-muted">Est. gas: {tx.estimatedGasEth} ETH</p>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold mb-2">
                    <span className="text-alvena-muted">Owner Confirmations</span>
                    <span className="text-alvena-ink">
                      {confirmations} / {tx.threshold} required
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-orange-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FDB813] via-[#FF9800] to-[#FF6A00] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {tx.approvals.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {tx.approvals.map((addr) => (
                        <span
                          key={addr}
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-700"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {shortenAddress(addr)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-orange-100">
                  <button
                    onClick={() => handleApprove(tx.id)}
                    disabled={alreadyApproved || busyId === tx.id}
                    className="alvena-btn-secondary px-4 py-2.5 text-sm border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {alreadyApproved ? 'Approved' : 'Approve Transaction'}
                  </button>
                  <button
                    onClick={() => handleReject(tx.id)}
                    disabled={!alreadyApproved || busyId === tx.id}
                    className="alvena-btn-secondary px-4 py-2.5 text-sm border-rose-200 text-rose-600 hover:bg-rose-50"
                  >
                    <XCircle className="w-4 h-4" />
                    Revoke Approval
                  </button>
                  <button
                    onClick={() => handleExecute(tx.id)}
                    disabled={!canExecute || busyId === tx.id}
                    className="alvena-btn-primary px-5 py-2.5 text-sm ml-auto"
                  >
                    <Zap className="w-4 h-4" />
                    Execute Transaction
                  </button>
                </div>
              </motion.div>
            );
          })}
          {queuedItems.length === 0 && (
            <div className="glass-card p-12 text-center">
              <ShieldCheck className="w-10 h-10 text-[#FF9800] mx-auto mb-3" />
              <p className="text-base font-bold text-alvena-ink">No pending approvals.</p>
              <p className="text-sm text-alvena-muted mt-1">
                {isMultiSigDeployed
                  ? 'There are currently no unexecuted proposals on the deployed multi-sig contract.'
                  : 'Deploy contracts/AlvenaMultiSigWallet.sol and set VITE_ALVENA_MULTISIG_ADDRESS in .env.'}
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'executed' && (
        <div className="space-y-3">
          {executedItems.map((tx) => (
            <div
              key={tx.id}
              className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono text-xs font-bold text-alvena-muted">#{tx.nonce}</span>
                  <StatusBadge status={tx.status} />
                </div>
                <p className="text-sm font-bold text-alvena-ink mt-1.5">{tx.description}</p>
                <p className="text-xs font-mono text-alvena-muted mt-0.5">
                  {tx.amount} ETH → {shortenAddress(tx.receiver)}
                </p>
              </div>
              {tx.executedTxHash && (
                <a
                  href={getEtherscanTxUrl(tx.executedTxHash)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3.5 py-2 font-mono text-xs font-semibold text-[#C95A00] hover:bg-orange-100 shrink-0"
                >
                  {shortenAddress(tx.executedTxHash, 8, 6)}
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          ))}
          {executedItems.length === 0 && (
            <div className="glass-card p-12 text-center text-sm text-alvena-muted">
              No executed multi-signature transactions found.
            </div>
          )}
        </div>
      )}

      {activeTab === 'owners' && (
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-alvena-ink">On-Chain Contract Owners</h3>
            {wallet.contractAddress && (
              <a
                href={getEtherscanAddressUrl(wallet.contractAddress)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#C95A00] hover:underline"
              >
                View Contract <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {wallet.owners.length > 0 ? (
            <div className="space-y-3">
              {wallet.owners.map((owner) => (
                <div
                  key={owner.address}
                  className="flex items-center justify-between gap-3 rounded-[16px] border border-orange-100 bg-orange-50/40 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-alvena-ink truncate">{owner.name}</p>
                      <span className="rounded-full bg-white border border-orange-200 px-2 py-0.5 text-[10px] font-semibold text-[#C95A00]">
                        {owner.role}
                      </span>
                    </div>
                    <p className="font-mono text-xs text-alvena-muted mt-1 truncate">
                      {owner.address}
                    </p>
                  </div>
                  <a
                    href={getEtherscanAddressUrl(owner.address)}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl text-alvena-muted hover:text-[#FF6A00] hover:bg-orange-50 transition-colors shrink-0"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center rounded-[16px] border border-dashed border-orange-200 bg-orange-50/30">
              <Users className="w-8 h-8 text-orange-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-alvena-ink">No owners loaded.</p>
              <p className="text-xs text-alvena-muted mt-1">
                Connect a deployed AlvenaMultiSigWallet contract to view authorized owners and threshold.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Queue Transaction Modal */}
      <AnimatePresence>
        {showQueueModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowQueueModal(false)}
              className="absolute inset-0 bg-alvena-ink/30 backdrop-blur-sm"
            />
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onSubmit={handleQueueSubmit}
              className="relative z-10 w-full max-w-lg rounded-[24px] bg-white border border-orange-100 shadow-2xl p-6 sm:p-7 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-orange-100">
                <h3 className="text-lg font-extrabold text-alvena-ink">Queue Multi-Sig Proposal</h3>
                <button
                  type="button"
                  onClick={() => setShowQueueModal(false)}
                  className="p-1.5 rounded-xl text-alvena-muted hover:bg-orange-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-alvena-muted mb-1.5 block">
                  Description
                </label>
                <input
                  value={qDesc}
                  onChange={(e) => setQDesc(e.target.value)}
                  placeholder="Describe this proposal"
                  className="alvena-input"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-alvena-muted mb-1.5 block">
                  Receiver Address
                </label>
                <input
                  value={qReceiver}
                  onChange={(e) => setQReceiver(e.target.value)}
                  placeholder="0x..."
                  className="alvena-input font-mono text-xs"
                  required
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-alvena-muted mb-1.5 block">
                    Amount (ETH)
                  </label>
                  <input
                    value={qAmount}
                    onChange={(e) => setQAmount(e.target.value)}
                    type="number"
                    step="0.0001"
                    min="0"
                    placeholder="0.0000"
                    className="alvena-input"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-alvena-muted mb-1.5 block">
                    Calldata (Hex)
                  </label>
                  <input
                    value={qData}
                    onChange={(e) => setQData(e.target.value)}
                    placeholder="0x"
                    className="alvena-input font-mono text-xs"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowQueueModal(false)}
                  className="alvena-btn-secondary px-5 py-2.5 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === 'queue'}
                  className="alvena-btn-primary px-5 py-2.5 text-sm"
                >
                  {busyId === 'queue' ? 'Submitting...' : 'Submit Proposal'}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </PageTransition>
  );
};
