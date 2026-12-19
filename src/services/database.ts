import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, FIRESTORE_COLLECTIONS, isFirebaseConfigured } from '../lib/firebase';
import type {
  LoginHistoryEntry,
  PendingMultiSigTx,
  SmartWallet,
  WalletSettings,
  WalletTransaction,
  WalletUser,
} from '../types/wallet';

export async function saveUserProfile(user: WalletUser): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, FIRESTORE_COLLECTIONS.USERS, user.uid), user, { merge: true });
}

export async function getUserProfile(uid: string): Promise<WalletUser | null> {
  if (!isFirebaseConfigured || !db || !uid) return null;
  try {
    const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.USERS, uid));
    return snap.exists() ? (snap.data() as WalletUser) : null;
  } catch {
    return null;
  }
}

export async function recordLoginHistory(entry: LoginHistoryEntry): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, FIRESTORE_COLLECTIONS.LOGIN_HISTORY, entry.id), entry);
}

export async function getLoginHistory(userId: string): Promise<LoginHistoryEntry[]> {
  if (!isFirebaseConfigured || !db || !userId) return [];
  try {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.LOGIN_HISTORY),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as LoginHistoryEntry);
  } catch {
    return [];
  }
}

export async function getSmartWallet(walletId: string): Promise<SmartWallet | null> {
  if (!isFirebaseConfigured || !db || !walletId) return null;
  try {
    const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.WALLETS, walletId));
    return snap.exists() ? (snap.data() as SmartWallet) : null;
  } catch {
    return null;
  }
}

export async function saveSmartWallet(wallet: SmartWallet): Promise<void> {
  if (!isFirebaseConfigured || !db || !wallet.id) return;
  await setDoc(doc(db, FIRESTORE_COLLECTIONS.WALLETS, wallet.id), wallet, { merge: true });
}

export async function getTransactions(walletAddress?: string): Promise<WalletTransaction[]> {
  if (!isFirebaseConfigured || !db || !walletAddress) return [];
  try {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.TRANSACTIONS),
      where('walletAddress', '==', walletAddress),
      orderBy('timestamp', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as WalletTransaction);
  } catch {
    return [];
  }
}

export async function saveTransaction(tx: WalletTransaction): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, FIRESTORE_COLLECTIONS.TRANSACTIONS, tx.id), tx, { merge: true });
}

export async function getPendingMultiSigTxs(walletAddress?: string): Promise<PendingMultiSigTx[]> {
  if (!isFirebaseConfigured || !db || !walletAddress) return [];
  try {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.PENDING_TRANSACTIONS),
      where('walletAddress', '==', walletAddress),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as PendingMultiSigTx);
  } catch {
    return [];
  }
}

export async function savePendingMultiSigTx(item: PendingMultiSigTx): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const ref = doc(db, FIRESTORE_COLLECTIONS.PENDING_TRANSACTIONS, item.id);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    await updateDoc(ref, { ...item });
  } else {
    await setDoc(ref, item);
  }
}

export async function getWalletSettings(userId: string): Promise<WalletSettings | null> {
  if (!isFirebaseConfigured || !db || !userId) return null;
  try {
    const snap = await getDoc(doc(db, FIRESTORE_COLLECTIONS.WALLET_SETTINGS, userId));
    return snap.exists() ? (snap.data() as WalletSettings) : null;
  } catch {
    return null;
  }
}

export async function saveWalletSettings(settings: WalletSettings): Promise<void> {
  if (!isFirebaseConfigured || !db || !settings.id) return;
  await setDoc(doc(db, FIRESTORE_COLLECTIONS.WALLET_SETTINGS, settings.id), settings, {
    merge: true,
  });
}
