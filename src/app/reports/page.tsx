'use client';

import { useState, useMemo } from 'react';
import { db } from '@/lib/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { formatCurrency } from '@/lib/utils';

type ReportType = 'pnl' | 'balance-sheet';

export default function ReportsPage() {
  const [reportType, setReportType] = useState<ReportType>('pnl');
  const [startDate, setStartDate] = useState('2025-01-01');
  const [endDate, setEndDate] = useState('2025-12-31');

  const transactions = useLiveQuery(() => db.transactions.toArray()) ?? [];
  const accounts = useLiveQuery(() => db.accounts.toArray()) ?? [];
  const chartOfAccounts = useLiveQuery(() => db.chartOfAccounts.toArray()) ?? [];

  const filteredTxns = useMemo(() => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    return transactions.filter(t => {
      const d = new Date(t.date);
      return d >= start && d <= end;
    });
  }, [transactions, startDate, endDate]);

  const expensesByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    const expenseAccounts = new Set(chartOfAccounts.filter(a => a.type === 'Expenses').map(a => a.name));
    filteredTxns.forEach(t => {
      if (t.chartAccountName && expenseAccounts.has(t.chartAccountName)) {
        map[t.chartAccountName] = (map[t.chartAccountName] || 0) + Math.abs(t.cleanedAmount);
      }
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filteredTxns, chartOfAccounts]);

  const revenueByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    const revenueAccounts = new Set(chartOfAccounts.filter(a => a.type === 'Revenue').map(a => a.name));
    filteredTxns.forEach(t => {
      if (t.chartAccountName && revenueAccounts.has(t.chartAccountName)) {
        map[t.chartAccountName] = (map[t.chartAccountName] || 0) + Math.abs(t.cleanedAmount);
      }
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filteredTxns, chartOfAccounts]);

  const totalRevenue = revenueByCategory.reduce((sum, [, amt]) => sum + amt, 0);
  const totalExpenses = expensesByCategory.reduce((sum, [, amt]) => sum + amt, 0);
  const netIncome = totalRevenue - totalExpenses;

  const totalAssets = accounts.filter(a => a.type === 'Bank' || a.type === 'Cash').reduce((s, a) => s + a.currentBalance, 0);
  const totalLiabilities = accounts.filter(a => a.type === 'Credit Card').reduce((s, a) => s + Math.abs(a.currentBalance), 0);
  const equity = totalAssets - totalLiabilities;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <label className="text-gray-600">From:</label>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded text-sm" />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <label className="text-gray-600">To:</label>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded text-sm" />
          </div>
        </div>
      </div>

      <div className="flex gap-2 mb-6">
        <button onClick={() => setReportType('pnl')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${reportType === 'pnl' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
          Profit & Loss
        </button>
        <button onClick={() => setReportType('balance-sheet')}
          className={`px-4 py-2 rounded-lg text-sm font-medium ${reportType === 'balance-sheet' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
          Balance Sheet
        </button>
      </div>

      {reportType === 'pnl' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">Profit & Loss Statement</h2>
            <p className="text-sm text-gray-500">{startDate} to {endDate}</p>
          </div>

          <div className="p-6">
            <div className="mb-8">
              <h3 className="text-sm font-bold text-green-700 uppercase tracking-wide mb-3">Revenue</h3>
              {revenueByCategory.length === 0 ? (
                <p className="text-sm text-gray-400 pl-4">No revenue recorded in this period</p>
              ) : (
                <table className="w-full text-sm">
                  <tbody>
                    {revenueByCategory.map(([name, amount]) => (
                      <tr key={name} className="border-b border-gray-100">
                        <td className="py-2 pl-4 text-gray-700">{name}</td>
                        <td className="py-2 pr-4 text-right font-mono text-gray-900">{formatCurrency(amount)}</td>
                      </tr>
                    ))}
                    <tr className="font-bold">
                      <td className="py-2 pl-4 text-green-700">Total Revenue</td>
                      <td className="py-2 pr-4 text-right font-mono text-green-700">{formatCurrency(totalRevenue)}</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>

            <div className="mb-8">
              <h3 className="text-sm font-bold text-red-700 uppercase tracking-wide mb-3">Expenses</h3>
              {expensesByCategory.length === 0 ? (
                <p className="text-sm text-gray-400 pl-4">No expenses recorded in this period</p>
              ) : (
                <table className="w-full text-sm">
                  <tbody>
                    {expensesByCategory.map(([name, amount]) => (
                      <tr key={name} className="border-b border-gray-100">
                        <td className="py-2 pl-4 text-gray-700">{name}</td>
                        <td className="py-2 pr-4 text-right font-mono text-gray-900">{formatCurrency(amount)}</td>
                      </tr>
                    ))}
                    <tr className="font-bold">
                      <td className="py-2 pl-4 text-red-700">Total Expenses</td>
                      <td className="py-2 pr-4 text-right font-mono text-red-700">{formatCurrency(totalExpenses)}</td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>

            <div className="border-t-2 border-gray-900 pt-3">
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-gray-900">Net Income</span>
                <span className={`text-lg font-bold font-mono ${netIncome >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {formatCurrency(netIncome)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {reportType === 'balance-sheet' && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-bold text-gray-900">Balance Sheet</h2>
            <p className="text-sm text-gray-500">As of {endDate}</p>
          </div>

          <div className="p-6">
            <div className="mb-8">
              <h3 className="text-sm font-bold text-green-700 uppercase tracking-wide mb-3">Assets</h3>
              <table className="w-full text-sm">
                <tbody>
                  {accounts.filter(a => a.type === 'Bank' || a.type === 'Cash').map(a => (
                    <tr key={a.id} className="border-b border-gray-100">
                      <td className="py-2 pl-4 text-gray-700">{a.name}</td>
                      <td className="py-2 pr-4 text-right font-mono text-gray-900">{formatCurrency(a.currentBalance)}</td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td className="py-2 pl-4 text-green-700">Total Assets</td>
                    <td className="py-2 pr-4 text-right font-mono text-green-700">{formatCurrency(totalAssets)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mb-8">
              <h3 className="text-sm font-bold text-red-700 uppercase tracking-wide mb-3">Liabilities</h3>
              <table className="w-full text-sm">
                <tbody>
                  {accounts.filter(a => a.type === 'Credit Card').map(a => (
                    <tr key={a.id} className="border-b border-gray-100">
                      <td className="py-2 pl-4 text-gray-700">{a.name}</td>
                      <td className="py-2 pr-4 text-right font-mono text-gray-900">{formatCurrency(Math.abs(a.currentBalance))}</td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td className="py-2 pl-4 text-red-700">Total Liabilities</td>
                    <td className="py-2 pr-4 text-right font-mono text-red-700">{formatCurrency(totalLiabilities)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mb-8">
              <h3 className="text-sm font-bold text-purple-700 uppercase tracking-wide mb-3">Equity</h3>
              <table className="w-full text-sm">
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="py-2 pl-4 text-gray-700">Retained Earnings / Net Position</td>
                    <td className="py-2 pr-4 text-right font-mono text-gray-900">{formatCurrency(equity)}</td>
                  </tr>
                  <tr className="font-bold">
                    <td className="py-2 pl-4 text-purple-700">Total Equity</td>
                    <td className="py-2 pr-4 text-right font-mono text-purple-700">{formatCurrency(equity)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="border-t-2 border-gray-900 pt-3">
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-gray-900">Total Liabilities + Equity</span>
                <span className="text-lg font-bold font-mono text-gray-900">
                  {formatCurrency(totalLiabilities + equity)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
