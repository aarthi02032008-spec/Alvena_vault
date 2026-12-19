import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Filter,
  Search,
} from 'lucide-react';
import { useWallet } from '../contexts/WalletContext';
import { useToast } from '../contexts/ToastContext';
import { exportTransactionsCSV, exportTransactionsPDF } from '../lib/export';
import { PageTransition } from '../components/ui/PageTransition';
import { StatusBadge } from '../components/ui/Badges';
import { formatDateTime, getEtherscanTxUrl, shortenAddress } from '../lib/utils';

export const TransactionsPage: React.FC = () => {
  const { transactions, wallet } = useWallet();
  const { showToast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Confirmed' | 'Pending' | 'Failed'>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      const matchesStatus = statusFilter === 'All' || tx.status === statusFilter;
      const matchesType = typeFilter === 'All' || tx.transactionType === typeFilter;
      const q = searchTerm.trim().toLowerCase();
      const matchesQuery =
        !q ||
        tx.transactionHash.toLowerCase().includes(q) ||
        tx.sender.toLowerCase().includes(q) ||
        tx.receiver.toLowerCase().includes(q) ||
        tx.transactionType.toLowerCase().includes(q) ||
        (tx.note && tx.note.toLowerCase().includes(q));
      return matchesStatus && matchesType && matchesQuery;
    });
  }, [transactions, searchTerm, statusFilter, typeFilter]);

  const handleExportPDF = () => {
    if (filtered.length === 0) {
      showToast('No transactions found.', 'There are no records to export.', 'info');
      return;
    }
    exportTransactionsPDF(filtered, wallet.address || 'wallet');
    showToast('PDF exported', `Downloaded statement with ${filtered.length} records.`, 'success');
  };

  const handleExportCSV = () => {
    if (filtered.length === 0) {
      showToast('No transactions found.', 'There are no records to export.', 'info');
      return;
    }
    exportTransactionsCSV(filtered, wallet.address || 'wallet');
    showToast('CSV downloaded', `Exported ${filtered.length} transactions.`, 'success');
  };

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-alvena-ink">
            Transaction History
          </h1>
          <p className="text-sm text-alvena-muted mt-0.5">
            Live Sepolia blockchain & Firestore ledger with clickable Etherscan hashes
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleExportCSV}
            disabled={filtered.length === 0}
            className="alvena-btn-secondary px-4 py-2.5 text-sm"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#FF6A00]" />
            Download CSV
          </button>
          <button
            onClick={handleExportPDF}
            disabled={filtered.length === 0}
            className="alvena-btn-primary px-4 py-2.5 text-sm"
          >
            <FileText className="w-4 h-4" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="glass-card p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-alvena-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search hash, address, or memo..."
            className="alvena-input pl-10 py-2.5"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-alvena-muted mr-1">
            <Filter className="w-3.5 h-3.5" /> Filter:
          </span>
          {(['All', 'Confirmed', 'Pending', 'Failed'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                statusFilter === status
                  ? 'bg-gradient-to-r from-[#FDB813] to-[#FF6A00] text-white border-transparent shadow-sm'
                  : 'bg-white border-orange-100 text-alvena-muted hover:border-orange-200 hover:text-alvena-ink'
              }`}
            >
              {status}
            </button>
          ))}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-full bg-white border border-orange-200 px-3 py-1.5 text-xs font-semibold text-alvena-ink outline-none focus:border-[#FF9800]"
          >
            <option value="All">All Types</option>
            <option value="Send">Send</option>
            <option value="Receive">Receive</option>
            <option value="Multi-Sig Queue">Multi-Sig Queue</option>
            <option value="Multi-Sig Execute">Multi-Sig Execute</option>
            <option value="Contract Call">Contract Call</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-orange-50/70 border-b border-orange-100 text-[11px] font-bold uppercase tracking-wider text-alvena-muted">
                <th className="py-3.5 px-5">Type / Date</th>
                <th className="py-3.5 px-4">Transaction Hash</th>
                <th className="py-3.5 px-4">Sender → Receiver</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4 text-right">Gas Fee</th>
                <th className="py-3.5 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-orange-100/70 bg-white/70">
              {filtered.map((tx) => {
                const incoming = tx.transactionType === 'Receive';
                return (
                  <tr key={tx.id} className="hover:bg-orange-50/40 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                            incoming
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                              : 'bg-orange-50 border-orange-200 text-[#FF6A00]'
                          }`}
                        >
                          {incoming ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-alvena-ink">{tx.transactionType}</p>
                          <p className="text-[11px] text-alvena-muted">
                            {formatDateTime(tx.timestamp)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <a
                        href={getEtherscanTxUrl(tx.transactionHash)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#C95A00] hover:underline"
                      >
                        {shortenAddress(tx.transactionHash, 10, 6)}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      {tx.note && (
                        <p className="text-[11px] text-alvena-muted mt-0.5 truncate max-w-[200px]">
                          {tx.note}
                        </p>
                      )}
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-alvena-muted">
                      <span className="text-alvena-ink font-medium">{shortenAddress(tx.sender)}</span>
                      <span className="mx-1.5 text-[#FF9800]">→</span>
                      <span className="text-alvena-ink font-medium">{shortenAddress(tx.receiver)}</span>
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-sm font-bold">
                      <span className={incoming ? 'text-emerald-600' : 'text-alvena-ink'}>
                        {incoming ? '+' : '-'}
                        {tx.amount} ETH
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs text-alvena-muted">
                      {tx.gasFee} ETH
                    </td>
                    <td className="py-4 px-5 text-right">
                      <StatusBadge status={tx.status} />
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-16 text-center">
                    <Download className="w-8 h-8 text-orange-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-alvena-ink">No transactions found.</p>
                    <p className="text-xs text-alvena-muted mt-1">
                      {wallet.address
                        ? 'No Sepolia blockchain or Firestore transactions exist for this wallet yet.'
                        : 'Wallet not connected.'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PageTransition>
  );
};
