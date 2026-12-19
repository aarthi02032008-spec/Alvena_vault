import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Check,
  Coins,
  Copy,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AlvenaLogo } from '../AlvenaLogo';
import { NetworkBadge } from '../ui/Badges';
import { useWallet } from '../../contexts/WalletContext';
import { useToast } from '../../contexts/ToastContext';
import { cn, copyToClipboard, shortenAddress } from '../../lib/utils';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: History },
  { to: '/assets', label: 'Assets', icon: Coins },
  { to: '/receive', label: 'Receive', icon: ArrowDownLeft },
  { to: '/send', label: 'Send', icon: ArrowUpRight },
  { to: '/multisig', label: 'Multi-Sig', icon: ShieldCheck, showBadge: true },
  { to: '/activity', label: 'Activity', icon: Activity },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const AppLayout: React.FC = () => {
  const { user, wallet, pendingTxs, notifications, logout, markAllNotificationsRead } = useWallet();
  const { showToast } = useToast();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const pendingCount = pendingTxs.filter(
    (p) => p.status === 'Pending Approval' || p.status === 'Ready to Execute' || p.status === 'Queued'
  ).length;
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const handleCopy = async () => {
    const ok = await copyToClipboard(wallet.address);
    if (ok) {
      setCopied(true);
      showToast('Address copied', shortenAddress(wallet.address, 8, 6), 'success');
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav className="flex flex-col gap-1.5 flex-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center justify-between px-3.5 py-2.5 rounded-[14px] text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-gradient-to-r from-[#FDB813]/15 via-[#FF9800]/15 to-[#FF6A00]/10 text-[#C95A00] font-semibold shadow-sm border border-orange-200/70'
                  : 'text-alvena-muted hover:text-alvena-ink hover:bg-orange-50/70 border border-transparent'
              )
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      'w-[18px] h-[18px] transition-colors',
                      isActive ? 'text-[#FF6A00]' : 'text-alvena-muted group-hover:text-[#FF9800]'
                    )}
                  />
                  {item.label}
                </span>
                {item.showBadge && pendingCount > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold bg-gradient-to-r from-[#FDB813] to-[#FF6A00] text-white shadow-sm">
                    {pendingCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFFFFF] via-[#FFFBF5] to-[#FFF2E2] relative flex">
      {/* Subtle Ambient Blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 right-0 w-[480px] h-[480px] rounded-full bg-[#FDB813]/10 blur-3xl animate-blob" />
        <div className="absolute bottom-0 left-48 w-[420px] h-[420px] rounded-full bg-[#FF6A00]/8 blur-3xl animate-blob [animation-delay:4s]" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[264px] shrink-0 sticky top-0 h-screen z-20 p-4">
        <div className="glass-card flex flex-col h-full p-5 bg-white/85">
          <div className="mb-7 px-1">
            <AlvenaLogo size="md" subtitle="Smart Contract Vault" />
          </div>

          <div className="mb-5 px-3 py-2.5 rounded-[14px] bg-gradient-to-r from-[#FFF9F0] to-[#FFF2E2] border border-orange-100 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-alvena-muted">
                Active Policy
              </p>
              <p className="text-xs font-bold text-alvena-ink mt-0.5">
                {wallet.owners.length > 0
                  ? `${wallet.threshold} of ${wallet.owners.length} Multi-Sig`
                  : 'No Contract Linked'}
              </p>
            </div>
            <span className="w-8 h-8 rounded-xl bg-white flex items-center justify-center shadow-sm border border-orange-100">
              <ShieldCheck className="w-4 h-4 text-[#FF6A00]" />
            </span>
          </div>

          {renderNavLinks()}

          <div className="pt-4 mt-4 border-t border-orange-100/80">
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[14px] text-sm font-medium text-alvena-muted hover:text-rose-600 hover:bg-rose-50/80 transition-colors"
            >
              <LogOut className="w-[18px] h-[18px]" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-alvena-ink/25 backdrop-blur-sm z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -290 }}
              animate={{ x: 0 }}
              exit={{ x: -290 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed top-0 left-0 bottom-0 w-[276px] z-50 bg-white/95 backdrop-blur-xl shadow-2xl border-r border-orange-100 p-5 flex flex-col lg:hidden"
            >
              <div className="flex items-center justify-between mb-6">
                <AlvenaLogo size="md" subtitle="Smart Contract Vault" />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-xl text-alvena-muted hover:bg-orange-50"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNavLinks(() => setMobileMenuOpen(false))}
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="mt-4 pt-4 border-t border-orange-100 flex items-center gap-3 px-3.5 py-2.5 rounded-[14px] text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="w-[18px] h-[18px]" />
                Logout
              </button>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 px-4 sm:px-6 pt-4 pb-2">
          <div className="glass-card bg-white/85 px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-orange-100 bg-white hover:bg-orange-50 text-alvena-ink"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="lg:hidden">
                <AlvenaLogo size="sm" />
              </div>
              <div className="hidden sm:flex items-center gap-2 rounded-full bg-orange-50/80 border border-orange-200/70 px-3 py-1.5">
                <span className="w-2 h-2 rounded-full bg-gradient-to-r from-[#FDB813] to-[#FF6A00]" />
                <span className="font-mono text-xs font-medium text-alvena-ink">
                  {shortenAddress(wallet.address, 6, 4)}
                </span>
                <button
                  onClick={handleCopy}
                  className="ml-1 p-1 rounded-full hover:bg-white text-alvena-muted hover:text-[#FF6A00] transition-colors"
                  title="Copy Wallet Address"
                  aria-label="Copy Wallet Address"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3">
              <NetworkBadge label="Sepolia" className="hidden md:inline-flex" />

              {/* Notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative w-10 h-10 rounded-[14px] bg-white border border-orange-100 hover:border-orange-200 hover:bg-orange-50/60 flex items-center justify-center transition-all"
                  aria-label="Notifications"
                >
                  <Bell className="w-[18px] h-[18px] text-alvena-ink" />
                  {unreadNotifs > 0 && (
                    <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-gradient-to-r from-[#FDB813] to-[#FF6A00] ring-2 ring-white" />
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setNotifOpen(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.96 }}
                        className="absolute right-0 mt-2 w-80 sm:w-96 z-50 rounded-[20px] bg-white/95 backdrop-blur-xl border border-orange-100 shadow-glass-hover p-4"
                      >
                        <div className="flex items-center justify-between mb-3 pb-2 border-b border-orange-100">
                          <h4 className="text-sm font-bold text-alvena-ink">Notifications</h4>
                          {unreadNotifs > 0 && (
                            <button
                              onClick={markAllNotificationsRead}
                              className="text-xs font-semibold text-[#FF6A00] hover:underline"
                            >
                              Mark all read
                            </button>
                          )}
                        </div>
                        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                          {notifications.map((n) => (
                            <div
                              key={n.id}
                              className={cn(
                                'p-3 rounded-[14px] border transition-colors',
                                n.read
                                  ? 'bg-white border-orange-100/50'
                                  : 'bg-orange-50/70 border-orange-200/70'
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-bold text-alvena-ink">{n.title}</p>
                                <span className="text-[10px] text-alvena-muted">{n.time}</span>
                              </div>
                              <p className="text-xs text-alvena-muted mt-1 leading-relaxed">
                                {n.message}
                              </p>
                            </div>
                          ))}
                          {notifications.length === 0 && (
                            <div className="py-6 text-center text-xs text-alvena-muted">
                              No notifications yet.
                            </div>
                          )}
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>

              {/* User Avatar */}
              <div className="flex items-center gap-2.5 pl-1">
                {user?.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User avatar'}
                    className="w-10 h-10 rounded-[14px] object-cover border-2 border-orange-200 shadow-sm"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-[14px] bg-gradient-to-br from-[#FDB813] via-[#FF9800] to-[#FF6A00] text-white font-bold text-sm flex items-center justify-center border-2 border-orange-200 shadow-sm">
                    {(user?.displayName || 'A').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="hidden xl:flex flex-col leading-tight">
                  <span className="text-xs font-bold text-alvena-ink">
                    {user?.displayName || 'Account'}
                  </span>
                  <span className="text-[11px] text-alvena-muted truncate max-w-[140px]">
                    {user?.email || (wallet.address ? shortenAddress(wallet.address) : 'Wallet not connected')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 pb-10 pt-3 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <div key={location.pathname}>
              <Outlet />
            </div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
};
