'use client';

import { useState, useMemo } from 'react';
import { db, type Reconciliation, type Transaction } from '@/lib/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { formatCurrency, formatDate, formatDateInput } from '@/lib/utils';

export default function ReconciliationPage() {
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [showNewForm, setShowNewForm] = useState(false);
  const [formData, setFormData] = useState({
    period: '',
    statementDate: formatDateInput(new Date()),
    previousBalance: 0,
    payments: 0,
    charges: 0,
    fees: 0,
    interest: 0,
    newBalance: 0,
  });

  const accounts = useLiveQuery(() => db.accounts.where('isActive').equals(1).toArray(), []) ?? [];

  const reconciliations: Reconciliation[] = useLiveQuery(
    async () => {
      if (!selectedAccountId) return [];
      return db.reconciliations.where('accountId').equals(selectedAccountId).toArray();
    },
    [selectedAccountId],
    []
  );

  const allTransactions: Transaction[] = useLiveQuery(
    async () => {
      if (!selectedAccountId) return [];
      return db.transactions.where('accountId').equals(selectedAccountId).toArray();
    },
    [selectedAccountId],
    []
  );

  const unreconciledTransactions = useMemo(
    () => allTransactions.filter((t) => !t.reconciled).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [allTransactions]
  );

  const reconciledCount = useMemo(
    () => allTransactions.filter((t) => t.reconciled).length,
    [allTransactions]
  );

  const sortedReconciliations = useMemo(
    () => [...reconciliations].sort((a, b) => new Date(a.statementDate).getTime() - new Date(b.statementDate).getTime()),
    [reconciliations]
  );

  // Auto-calculate in-excel balance for the form period
  const inExcelBalance = useMemo(() => {
    if (!formData.period || !selectedAccountId) return 0;
    const matching = allTransactions.filter(
      (t) => t.statementPeriod?.toLowerCase() === formData.period.toLowerCase()
    );
    return matching.reduce((sum, t) => sum + t.cleanedAmount, 0);
  }, [allTransactions, formData.period, selectedAccountId]);

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);

  // Running totals for unreconciled transactions
  const unreconciledTotals = useMemo(() => {
    const debits = unreconciledTransactions
      .filter((t) => t.type === 'debit')
      .reduce((sum, t) => sum + Math.abs(t.cleanedAmount), 0);
    const credits = unreconciledTransactions
      .filter((t) => t.type === 'credit')
      .reduce((sum, t) => sum + Math.abs(t.cleanedAmount), 0);
    return { debits, credits, net: credits - debits, count: unreconciledTransactions.length };
  }, [unreconciledTransactions]);

  async function handleCreateReconciliation(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAccountId) return;

    const variance = formData.newBalance - inExcelBalance;

    await db.reconciliations.add({
      accountId: selectedAccountId,
      period: formData.period,
      statementDate: new Date(formData.statementDate),
      previousBalance: formData.previousBalance,
      payments: formData.payments,
      charges: formData.charges,
      fees: formData.fees,
      interest: formData.interest,
      newBalance: formData.newBalance,
      inExcelBalance,
      variance,
      isReconciled: false,
      createdAt: new Date(),
    });

    setFormData({
      period: '',
      statementDate: formatDateInput(new Date()),
      previousBalance: 0,
      payments: 0,
      charges: 0,
      fees: 0,
      interest: 0,
      newBalance: 0,
    });
    setShowNewForm(false);
  }

  async function handleToggleReconciled(transactionId: number, currentValue: boolean) {
    await db.transactions.update(transactionId, { reconciled: !currentValue });
  }

  async function handleMarkPeriodReconciled(rec: Reconciliation) {
    if (rec.id === undefined) return;
    await db.reconciliations.update(rec.id, { isReconciled: true });
  }

  async function handleRecalculateInExcel(rec: Reconciliation) {
    if (rec.id === undefined || !rec.period) return;
    const matching = allTransactions.filter(
      (t) => t.statementPeriod?.toLowerCase() === rec.period.toLowerCase()
    );
    const newInExcel = matching.reduce((sum, t) => sum + t.cleanedAmount, 0);
    const newVariance = rec.newBalance - newInExcel;
    await db.reconciliations.update(rec.id, {
      inExcelBalance: newInExcel,
      variance: newVariance,
    });
  }

  function getStatusIcon(rec: Reconciliation) {
    if (rec.isReconciled) {
      return (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-100 text-green-600" title="Reconciled">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </span>
      );
    }
    if (rec.variance !== 0) {
      return (
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-yellow-100 text-yellow-600" title="Variance exists">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M12 3l9.66 16.59a1 1 0 01-.87 1.41H3.21a1 1 0 01-.87-1.41L12 3z" />
          </svg>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 text-gray-400" title="Incomplete">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <circle cx="12" cy="12" r="9" />
        </svg>
      </span>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bank Reconciliation</h1>
        <p className="text-sm text-gray-500 mt-1">
          Compare statement balances with recorded transactions to identify discrepancies.
        </p>
      </div>

      {/* Account Selector */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Select Account</label>
        {accounts.length === 0 ? (
          <p className="text-sm text-gray-400 italic">No active accounts found. Add accounts first.</p>
        ) : (
          <div className="flex items-center gap-3">
            <select
              className="block w-full max-w-md rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              value={selectedAccountId ?? ''}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : null;
                setSelectedAccountId(val);
                setShowNewForm(false);
              }}
            >
              <option value="">-- Choose an account --</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.type})
                </option>
              ))}
            </select>
            {selectedAccount && (
              <span className="text-sm text-gray-500">
                Balance: <span className="font-mono font-medium text-gray-800">{formatCurrency(selectedAccount.currentBalance)}</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main Content */}
      {selectedAccountId && (
        <>
          {/* Reconciliation Periods Table */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-800">Reconciliation Periods</h2>
              <button
                onClick={() => setShowNewForm(!showNewForm)}
                className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                New Period
              </button>
            </div>

            {/* New Reconciliation Form */}
            {showNewForm && (
              <form onSubmit={handleCreateReconciliation} className="px-4 py-4 bg-blue-50 border-b border-blue-100">
                <h3 className="text-sm font-semibold text-blue-900 mb-3">Add Reconciliation Period</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Period Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. jan 25"
                      className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={formData.period}
                      onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Statement Date</label>
                    <input
                      type="date"
                      required
                      className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={formData.statementDate}
                      onChange={(e) => setFormData({ ...formData, statementDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Previous Balance</label>
                    <input
                      type="number"
                      step="0.01"
                      className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm font-mono text-right focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={formData.previousBalance}
                      onChange={(e) => setFormData({ ...formData, previousBalance: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Payments / Credits</label>
                    <input
                      type="number"
                      step="0.01"
                      className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm font-mono text-right focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={formData.payments}
                      onChange={(e) => setFormData({ ...formData, payments: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">New Charges</label>
                    <input
                      type="number"
                      step="0.01"
                      className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm font-mono text-right focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={formData.charges}
                      onChange={(e) => setFormData({ ...formData, charges: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Fees</label>
                    <input
                      type="number"
                      step="0.01"
                      className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm font-mono text-right focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={formData.fees}
                      onChange={(e) => setFormData({ ...formData, fees: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">Interest Charged</label>
                    <input
                      type="number"
                      step="0.01"
                      className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm font-mono text-right focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={formData.interest}
                      onChange={(e) => setFormData({ ...formData, interest: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1">New Balance (Statement)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      className="block w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm font-mono text-right focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      value={formData.newBalance}
                      onChange={(e) => setFormData({ ...formData, newBalance: parseFloat(e.target.value) || 0 })}
                    />
                  </div>
                </div>

                {/* Auto-calculated fields */}
                <div className="flex items-center gap-6 mb-3 text-sm">
                  <div>
                    <span className="text-gray-500">In-Excel Balance:</span>{' '}
                    <span className="font-mono font-medium text-gray-800">{formatCurrency(inExcelBalance)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Variance:</span>{' '}
                    <span
                      className={`font-mono font-medium ${
                        formData.newBalance - inExcelBalance === 0
                          ? 'text-green-700'
                          : 'text-red-700'
                      }`}
                    >
                      {formatCurrency(formData.newBalance - inExcelBalance)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
                  >
                    Save Period
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewForm(false)}
                    className="rounded-md border border-gray-300 bg-white px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* Reconciliation Table */}
            {sortedReconciliations.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <p className="text-sm text-gray-400">No reconciliation periods yet for this account.</p>
                <p className="text-xs text-gray-400 mt-1">Click &quot;New Period&quot; to begin reconciling.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <th className="px-4 py-2.5 w-8"></th>
                      <th className="px-4 py-2.5">Period</th>
                      <th className="px-4 py-2.5">Stmt Date</th>
                      <th className="px-4 py-2.5 text-right">Prev Balance</th>
                      <th className="px-4 py-2.5 text-right">Payments</th>
                      <th className="px-4 py-2.5 text-right">Charges</th>
                      <th className="px-4 py-2.5 text-right">Fees</th>
                      <th className="px-4 py-2.5 text-right">Interest</th>
                      <th className="px-4 py-2.5 text-right">New Balance</th>
                      <th className="px-4 py-2.5 text-right">In-Excel</th>
                      <th className="px-4 py-2.5 text-right">Variance</th>
                      <th className="px-4 py-2.5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {sortedReconciliations.map((rec, index) => (
                      <tr key={rec.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                        <td className="px-4 py-2.5">{getStatusIcon(rec)}</td>
                        <td className="px-4 py-2.5 font-medium text-gray-900">{rec.period}</td>
                        <td className="px-4 py-2.5 text-gray-600">{formatDate(rec.statementDate)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-700">{formatCurrency(rec.previousBalance)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-700">{formatCurrency(rec.payments)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-700">{formatCurrency(rec.charges)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-700">{formatCurrency(rec.fees)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-700">{formatCurrency(rec.interest)}</td>
                        <td className="px-4 py-2.5 text-right font-mono font-medium text-gray-900">{formatCurrency(rec.newBalance)}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-gray-700">{formatCurrency(rec.inExcelBalance)}</td>
                        <td className="px-4 py-2.5 text-right">
                          <span
                            className={`inline-block rounded px-2 py-0.5 font-mono text-xs font-semibold ${
                              rec.variance === 0
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {formatCurrency(rec.variance)}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleRecalculateInExcel(rec)}
                              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                              title="Recalculate in-excel balance"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                              </svg>
                            </button>
                            {!rec.isReconciled && rec.variance === 0 && (
                              <button
                                onClick={() => handleMarkPeriodReconciled(rec)}
                                className="rounded bg-green-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-green-700 transition-colors"
                                title="Mark as reconciled"
                              >
                                Reconcile
                              </button>
                            )}
                            {rec.isReconciled && (
                              <span className="text-xs text-green-600 font-medium">Done</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Unreconciled Transactions */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <div>
                <h2 className="text-base font-semibold text-gray-800">Unreconciled Transactions</h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {unreconciledTotals.count} unreconciled &middot; {reconciledCount} reconciled
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="text-gray-500">
                  Credits: <span className="font-mono font-medium text-green-700">{formatCurrency(unreconciledTotals.credits)}</span>
                </span>
                <span className="text-gray-500">
                  Debits: <span className="font-mono font-medium text-red-700">{formatCurrency(unreconciledTotals.debits)}</span>
                </span>
                <span className="text-gray-500">
                  Net: <span className="font-mono font-medium text-gray-800">{formatCurrency(unreconciledTotals.net)}</span>
                </span>
              </div>
            </div>

            {unreconciledTransactions.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <p className="text-sm text-gray-400">All transactions for this account are reconciled.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      <th className="px-4 py-2.5 w-10">
                        <span className="sr-only">Reconcile</span>
                      </th>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Description</th>
                      <th className="px-4 py-2.5">Vendor</th>
                      <th className="px-4 py-2.5">Period</th>
                      <th className="px-4 py-2.5">Type</th>
                      <th className="px-4 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {unreconciledTransactions.map((txn, index) => (
                      <tr key={txn.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                        <td className="px-4 py-2">
                          <input
                            type="checkbox"
                            checked={false}
                            onChange={() => txn.id !== undefined && handleToggleReconciled(txn.id, false)}
                            className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            title="Mark as reconciled"
                          />
                        </td>
                        <td className="px-4 py-2 text-gray-600 whitespace-nowrap">{formatDate(txn.date)}</td>
                        <td className="px-4 py-2 text-gray-900 max-w-xs truncate">{txn.description}</td>
                        <td className="px-4 py-2 text-gray-600">{txn.vendor || '-'}</td>
                        <td className="px-4 py-2 text-gray-600">{txn.statementPeriod || '-'}</td>
                        <td className="px-4 py-2">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-xs font-medium ${
                              txn.type === 'credit'
                                ? 'bg-green-50 text-green-700'
                                : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {txn.type}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-right font-mono">
                          <span className={txn.type === 'credit' ? 'text-green-700' : 'text-red-700'}>
                            {formatCurrency(Math.abs(txn.cleanedAmount))}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Empty state when no account selected */}
      {!selectedAccountId && accounts.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 px-4 py-16 text-center">
          <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
          </svg>
          <h3 className="mt-3 text-sm font-medium text-gray-900">Select an account</h3>
          <p className="mt-1 text-sm text-gray-500">Choose an account above to begin reconciliation.</p>
        </div>
      )}
    </div>
  );
}
