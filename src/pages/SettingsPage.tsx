import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Globe,
  LogOut,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useWallet } from '../contexts/WalletContext';
import { useToast } from '../contexts/ToastContext';
import { PageTransition } from '../components/ui/PageTransition';
import { NetworkBadge } from '../components/ui/Badges';
import { copyToClipboard, formatDateTime, shortenAddress } from '../lib/utils';

export const SettingsPage: React.FC = () => {
  const { user, wallet, settings, loginHistory, isFirebaseLive, chainId, updateSettings, logout } =
    useWallet();
  const { showToast } = useToast();
  const [walletName, setWalletName] = useState(settings.walletName);
  const [gasPreset, setGasPreset] = useState(settings.gasPreset);
  const [emailNotifications, setEmailNotifications] = useState(settings.emailNotifications);
  const [approvalAlerts, setApprovalAlerts] = useState(settings.approvalAlerts);
  const [autoLockMinutes, setAutoLockMinutes] = useState(settings.autoLockMinutes);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setWalletName(settings.walletName);
    setGasPreset(settings.gasPreset);
    setEmailNotifications(settings.emailNotifications);
    setApprovalAlerts(settings.approvalAlerts);
    setAutoLockMinutes(settings.autoLockMinutes);
  }, [settings]);

  const handleCopy = async () => {
    if (!wallet.address) return;
    const ok = await copyToClipboard(wallet.address);
    if (ok) {
      setCopied(true);
      showToast('Address copied', shortenAddress(wallet.address, 8, 6), 'success');
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateSettings({
        walletName: walletName.trim() || 'ALVENA Smart Contract Wallet',
        gasPreset,
        emailNotifications,
        approvalAlerts,
        autoLockMinutes,
      });
    } catch (err: unknown) {
      showToast('Unable to save', err instanceof Error ? err.message : 'Error', 'error');
    }
  };

  return (
    <PageTransition className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-alvena-ink">
            Settings & Profile
          </h1>
          <p className="text-sm text-alvena-muted mt-0.5">
            Manage Google identity, wallet address, Sepolia network, and security preferences
          </p>
        </div>
        <button
          onClick={logout}
          className="inline-flex items-center justify-center gap-2 rounded-[16px] bg-rose-50 border border-rose-200 px-5 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-100 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>

      {/* Profile & Google Info */}
      <div className="glass-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName}
              className="w-16 h-16 rounded-[20px] object-cover border-2 border-orange-200 shadow-sm"
            />
          ) : (
            <div className="w-16 h-16 rounded-[20px] bg-gradient-to-br from-[#FDB813] via-[#FF9800] to-[#FF6A00] text-white font-extrabold text-2xl flex items-center justify-center border-2 border-orange-200 shadow-sm">
              {(user?.displayName || 'A').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold text-alvena-ink">
                {user?.displayName || 'Account'}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 border border-orange-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#C95A00]">
                <User className="w-3 h-3" />
                {user?.provider === 'google' ? 'Google Account' : 'MetaMask Signer'}
              </span>
            </div>
            <p className="text-sm text-alvena-muted mt-0.5">
              {user?.email || 'No email linked'}
            </p>
            {user?.lastLoginAt && (
              <p className="text-xs text-alvena-muted/80 mt-1">
                Last login: {formatDateTime(user.lastLoginAt)}
              </p>
            )}
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-700 self-start sm:self-center">
          <Database className="w-3.5 h-3.5" />
          {isFirebaseLive ? 'Firebase Firestore Live' : 'Firebase Not Configured'}
        </div>
      </div>

      {/* Wallet & Connected Network */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="glass-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-alvena-ink">
            <ShieldCheck className="w-4 h-4 text-[#FF6A00]" />
            Connected Wallet Address
          </div>
          <div className="rounded-[14px] bg-orange-50/70 border border-orange-200/70 p-3.5 flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-alvena-ink break-all">
              {wallet.address || 'Wallet not connected.'}
            </span>
            {wallet.address && (
              <button
                onClick={handleCopy}
                className="p-2 rounded-xl bg-white border border-orange-200 hover:border-orange-300 text-alvena-muted hover:text-[#FF6A00] shrink-0"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        <div className="glass-card p-6 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-alvena-ink">
            <Globe className="w-4 h-4 text-[#FF6A00]" />
            Connected Network
          </div>
          <div className="flex items-center justify-between rounded-[14px] bg-orange-50/70 border border-orange-200/70 p-3.5">
            <div>
              <p className="text-sm font-bold text-alvena-ink">
                {chainId === 11155111 ? 'Ethereum Sepolia Testnet' : `Chain ID ${chainId}`}
              </p>
              <p className="text-xs font-mono text-alvena-muted mt-0.5">Chain ID: {chainId}</p>
            </div>
            <NetworkBadge label={chainId === 11155111 ? 'Active' : 'Switch'} />
          </div>
        </div>
      </div>

      {/* Preferences Form */}
      <form onSubmit={handleSave} className="glass-card p-6 sm:p-7 space-y-5">
        <h3 className="text-base font-bold text-alvena-ink pb-3 border-b border-orange-100">
          Vault Preferences
        </h3>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-alvena-muted mb-2 block">
              Vault Display Name
            </label>
            <input
              value={walletName}
              onChange={(e) => setWalletName(e.target.value)}
              className="alvena-input"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-alvena-muted mb-2 block">
              Default Gas Speed
            </label>
            <select
              value={gasPreset}
              onChange={(e) => setGasPreset(e.target.value as 'slow' | 'standard' | 'fast')}
              className="alvena-input"
            >
              <option value="slow">Slow (Economical)</option>
              <option value="standard">Standard (Recommended)</option>
              <option value="fast">Fast (Priority)</option>
            </select>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-alvena-muted mb-2 block">
              Auto-Lock Session (Minutes)
            </label>
            <select
              value={autoLockMinutes}
              onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
              className="alvena-input"
            >
              <option value={15}>15 minutes</option>
              <option value={30}>30 minutes</option>
              <option value={60}>60 minutes</option>
              <option value={120}>2 hours</option>
            </select>
          </div>
          <div className="flex flex-col justify-center gap-3 pt-1">
            <label className="flex items-center justify-between cursor-pointer text-sm font-medium text-alvena-ink">
              <span>Approval Signature Alerts</span>
              <input
                type="checkbox"
                checked={approvalAlerts}
                onChange={(e) => setApprovalAlerts(e.target.checked)}
                className="w-4 h-4 accent-[#FF6A00]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer text-sm font-medium text-alvena-ink">
              <span>Email Transaction Receipts</span>
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(e) => setEmailNotifications(e.target.checked)}
                className="w-4 h-4 accent-[#FF6A00]"
              />
            </label>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={!isFirebaseLive}
            className="alvena-btn-primary px-6 py-3 text-sm"
          >
            <Save className="w-4 h-4" />
            Save Preferences
          </button>
        </div>
      </form>

      {/* Login History */}
      <div className="glass-card p-6 sm:p-7">
        <h3 className="text-base font-bold text-alvena-ink mb-4">Recent Login History</h3>
        {loginHistory.length > 0 ? (
          <div className="space-y-2.5">
            {loginHistory.slice(0, 10).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[14px] border border-orange-100 bg-orange-50/40 px-4 py-3 text-xs"
              >
                <div>
                  <span className="font-bold text-alvena-ink uppercase">{entry.provider}</span>
                  {entry.email && (
                    <>
                      <span className="mx-2 text-orange-300">·</span>
                      <span className="text-alvena-muted">{entry.email}</span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-3 text-alvena-muted">
                  {entry.walletAddress && (
                    <span className="font-mono">{shortenAddress(entry.walletAddress)}</span>
                  )}
                  <span>{formatDateTime(entry.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center rounded-[14px] border border-dashed border-orange-200 bg-orange-50/30 text-xs text-alvena-muted">
            No login history recorded yet.
          </div>
        )}
      </div>
    </PageTransition>
  );
};
