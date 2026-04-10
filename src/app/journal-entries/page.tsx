'use client';

import { useState } from 'react';
import { db, type JournalEntry, type JournalEntryLine } from '@/lib/db';
import { useLiveQuery } from 'dexie-react-hooks';
import { formatCurrency, formatDate, formatDateInput } from '@/lib/utils';
import { Plus, Trash2, X, ChevronDown, ChevronRight } from 'lucide-react';

export default function JournalEntriesPage() {
  const entries = useLiveQuery(() => db.journalEntries.reverse().toArray()) ?? [];
  const chartOfAccounts = useLiveQuery(() => db.chartOfAccounts.where('isActive').equals(1).toArray()) ?? [];
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [date, setDate] = useState(formatDateInput(new Date()));
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState<JournalEntryLine[]>([
    { chartAccountName: '', debit: 0, credit: 0 },
    { chartAccountName: '', debit: 0, credit: 0 },
  ]);

  const totalDebits = lines.reduce((s, l) => s + (l.debit || 0), 0);
  const totalCredits = lines.reduce((s, l) => s + (l.credit || 0), 0);
  const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01;

  function addLine() {
    setLines([...lines, { chartAccountName: '', debit: 0, credit: 0 }]);
  }

  function removeLine(i: number) {
    if (lines.length <= 2) return;
    setLines(lines.filter((_, idx) => idx !== i));
  }

  function updateLine(i: number, field: keyof JournalEntryLine, value: string | number) {
    const updated = [...lines];
    if (field === 'debit' || field === 'credit') {
      updated[i] = { ...updated[i], [field]: Number(value) || 0 };
    } else {
      updated[i] = { ...updated[i], [field]: value };
    }
    setLines(updated);
  }

  async function save() {
    if (!description.trim() || !isBalanced || totalDebits === 0) return;
    await db.journalEntries.add({
      date: new Date(date),
      description,
      entries: lines.filter(l => l.chartAccountName),
      createdAt: new Date(),
    });
    setShowForm(false);
    setDescription('');
    setLines([
      { chartAccountName: '', debit: 0, credit: 0 },
      { chartAccountName: '', debit: 0, credit: 0 },
    ]);
  }

  async function remove(id: number) {
    await db.journalEntries.delete(id);
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Adjusting Journal Entries</h1>
          <p className="text-sm text-gray-500 mt-1">{entries.length} entries</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
          <Plus size={16} /> New Entry
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">New Journal Entry</h2>
            <button onClick={() => setShowForm(false)}><X size={18} className="text-gray-400" /></button>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
              <input value={description} onChange={e => setDescription(e.target.value)}
                placeholder="Adjusting entry for..."
                className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
            </div>
          </div>

          <table className="w-full text-sm mb-4">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Account</th>
                <th className="text-right px-3 py-2 font-medium text-gray-700 w-32">Debit</th>
                <th className="text-right px-3 py-2 font-medium text-gray-700 w-32">Credit</th>
                <th className="text-left px-3 py-2 font-medium text-gray-700">Memo</th>
                <th className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => (
                <tr key={i} className="border-b border-gray-100">
                  <td className="px-3 py-1.5">
                    <select value={line.chartAccountName} onChange={e => updateLine(i, 'chartAccountName', e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm">
                      <option value="">Select account...</option>
                      {chartOfAccounts.map(a => <option key={a.id} value={a.name}>{a.accountNumber} - {a.name}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-1.5">
                    <input type="number" step="0.01" value={line.debit || ''} placeholder="0.00"
                      onChange={e => updateLine(i, 'debit', e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm text-right font-mono" />
                  </td>
                  <td className="px-3 py-1.5">
                    <input type="number" step="0.01" value={line.credit || ''} placeholder="0.00"
                      onChange={e => updateLine(i, 'credit', e.target.value)}
                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm text-right font-mono" />
                  </td>
                  <td className="px-3 py-1.5">
                    <input value={line.memo ?? ''} onChange={e => updateLine(i, 'memo', e.target.value)}
                      placeholder="Optional memo"
                      className="w-full px-2 py-1.5 border border-gray-200 rounded text-sm" />
                  </td>
                  <td className="px-1">
                    <button onClick={() => removeLine(i)} className="p-1 text-gray-400 hover:text-red-500">
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gray-50 font-bold">
              <tr>
                <td className="px-3 py-2 text-gray-700">Totals</td>
                <td className="px-3 py-2 text-right font-mono">{formatCurrency(totalDebits)}</td>
                <td className="px-3 py-2 text-right font-mono">{formatCurrency(totalCredits)}</td>
                <td colSpan={2} className="px-3 py-2">
                  {isBalanced && totalDebits > 0 ? (
                    <span className="text-green-600 text-xs">Balanced</span>
                  ) : totalDebits > 0 ? (
                    <span className="text-red-600 text-xs">Off by {formatCurrency(Math.abs(totalDebits - totalCredits))}</span>
                  ) : null}
                </td>
              </tr>
            </tfoot>
          </table>

          <div className="flex justify-between">
            <button onClick={addLine} className="text-sm text-blue-600 hover:text-blue-700">+ Add Line</button>
            <div className="flex gap-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600">Cancel</button>
              <button onClick={save} disabled={!isBalanced || totalDebits === 0 || !description.trim()}
                className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">
                Post Entry
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {entries.length === 0 ? (
          <div className="px-4 py-8 text-center text-gray-400">No journal entries yet</div>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="border-b border-gray-200 last:border-0">
              <div
                className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-gray-50"
                onClick={() => setExpandedId(expandedId === entry.id! ? null : entry.id!)}
              >
                <div className="flex items-center gap-3">
                  {expandedId === entry.id ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
                  <span className="text-sm font-medium text-gray-900">{entry.description}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-500">{formatDate(entry.date)}</span>
                  <span className="text-sm font-mono text-gray-700">
                    {formatCurrency(entry.entries.reduce((s, l) => s + (l.debit || 0), 0))}
                  </span>
                  <button onClick={(e) => { e.stopPropagation(); remove(entry.id!); }}
                    className="p-1 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                </div>
              </div>
              {expandedId === entry.id && (
                <div className="px-4 pb-4 pl-10">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left px-3 py-1.5 text-xs font-medium text-gray-500">Account</th>
                        <th className="text-right px-3 py-1.5 text-xs font-medium text-gray-500 w-28">Debit</th>
                        <th className="text-right px-3 py-1.5 text-xs font-medium text-gray-500 w-28">Credit</th>
                        <th className="text-left px-3 py-1.5 text-xs font-medium text-gray-500">Memo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entry.entries.map((line, i) => (
                        <tr key={i} className="border-b border-gray-100">
                          <td className="px-3 py-1.5 text-gray-700">{line.chartAccountName}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{line.debit ? formatCurrency(line.debit) : ''}</td>
                          <td className="px-3 py-1.5 text-right font-mono">{line.credit ? formatCurrency(line.credit) : ''}</td>
                          <td className="px-3 py-1.5 text-gray-500">{line.memo || ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
