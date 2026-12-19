import React, { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Copy, Download, Share2, ShieldCheck, Wallet } from 'lucide-react';
import { useWallet } from '../contexts/WalletContext';
import { useToast } from '../contexts/ToastContext';
import { PageTransition } from '../components/ui/PageTransition';
import { NetworkBadge } from '../components/ui/Badges';
import { copyToClipboard, shortenAddress } from '../lib/utils';

export const ReceivePage: React.FC = () => {
  const { wallet, connectWallet } = useWallet();
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);

  const handleCopy = async () => {
    if (!wallet.address) return;
    const ok = await copyToClipboard(wallet.address);
    if (ok) {
      setCopied(true);
      showToast('Address copied', wallet.address, 'success');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleShare = async () => {
    if (!wallet.address) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'ALVENA Sepolia Wallet Address',
          text: `Send Sepolia ETH to my ALVENA Smart Contract Wallet: ${wallet.address}`,
        });
        return;
      } catch {
        // fallback
      }
    }
    await handleCopy();
    showToast('Ready to share', 'Wallet address copied to clipboard.', 'info');
  };

  const handleDownloadQR = () => {
    if (!wallet.address) return;
    const canvas = qrRef.current?.querySelector('canvas');
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `alvena-qr-${shortenAddress(wallet.address, 6, 4)}.png`;
    a.click();
    showToast('QR Code downloaded', 'Saved as PNG image.', 'success');
  };

  return (
    <PageTransition className="max-w-xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-alvena-ink">
          Receive Assets
        </h1>
        <p className="text-sm text-alvena-muted mt-1">
          Share your ALVENA wallet address or QR code to receive Sepolia ETH & ERC-20 tokens
        </p>
      </div>

      <div className="glass-card p-7 sm:p-9 bg-white/90 text-center space-y-6">
        <div className="flex justify-center">
          <NetworkBadge label="Sepolia Testnet Only" />
        </div>

        {wallet.address ? (
          <>
            {/* QR Code Frame */}
            <div className="flex justify-center">
              <div
                ref={qrRef}
                className="p-5 rounded-[24px] bg-white border-2 border-orange-200/80 shadow-glass inline-flex items-center justify-center"
              >
                <QRCodeCanvas
                  value={`ethereum:${wallet.address}@11155111`}
                  size={220}
                  level="H"
                  includeMargin={false}
                  fgColor="#1A1612"
                  bgColor="#FFFFFF"
                />
              </div>
            </div>

            {/* Address Box */}
            <div className="rounded-[18px] bg-gradient-to-br from-[#FFFBF4] to-[#FFF2E2]/80 border border-orange-200/70 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-alvena-muted mb-1.5">
                Your ALVENA Wallet Address
              </p>
              <p className="font-mono text-xs sm:text-sm font-semibold text-alvena-ink break-all leading-relaxed">
                {wallet.address}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button onClick={handleCopy} className="alvena-btn-primary py-3 text-sm">
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy Address'}
              </button>
              <button onClick={handleShare} className="alvena-btn-secondary py-3 text-sm">
                <Share2 className="w-4 h-4 text-[#FF6A00]" />
                Share
              </button>
              <button onClick={handleDownloadQR} className="alvena-btn-secondary py-3 text-sm">
                <Download className="w-4 h-4 text-[#FF6A00]" />
                Download QR
              </button>
            </div>
          </>
        ) : (
          <div className="py-10 space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center">
              <Wallet className="w-7 h-7 text-[#FF6A00]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-alvena-ink">Wallet not connected.</h2>
              <p className="text-sm text-alvena-muted mt-1">
                Connect MetaMask to generate your live receiving address and QR code.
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
        )}

        <div className="rounded-[14px] bg-amber-50/70 border border-amber-200/70 p-3.5 text-xs text-amber-900 flex items-start gap-2.5 text-left">
          <ShieldCheck className="w-4 h-4 text-[#FF6A00] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Only send <strong>Ethereum Sepolia Testnet</strong> assets to this address. Mainnet funds sent to a test address cannot be recovered on Sepolia.
          </p>
        </div>
      </div>
    </PageTransition>
  );
};
