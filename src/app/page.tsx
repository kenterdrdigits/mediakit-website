'use client';

import { useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/lib/db';
import { seedDemoData } from '@/lib/seed';
import { formatCurrency } from '@/lib/utils';
import {
  DollarSign,
  CreditCard,
  TrendingUp,
  AlertCircle,
  Loader2,
} from 'lucide-react';

export default function DashboardPage() {
  useEffect(() => {
    seedDemoData();
  }, []);

  const accounts = useLiveQuery(() => db.accounts.toArray(), [], []);
  const transactions = useLiveQuery(() => db.transactions.toArray(), [], []);

  const isLoading = accounts.length === 0 && transactions.length === 0;

  // --------------- Summary metrics ---------------
  const totalAssets = useMemo(
    () =>
      accounts
        .filter((a) => a.type === 'Bank' || a.type === 'Cash')
        .reduce((sum, a) => sum + a.currentBalance, 0),
    [accounts],
  );

  const totalLiabilities = useMemo(
    () =>
      Math.abs(
        accounts
          .filter((a) => a.type === 'Credit Card')
          .reduce((sum, a) => sum + a.currentBalance, 0),
      ),
    [accounts],
  );

  const netPosition = totalAssets - totalLiabilities;

  const unreconciledCount = useMemo(
    () => transactions.filter((t) => !t.reconciled).length,
    [transactions],
  );

  // --------------- Recent transactions ---------------
  const recentTransactions = useMemo(() => {
    const sorted = [...transactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
    return sorted.slice(0, 10);
  }, [transactions]);

  const accountMap = useMemo(() => {
    const map: Record<string, string> = {};
    accounts.forEach((a) => {
      if (a.id !== undefined) map[a.id] = a.name;
    });
    return map;
  }, [accounts]);

  // --------------- Expense breakdown ---------------
  const expenseBreakdown = useMemo(() => {
    const grouped: Record<string, number> = {};
    transactions.forEach((t) => {
      if (t.type === 'debit' && t.chartAccountName) {
        grouped[t.chartAccountName] =
          (grouped[t.chartAccountName] || 0) + Math.abs(t.cleanedAmount ?? t.amount);
      }
    });
    const sorted = Object.entries(grouped)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
    const max = sorted.length > 0 ? sorted[0].total : 1;
    return sorted.map((item) => ({ ...item, pct: (item.total / max) * 100 }));
  }, [transactions]);

  // --------------- Loading state ---------------
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Page header */}
        <h1 className="mb-8 text-2xl font-bold text-gray-900">Dashboard</h1>

        {/* ============ Summary Cards ============ */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            title="Total Assets"
            value={formatCurrency(totalAssets)}
            icon={<DollarSign className="h-5 w-5 text-blue-600" />}
          />
          <SummaryCard
            title="Total Liabilities"
            value={formatCurrency(totalLiabilities)}
            icon={<CreditCard className="h-5 w-5 text-blue-600" />}
          />
          <SummaryCard
            title="Net Position"
            value={formatCurrency(netPosition)}
            icon={<TrendingUp className="h-5 w-5 text-blue-600" />}
            valueClassName={netPosition >= 0 ? 'text-green-600' : 'text-red-600'}
          />
          <SummaryCard
            title="Unreconciled"
            value={String(unreconciledCount)}
            icon={<AlertCircle className="h-5 w-5 text-blue-600" />}
          />
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* ============ Account Balances ============ */}
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Account Balances
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs font-medium uppercase tracking-wide text-gray-500">
                    <th className="pb-3 pr-4">Account</th>
                    <th className="pb-3 pr-4">Type</th>
                    <th className="pb-3 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {accounts.map((account) => (
                    <tr
                      key={account.id}
                      className="border-b border-gray-100 last:border-0"
                    >
                      <td className="py-3 pr-4 font-medium text-gray-900">
                        {account.name}
                      </td>
                      <td className="py-3 pr-4 text-gray-500">{account.type}</td>
                      <td
                        className={`py-3 text-right font-medium ${
                          account.currentBalance >= 0
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {formatCurrency(account.currentBalance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* ============ Expense Breakdown ============ */}
          <section className="rounded-lg bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Expense Breakdown
            </h2>
            {expenseBreakdown.length === 0 ? (
              <p className="text-sm text-gray-400">No expense data yet.</p>
            ) : (
              <div className="space-y-3">
                {expenseBreakdown.map((item) => (
                  <div key={item.name}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="truncate font-medium text-gray-700">
                        {item.name}
                      </span>
                      <span className="ml-2 shrink-0 text-gray-500">
                        {formatCurrency(item.total)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* ============ Recent Transactions ============ */}
        <section className="mt-8 rounded-lg bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            Recent Transactions
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs font-medium uppercase tracking-wide text-gray-500">
                  <th className="pb-3 pr-4">Date</th>
                  <th className="pb-3 pr-4">Description</th>
                  <th className="pb-3 pr-4">Vendor</th>
                  <th className="pb-3 pr-4">Account</th>
                  <th className="pb-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className="border-b border-gray-100 last:border-0"
                  >
                    <td className="whitespace-nowrap py-3 pr-4 text-gray-500">
                      {new Date(tx.date).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-4 font-medium text-gray-900">
                      {tx.description}
                    </td>
                    <td className="py-3 pr-4 text-gray-500">
                      {tx.vendor || '\u2014'}
                    </td>
                    <td className="py-3 pr-4 text-gray-500">
                      {accountMap[tx.accountId] || '\u2014'}
                    </td>
                    <td
                      className={`whitespace-nowrap py-3 text-right font-medium ${
                        tx.type === 'credit' ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {tx.type === 'debit' ? '-' : '+'}
                      {formatCurrency(Math.abs(tx.amount))}
                    </td>
                  </tr>
                ))}
                {recentTransactions.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-6 text-center text-sm text-gray-400"
                    >
                      No transactions yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

// --------------- Sub-components ---------------

function SummaryCard({
  title,
  value,
  icon,
  valueClassName = 'text-gray-900',
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-start gap-4 rounded-lg bg-white p-5 shadow-sm">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <p className={`mt-1 text-xl font-semibold ${valueClassName}`}>{value}</p>
      </div>
    </div>
  );
}
