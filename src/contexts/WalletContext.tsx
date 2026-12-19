import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { getEncryptedItem, removeEncryptedItem, setEncryptedItem } from '../lib/crypto';
import {
  confirmMultiSigOnChain,
  connectMetaMaskWallet,
  DEPLOYED_MULTISIG_ADDRESS,
  executeMultiSigOnChain,
  fetchAccountNonce,
  fetchMultiSigContractState,
  fetchSepoliaBalance,
  fetchSepoliaBlockchainTransactions,
  getConnectedMetaMaskAccount,
  hasMetaMask,
  revokeMultiSigOnChain,
  SEPOLIA_CHAIN_ID,
  sendEthOnChain,
  submitMultiSigOnChain,
} from '../lib/web3';
import {
  getLoginHistory,
  getPendingMultiSigTxs,
  getSmartWallet,
  getTransactions,
  getUserProfile,
  getWalletSettings,
  recordLoginHistory,
  savePendingMultiSigTx,
  saveSmartWallet,
  saveTransaction,
  saveUserProfile,
  saveWalletSettings,
} from '../services/database';
import type {
  LoginHistoryEntry,
  NotificationItem,
  PendingMultiSigTx,
  SmartWallet,
  WalletOwner,
  WalletSettings,
  WalletTransaction,
  WalletUser,
} from '../types/wallet';
import { useToast } from './ToastContext';

const SESSION_KEY = 'alvena_auth_session';

const EMPTY_WALLET: SmartWallet = {
  id: '',
  name: 'ALVENA Smart Contract Wallet',
  address: '',
  contractAddress: DEPLOYED_MULTISIG_ADDRESS,
  network: 'Sepolia Testnet',
  chainId: SEPOLIA_CHAIN_ID,
  threshold: 0,
  owners: [],
  balanceEth: null,
  nonce: 0,
  createdAt: '',
  createdBy: '',
};

const EMPTY_SETTINGS: WalletSettings = {
  id: '',
  walletAddress: '',
  userId: '',
  walletName: 'ALVENA Smart Contract Wallet',
  network: 'Sepolia Testnet',
  gasPreset: 'standard',
  emailNotifications: false,
  approvalAlerts: false,
  autoLockMinutes: 30,
  currency: 'USD',
  updatedAt: '',
};

interface WalletContextValue {
  user: WalletUser | null;
  wallet: SmartWallet;
  transactions: WalletTransaction[];
  pendingTxs: PendingMultiSigTx[];
  settings: WalletSettings;
  loginHistory: LoginHistoryEntry[];
  notifications: NotificationItem[];
  isLoadingSession: boolean;
  isLoadingData: boolean;
  isRefreshingBalance: boolean;
  isMetaMaskConnected: boolean;
  isMultiSigDeployed: boolean;
  chainId: number;
  isFirebaseLive: boolean;
  signInWithGoogle: () => Promise<void>;
  connectWallet: () => Promise<void>;
  logout: () => Promise<void>;
  refreshBalance: () => Promise<void>;
  refreshAllData: () => Promise<void>;
  sendTransaction: (payload: {
    receiver: string;
    amount: string;
    gasFeeEth: string;
    note?: string;
    ethPriceUsd: number | null;
  }) => Promise<WalletTransaction>;
  queueMultiSigTx: (payload: {
    receiver: string;
    amount: string;
    description: string;
    data?: string;
    estimatedGasEth: string | null;
  }) => Promise<PendingMultiSigTx>;
  approveMultiSigTx: (txId: string) => Promise<void>;
  rejectMultiSigTx: (txId: string) => Promise<void>;
  executeMultiSigTx: (txId: string, ethPriceUsd: number | null) => Promise<WalletTransaction | null>;
  addWalletOwner: (owner: Omit<WalletOwner, 'addedAt'>) => Promise<void>;
  removeWalletOwner: (address: string) => Promise<void>;
  updateThreshold: (threshold: number) => Promise<void>;
  updateSettings: (partial: Partial<WalletSettings>) => Promise<void>;
  markAllNotificationsRead: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function mergeTransactions(
  firestoreTxs: WalletTransaction[],
  chainTxs: WalletTransaction[]
): WalletTransaction[] {
  const byHash = new Map<string, WalletTransaction>();
  for (const tx of chainTxs) {
    byHash.set(tx.transactionHash.toLowerCase(), tx);
  }
  for (const tx of firestoreTxs) {
    const key = tx.transactionHash.toLowerCase();
    const existing = byHash.get(key);
    byHash.set(key, existing ? { ...existing, ...tx, note: tx.note || existing.note } : tx);
  }
  return Array.from(byHash.values()).sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [user, setUser] = useState<WalletUser | null>(null);
  const [wallet, setWallet] = useState<SmartWallet>(EMPTY_WALLET);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [pendingTxs, setPendingTxs] = useState<PendingMultiSigTx[]>([]);
  const [settings, setSettings] = useState<WalletSettings>(EMPTY_SETTINGS);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryEntry[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isRefreshingBalance, setIsRefreshingBalance] = useState(false);
  const [isMetaMaskConnected, setIsMetaMaskConnected] = useState(false);
  const [chainId, setChainId] = useState<number>(SEPOLIA_CHAIN_ID);

  const isMultiSigDeployed = Boolean(DEPLOYED_MULTISIG_ADDRESS);

  const pushNotification = useCallback(
    (title: string, message: string, type: NotificationItem['type'] = 'info') => {
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title,
          message,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: false,
          type,
        },
        ...prev,
      ]);
    },
    []
  );

  const syncWorkspaceData = useCallback(
    async (activeUser: WalletUser | null, activeAddress: string) => {
      setIsLoadingData(true);
      try {
        const walletId = activeAddress
          ? activeAddress.toLowerCase()
          : activeUser?.uid || '';

        const [
          liveBalance,
          liveNonce,
          firestoreWallet,
          firestoreTxs,
          chainTxs,
          firestorePending,
          contractState,
          storedSettings,
          storedLogins,
        ] = await Promise.all([
          activeAddress ? fetchSepoliaBalance(activeAddress) : Promise.resolve(null),
          activeAddress ? fetchAccountNonce(activeAddress) : Promise.resolve(null),
          walletId ? getSmartWallet(walletId) : Promise.resolve(null),
          activeAddress ? getTransactions(activeAddress) : Promise.resolve([]),
          activeAddress ? fetchSepoliaBlockchainTransactions(activeAddress) : Promise.resolve([]),
          DEPLOYED_MULTISIG_ADDRESS
            ? getPendingMultiSigTxs(DEPLOYED_MULTISIG_ADDRESS)
            : activeAddress
            ? getPendingMultiSigTxs(activeAddress)
            : Promise.resolve([]),
          DEPLOYED_MULTISIG_ADDRESS
            ? fetchMultiSigContractState(DEPLOYED_MULTISIG_ADDRESS, activeAddress || undefined)
            : Promise.resolve(null),
          activeUser?.uid ? getWalletSettings(activeUser.uid) : Promise.resolve(null),
          activeUser?.uid ? getLoginHistory(activeUser.uid) : Promise.resolve([]),
        ]);

        const mergedTxs = mergeTransactions(firestoreTxs, chainTxs);
        setTransactions(mergedTxs);

        const nextPending = contractState ? contractState.pendingTxs : firestorePending;
        setPendingTxs(nextPending);

        const nextWallet: SmartWallet = {
          id: walletId,
          name: storedSettings?.walletName || firestoreWallet?.name || 'ALVENA Smart Contract Wallet',
          address: activeAddress,
          contractAddress: DEPLOYED_MULTISIG_ADDRESS,
          network: 'Sepolia Testnet',
          chainId: chainId,
          threshold: contractState ? contractState.threshold : firestoreWallet?.threshold ?? 0,
          owners: contractState ? contractState.owners : firestoreWallet?.owners ?? [],
          balanceEth: liveBalance,
          nonce: liveNonce ?? 0,
          createdAt: firestoreWallet?.createdAt || activeUser?.createdAt || '',
          createdBy: activeUser?.uid || '',
        };
        setWallet(nextWallet);

        if (storedSettings) {
          setSettings(storedSettings);
        } else if (activeUser) {
          setSettings({
            ...EMPTY_SETTINGS,
            id: activeUser.uid,
            userId: activeUser.uid,
            walletAddress: activeAddress,
          });
        }

        setLoginHistory(storedLogins);
      } finally {
        setIsLoadingData(false);
      }
    },
    [chainId]
  );

  // Restore real session from Firebase Auth / MetaMask / encrypted session cache
  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const [savedUser, mmAccount] = await Promise.all([
          getEncryptedItem<WalletUser>(SESSION_KEY),
          getConnectedMetaMaskAccount(),
        ]);

        if (!active) return;

        if (mmAccount) {
          setIsMetaMaskConnected(true);
          setChainId(mmAccount.chainId);
        }

        if (savedUser) {
          const resolvedAddress = mmAccount?.address || savedUser.walletAddress || '';
          const mergedUser: WalletUser = { ...savedUser, walletAddress: resolvedAddress };
          setUser(mergedUser);
          await syncWorkspaceData(mergedUser, resolvedAddress);
        } else if (mmAccount) {
          const mmUser: WalletUser = {
            uid: `mm-${mmAccount.address.toLowerCase()}`,
            email: '',
            displayName: 'MetaMask Signer',
            photoURL: '',
            provider: 'metamask',
            walletAddress: mmAccount.address,
            createdAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
          };
          setUser(mmUser);
          await setEncryptedItem(SESSION_KEY, mmUser);
          await syncWorkspaceData(mmUser, mmAccount.address);
        }
      } finally {
        if (active) setIsLoadingSession(false);
      }
    };

    bootstrap();

    // Subscribe to Firebase Auth changes when configured
    let unsubAuth: (() => void) | undefined;
    if (isFirebaseConfigured && auth) {
      unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
        if (!fbUser || !active) return;
        const mmAccount = await getConnectedMetaMaskAccount();
        const existingProfile = await getUserProfile(fbUser.uid);
        const now = new Date().toISOString();
        const nextUser: WalletUser = {
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || 'ALVENA User',
          photoURL: fbUser.photoURL || '',
          provider: 'google',
          walletAddress: mmAccount?.address || existingProfile?.walletAddress || '',
          createdAt: existingProfile?.createdAt || now,
          lastLoginAt: now,
        };
        setUser(nextUser);
        await setEncryptedItem(SESSION_KEY, nextUser);
        await syncWorkspaceData(nextUser, nextUser.walletAddress);
      });
    }

    return () => {
      active = false;
      unsubAuth?.();
    };
  }, [syncWorkspaceData]);

  // Listen to MetaMask accountsChanged and chainChanged events
  useEffect(() => {
    if (!window.ethereum?.on) return;

    const handleAccountsChanged = async (accountsArg: unknown) => {
      const accounts = Array.isArray(accountsArg) ? (accountsArg as string[]) : [];
      if (accounts.length === 0) {
        setIsMetaMaskConnected(false);
        setWallet((prev) => ({ ...prev, address: '', balanceEth: null, nonce: 0 }));
        setTransactions([]);
        return;
      }
      const nextAddress = accounts[0];
      setIsMetaMaskConnected(true);
      setUser((prev) => {
        if (!prev) return prev;
        const updated = { ...prev, walletAddress: nextAddress };
        setEncryptedItem(SESSION_KEY, updated).catch(() => {});
        syncWorkspaceData(updated, nextAddress).catch(() => {});
        return updated;
      });
    };

    const handleChainChanged = (chainHex: unknown) => {
      if (typeof chainHex === 'string') {
        const nextChain = parseInt(chainHex, 16);
        if (Number.isFinite(nextChain)) {
          setChainId(nextChain);
          setWallet((prev) => {
            if (prev.address) {
              syncWorkspaceData(user, prev.address).catch(() => {});
            }
            return { ...prev, chainId: nextChain };
          });
        }
      }
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);
    return () => {
      window.ethereum?.removeListener?.('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener?.('chainChanged', handleChainChanged);
    };
  }, [syncWorkspaceData, user]);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      throw new Error(
        'Firebase Authentication is not configured. Add VITE_FIREBASE_* keys to your .env file to sign in with Google.'
      );
    }

    const credential = await signInWithPopup(auth, googleProvider);
    const fbUser = credential.user;
    const mmAccount = await getConnectedMetaMaskAccount();
    const existingProfile = await getUserProfile(fbUser.uid);
    const now = new Date().toISOString();

    const loggedUser: WalletUser = {
      uid: fbUser.uid,
      email: fbUser.email || '',
      displayName: fbUser.displayName || 'ALVENA User',
      photoURL: fbUser.photoURL || '',
      provider: 'google',
      walletAddress: mmAccount?.address || existingProfile?.walletAddress || '',
      createdAt: existingProfile?.createdAt || now,
      lastLoginAt: now,
    };

    await saveUserProfile(loggedUser);
    await setEncryptedItem(SESSION_KEY, loggedUser);
    setUser(loggedUser);

    if (mmAccount) {
      setIsMetaMaskConnected(true);
      setChainId(mmAccount.chainId);
    }

    const logEntry: LoginHistoryEntry = {
      id: `login-${Date.now()}`,
      userId: loggedUser.uid,
      email: loggedUser.email,
      provider: 'google',
      walletAddress: loggedUser.walletAddress,
      userAgent: navigator.userAgent.slice(0, 80),
      timestamp: now,
      status: 'Success',
    };
    await recordLoginHistory(logEntry);
    await syncWorkspaceData(loggedUser, loggedUser.walletAddress);

    showToast('Signed in', `Welcome, ${loggedUser.displayName || loggedUser.email}.`, 'success');
  }, [showToast, syncWorkspaceData]);

  const connectWallet = useCallback(async () => {
    if (!hasMetaMask()) {
      throw new Error('MetaMask extension not detected. Please install MetaMask to connect.');
    }

    const result = await connectMetaMaskWallet();
    const now = new Date().toISOString();
    setChainId(result.chainId);
    setIsMetaMaskConnected(true);

    const activeUser: WalletUser = user
      ? { ...user, walletAddress: result.address, lastLoginAt: now }
      : {
          uid: `mm-${result.address.toLowerCase()}`,
          email: '',
          displayName: 'MetaMask Signer',
          photoURL: '',
          provider: 'metamask',
          walletAddress: result.address,
          createdAt: now,
          lastLoginAt: now,
        };

    await setEncryptedItem(SESSION_KEY, activeUser);
    setUser(activeUser);

    if (isFirebaseConfigured) {
      await saveUserProfile(activeUser).catch(() => {});
      const logEntry: LoginHistoryEntry = {
        id: `login-${Date.now()}`,
        userId: activeUser.uid,
        email: activeUser.email,
        provider: 'metamask',
        walletAddress: result.address,
        userAgent: navigator.userAgent.slice(0, 80),
        timestamp: now,
        status: 'Success',
      };
      await recordLoginHistory(logEntry).catch(() => {});
    }

    await syncWorkspaceData(activeUser, result.address);

    showToast(
      'Wallet connected',
      `${result.address.slice(0, 6)}...${result.address.slice(-4)} on ${
        result.chainId === SEPOLIA_CHAIN_ID ? 'Sepolia Testnet' : `Chain ${result.chainId}`
      }`,
      'success'
    );
  }, [showToast, syncWorkspaceData, user]);

  const logout = useCallback(async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth).catch(() => {});
    }
    removeEncryptedItem(SESSION_KEY);
    setUser(null);
    setWallet(EMPTY_WALLET);
    setTransactions([]);
    setPendingTxs([]);
    setSettings(EMPTY_SETTINGS);
    setLoginHistory([]);
    setNotifications([]);
    setIsMetaMaskConnected(false);
    showToast('Signed out', 'Your session has been cleared.', 'info');
  }, [showToast]);

  const refreshBalance = useCallback(async () => {
    if (!wallet.address) {
      showToast('Wallet not connected', 'Connect MetaMask to fetch your live Sepolia balance.', 'info');
      return;
    }
    setIsRefreshingBalance(true);
    try {
      const [liveBalance, liveNonce] = await Promise.all([
        fetchSepoliaBalance(wallet.address),
        fetchAccountNonce(wallet.address),
      ]);
      setWallet((prev) => ({
        ...prev,
        balanceEth: liveBalance,
        nonce: liveNonce ?? prev.nonce,
      }));
      if (liveBalance !== null) {
        showToast('Balance refreshed', `${liveBalance.toFixed(4)} ETH synced from Sepolia.`, 'success');
      } else {
        showToast('Unable to reach Sepolia RPC', 'Check your network or VITE_SEPOLIA_RPC_URL.', 'error');
      }
    } finally {
      setIsRefreshingBalance(false);
    }
  }, [showToast, wallet.address]);

  const refreshAllData = useCallback(async () => {
    await syncWorkspaceData(user, wallet.address);
  }, [syncWorkspaceData, user, wallet.address]);

  const sendTransaction = useCallback(
    async ({
      receiver,
      amount,
      note,
      ethPriceUsd,
    }: {
      receiver: string;
      amount: string;
      gasFeeEth: string;
      note?: string;
      ethPriceUsd: number | null;
    }) => {
      if (!isMetaMaskConnected || !wallet.address) {
        throw new Error('Connect MetaMask before sending transactions.');
      }

      const numericAmount = parseFloat(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        throw new Error('Enter a valid ETH amount greater than 0.');
      }

      const receipt = await sendEthOnChain(receiver, amount);

      const newTx: WalletTransaction = {
        id: `tx-${receipt.hash}`,
        walletAddress: wallet.address,
        transactionHash: receipt.hash,
        amount: numericAmount.toFixed(4),
        gasFee: receipt.gasFeeEth,
        timestamp: new Date().toISOString(),
        status: receipt.status,
        network: 'Sepolia Testnet',
        sender: wallet.address,
        receiver,
        transactionType: 'Send',
        note: note || undefined,
        blockNumber: receipt.blockNumber,
        usdValue: ethPriceUsd !== null ? Number((numericAmount * ethPriceUsd).toFixed(2)) : null,
      };

      if (isFirebaseConfigured) {
        await saveTransaction(newTx).catch(() => {});
      }

      pushNotification(
        receipt.status === 'Confirmed' ? 'Transaction confirmed' : 'Transaction failed',
        `${newTx.amount} ETH to ${receiver.slice(0, 6)}...${receiver.slice(-4)}`,
        receipt.status === 'Confirmed' ? 'success' : 'warning'
      );

      await syncWorkspaceData(user, wallet.address);
      return newTx;
    },
    [isMetaMaskConnected, pushNotification, syncWorkspaceData, user, wallet.address]
  );

  const queueMultiSigTx = useCallback(
    async ({
      receiver,
      amount,
      description,
      data = '0x',
      estimatedGasEth,
    }: {
      receiver: string;
      amount: string;
      description: string;
      data?: string;
      estimatedGasEth: string | null;
    }) => {
      if (!DEPLOYED_MULTISIG_ADDRESS) {
        throw new Error(
          'No Multi-Sig smart contract address is configured. Set VITE_ALVENA_MULTISIG_ADDRESS in .env.'
        );
      }
      if (!isMetaMaskConnected || !wallet.address) {
        throw new Error('Connect MetaMask to submit a multi-sig proposal on-chain.');
      }

      const { hash, blockNumber } = await submitMultiSigOnChain(
        DEPLOYED_MULTISIG_ADDRESS,
        receiver,
        amount,
        data
      );

      const newTxLog: WalletTransaction = {
        id: `tx-queue-${hash}`,
        walletAddress: wallet.address,
        transactionHash: hash,
        amount: Number(amount).toFixed(4),
        gasFee: estimatedGasEth || '0',
        timestamp: new Date().toISOString(),
        status: 'Confirmed',
        network: 'Sepolia Testnet',
        sender: wallet.address,
        receiver,
        transactionType: 'Multi-Sig Queue',
        note: description,
        blockNumber,
        usdValue: null,
      };

      if (isFirebaseConfigured) {
        await saveTransaction(newTxLog).catch(() => {});
      }

      pushNotification('Multi-sig proposal submitted', description, 'info');
      await syncWorkspaceData(user, wallet.address);

      const created: PendingMultiSigTx = {
        id: `onchain-${DEPLOYED_MULTISIG_ADDRESS}-${hash}`,
        walletAddress: DEPLOYED_MULTISIG_ADDRESS,
        nonce: wallet.nonce,
        sender: wallet.address,
        receiver,
        amount: Number(amount).toFixed(4),
        data,
        description,
        estimatedGasEth,
        approvals: [],
        numConfirmations: 0,
        rejections: [],
        threshold: wallet.threshold,
        status: 'Queued',
        createdAt: new Date().toISOString(),
        isOnChain: true,
      };
      if (isFirebaseConfigured) {
        await savePendingMultiSigTx(created).catch(() => {});
      }
      return created;
    },
    [isMetaMaskConnected, pushNotification, syncWorkspaceData, user, wallet.address, wallet.nonce, wallet.threshold]
  );

  const approveMultiSigTx = useCallback(
    async (txId: string) => {
      const target = pendingTxs.find((p) => p.id === txId);
      if (!target || target.txIndex === undefined || !DEPLOYED_MULTISIG_ADDRESS) {
        throw new Error('On-chain multi-sig contract is not configured for this transaction.');
      }
      const { hash } = await confirmMultiSigOnChain(DEPLOYED_MULTISIG_ADDRESS, target.txIndex);
      pushNotification(
        'Confirmation recorded',
        `Approved proposal #${target.txIndex} (${hash.slice(0, 10)}...)`,
        'success'
      );
      showToast('Approved on-chain', `Proposal #${target.txIndex} confirmed.`, 'success');
      await syncWorkspaceData(user, wallet.address);
    },
    [pendingTxs, pushNotification, showToast, syncWorkspaceData, user, wallet.address]
  );

  const rejectMultiSigTx = useCallback(
    async (txId: string) => {
      const target = pendingTxs.find((p) => p.id === txId);
      if (!target || target.txIndex === undefined || !DEPLOYED_MULTISIG_ADDRESS) {
        throw new Error('On-chain multi-sig contract is not configured for this transaction.');
      }
      await revokeMultiSigOnChain(DEPLOYED_MULTISIG_ADDRESS, target.txIndex);
      showToast('Confirmation revoked', `Revoked approval for proposal #${target.txIndex}.`, 'info');
      await syncWorkspaceData(user, wallet.address);
    },
    [pendingTxs, showToast, syncWorkspaceData, user, wallet.address]
  );

  const executeMultiSigTx = useCallback(
    async (txId: string, ethPriceUsd: number | null) => {
      const target = pendingTxs.find((p) => p.id === txId);
      if (!target || target.txIndex === undefined || !DEPLOYED_MULTISIG_ADDRESS) {
        throw new Error('On-chain multi-sig contract is not configured for this transaction.');
      }
      const { hash, blockNumber } = await executeMultiSigOnChain(
        DEPLOYED_MULTISIG_ADDRESS,
        target.txIndex
      );

      const amt = parseFloat(target.amount);
      const executedTx: WalletTransaction = {
        id: `tx-exec-${hash}`,
        walletAddress: wallet.address,
        transactionHash: hash,
        amount: target.amount,
        gasFee: target.estimatedGasEth || '0',
        timestamp: new Date().toISOString(),
        status: 'Confirmed',
        network: 'Sepolia Testnet',
        sender: DEPLOYED_MULTISIG_ADDRESS,
        receiver: target.receiver,
        transactionType: 'Multi-Sig Execute',
        note: target.description,
        blockNumber,
        usdValue: ethPriceUsd !== null ? Number((amt * ethPriceUsd).toFixed(2)) : null,
      };

      if (isFirebaseConfigured) {
        await saveTransaction(executedTx).catch(() => {});
      }

      pushNotification(
        'Multi-sig executed',
        `Proposal #${target.txIndex} executed on Sepolia.`,
        'success'
      );
      showToast('Executed on Sepolia', `Proposal #${target.txIndex} confirmed.`, 'success');
      await syncWorkspaceData(user, wallet.address);
      return executedTx;
    },
    [pendingTxs, pushNotification, showToast, syncWorkspaceData, user, wallet.address]
  );

  const addWalletOwner = useCallback(
    async (_owner: Omit<WalletOwner, 'addedAt'>) => {
      throw new Error(
        'Owners are immutable in the deployed AlvenaMultiSigWallet contract constructor. Deploy a new contract to change owners.'
      );
    },
    []
  );

  const removeWalletOwner = useCallback(async (_address: string) => {
    throw new Error(
      'Owners are immutable in the deployed AlvenaMultiSigWallet contract constructor. Deploy a new contract to change owners.'
    );
  }, []);

  const updateThreshold = useCallback(async (_threshold: number) => {
    throw new Error(
      'Threshold is immutable in the deployed AlvenaMultiSigWallet contract constructor. Deploy a new contract to change threshold.'
    );
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<WalletSettings>) => {
      if (!isFirebaseConfigured || !user) {
        throw new Error('Configure Firebase to persist settings to Firestore.');
      }
      const updated: WalletSettings = {
        ...settings,
        ...partial,
        id: user.uid,
        userId: user.uid,
        walletAddress: wallet.address,
        updatedAt: new Date().toISOString(),
      };
      await saveWalletSettings(updated);
      setSettings(updated);
      if (partial.walletName && wallet.id) {
        const updatedWallet = { ...wallet, name: partial.walletName };
        setWallet(updatedWallet);
        await saveSmartWallet(updatedWallet).catch(() => {});
      }
      showToast('Settings saved', 'Synced with Firestore.', 'success');
    },
    [settings, showToast, user, wallet]
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  return (
    <WalletContext.Provider
      value={{
        user,
        wallet,
        transactions,
        pendingTxs,
        settings,
        loginHistory,
        notifications,
        isLoadingSession,
        isLoadingData,
        isRefreshingBalance,
        isMetaMaskConnected,
        isMultiSigDeployed,
        chainId,
        isFirebaseLive: isFirebaseConfigured,
        signInWithGoogle,
        connectWallet,
        logout,
        refreshBalance,
        refreshAllData,
        sendTransaction,
        queueMultiSigTx,
        approveMultiSigTx,
        rejectMultiSigTx,
        executeMultiSigTx,
        addWalletOwner,
        removeWalletOwner,
        updateThreshold,
        updateSettings,
        markAllNotificationsRead,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
}
