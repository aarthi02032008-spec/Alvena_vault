# ALVENA — Smart Contract Multi-Signature Wallet

Enterprise-grade light-theme Web3 Smart Contract Wallet built for **Ethereum Sepolia Testnet**.

## Key Features

- **Brand & Aesthetic**: Soft white + warm gold/orange gradient (`#FDB813` → `#FF9800` → `#FF6A00`), glassmorphism cards (`20px` radius), Inter typography, smooth Framer Motion transitions (light-theme only).
- **Login & Auth**: Firebase Google Authentication + MetaMask wallet connection (Ethers.js v6), AES-GCM encrypted local session storage, route protection, and login history tracking.
- **Smart Contract Multi-Sig**:
  - Manage authorized **Owners** and M-of-N **Threshold** quorum.
  - **Queue**, **Approve**, **Reject**, and **Execute** multi-signature transactions.
  - Includes reference Solidity contract at [`contracts/AlvenaMultiSigWallet.sol`](./contracts/AlvenaMultiSigWallet.sol).
- **Dashboard & Analytics**: Animated ETH/USD balance counter, Recharts balance history chart, live ETH price feed, Sepolia Gas Tracker, quick action cards, and pending multi-sig preview.
- **Send & Receive**:
  - Direct transfer or Multi-Sig Queue mode with React Hook Form + Zod validation, live gas estimation, confirmation review step, and success animation.
  - Receive QR Code (`qrcode.react`) with Copy, Share, and Download QR (PNG).
- **Transactions & Exports**: Search, filter by status/type, clickable Sepolia Etherscan hashes, **Export PDF**, and **Download CSV**.
- **Firestore Collections**: `users`, `wallets`, `transactions`, `pendingTransactions`, `walletSettings`, and `loginHistory` (see [`firestore.rules`](./firestore.rules)).

## Setup

```bash
npm install
cp .env.example .env
# Fill in your Firebase project keys (optional — works immediately in encrypted demo mode)
npm run dev
```

## Custom Logo

The ALVENA brand mark is centralized in [`src/components/AlvenaLogo.tsx`](./src/components/AlvenaLogo.tsx) and rendered on the Login screen, Sidebar, and Navbar. To use a custom raster logo image, place it in `public/alvena-logo.png` and swap the inline `<svg>` in `AlvenaLogo.tsx` with `<img src="/alvena-logo.png" alt="ALVENA" />`.
