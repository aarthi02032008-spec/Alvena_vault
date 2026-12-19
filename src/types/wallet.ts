export type TransactionStatus = 'Pending' | 'Confirmed' | 'Failed';

export type TransactionType =
  | 'Send'
  | 'Receive'
  | 'Multi-Sig Queue'
  | 'Multi-Sig Execute'
  | 'Contract Call';

export type ApprovalStatus =
  | 'Queued'
  | 'Pending Approval'
  | 'Ready to Execute'
  | 'Executed'
  | 'Rejected';

export interface WalletUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  provider: 'google' | 'metamask';
  walletAddress: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface WalletOwner {
  address: string;
  name: string;
  role: 'Owner' | 'Lead Signer' | 'Co-Signer' | 'Treasury Guard' | 'Auditor';
  addedAt: string;
}

export interface SmartWallet {
  id: string;
  name: string;
  address: string;
  contractAddress: string;
  network: 'Sepolia Testnet';
  chainId: number;
  threshold: number;
  owners: WalletOwner[];
  balanceEth: number | null;
  nonce: number;
  createdAt: string;
  createdBy: string;
}

export interface WalletTransaction {
  id: string;
  walletAddress: string;
  transactionHash: string;
  amount: string;
  gasFee: string;
  timestamp: string;
  status: TransactionStatus;
  network: string;
  sender: string;
  receiver: string;
  transactionType: TransactionType;
  note?: string;
  blockNumber?: number;
  usdValue?: number | null;
}

export interface PendingMultiSigTx {
  id: string;
  txIndex?: number;
  walletAddress: string;
  nonce: number;
  sender: string;
  receiver: string;
  amount: string;
  data: string;
  description: string;
  estimatedGasEth: string | null;
  approvals: string[];
  numConfirmations: number;
  rejections: string[];
  threshold: number;
  status: ApprovalStatus;
  createdAt: string;
  executedTxHash?: string;
  executedAt?: string;
  isOnChain?: boolean;
  confirmedByCurrent?: boolean;
}

export interface WalletSettings {
  id: string;
  walletAddress: string;
  userId: string;
  walletName: string;
  network: 'Sepolia Testnet';
  gasPreset: 'slow' | 'standard' | 'fast';
  emailNotifications: boolean;
  approvalAlerts: boolean;
  autoLockMinutes: number;
  currency: 'USD';
  updatedAt: string;
}

export interface LoginHistoryEntry {
  id: string;
  userId: string;
  email: string;
  provider: 'google' | 'metamask';
  walletAddress: string;
  userAgent: string;
  timestamp: string;
  status: 'Success' | 'Failed';
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'info' | 'success' | 'warning';
}

export interface AssetItem {
  symbol: string;
  name: string;
  balance: number;
  priceUsd: number | null;
  change24h: number | null;
  allocation: number;
  contractAddress?: string;
  accent: string;
}

export interface GasTrackerData {
  slowGwei: number;
  standardGwei: number;
  fastGwei: number;
  baseFeeGwei: number;
  lastUpdated: string;
  congestion: 'Low' | 'Moderate' | 'High';
}

export interface EthMarketData {
  priceUsd: number;
  change24h: number;
  high24h: number;
  low24h: number;
  marketCapBillions: number;
  lastUpdated: string;
}
