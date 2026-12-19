import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { WalletTransaction } from '../types/wallet';
import { formatDateTime, shortenAddress } from './utils';

export function exportTransactionsCSV(transactions: WalletTransaction[], walletAddress: string) {
  const headers = [
    'Date',
    'Type',
    'Status',
    'Amount (ETH)',
    'Gas Fee (ETH)',
    'Sender',
    'Receiver',
    'Network',
    'Transaction Hash',
  ];

  const rows = transactions.map((tx) => [
    formatDateTime(tx.timestamp),
    tx.transactionType,
    tx.status,
    tx.amount,
    tx.gasFee,
    tx.sender,
    tx.receiver,
    tx.network,
    tx.transactionHash,
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `alvena-transactions-${shortenAddress(walletAddress, 6, 4)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTransactionsPDF(transactions: WalletTransaction[], walletAddress: string) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  // Header brand bar
  doc.setFillColor(255, 152, 0);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 64, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('ALVENA Smart Contract Wallet', 40, 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(
    `Transaction Statement  |  Wallet: ${walletAddress}  |  Network: Sepolia Testnet  |  Generated: ${new Date().toLocaleString()}`,
    40,
    50
  );

  autoTable(doc, {
    startY: 84,
    head: [['Date', 'Type', 'Amount (ETH)', 'Gas (ETH)', 'Sender', 'Receiver', 'Status', 'Tx Hash']],
    body: transactions.map((tx) => [
      formatDateTime(tx.timestamp),
      tx.transactionType,
      tx.amount,
      tx.gasFee,
      shortenAddress(tx.sender),
      shortenAddress(tx.receiver),
      tx.status,
      shortenAddress(tx.transactionHash, 10, 6),
    ]),
    styles: {
      fontSize: 8.5,
      cellPadding: 7,
      textColor: [26, 22, 18],
    },
    headStyles: {
      fillColor: [255, 106, 0],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    alternateRowStyles: {
      fillColor: [255, 249, 240],
    },
    margin: { left: 40, right: 40 },
  });

  doc.save(`alvena-statement-${shortenAddress(walletAddress, 6, 4)}.pdf`);
}
