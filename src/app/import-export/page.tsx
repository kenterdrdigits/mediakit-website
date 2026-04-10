'use client';

import { useState, useRef } from 'react';
import { db } from '@/lib/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { Upload, Download, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { formatCurrency } from '@/lib/utils';

export default function ImportExportPage() {
  const accounts = useLiveQuery(() => db.accounts.toArray()) ?? [];
  const transactions = useLiveQuery(() => db.transactions.toArray()) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray()) ?? [];
  const chartOfAccounts = useLiveQuery(() => db.chartOfAccounts.toArray()) ?? [];
  const reconciliations = useLiveQuery(() => db.reconciliations.toArray()) ?? [];

  const [importAccount, setImportAccount] = useState<number>(0);
  const [importStatus, setImportStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [columnMapping, setColumnMapping] = useState({
    date: 'Transaction date',
    description: 'Transaction description',
    amount: 'Amount',
    type: 'Transaction type',
  });
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !importAccount) {
      setImportStatus({ type: 'error', message: 'Please select an account first' });
      return;
    }

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

      let imported = 0;
      for (const row of rows) {
        const dateVal = row[columnMapping.date];
        const descVal = row[columnMapping.description];
        const amtVal = row[columnMapping.amount];

        if (!dateVal || !descVal) continue;

        let date: Date;
        if (typeof dateVal === 'number') {
          date = new Date((dateVal - 25569) * 86400 * 1000);
        } else {
          date = new Date(String(dateVal));
        }

        const amount = typeof amtVal === 'number' ? amtVal : parseFloat(String(amtVal)) || 0;
        const isCredit = amount > 0;

        await db.transactions.add({
          accountId: importAccount,
          date,
          description: String(descVal),
          amount,
          cleanedAmount: amount < 0 ? amount : -amount,
          type: isCredit ? 'credit' : 'debit',
          vendor: '',
          chartAccountName: '',
          statementPeriod: '',
          reconciled: false,
          createdAt: new Date(),
        });
        imported++;
      }

      setImportStatus({ type: 'success', message: `Imported ${imported} transactions from ${file.name}` });
    } catch (err) {
      setImportStatus({ type: 'error', message: `Import failed: ${String(err)}` });
    }

    if (fileRef.current) fileRef.current.value = '';
  }

  function exportTransactions() {
    const data = transactions.map(t => {
      const account = accounts.find(a => a.id === t.accountId);
      return {
        Date: new Date(t.date).toLocaleDateString(),
        Description: t.description,
        Amount: t.amount,
        'Cleaned Amount': t.cleanedAmount,
        Type: t.type,
        Vendor: t.vendor || '',
        'Account Category': t.chartAccountName || '',
        'Statement Period': t.statementPeriod || '',
        Reconciled: t.reconciled ? 'Yes' : 'No',
        'Bank/Card Account': account?.name || '',
      };
    });
    downloadXlsx(data, 'transactions');
  }

  function exportChartOfAccounts() {
    const data = chartOfAccounts.map(a => ({
      'Account Number': a.accountNumber,
      'Account Name': a.name,
      Type: a.type,
      Subtype: a.subtype,
      Description: a.description || '',
      Active: a.isActive ? 'Yes' : 'No',
    }));
    downloadXlsx(data, 'chart-of-accounts');
  }

  function exportVendors() {
    const data = vendors.map(v => ({
      Name: v.name,
      'Default Account': v.defaultAccount || '',
      Contact: v.contactName || '',
      Email: v.email || '',
      Phone: v.phone || '',
      Address: v.address || '',
      Notes: v.notes || '',
    }));
    downloadXlsx(data, 'vendors');
  }

  function exportReconciliations() {
    const data = reconciliations.map(r => {
      const account = accounts.find(a => a.id === r.accountId);
      return {
        Account: account?.name || '',
        Period: r.period,
        'Statement Date': new Date(r.statementDate).toLocaleDateString(),
        'Previous Balance': r.previousBalance,
        Payments: r.payments,
        Charges: r.charges,
        Fees: r.fees,
        Interest: r.interest,
        'New Balance': r.newBalance,
        'In Excel': r.inExcelBalance,
        Variance: r.variance,
        Reconciled: r.isReconciled ? 'Yes' : 'No',
      };
    });
    downloadXlsx(data, 'reconciliations');
  }

  function exportAll() {
    const wb = XLSX.utils.book_new();

    for (const account of accounts) {
      const acctTxns = transactions
        .filter(t => t.accountId === account.id)
        .map(t => ({
          Date: new Date(t.date).toLocaleDateString(),
          Description: t.description,
          Amount: t.amount,
          'Cleaned Amount': t.cleanedAmount,
          Type: t.type,
          Vendor: t.vendor || '',
          Account: t.chartAccountName || '',
          'Statement Period': t.statementPeriod || '',
          Reconciled: t.reconciled ? 'Yes' : 'No',
        }));
      if (acctTxns.length > 0) {
        const ws = XLSX.utils.json_to_sheet(acctTxns);
        const safeName = account.name.replace(/[\\/*?[\]]/g, '').substring(0, 31);
        XLSX.utils.book_append_sheet(wb, ws, safeName);
      }
    }

    const coaData = chartOfAccounts.map(a => ({ 'Account #': a.accountNumber, Name: a.name, Type: a.type, Subtype: a.subtype }));
    if (coaData.length > 0) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(coaData), 'Chart of Accounts');
    }

    const vendorData = vendors.map(v => ({ Name: v.name, 'Default Account': v.defaultAccount || '' }));
    if (vendorData.length > 0) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(vendorData), 'Vendors');
    }

    XLSX.writeFile(wb, 'mediakit-bookkeeping-export.xlsx');
  }

  function downloadXlsx(data: Record<string, unknown>[], name: string) {
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, name);
    XLSX.writeFile(wb, `${name}-${new Date().toISOString().split('T')[0]}.xlsx`);
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Import / Export</h1>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <Upload size={20} className="text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">Import Transactions</h2>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            Import transactions from CSV or Excel files. The file should have columns for date, description, and amount.
          </p>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Target Account</label>
              <select value={importAccount} onChange={e => setImportAccount(Number(e.target.value))}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                <option value={0}>Select account...</option>
                {accounts.map(a => <option key={a.id} value={a.id}>{a.name} ({a.type})</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Date Column</label>
                <input value={columnMapping.date} onChange={e => setColumnMapping({ ...columnMapping, date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description Column</label>
                <input value={columnMapping.description} onChange={e => setColumnMapping({ ...columnMapping, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Amount Column</label>
                <input value={columnMapping.amount} onChange={e => setColumnMapping({ ...columnMapping, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
            </div>

            <div>
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImport}
                className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:bg-blue-600 file:text-white hover:file:bg-blue-700" />
            </div>

            {importStatus && (
              <div className={`flex items-center gap-2 p-3 rounded text-sm ${importStatus.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                {importStatus.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {importStatus.message}
              </div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <Download size={20} className="text-green-600" />
            <h2 className="text-lg font-semibold text-gray-900">Export Data</h2>
          </div>
          <p className="text-sm text-gray-500 mb-4">
            Download your bookkeeping data as Excel files.
          </p>

          <div className="space-y-3">
            <button onClick={exportAll}
              className="w-full flex items-center gap-3 px-4 py-3 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              <FileSpreadsheet size={18} />
              <div className="text-left">
                <div className="font-medium">Export Full Workbook</div>
                <div className="text-xs opacity-80">All accounts, transactions, COA, and vendors in one file</div>
              </div>
            </button>

            <button onClick={exportTransactions}
              className="w-full flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm hover:bg-gray-50 text-gray-700">
              <FileSpreadsheet size={18} className="text-gray-400" />
              <div className="text-left">
                <div className="font-medium">Transactions ({transactions.length})</div>
              </div>
            </button>

            <button onClick={exportChartOfAccounts}
              className="w-full flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm hover:bg-gray-50 text-gray-700">
              <FileSpreadsheet size={18} className="text-gray-400" />
              <div className="text-left">
                <div className="font-medium">Chart of Accounts ({chartOfAccounts.length})</div>
              </div>
            </button>

            <button onClick={exportVendors}
              className="w-full flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm hover:bg-gray-50 text-gray-700">
              <FileSpreadsheet size={18} className="text-gray-400" />
              <div className="text-left">
                <div className="font-medium">Vendors ({vendors.length})</div>
              </div>
            </button>

            <button onClick={exportReconciliations}
              className="w-full flex items-center gap-3 px-4 py-3 bg-white border border-gray-200 rounded-lg text-sm hover:bg-gray-50 text-gray-700">
              <FileSpreadsheet size={18} className="text-gray-400" />
              <div className="text-left">
                <div className="font-medium">Reconciliations ({reconciliations.length})</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Data Summary</h2>
        <div className="grid grid-cols-5 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{accounts.length}</div>
            <div className="text-xs text-gray-500">Accounts</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{transactions.length}</div>
            <div className="text-xs text-gray-500">Transactions</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{chartOfAccounts.length}</div>
            <div className="text-xs text-gray-500">COA Entries</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{vendors.length}</div>
            <div className="text-xs text-gray-500">Vendors</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{reconciliations.length}</div>
            <div className="text-xs text-gray-500">Reconciliations</div>
          </div>
        </div>
      </div>
    </div>
  );
}
