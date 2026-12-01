import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { CoreTransaction, formatINR, getCategoryMeta } from '../core';

export async function exportIncomeStatementPdf(params: {
  userName: string;
  phone: string;
  occupation: string;
  transactions: CoreTransaction[];
  months?: number;
}): Promise<string> {
  const months = params.months ?? 3;
  const cutoff = new Date();
  cutoff.setMonth(cutoff.getMonth() - months);
  const cutoffIso = cutoff.toISOString();

  const filtered = params.transactions.filter((tx) => tx.occurredAt >= cutoffIso);
  let totalIncome = 0;
  let totalExpense = 0;
  const byCategory = new Map<string, { type: string; totalPaise: number; count: number }>();

  for (const tx of filtered) {
    if (tx.type === 'income') totalIncome += tx.amountPaise;
    else totalExpense += tx.amountPaise;
    const entry = byCategory.get(tx.category) ?? { type: tx.type, totalPaise: 0, count: 0 };
    entry.totalPaise += tx.amountPaise;
    entry.count += 1;
    byCategory.set(tx.category, entry);
  }

  const netSavings = totalIncome - totalExpense;
  const categoryRowsHtml = Array.from(byCategory.entries())
    .map(([catId, info]) => {
      const meta = getCategoryMeta(catId as CoreTransaction['category']);
      return `
        <tr>
          <td>${meta.id.replace(/_/g, ' ')}</td>
          <td>${info.type.toUpperCase()}</td>
          <td>${info.count}</td>
          <td style="text-align:right;font-weight:bold;">${formatINR(info.totalPaise)}</td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: Helvetica, Arial, sans-serif; padding: 24px; color: #111827; }
          h1 { color: #0D5C63; margin-bottom: 4px; }
          .sub { color: #4B5563; font-size: 13px; margin-bottom: 20px; }
          .grid { display: flex; gap: 12px; margin-bottom: 24px; }
          .box { flex: 1; border: 1px solid #D1DCE0; border-radius: 8px; padding: 12px; }
          .box-label { font-size: 11px; color: #4B5563; text-transform: uppercase; }
          .box-val { font-size: 20px; font-weight: bold; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          th, td { border-bottom: 1px solid #E5E7EB; padding: 8px; font-size: 13px; text-align: left; }
          th { background: #F4F7F8; color: #0D5C63; }
          .footer { margin-top: 28px; font-size: 11px; color: #6B7280; }
        </style>
      </head>
      <body>
        <h1>ArthSaathi — Self-Reported Income Statement</h1>
        <div class="sub">
          Name: ${params.userName || 'ArthSaathi User'} | Phone: ${params.phone || '-'} |
          Work: ${params.occupation} | Period: Last ${months} months
        </div>
        <div class="grid">
          <div class="box">
            <div class="box-label">Total Earnings</div>
            <div class="box-val" style="color:#0E6B47;">${formatINR(totalIncome)}</div>
          </div>
          <div class="box">
            <div class="box-label">Total Expenses</div>
            <div class="box-val" style="color:#B91C1C;">${formatINR(totalExpense)}</div>
          </div>
          <div class="box">
            <div class="box-label">Net Surplus</div>
            <div class="box-val" style="color:#0D5C63;">${formatINR(netSavings)}</div>
          </div>
        </div>
        <h3>Category Breakdown (${filtered.length} entries)</h3>
        <table>
          <thead>
            <tr><th>Category</th><th>Type</th><th>Entries</th><th style="text-align:right;">Total</th></tr>
          </thead>
          <tbody>
            ${categoryRowsHtml || '<tr><td colspan="4">No transactions recorded in this period.</td></tr>'}
          </tbody>
        </table>
        <div class="footer">
          Generated on ${new Date().toISOString().slice(0, 10)} by ArthSaathi (Offline-First Financial Ledger).
        </div>
      </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Share ArthSaathi Income Statement',
    });
  }
  return uri;
}
