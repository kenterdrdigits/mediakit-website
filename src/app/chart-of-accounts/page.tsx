'use client';

import { useState, useRef, useEffect } from 'react';
import { db, type ChartOfAccount } from '@/lib/db';
import { useLiveQuery } from 'dexie-react-hooks';

const ACCOUNT_TYPES = ['Assets', 'Liabilities', 'Equity', 'Revenue', 'Expenses'] as const;
type AccountType = (typeof ACCOUNT_TYPES)[number];

const TYPE_COLORS: Record<AccountType, { bg: string; text: string; badge: string }> = {
  Assets: { bg: 'bg-green-100', text: 'text-green-600', badge: 'bg-green-50 text-green-700 ring-green-600/20' },
  Liabilities: { bg: 'bg-red-100', text: 'text-red-600', badge: 'bg-red-50 text-red-700 ring-red-600/20' },
  Equity: { bg: 'bg-purple-100', text: 'text-purple-600', badge: 'bg-purple-50 text-purple-700 ring-purple-600/20' },
  Revenue: { bg: 'bg-blue-100', text: 'text-blue-600', badge: 'bg-blue-50 text-blue-700 ring-blue-600/20' },
  Expenses: { bg: 'bg-orange-100', text: 'text-orange-600', badge: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
};

interface FormData {
  accountNumber: string;
  name: string;
  type: AccountType;
  subtype: string;
  description: string;
}

const emptyForm: FormData = {
  accountNumber: '',
  name: '',
  type: 'Assets',
  subtype: '',
  description: '',
};

export default function ChartOfAccountsPage() {
  const accounts = useLiveQuery(() => db.chartOfAccounts.toArray(), [], []) as ChartOfAccount[];

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<FormData>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<Partial<FormData>>({});
  const [collapsedGroups, setCollapsedGroups] = useState<Set<AccountType>>(new Set());

  const editRowRef = useRef<HTMLTableRowElement>(null);

  // Group accounts by type
  const grouped = ACCOUNT_TYPES.reduce<Record<AccountType, ChartOfAccount[]>>((acc, type) => {
    acc[type] = accounts.filter((a) => a.type === type).sort((a, b) => a.accountNumber.localeCompare(b.accountNumber));
    return acc;
  }, {} as Record<AccountType, ChartOfAccount[]>);

  // Summary counts
  const counts = ACCOUNT_TYPES.reduce<Record<AccountType, number>>((acc, type) => {
    acc[type] = grouped[type].length;
    return acc;
  }, {} as Record<AccountType, number>);

  const toggleGroup = (type: AccountType) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const handleAdd = async () => {
    if (!form.accountNumber.trim() || !form.name.trim()) return;
    await db.chartOfAccounts.add({
      accountNumber: form.accountNumber.trim(),
      name: form.name.trim(),
      type: form.type,
      subtype: form.subtype.trim(),
      description: form.description.trim(),
      isActive: true,
    });
    setForm(emptyForm);
    setShowModal(false);
  };

  const startEdit = (account: ChartOfAccount) => {
    setEditingId(account.id!);
    setEditForm({
      accountNumber: account.accountNumber,
      name: account.name,
      type: account.type as AccountType,
      subtype: account.subtype,
      description: account.description,
    });
  };

  const saveEdit = async () => {
    if (editingId == null) return;
    await db.chartOfAccounts.update(editingId, {
      accountNumber: editForm.accountNumber?.trim(),
      name: editForm.name?.trim(),
      type: editForm.type,
      subtype: editForm.subtype?.trim(),
      description: editForm.description?.trim(),
    });
    setEditingId(null);
    setEditForm({});
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') cancelEdit();
  };

  const toggleActive = async (account: ChartOfAccount) => {
    await db.chartOfAccounts.update(account.id!, { isActive: !account.isActive });
  };

  // Click outside to save edit
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (editingId != null && editRowRef.current && !editRowRef.current.contains(e.target as Node)) {
        saveEdit();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  });

  const loading = accounts === undefined;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Chart of Accounts</h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage your organization&apos;s account structure
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Account
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {ACCOUNT_TYPES.map((type) => {
            const colors = TYPE_COLORS[type];
            return (
              <div key={type} className="rounded-lg bg-white p-4 shadow-sm ring-1 ring-gray-950/5">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${colors.badge}`}>
                    {type}
                  </span>
                </div>
                <p className="mt-3 text-2xl font-semibold text-gray-900">{counts[type]}</p>
                <p className="text-xs text-gray-500">
                  {counts[type] === 1 ? 'account' : 'accounts'}
                </p>
              </div>
            );
          })}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex items-center justify-center rounded-lg bg-white py-16 shadow-sm ring-1 ring-gray-950/5">
            <div className="text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
              <p className="mt-3 text-sm text-gray-500">Loading accounts...</p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!loading && accounts.length === 0 && (
          <div className="flex items-center justify-center rounded-lg bg-white py-16 shadow-sm ring-1 ring-gray-950/5">
            <div className="text-center">
              <svg className="mx-auto h-12 w-12 text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
              <h3 className="mt-3 text-sm font-medium text-gray-900">No accounts</h3>
              <p className="mt-1 text-sm text-gray-500">Get started by adding your first account.</p>
              <button
                onClick={() => setShowModal(true)}
                className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-gray-900 hover:text-gray-700"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Add Account
              </button>
            </div>
          </div>
        )}

        {/* Grouped Account Tables */}
        {!loading && accounts.length > 0 && (
          <div className="space-y-4">
            {ACCOUNT_TYPES.map((type) => {
              const group = grouped[type];
              const colors = TYPE_COLORS[type];
              const isCollapsed = collapsedGroups.has(type);

              return (
                <div key={type} className="overflow-hidden rounded-lg bg-white shadow-sm ring-1 ring-gray-950/5">
                  {/* Group Header */}
                  <button
                    onClick={() => toggleGroup(type)}
                    className={`flex w-full items-center justify-between px-5 py-3 text-left ${colors.bg}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-semibold ${colors.text}`}>{type}</span>
                      <span className="rounded-full bg-white/60 px-2 py-0.5 text-xs font-medium text-gray-700">
                        {group.length}
                      </span>
                    </div>
                    <svg
                      className={`h-4 w-4 text-gray-500 transition-transform ${isCollapsed ? '' : 'rotate-180'}`}
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth={2}
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                    </svg>
                  </button>

                  {/* Table */}
                  {!isCollapsed && (
                    <>
                      {group.length === 0 ? (
                        <div className="px-5 py-6 text-center text-sm text-gray-400">
                          No {type.toLowerCase()} accounts
                        </div>
                      ) : (
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="border-b border-gray-100 text-xs font-medium uppercase tracking-wider text-gray-500">
                              <th className="px-5 py-3 w-32">Number</th>
                              <th className="px-5 py-3">Name</th>
                              <th className="px-5 py-3 w-40">Subtype</th>
                              <th className="px-5 py-3">Description</th>
                              <th className="px-5 py-3 w-24 text-center">Status</th>
                              <th className="px-5 py-3 w-20 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {group.map((account) => {
                              const isEditing = editingId === account.id;

                              if (isEditing) {
                                return (
                                  <tr
                                    key={account.id}
                                    ref={editRowRef}
                                    className="bg-gray-50"
                                  >
                                    <td className="px-5 py-2">
                                      <input
                                        className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                                        value={editForm.accountNumber ?? ''}
                                        onChange={(e) => setEditForm({ ...editForm, accountNumber: e.target.value })}
                                        onKeyDown={handleEditKeyDown}
                                      />
                                    </td>
                                    <td className="px-5 py-2">
                                      <input
                                        className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                                        value={editForm.name ?? ''}
                                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                                        onKeyDown={handleEditKeyDown}
                                      />
                                    </td>
                                    <td className="px-5 py-2">
                                      <input
                                        className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                                        value={editForm.subtype ?? ''}
                                        onChange={(e) => setEditForm({ ...editForm, subtype: e.target.value })}
                                        onKeyDown={handleEditKeyDown}
                                      />
                                    </td>
                                    <td className="px-5 py-2">
                                      <input
                                        className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                                        value={editForm.description ?? ''}
                                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                                        onKeyDown={handleEditKeyDown}
                                      />
                                    </td>
                                    <td className="px-5 py-2 text-center">
                                      <select
                                        className="rounded border border-gray-300 px-2 py-1 text-xs focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                                        value={editForm.type ?? account.type}
                                        onChange={(e) => setEditForm({ ...editForm, type: e.target.value as AccountType })}
                                      >
                                        {ACCOUNT_TYPES.map((t) => (
                                          <option key={t} value={t}>{t}</option>
                                        ))}
                                      </select>
                                    </td>
                                    <td className="px-5 py-2 text-right">
                                      <div className="flex items-center justify-end gap-1">
                                        <button
                                          onClick={saveEdit}
                                          className="rounded p-1 text-green-600 hover:bg-green-50"
                                          title="Save"
                                        >
                                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                                          </svg>
                                        </button>
                                        <button
                                          onClick={cancelEdit}
                                          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                                          title="Cancel"
                                        >
                                          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                                          </svg>
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              }

                              return (
                                <tr
                                  key={account.id}
                                  onClick={() => startEdit(account)}
                                  className={`cursor-pointer transition hover:bg-gray-50 ${!account.isActive ? 'opacity-50' : ''}`}
                                >
                                  <td className="px-5 py-3 font-mono text-xs text-gray-600">
                                    {account.accountNumber}
                                  </td>
                                  <td className="px-5 py-3 font-medium text-gray-900">
                                    {account.name}
                                  </td>
                                  <td className="px-5 py-3 text-gray-500">
                                    {account.subtype}
                                  </td>
                                  <td className="px-5 py-3 text-gray-500">
                                    {account.description}
                                  </td>
                                  <td className="px-5 py-3 text-center">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleActive(account);
                                      }}
                                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                        account.isActive
                                          ? 'bg-green-50 text-green-700 ring-1 ring-inset ring-green-600/20'
                                          : 'bg-gray-100 text-gray-500 ring-1 ring-inset ring-gray-500/10'
                                      }`}
                                    >
                                      {account.isActive ? 'Active' : 'Inactive'}
                                    </button>
                                  </td>
                                  <td className="px-5 py-3 text-right">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        startEdit(account);
                                      }}
                                      className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                                      title="Edit"
                                    >
                                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                                      </svg>
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Add Account Modal */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            />
            <div className="relative w-full max-w-lg rounded-xl bg-white p-6 shadow-xl ring-1 ring-gray-950/5">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-gray-900">Add New Account</h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Account Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.accountNumber}
                      onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
                      placeholder="e.g. 1000"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder:text-gray-400 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">
                      Type <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={form.type}
                      onChange={(e) => setForm({ ...form, type: e.target.value as AccountType })}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                    >
                      {ACCOUNT_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">
                    Account Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Cash and Cash Equivalents"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder:text-gray-400 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Subtype</label>
                  <input
                    type="text"
                    value={form.subtype}
                    onChange={(e) => setForm({ ...form, subtype: e.target.value })}
                    placeholder="e.g. Current Assets"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder:text-gray-400 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Optional description..."
                    rows={2}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm placeholder:text-gray-400 focus:border-gray-900 focus:outline-none focus:ring-1 focus:ring-gray-900"
                  />
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setForm(emptyForm);
                    setShowModal(false);
                  }}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAdd}
                  disabled={!form.accountNumber.trim() || !form.name.trim()}
                  className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Add Account
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
