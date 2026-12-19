import { ethers } from 'ethers';
import { ALVENA_MULTISIG_ABI } from './contractAbi';
import type { GasTrackerData, PendingMultiSigTx, WalletOwner, WalletTransaction } from '../types/wallet';

export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_CHAIN_HEX = '0xaa36a7';
export const SEPOLIA_RPC_URL =
  import.meta.env.VITE_SEPOLIA_RPC_URL || 'https://ethereum-sepolia-rpc.publicnode.com';

export const DEPLOYED_MULTISIG_ADDRESS = (
  import.meta.env.VITE_ALVENA_MULTISIG_ADDRESS || ''
).trim();

const ETHERSCAN_API_KEY = (import.meta.env.VITE_ETHERSCAN_API_KEY || '').trim();

export const SEPOLIA_NETWORK_PARAMS = {
  chainId: SEPOLIA_CHAIN_HEX,
  chainName: 'Sepolia Testnet',
  nativeCurrency: {
    name: 'Sepolia Ether',
    symbol: 'ETH',
    decimals: 18,
  },
  rpcUrls: [SEPOLIA_RPC_URL],
  blockExplorerUrls: ['https://sepolia.etherscan.io'],
};

export function isValidEthereumAddress(address: string): boolean {
  try {
    return ethers.isAddress(address.trim());
  } catch {
    return false;
  }
}

export function normalizeAddress(address: string): string {
  try {
    return ethers.getAddress(address.trim());
  } catch {
    return address.trim();
  }
}

export function hasMetaMask(): boolean {
  return typeof window !== 'undefined' && Boolean(window.ethereum);
}

export function getReadProvider(): ethers.Provider {
  return new ethers.JsonRpcProvider(SEPOLIA_RPC_URL, SEPOLIA_CHAIN_ID);
}

export async function switchToSepoliaNetwork(): Promise<void> {
  if (!window.ethereum) {
    throw new Error('MetaMask is not installed in this browser.');
  }

  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: SEPOLIA_CHAIN_HEX }],
    });
  } catch (err: unknown) {
    const error = err as { code?: number };
    if (error?.code === 4902) {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [SEPOLIA_NETWORK_PARAMS],
      });
    } else {
      throw err;
    }
  }
}

export async function getConnectedMetaMaskAccount(): Promise<{
  address: string;
  chainId: number;
} | null> {
  if (!window.ethereum) return null;
  try {
    const accounts = (await window.ethereum.request({ method: 'eth_accounts' })) as string[];
    if (!accounts || accounts.length === 0) return null;
    const provider = new ethers.BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();
    return {
      address: ethers.getAddress(accounts[0]),
      chainId: Number(network.chainId),
    };
  } catch {
    return null;
  }
}

export async function connectMetaMaskWallet(): Promise<{
  address: string;
  chainId: number;
  balanceEth: number | null;
  nonce: number;
}> {
  if (!window.ethereum) {
    throw new Error('MetaMask extension not detected. Please install MetaMask to connect.');
  }

  const provider = new ethers.BrowserProvider(window.ethereum);
  const accounts = (await provider.send('eth_requestAccounts', [])) as string[];
  if (!accounts || accounts.length === 0) {
    throw new Error('No wallet account was selected.');
  }

  try {
    await switchToSepoliaNetwork();
  } catch {
    // User declined switch; UI reflects actual chainId
  }

  const updatedProvider = new ethers.BrowserProvider(window.ethereum);
  const network = await updatedProvider.getNetwork();
  const address = ethers.getAddress(accounts[0]);
  const [balanceWei, nonce] = await Promise.all([
    updatedProvider.getBalance(address),
    updatedProvider.getTransactionCount(address),
  ]);

  return {
    address,
    chainId: Number(network.chainId),
    balanceEth: Number(ethers.formatEther(balanceWei)),
    nonce,
  };
}

export async function fetchSepoliaBalance(address: string): Promise<number | null> {
  if (!isValidEthereumAddress(address)) return null;
  try {
    const rpcProvider = getReadProvider();
    const balanceWei = await rpcProvider.getBalance(address);
    return Number(ethers.formatEther(balanceWei));
  } catch {
    if (window.ethereum) {
      try {
        const browserProvider = new ethers.BrowserProvider(window.ethereum);
        const balanceWei = await browserProvider.getBalance(address);
        return Number(ethers.formatEther(balanceWei));
      } catch {
        return null;
      }
    }
    return null;
  }
}

export async function fetchAccountNonce(address: string): Promise<number | null> {
  if (!isValidEthereumAddress(address)) return null;
  try {
    const rpcProvider = getReadProvider();
    return await rpcProvider.getTransactionCount(address);
  } catch {
    return null;
  }
}

export async function fetchLiveGasTracker(): Promise<GasTrackerData | null> {
  try {
    const provider = getReadProvider();
    const feeData = await provider.getFeeData();
    const rawGas = feeData.gasPrice ?? feeData.maxFeePerGas;
    if (!rawGas) return null;

    const baseGwei = Number(ethers.formatUnits(rawGas, 'gwei'));
    const priorityGwei = feeData.maxPriorityFeePerGas
      ? Number(ethers.formatUnits(feeData.maxPriorityFeePerGas, 'gwei'))
      : 0;

    const standard = Number(baseGwei.toFixed(2));
    const slow = Number(Math.max(0.01, baseGwei * 0.85).toFixed(2));
    const fast = Number((baseGwei + Math.max(priorityGwei, baseGwei * 0.25)).toFixed(2));

    return {
      baseFeeGwei: Number(baseGwei.toFixed(2)),
      slowGwei: slow,
      standardGwei: standard,
      fastGwei: fast,
      lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      congestion: standard < 15 ? 'Low' : standard < 30 ? 'Moderate' : 'High',
    };
  } catch {
    return null;
  }
}

export async function estimateEthTransferGas(
  from: string,
  to: string,
  amountEth: string
): Promise<{
  gasLimit: string;
  gasPriceGwei: number;
  estimatedFeeEth: string;
} | null> {
  if (!isValidEthereumAddress(from) || !isValidEthereumAddress(to) || Number(amountEth) <= 0) {
    return null;
  }
  try {
    const provider = getReadProvider();
    const feeData = await provider.getFeeData();
    const gasPriceWei = feeData.gasPrice ?? feeData.maxFeePerGas;
    if (!gasPriceWei) return null;

    const gasLimitBig = await provider.estimateGas({
      from,
      to,
      value: ethers.parseEther(amountEth),
    });

    const totalFeeWei = gasLimitBig * gasPriceWei;
    return {
      gasLimit: gasLimitBig.toString(),
      gasPriceGwei: Number(Number(ethers.formatUnits(gasPriceWei, 'gwei')).toFixed(2)),
      estimatedFeeEth: Number(ethers.formatEther(totalFeeWei)).toFixed(6),
    };
  } catch {
    return null;
  }
}

export async function sendEthOnChain(
  to: string,
  amountEth: string
): Promise<{
  hash: string;
  gasFeeEth: string;
  blockNumber?: number;
  status: 'Confirmed' | 'Failed';
}> {
  if (!window.ethereum) {
    throw new Error('MetaMask is required to sign and broadcast transactions on Sepolia.');
  }

  await switchToSepoliaNetwork();
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const tx = await signer.sendTransaction({
    to: ethers.getAddress(to),
    value: ethers.parseEther(amountEth),
  });

  const receipt = await tx.wait(1);
  const gasUsed = receipt?.gasUsed ?? 0n;
  const gasPrice = receipt?.gasPrice ?? tx.gasPrice ?? 0n;

  return {
    hash: tx.hash,
    gasFeeEth: Number(ethers.formatEther(gasUsed * gasPrice)).toFixed(6),
    blockNumber: receipt?.blockNumber,
    status: receipt?.status === 0 ? 'Failed' : 'Confirmed',
  };
}

export async function fetchSepoliaBlockchainTransactions(
  address: string
): Promise<WalletTransaction[]> {
  if (!isValidEthereumAddress(address)) return [];

  const endpoints = [
    ETHERSCAN_API_KEY
      ? `https://api-sepolia.etherscan.io/api?module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&page=1&offset=50&sort=desc&apikey=${ETHERSCAN_API_KEY}`
      : null,
    `https://eth-sepolia.blockscout.com/api?module=account&action=txlist&address=${address}&sort=desc`,
  ].filter(Boolean) as string[];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
      if (!res.ok) continue;
      const json = (await res.json()) as {
        status?: string;
        result?: Array<{
          hash: string;
          from: string;
          to: string;
          value: string;
          gasUsed: string;
          gasPrice: string;
          timeStamp: string;
          isError?: string;
          txreceipt_status?: string;
          blockNumber?: string;
          input?: string;
        }>;
      };

      if (!Array.isArray(json.result) || json.result.length === 0) continue;

      const lower = address.toLowerCase();
      return json.result.slice(0, 50).map((item) => {
        const valueEth = Number(ethers.formatEther(BigInt(item.value || '0'))).toFixed(4);
        const feeWei = BigInt(item.gasUsed || '0') * BigInt(item.gasPrice || '0');
        const gasFeeEth = Number(ethers.formatEther(feeWei)).toFixed(6);
        const isIncoming = item.to?.toLowerCase() === lower && item.from?.toLowerCase() !== lower;
        const isContractCall = Boolean(item.input && item.input !== '0x' && item.input.length > 2);
        const failed = item.isError === '1' || item.txreceipt_status === '0';

        return {
          id: `chain-${item.hash}`,
          walletAddress: address,
          transactionHash: item.hash,
          amount: valueEth,
          gasFee: gasFeeEth,
          timestamp: new Date(Number(item.timeStamp) * 1000).toISOString(),
          status: failed ? 'Failed' : 'Confirmed',
          network: 'Sepolia Testnet',
          sender: item.from || '',
          receiver: item.to || '',
          transactionType: isIncoming ? 'Receive' : isContractCall ? 'Contract Call' : 'Send',
          blockNumber: item.blockNumber ? Number(item.blockNumber) : undefined,
          usdValue: null,
        } as WalletTransaction;
      });
    } catch {
      continue;
    }
  }

  return [];
}

export async function fetchMultiSigContractState(
  contractAddress: string,
  connectedAddress?: string
): Promise<{
  owners: WalletOwner[];
  threshold: number;
  pendingTxs: PendingMultiSigTx[];
  txCount: number;
} | null> {
  if (!isValidEthereumAddress(contractAddress)) return null;

  try {
    const provider = getReadProvider();
    const contract = new ethers.Contract(contractAddress, ALVENA_MULTISIG_ABI, provider);

    const [ownerAddresses, requiredBig, txCountBig] = await Promise.all([
      contract.getOwners() as Promise<string[]>,
      contract.numConfirmationsRequired() as Promise<bigint>,
      contract.getTransactionCount() as Promise<bigint>,
    ]);

    const threshold = Number(requiredBig);
    const txCount = Number(txCountBig);

    const owners: WalletOwner[] = ownerAddresses.map((addr) => ({
      address: ethers.getAddress(addr),
      name:
        connectedAddress && addr.toLowerCase() === connectedAddress.toLowerCase()
          ? 'Connected Signer (You)'
          : 'Contract Owner',
      role: 'Owner',
      addedAt: '',
    }));

    const pendingTxs: PendingMultiSigTx[] = [];
    for (let i = txCount - 1; i >= 0 && pendingTxs.length < 50; i--) {
      const tx = (await contract.transactions(i)) as [string, bigint, string, boolean, bigint];
      const [to, value, data, executed, numConfirmationsBig] = tx;
      const numConfirmations = Number(numConfirmationsBig);

      const approvals: string[] = [];
      let confirmedByCurrent = false;
      for (const ownerAddr of ownerAddresses) {
        try {
          const confirmed = (await contract.isConfirmed(i, ownerAddr)) as boolean;
          if (confirmed) {
            approvals.push(ethers.getAddress(ownerAddr));
            if (connectedAddress && ownerAddr.toLowerCase() === connectedAddress.toLowerCase()) {
              confirmedByCurrent = true;
            }
          }
        } catch {
          // ignore per-owner check failure
        }
      }

      const status = executed
        ? 'Executed'
        : numConfirmations >= threshold
        ? 'Ready to Execute'
        : numConfirmations > 0
        ? 'Pending Approval'
        : 'Queued';

      pendingTxs.push({
        id: `onchain-${contractAddress}-${i}`,
        txIndex: i,
        walletAddress: contractAddress,
        nonce: i,
        sender: contractAddress,
        receiver: ethers.getAddress(to),
        amount: Number(ethers.formatEther(value)).toFixed(4),
        data,
        description: `On-Chain Proposal #${i}`,
        estimatedGasEth: null,
        approvals,
        numConfirmations,
        rejections: [],
        threshold,
        status,
        createdAt: '',
        isOnChain: true,
        confirmedByCurrent,
      });
    }

    return { owners, threshold, pendingTxs, txCount };
  } catch {
    return null;
  }
}

export async function submitMultiSigOnChain(
  contractAddress: string,
  to: string,
  amountEth: string,
  data = '0x'
): Promise<{ hash: string; blockNumber?: number }> {
  if (!window.ethereum) throw new Error('MetaMask is required to submit a multi-sig proposal.');
  await switchToSepoliaNetwork();
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const contract = new ethers.Contract(contractAddress, ALVENA_MULTISIG_ABI, signer);
  const tx = await contract.submitTransaction(
    ethers.getAddress(to),
    ethers.parseEther(amountEth),
    data || '0x'
  );
  const receipt = await tx.wait(1);
  return { hash: tx.hash, blockNumber: receipt?.blockNumber };
}

export async function confirmMultiSigOnChain(
  contractAddress: string,
  txIndex: number
): Promise<{ hash: string }> {
  if (!window.ethereum) throw new Error('MetaMask is required to confirm a proposal.');
  await switchToSepoliaNetwork();
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const contract = new ethers.Contract(contractAddress, ALVENA_MULTISIG_ABI, signer);
  const tx = await contract.confirmTransaction(txIndex);
  await tx.wait(1);
  return { hash: tx.hash };
}

export async function revokeMultiSigOnChain(
  contractAddress: string,
  txIndex: number
): Promise<{ hash: string }> {
  if (!window.ethereum) throw new Error('MetaMask is required to revoke a confirmation.');
  await switchToSepoliaNetwork();
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const contract = new ethers.Contract(contractAddress, ALVENA_MULTISIG_ABI, signer);
  const tx = await contract.revokeConfirmation(txIndex);
  await tx.wait(1);
  return { hash: tx.hash };
}

export async function executeMultiSigOnChain(
  contractAddress: string,
  txIndex: number
): Promise<{ hash: string; blockNumber?: number }> {
  if (!window.ethereum) throw new Error('MetaMask is required to execute a proposal.');
  await switchToSepoliaNetwork();
  const provider = new ethers.BrowserProvider(window.ethereum);
  const signer = await provider.getSigner();
  const contract = new ethers.Contract(contractAddress, ALVENA_MULTISIG_ABI, signer);
  const tx = await contract.executeTransaction(txIndex);
  const receipt = await tx.wait(1);
  return { hash: tx.hash, blockNumber: receipt?.blockNumber };
}
