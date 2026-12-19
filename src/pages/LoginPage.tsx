import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { AlvenaLogo } from '../components/AlvenaLogo';
import { NetworkBadge } from '../components/ui/Badges';
import { useWallet } from '../contexts/WalletContext';
import { useToast } from '../contexts/ToastContext';

const particles = [
  { left: '8%', top: '18%', size: 8, delay: 0, duration: 5.2 },
  { left: '16%', top: '72%', size: 11, delay: 1.2, duration: 6.4 },
  { left: '34%', top: '14%', size: 6, delay: 0.6, duration: 4.8 },
  { left: '48%', top: '84%', size: 9, delay: 1.8, duration: 5.9 },
  { left: '66%', top: '12%', size: 10, delay: 0.9, duration: 6.1 },
  { left: '82%', top: '26%', size: 7, delay: 1.4, duration: 5.5 },
  { left: '91%', top: '70%', size: 12, delay: 0.3, duration: 6.8 },
  { left: '74%', top: '86%', size: 6, delay: 2.1, duration: 5.1 },
];

export const LoginPage: React.FC = () => {
  const { user, signInWithGoogle, connectWallet } = useWallet();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingWallet, setLoadingWallet] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleGoogle = async () => {
    setLoadingGoogle(true);
    try {
      await signInWithGoogle();
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      showToast('Sign-in failed', msg, 'error');
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleMetaMask = async () => {
    setLoadingWallet(true);
    try {
      await connectWallet();
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to connect wallet.';
      showToast('Connection failed', msg, 'error');
    } finally {
      setLoadingWallet(false);
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-[#FFFFFF] via-[#FFF9F0] to-[#FFF0DC] flex items-center justify-center p-4 sm:p-8 ambient-grid">
      {/* Soft Orange Gradient Blobs */}
      <div className="pointer-events-none absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-gradient-to-br from-[#FDB813]/30 to-[#FF9800]/15 blur-3xl animate-blob" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-[#FF6A00]/25 to-[#FDB813]/20 blur-3xl animate-blob [animation-delay:5s]" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[620px] rounded-full bg-[#FF9800]/10 blur-3xl" />

      {/* Floating Glowing Particles */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {particles.map((p, idx) => (
          <motion.span
            key={idx}
            style={{ left: p.left, top: p.top, width: p.size, height: p.size }}
            className="absolute rounded-full bg-gradient-to-br from-[#FDB813] to-[#FF6A00] opacity-55 shadow-[0_0_16px_rgba(255,152,0,0.75)]"
            animate={{ y: [0, -18, 0], opacity: [0.35, 0.85, 0.35], scale: [1, 1.25, 1] }}
            transition={{
              repeat: Infinity,
              duration: p.duration,
              delay: p.delay,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>

      {/* Main Centered Glass Container */}
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[1080px] rounded-[28px] bg-white/75 backdrop-blur-2xl border border-orange-100/90 shadow-[0_24px_80px_rgba(255,122,0,0.12)] overflow-hidden grid lg:grid-cols-12"
      >
        {/* Left: Login Card */}
        <div className="lg:col-span-6 p-7 sm:p-11 flex flex-col justify-center bg-white/80">
          <div className="flex flex-col items-start">
            <AlvenaLogo size="lg" subtitle="Enterprise Web3 Vault" />

            <div className="mt-7 flex items-center gap-2.5 flex-wrap">
              <NetworkBadge label="Sepolia Testnet" />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                <Lock className="w-3 h-3" />
                AES-256 Protected
              </span>
            </div>

            <h1 className="mt-6 text-3xl sm:text-[34px] font-extrabold tracking-tight text-alvena-ink leading-[1.15]">
              ALVENA Smart Contract Wallet
            </h1>
            <p className="mt-3 text-[15px] text-alvena-muted leading-relaxed">
              Secure Multi-Signature Wallet powered by Ethereum
            </p>
          </div>

          <div className="mt-8 space-y-3.5">
            <button
              onClick={handleGoogle}
              disabled={loadingGoogle || loadingWallet}
              className="w-full h-[54px] px-5 rounded-[16px] bg-white border border-orange-200/90 hover:border-orange-300 hover:bg-orange-50/50 text-alvena-ink font-semibold text-[15px] shadow-soft transition-all duration-200 flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-60"
            >
              {/* Google SVG Icon */}
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>{loadingGoogle ? 'Signing in...' : 'Continue with Google'}</span>
            </button>

            <button
              onClick={handleMetaMask}
              disabled={loadingGoogle || loadingWallet}
              className="alvena-btn-primary w-full h-[54px] px-5 text-[15px]"
            >
              <Wallet className="w-5 h-5" />
              <span>{loadingWallet ? 'Connecting wallet...' : 'Connect Wallet (MetaMask)'}</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </div>

          <div className="mt-7 grid grid-cols-3 gap-2.5">
            {[
              { label: 'Multi-Sig', value: 'M-of-N' },
              { label: 'Network', value: 'Sepolia' },
              { label: 'Audited', value: 'v2.4' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-[14px] bg-gradient-to-br from-[#FFFBF4] to-[#FFF2E2]/70 border border-orange-100 p-3 text-center"
              >
                <p className="text-xs font-extrabold text-alvena-ink">{stat.value}</p>
                <p className="text-[11px] text-alvena-muted mt-0.5">{stat.label}</p>
              </div>
            ))}
          </div>

          <p className="mt-7 text-xs text-alvena-muted leading-relaxed text-center sm:text-left">
            By continuing you agree to{' '}
            <button
              type="button"
              onClick={() =>
                showToast('Terms of Service', 'ALVENA Sepolia vault runs for testing and treasury operations.', 'info')
              }
              className="font-semibold text-[#C95A00] hover:underline"
            >
              Terms
            </button>{' '}
            and{' '}
            <button
              type="button"
              onClick={() =>
                showToast('Privacy Policy', 'Wallet sessions are encrypted locally using AES-GCM.', 'info')
              }
              className="font-semibold text-[#C95A00] hover:underline"
            >
              Privacy Policy
            </button>
            .
          </p>
        </div>

        {/* Right: Hero Illustration */}
        <div className="lg:col-span-6 relative bg-gradient-to-br from-[#FFFDF9] via-[#FFF6EA] to-[#FFECD2] p-8 sm:p-10 flex flex-col items-center justify-center overflow-hidden border-t lg:border-t-0 lg:border-l border-orange-100/80">
          <div className="absolute top-6 right-6 flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/85 backdrop-blur-md border border-orange-100 shadow-soft text-xs font-semibold text-alvena-ink z-10">
            <Sparkles className="w-3.5 h-3.5 text-[#FF9800]" />
            Sepolia Multi-Sig Ready
          </div>

          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 5.5, ease: 'easeInOut' }}
            className="relative z-0 w-full max-w-[440px] flex items-center justify-center"
          >
            <img
              src="/alvena-hero.jpg"
              alt="ALVENA Multi-Signature Smart Contract Vault"
              className="w-full h-auto object-contain mix-blend-multiply drop-shadow-2xl select-none"
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="relative z-10 mt-4 w-full max-w-[380px] rounded-[20px] bg-white/85 backdrop-blur-xl border border-orange-100 p-4 shadow-glass flex items-center gap-3.5"
          >
            <div className="w-11 h-11 rounded-[14px] bg-gradient-to-br from-[#FDB813] to-[#FF6A00] flex items-center justify-center shrink-0 text-white shadow-glow">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-alvena-ink">Institutional-grade approvals</p>
              <p className="text-[11px] text-alvena-muted mt-0.5">
                Every transfer verified with owner threshold signatures.
              </p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};
