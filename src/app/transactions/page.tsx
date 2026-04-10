'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { db, type Transaction, type Account, type Vendor, type ChartOfAccount } from '@/lib/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { formatCurrency, formatDate, formatDateInput } from '@/lib/utils';

type SortField = 'date' | 'description' | 'amount' | 'cleanedAmount' | 'type' | 'statementPeriod' | 'vendor' | 'chartAccountName' | 'reconciled' | 'memo';
type SortDir = 'asc' | 'desc';

interface EditingCell {
  rowId: number;
  field: string;
}

function SkeletonTable() {
  return (
    <div className="animate-pulse">
      <div className="h-10 bg-gray-100 rounded mb-4" />
      <div className="space-y-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-8 bg-gray-50 rounded" />
        ))}
      </div>
    </div>
  );
}

export default function TransactionsPage() {
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [pendingNewRows, setPendingNewRows] = useState<Set<number>>(new Set());
  const editRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null);

  const accounts = useLiveQuery(() => db.accounts.toArray(), [], [] as Account[]);
  const vendors = useLiveQuery(() => db.vendors.where('isActive').equals(1).toArray().catch(() => db.vendors.toArray()), [], [] as Vendor[]);
  const chartOfAccounts = useLiveQuery(() => db.chartOfAccounts.where('isActive').equals(1).toArray().catch(() => db.chartOfAccounts.toArray()), [], [] as ChartOfAccount[]);
  const transactions = useLiveQuery(
    () => {
      if (selectedAccountId !== null) {
        return db.transactions.where('accountId').equals(selectedAccountId).toArray();
      }
      return db.transactions.toArray();
    },
    [selectedAccountId],
    [] as Transaction[]
  );

  const isLoading = accounts === undefined || transactions === undefined;

  useEffect(() => {
    if (editingCell && editRef.current) {
      editRef.current.focus();
      if (editRef.current instanceof HTMLInputElement && editRef.current.type === 'text') {
        editRef.current.select();
      }
    }
  }, [editingCell]);

  const filteredTransactions = (transactions ?? []).filter((t) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      (t.description ?? '').toLowerCase().includes(q) ||
      (t.vendor ?? '').toLowerCase().includes(q) ||
      (t.chartAccountName ?? '').toLowerCase().includes(q) ||
      (t.memo ?? '').toLowerCase().includes(q)
    );
  });

  const sortedTransactions = [...filteredTransactions].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1;
    switch (sortField) {
      case 'date': {
        const da = a.date instanceof Date ? a.date.getTime() : new Date(a.date).getTime();
        const db2 = b.date instanceof Date ? b.date.getTime() : new Date(b.date).getTime();
        return (da - db2) * dir;
      }
      case 'amount':
        return (a.amount - b.amount) * dir;
      case 'cleanedAmount':
        return (a.cleanedAmount - b.cleanedAmount) * dir;
      case 'reconciled':
        return ((a.reconciled ? 1 : 0) - (b.reconciled ? 1 : 0)) * dir;
      default: {
        const va = String((a as unknown as Record<string, unknown>)[sortField] ?? '').toLowerCase();
        const vb = String((b as unknown as Record<string, unknown>)[sortField] ?? '').toLowerCase();
        return va.localeCompare(vb) * dir;
      }
    }
  });

  const handleSort = useCallback((field: SortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
        return prev;
      }
      setSortDir('asc');
      return field;
    });
  }, []);

  const updateTransaction = useCallback(async (id: number, field: string, value: unknown) => {
    try {
      await db.transactions.update(id, { [field]: value });
    } catch (e) {
      console.error('Failed to update transaction:', e);
    }
  }, []);

  const handleVendorChange = useCallback(async (id: number, vendorName: string) => {
    const vendor = (vendors ?? []).find((v) => v.name === vendorName);
    const updates: Partial<Transaction> = { vendor: vendorName };
    if (vendor?.defaultAccount) {
      updates.chartAccountName = vendor.defaultAccount;
    }
    try {
      await db.transactions.update(id, updates);
    } catch (e) {
      console.error('Failed to update vendor:', e);
    }
  }, [vendors]);

  const addNewRow = useCallback(async () => {
    const now = new Date();
    const newId = await db.transactions.add({
      accountId: selectedAccountId ?? (accounts?.[0]?.id ?? 0),
      date: now,
      description: '',
      amount: 0,
      cleanedAmount: 0,
      type: 'debit',
      vendor: '',
      chartAccountName: '',
      statementPeriod: '',
      reconciled: false,
      memo: '',
      createdAt: now,
    });
    if (typeof newId === 'number') {
      setPendingNewRows((prev) => new Set(prev).add(newId));
      setEditingCell({ rowId: newId, field: 'date' });
    }
  }, [selectedAccountId, accounts]);

  const deleteTransaction = useCallback(async (id: number) => {
    try {
      await db.transactions.delete(id);
      setPendingNewRows((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    } catch (e) {
      console.error('Failed to delete transaction:', e);
    }
  }, []);

  const handleCellBlur = useCallback(() => {
    setEditingCell(null);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'Enter') {
      setEditingCell(null);
    }
    if (e.key === 'Tab') {
      // Let browser handle tab naturally
    }
  }, []);

  const totalAmount = sortedTransactions.reduce((sum, t) => sum + (t.amount ?? 0), 0);
  const totalCleaned = sortedTransactions.reduce((sum, t) => sum + (t.cleanedAmount ?? 0), 0);

  const sortIcon = (field: SortField) => {
    if (sortField !== field) return <span className="text-gray-300 ml-1">&#8597;</span>;
    return sortDir === 'asc'
      ? <span className="text-blue-500 ml-1">&#9650;</span>
      : <span className="text-blue-500 ml-1">&#9660;</span>;
  };

  const columns: { key: SortField; label: string; width: string }[] = [
    { key: 'date', label: 'Date', width: 'w-28' },
    { key: 'description', label: 'Description', width: 'min-w-[180px]' },
    { key: 'amount', label: 'Amount', width: 'w-28' },
    { key: 'cleanedAmount', label: 'Cleaned Amt', width: 'w-28' },
    { key: 'type', label: 'Dr/Cr', width: 'w-20' },
    { key: 'statementPeriod', label: 'Statement', width: 'w-28' },
    { key: 'vendor', label: 'Vendor', width: 'w-36' },
    { key: 'chartAccountName', label: 'Account Category', width: 'w-40' },
    { key: 'reconciled', label: 'Rec', width: 'w-12' },
    { key: 'memo', label: 'Memo', width: 'min-w-[140px]' },
  ];

  const renderCell = (txn: Transaction, field: SortField, rowIndex: number) => {
    const id = txn.id!;
    const isEditing = editingCell?.rowId === id && editingCell?.field === field;
    const cellBase = 'py-1.5 px-2 text-sm border-r border-gray-200 truncate';
    const editBorder = isEditing ? 'ring-2 ring-blue-500 ring-inset' : '';
    const numberFont = (field === 'amount' || field === 'cleanedAmount') ? 'font-mono text-right' : '';

    if (field === 'reconciled') {
      return (
        <td key={field} className={`${cellBase} text-center ${editBorder}`}>
          <input
            type="checkbox"
            checked={!!txn.reconciled}
            onChange={(e) => updateTransaction(id, 'reconciled', e.target.checked)}
            className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
          />
        </td>
      );
    }

    if (field === 'vendor' && isEditing) {
      return (
        <td key={field} className={`${cellBase} ${editBorder} p-0`}>
          <select
            ref={(el) => { editRef.current = el; }}
            value={txn.vendor ?? ''}
            onChange={(e) => {
              handleVendorChange(id, e.target.value);
              setEditingCell(null);
            }}
            onBlur={handleCellBlur}
            onKeyDown={handleKeyDown}
            className="w-full py-1.5 px-2 text-sm bg-white border-0 focus:outline-none"
          >
            <option value="">-- Select --</option>
            {(vendors ?? []).map((v) => (
              <option key={v.id} value={v.name}>{v.name}</option>
            ))}
          </select>
        </td>
      );
    }

    if (field === 'chartAccountName' && isEditing) {
      return (
        <td key={field} className={`${cellBase} ${editBorder} p-0`}>
          <select
            ref={(el) => { editRef.current = el; }}
            value={txn.chartAccountName ?? ''}
            onChange={(e) => {
              updateTransaction(id, 'chartAccountName', e.target.value);
              setEditingCell(null);
            }}
            onBlur={handleCellBlur}
            onKeyDown={handleKeyDown}
            className="w-full py-1.5 px-2 text-sm bg-white border-0 focus:outline-none"
          >
            <option value="">-- Select --</option>
            {(chartOfAccounts ?? []).map((c) => (
              <option key={c.id} value={c.name}>{c.accountNumber ? `${c.accountNumber} - ` : ''}{c.name}</option>
            ))}
          </select>
        </td>
      );
    }

    if (field === 'type' && isEditing) {
      return (
        <td key={field} className={`${cellBase} ${editBorder} p-0`}>
          <select
            ref={(el) => { editRef.current = el; }}
            value={txn.type}
            onChange={(e) => {
              updateTransaction(id, 'type', e.target.value);
              setEditingCell(null);
            }}
            onBlur={handleCellBlur}
            onKeyDown={handleKeyDown}
            className="w-full py-1.5 px-2 text-sm bg-white border-0 focus:outline-none"
          >
            <option value="debit">Debit</option>
            <option value="credit">Credit</option>
          </select>
        </td>
      );
    }

    if (field === 'date' && isEditing) {
      return (
        <td key={field} className={`${cellBase} ${editBorder} p-0`}>
          <input
            ref={(el) => { editRef.current = el; }}
            type="date"
            value={formatDateInput(txn.date)}
            onChange={(e) => updateTransaction(id, 'date', new Date(e.target.value + 'T00:00:00'))}
            onBlur={handleCellBlur}
            onKeyDown={handleKeyDown}
            className="w-full py-1.5 px-2 text-sm border-0 focus:outline-none"
          />
        </td>
      );
    }

    if ((field === 'amount' || field === 'cleanedAmount') && isEditing) {
      return (
        <td key={field} className={`${cellBase} ${editBorder} ${numberFont} p-0`}>
          <input
            ref={(el) => { editRef.current = el; }}
            type="number"
            step="0.01"
            value={txn[field] ?? 0}
            onChange={(e) => updateTransaction(id, field, parseFloat(e.target.value) || 0)}
            onBlur={handleCellBlur}
            onKeyDown={handleKeyDown}
            className="w-full py-1.5 px-2 text-sm font-mono text-right border-0 focus:outline-none"
          />
        </td>
      );
    }

    if (isEditing) {
      const value = String((txn as unknown as Record<string, unknown>)[field] ?? '');
      return (
        <td key={field} className={`${cellBase} ${editBorder} p-0`}>
          <input
            ref={(el) => { editRef.current = el; }}
            type="text"
            value={value}
            onChange={(e) => updateTransaction(id, field, e.target.value)}
            onBlur={handleCellBlur}
            onKeyDown={handleKeyDown}
            className="w-full py-1.5 px-2 text-sm border-0 focus:outline-none"
          />
        </td>
      );
    }

    // Display mode
    let displayValue: string;
    switch (field) {
      case 'date':
        displayValue = txn.date ? formatDate(txn.date) : '';
        break;
      case 'amount':
        displayValue = formatCurrency(txn.amount ?? 0);
        break;
      case 'cleanedAmount':
        displayValue = formatCurrency(txn.cleanedAmount ?? 0);
        break;
      case 'type':
        displayValue = txn.type === 'debit' ? 'Dr' : 'Cr';
        break;
      default:
        displayValue = String((txn as unknown as Record<string, unknown>)[field] ?? '');
    }

    return (
      <td
        key={field}
        className={`${cellBase} ${numberFont} cursor-pointer hover:bg-blue-50`}
        onClick={() => setEditingCell({ rowId: id, field })}
      >
        {displayValue || <span className="text-gray-300">-</span>}
      </td>
    );
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-full">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Transactions</h1>
        <SkeletonTable />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-full">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
        <button
          onClick={addNewRow}
          className="inline-flex items-center gap-1.5 rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
        >
          <span className="text-lg leading-none">+</span> Add Row
        </button>
      </div>

      {/* Account Tabs */}
      <div className="flex gap-0 border-b border-gray-200 mb-4 overflow-x-auto">
        <button
          onClick={() => setSelectedAccountId(null)}
          className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
            selectedAccountId === null
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          }`}
        >
          All Accounts
        </button>
        {(accounts ?? []).map((acct) => (
          <button
            key={acct.id}
            onClick={() => setSelectedAccountId(acct.id!)}
            className={`px-4 py-2 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              selectedAccountId === acct.id
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {acct.name}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search description, vendor, category, or memo..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full max-w-md rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
        />
      </div>

      {/* Spreadsheet */}
      {sortedTransactions.length === 0 ? (
        <div className="border border-gray-200 rounded-lg p-12 text-center">
          <div className="text-gray-400 text-4xl mb-3">&#9776;</div>
          <p className="text-gray-500 text-sm mb-1">No transactions found</p>
          <p className="text-gray-400 text-xs">
            {searchQuery
              ? 'Try adjusting your search query.'
              : 'Click "Add Row" to create your first transaction.'}
          </p>
        </div>
      ) : (
        <div className="border border-gray-200 rounded-lg overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-gray-100">
                <th className="py-1.5 px-2 text-xs font-bold text-gray-500 border-r border-b border-gray-200 w-10 text-center">
                  #
                </th>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    className={`py-1.5 px-2 text-xs font-bold text-gray-600 border-r border-b border-gray-200 cursor-pointer select-none hover:bg-gray-200 transition-colors ${col.width}`}
                  >
                    <span className="inline-flex items-center">
                      {col.label}
                      {sortIcon(col.key)}
                    </span>
                  </th>
                ))}
                <th className="py-1.5 px-2 text-xs font-bold text-gray-500 border-b border-gray-200 w-8" />
              </tr>
            </thead>
            <tbody>
              {sortedTransactions.map((txn, idx) => {
                const isNew = pendingNewRows.has(txn.id!);
                return (
                  <tr
                    key={txn.id}
                    className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} ${isNew ? 'bg-blue-50' : ''} group`}
                    onMouseEnter={() => setHoveredRow(txn.id!)}
                    onMouseLeave={() => setHoveredRow(null)}
                  >
                    <td className="py-1.5 px-2 text-xs text-gray-400 border-r border-gray-200 text-center font-mono">
                      {idx + 1}
                    </td>
                    {columns.map((col) => renderCell(txn, col.key, idx))}
                    <td className="py-1.5 px-1 text-center border-gray-200">
                      <button
                        onClick={() => deleteTransaction(txn.id!)}
                        className={`text-gray-300 hover:text-red-500 text-xs leading-none transition-opacity ${
                          hoveredRow === txn.id ? 'opacity-100' : 'opacity-0'
                        }`}
                        title="Delete row"
                      >
                        &#10005;
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-gray-100 font-semibold">
                <td className="py-1.5 px-2 text-xs text-gray-500 border-r border-t border-gray-200 text-center" />
                <td className="py-1.5 px-2 text-xs text-gray-500 border-r border-t border-gray-200" />
                <td className="py-1.5 px-2 text-sm text-gray-700 border-r border-t border-gray-200 text-right">
                  {sortedTransactions.length} row{sortedTransactions.length !== 1 ? 's' : ''}
                </td>
                <td className="py-1.5 px-2 text-sm font-mono text-gray-900 border-r border-t border-gray-200 text-right font-bold">
                  {formatCurrency(totalAmount)}
                </td>
                <td className="py-1.5 px-2 text-sm font-mono text-gray-900 border-r border-t border-gray-200 text-right font-bold">
                  {formatCurrency(totalCleaned)}
                </td>
                <td className="py-1.5 px-2 border-r border-t border-gray-200" colSpan={6} />
                <td className="py-1.5 px-2 border-t border-gray-200" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
