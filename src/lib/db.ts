import Dexie, { type EntityTable } from 'dexie';

export interface Account {
  id?: number;
  name: string;
  type: 'Bank' | 'Credit Card' | 'Cash' | 'Other';
  accountNumber?: string;
  currentBalance: number;
  isActive: boolean;
  createdAt: Date;
}

export interface ChartOfAccount {
  id?: number;
  accountNumber: string;
  name: string;
  type: 'Assets' | 'Liabilities' | 'Equity' | 'Revenue' | 'Expenses';
  subtype: string;
  description?: string;
  isActive: boolean;
}

export interface Transaction {
  id?: number;
  accountId: number;
  date: Date;
  description: string;
  amount: number;
  cleanedAmount: number;
  type: 'debit' | 'credit';
  vendor?: string;
  chartAccountName?: string;
  statementPeriod?: string;
  reconciled: boolean;
  memo?: string;
  createdAt: Date;
}

export interface Vendor {
  id?: number;
  name: string;
  defaultAccount?: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  isActive: boolean;
  createdAt: Date;
}

export interface Customer {
  id?: number;
  name: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  isActive: boolean;
  createdAt: Date;
}

export interface Reconciliation {
  id?: number;
  accountId: number;
  period: string;
  statementDate: Date;
  previousBalance: number;
  payments: number;
  charges: number;
  fees: number;
  interest: number;
  newBalance: number;
  inExcelBalance: number;
  variance: number;
  isReconciled: boolean;
  createdAt: Date;
}

export interface JournalEntry {
  id?: number;
  date: Date;
  description: string;
  entries: JournalEntryLine[];
  createdAt: Date;
}

export interface JournalEntryLine {
  chartAccountName: string;
  debit: number;
  credit: number;
  memo?: string;
}

class MediaKitDB extends Dexie {
  accounts!: EntityTable<Account, 'id'>;
  chartOfAccounts!: EntityTable<ChartOfAccount, 'id'>;
  transactions!: EntityTable<Transaction, 'id'>;
  vendors!: EntityTable<Vendor, 'id'>;
  customers!: EntityTable<Customer, 'id'>;
  reconciliations!: EntityTable<Reconciliation, 'id'>;
  journalEntries!: EntityTable<JournalEntry, 'id'>;

  constructor() {
    super('mediakit-bookkeeping');
    this.version(1).stores({
      accounts: '++id, name, type, isActive',
      chartOfAccounts: '++id, accountNumber, name, type, isActive',
      transactions: '++id, accountId, date, vendor, chartAccountName, reconciled, statementPeriod',
      vendors: '++id, name, isActive',
      customers: '++id, name, isActive',
      reconciliations: '++id, accountId, period, isReconciled',
      journalEntries: '++id, date',
    });
  }
}

export const db = new MediaKitDB();
