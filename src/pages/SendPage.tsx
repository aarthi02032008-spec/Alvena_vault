import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  Flame,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useWallet } from '../contexts/WalletContext';
import { useToast } from '../contexts/ToastContext';
import { estimateEthTransferGas, isValidEthereumAddress } from '../lib/web3';
import { fetchEthMarketData } from '../services/market';
import { PageTransition } from '../components/ui/PageTransition';
import { NetworkBadge } from '../components/ui/Badges';
import { formatCurrency, getEtherscanTxUrl, shortenAddress } from '../lib/utils';
import type { WalletTransaction } from '../types/wallet';

const sendSchema = z.object({
  receiver: z
    .string()
    .trim()
    .min(1, 'Receiver address is required')
    .refine((val) => isValidEthereumAddress(val), 'Enter a valid Ethereum (0x...) address'),
  amount: z
    .string()
    .trim()
    .min(1, 'Amount is required')
    .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Amount must be greater than 0'),
  note: z.string().max(120, 'Note must be 120 characters or fewer').optional(),
  mode: z.enum(['direct', 'multisig']),
});

type SendFormValues = z.infer<typeof sendSchema>;

export const SendPage: React.FC = () => {
  const {
    wallet,
    isMetaMaskConnected,
    isMultiSigDeployed,
    connectWallet,
    sendTransaction,
    queueMultiSigTx,
  } = useWallet();
  const { showToast } = useToast();
  const [step, setStep] = useState<'form' | 'review' | 'success'>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedTx, setCompletedTx] = useState<WalletTransaction | null>(null);
  const [gasEstimate, setGasEstimate] = useState<{
    gasLimit: string;
    gasPriceGwei: number;
    estimatedFeeEth: string;
  } | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);

  const { data: ethMarket } = useQuery({
    queryKey: ['eth-market'],
    queryFn: fetchEthMarketData,
    staleTime: 30000,
  });
  const ethPrice = ethMarket?.priceUsd ?? null;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<SendFormValues>({
    resolver: zodResolver(sendSchema),
    defaultValues: {
      receiver: '',
      amount: '',
      note: '',
      mode: 'direct',
    },
  });

  const watchedReceiver = watch('receiver');
  const watchedAmount = watch('amount');
  const watchedNote = watch('note');
  const watchedMode = watch('mode');

  useEffect(() => {
    const timer = setTimeout(async () => {
      if (wallet.address && isValidEthereumAddress(watchedReceiver) && Number(watchedAmount) > 0) {
        setIsEstimating(true);
        const est = await estimateEthTransferGas(wallet.address, watchedReceiver, watchedAmount);
        setGasEstimate(est);
        setIsEstimating(false);
      } else {
        setGasEstimate(null);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [watchedReceiver, watchedAmount, wallet.address]);

  const numericAmount = Number(watchedAmount) || 0;
  const availableBalance = wallet.balanceEth ?? 0;
  const totalEth = gasEstimate ? numericAmount + Number(gasEstimate.estimatedFeeEth) : numericAmount;

  const onReview = () => {
    setErrorMsg(null);
    if (!wallet.address || !isMetaMaskConnected) {
      setErrorMsg('Wallet not connected. Please connect MetaMask first.');
      return;
    }
    if (watchedMode === 'multisig' && !isMultiSigDeployed) {
      setErrorMsg('No multi-sig smart contract address is configured (VITE_ALVENA_MULTISIG_ADDRESS).');
      return;
    }
    if (watchedMode === 'direct' && wallet.balanceEth !== null && numericAmount > wallet.balanceEth) {
      setErrorMsg(`Insufficient balance. Available: ${wallet.balanceEth.toFixed(4)} ETH`);
      return;
    }
    setStep('review');
  };

  const onConfirmSend = async () => {
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      if (watchedMode === 'multisig') {
        const queued = await queueMultiSigTx({
          receiver: watchedReceiver.trim(),
          amount: watchedAmount.trim(),
          description: watchedNote?.trim() || 'Multi-Sig Transfer',
          estimatedGasEth: gasEstimate?.estimatedFeeEth ?? null,
        });
        setCompletedTx({
          id: queued.id,
          walletAddress: wallet.address,
          transactionHash: '',
          amount: numericAmount.toFixed(4),
          gasFee: gasEstimate?.estimatedFeeEth ?? '0',
          timestamp: new Date().toISOString(),
          status: 'Pending',
          network: 'Sepolia Testnet',
          sender: wallet.address,
          receiver: watchedReceiver.trim(),
          transactionType: 'Multi-Sig Queue',
        });
        setStep('success');
      } else {
        const tx = await sendTransaction({
          receiver: watchedReceiver.trim(),
          amount: watchedAmount.trim(),
          gasFeeEth: gasEstimate?.estimatedFeeEth ?? '0',
          note: watchedNote?.trim(),
          ethPriceUsd: ethPrice,
        });
        setCompletedTx(tx);
        setStep('success');
        showToast('Transaction confirmed!', `Sent ${tx.amount} ETH on Sepolia.`, 'success');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to send transaction.';
      setErrorMsg(msg);
      showToast('Transaction failed', msg, 'error');
      setStep('form');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    reset();
    setGasEstimate(null);
    setCompletedTx(null);
    setErrorMsg(null);
    setStep('form');
  };

  return (
    <PageTransition className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-alvena-ink">
            Send ETH
          </h1>
          <p className="text-sm text-alvena-muted mt-0.5">
            {wallet.owners.length > 0
              ? `Instant transfer or queue through your ${wallet.threshold}/${wallet.owners.length} multi-sig policy`
              : 'Sign and broadcast Sepolia ETH transfers with MetaMask'}
          </p>
        </div>
        <NetworkBadge label="Sepolia Testnet" />
      </div>

      <div className="glass-card p-6 sm:p-8 bg-white/85 relative overflow-hidden">
        {!wallet.address ? (
          <div className="py-12 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center">
              <Wallet className="w-7 h-7 text-[#FF6A00]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-alvena-ink">Wallet not connected.</h2>
              <p className="text-sm text-alvena-muted mt-1">
                Connect MetaMask to send ETH or queue smart contract transactions.
              </p>
            </div>
            <button
              onClick={() =>
                connectWallet().catch((err) =>
                  showToast('Connection failed', err.message, 'error')
                )
              }
              className="alvena-btn-primary px-6 py-3 text-sm"
            >
              <Wallet className="w-4 h-4" />
              Connect Wallet (MetaMask)
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {step === 'form' && (
              <motion.form
                key="send-form"
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 12 }}
                onSubmit={handleSubmit(onReview)}
                className="space-y-6"
              >
                {/* Execution Mode Toggle */}
                <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-[18px] bg-orange-50/80 border border-orange-100">
                  <button
                    type="button"
                    onClick={() => setValue('mode', 'direct')}
                    className={`py-2.5 px-4 rounded-[13px] text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      watchedMode === 'direct'
                        ? 'bg-white text-alvena-ink shadow-soft border border-orange-200/70'
                        : 'text-alvena-muted hover:text-alvena-ink'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4 text-[#FF6A00]" />
                    Direct Transfer
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue('mode', 'multisig')}
                    className={`py-2.5 px-4 rounded-[13px] text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                      watchedMode === 'multisig'
                        ? 'bg-white text-alvena-ink shadow-soft border border-orange-200/70'
                        : 'text-alvena-muted hover:text-alvena-ink'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4 text-[#FF6A00]" />
                    Queue Multi-Sig
                  </button>
                </div>

                {/* Receiver */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-alvena-muted mb-2">
                    Receiver Address
                  </label>
                  <input
                    {...register('receiver')}
                    placeholder="Enter Ethereum address (0x...)"
                    className="alvena-input font-mono text-sm"
                  />
                  {errors.receiver && (
                    <p className="mt-1.5 text-xs font-medium text-rose-600 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {errors.receiver.message}
                    </p>
                  )}
                </div>

                {/* Amount */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-alvena-muted">
                      Amount (ETH)
                    </label>
                    <button
                      type="button"
                      disabled={wallet.balanceEth === null}
                      onClick={() => {
                        const fee = gasEstimate ? Number(gasEstimate.estimatedFeeEth) : 0;
                        setValue(
                          'amount',
                          Math.max(0, availableBalance - fee).toFixed(4),
                          { shouldValidate: true }
                        );
                      }}
                      className="text-xs font-semibold text-[#FF6A00] hover:underline disabled:opacity-50"
                    >
                      Available: {wallet.balanceEth !== null ? `${wallet.balanceEth.toFixed(4)} ETH` : '—'} (Max)
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      {...register('amount')}
                      type="number"
                      step="0.0001"
                      min="0"
                      placeholder="0.0000"
                      className="alvena-input pr-24 text-lg font-bold"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-bold text-[#C95A00]">
                      ETH
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-xs">
                    {errors.amount ? (
                      <span className="font-medium text-rose-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        {errors.amount.message}
                      </span>
                    ) : (
                      <span className="text-alvena-muted">
                        {ethPrice !== null
                          ? `≈ ${formatCurrency(numericAmount * ethPrice)} USD`
                          : 'USD rate unavailable'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Optional Note */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-alvena-muted mb-2">
                    Memo / Description (Optional)
                  </label>
                  <input
                    {...register('note')}
                    placeholder="Add a note for Firestore records..."
                    className="alvena-input"
                  />
                </div>

                {/* Gas Estimation Card */}
                <div className="rounded-[18px] bg-gradient-to-br from-[#FFFBF4] to-[#FFF2E2]/80 border border-orange-100 p-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-alvena-muted font-medium">
                      <Flame className="w-4 h-4 text-[#FF6A00]" />
                      Estimated Gas Fee
                    </span>
                    <span className="font-mono font-bold text-alvena-ink">
                      {isEstimating
                        ? 'Estimating...'
                        : gasEstimate
                        ? `${gasEstimate.estimatedFeeEth} ETH`
                        : 'Enter address & amount'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-alvena-muted">
                    <span>Gas Price / Limit</span>
                    <span className="font-mono">
                      {gasEstimate
                        ? `${gasEstimate.gasPriceGwei} Gwei · ${gasEstimate.gasLimit} units`
                        : '—'}
                    </span>
                  </div>
                  <div className="pt-2.5 border-t border-orange-200/60 flex items-center justify-between">
                    <span className="font-semibold text-alvena-ink">Total Estimated Cost</span>
                    <span className="font-extrabold text-alvena-ink">
                      {totalEth.toFixed(6)} ETH
                      {ethPrice !== null ? ` (${formatCurrency(totalEth * ethPrice)})` : ''}
                    </span>
                  </div>
                </div>

                {errorMsg && (
                  <div className="rounded-[14px] bg-rose-50 border border-rose-200 p-3.5 text-xs font-medium text-rose-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {errorMsg}
                  </div>
                )}

                <button type="submit" className="alvena-btn-primary w-full py-3.5 text-[15px]">
                  Review Transaction
                  <ArrowRight className="w-4 h-4" />
                </button>
              </motion.form>
            )}

            {step === 'review' && (
              <motion.div
                key="send-review"
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -16 }}
                className="space-y-6"
              >
                <div className="text-center pb-4 border-b border-orange-100">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-bold text-[#C95A00]">
                    <Sparkles className="w-3.5 h-3.5" />
                    {watchedMode === 'multisig' ? 'Multi-Sig Proposal Review' : 'Confirm Transfer'}
                  </span>
                  <p className="mt-4 text-4xl font-extrabold text-alvena-ink">
                    {numericAmount.toFixed(4)} ETH
                  </p>
                  {ethPrice !== null && (
                    <p className="text-sm font-semibold text-alvena-gradient mt-1">
                      ≈ {formatCurrency(numericAmount * ethPrice)} USD
                    </p>
                  )}
                </div>

                <div className="space-y-3 text-sm">
                  {[
                    { label: 'From Wallet', value: shortenAddress(wallet.address, 10, 8), mono: true },
                    { label: 'To Recipient', value: shortenAddress(watchedReceiver, 10, 8), mono: true },
                    { label: 'Network', value: 'Ethereum Sepolia Testnet' },
                    {
                      label: 'Execution Mode',
                      value:
                        watchedMode === 'multisig'
                          ? `Multi-Sig (${wallet.threshold}/${wallet.owners.length} Required)`
                          : 'Direct Transfer',
                    },
                    {
                      label: 'Estimated Gas Fee',
                      value: gasEstimate ? `${gasEstimate.estimatedFeeEth} ETH` : 'Calculated by wallet',
                      mono: Boolean(gasEstimate),
                    },
                    { label: 'Total Debit', value: `${totalEth.toFixed(6)} ETH`, bold: true },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between py-2.5 border-b border-orange-100/70 last:border-0"
                    >
                      <span className="text-alvena-muted">{row.label}</span>
                      <span
                        className={`${row.mono ? 'font-mono text-xs sm:text-sm' : ''} ${
                          row.bold ? 'font-extrabold text-alvena-ink' : 'font-semibold text-alvena-ink'
                        }`}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep('form')}
                    disabled={isSubmitting}
                    className="alvena-btn-secondary py-3.5 text-sm"
                  >
                    Back to Edit
                  </button>
                  <button
                    type="button"
                    onClick={onConfirmSend}
                    disabled={isSubmitting}
                    className="alvena-btn-primary py-3.5 text-sm"
                  >
                    {isSubmitting
                      ? 'Confirm in MetaMask...'
                      : watchedMode === 'multisig'
                      ? 'Queue Proposal'
                      : 'Send Now'}
                  </button>
                </div>
              </motion.div>
            )}

            {step === 'success' && completedTx && (
              <motion.div
                key="send-success"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="py-6 text-center space-y-5"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1, type: 'spring', stiffness: 300, damping: 18 }}
                  className="mx-auto w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-white shadow-lg shadow-emerald-200"
                >
                  <CheckCircle2 className="w-10 h-10" />
                </motion.div>

                <div>
                  <h2 className="text-2xl font-extrabold text-alvena-ink">
                    {watchedMode === 'multisig'
                      ? 'Proposal Submitted On-Chain!'
                      : 'Transaction Confirmed!'}
                  </h2>
                  <p className="text-sm text-alvena-muted mt-1.5 max-w-md mx-auto">
                    {watchedMode === 'multisig'
                      ? `${completedTx.amount} ETH has been submitted to the multi-signature contract.`
                      : `${completedTx.amount} ETH confirmed on Sepolia Testnet.`}
                  </p>
                </div>

                {completedTx.transactionHash && (
                  <a
                    href={getEtherscanTxUrl(completedTx.transactionHash)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-orange-50 border border-orange-200 px-4 py-2 text-xs font-mono font-semibold text-[#C95A00] hover:bg-orange-100 transition-colors"
                  >
                    {shortenAddress(completedTx.transactionHash, 12, 8)}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button onClick={handleReset} className="alvena-btn-primary px-6 py-3 text-sm">
                    Send Another
                  </button>
                  <Link
                    to={watchedMode === 'multisig' ? '/multisig' : '/transactions'}
                    className="alvena-btn-secondary px-6 py-3 text-sm"
                  >
                    {watchedMode === 'multisig' ? 'View Approval Queue' : 'View History'}
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </PageTransition>
  );
};
