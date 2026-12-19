import type { EthMarketData, GasTrackerData } from '../types/wallet';
import { fetchLiveGasTracker } from '../lib/web3';

export async function fetchEthMarketData(): Promise<EthMarketData | null> {
  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd&include_24hr_change=true&include_market_cap=true',
      { signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const eth = data?.ethereum;
    if (!eth || typeof eth.usd !== 'number') return null;

    const price = Number(eth.usd);
    const change = typeof eth.usd_24h_change === 'number' ? Number(eth.usd_24h_change.toFixed(2)) : 0;

    return {
      priceUsd: price,
      change24h: change,
      high24h: price,
      low24h: price,
      marketCapBillions:
        typeof eth.usd_market_cap === 'number' ? Number((eth.usd_market_cap / 1e9).toFixed(1)) : 0,
      lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
  } catch {
    return null;
  }
}

export async function fetchGasTrackerData(): Promise<GasTrackerData | null> {
  return fetchLiveGasTracker();
}
