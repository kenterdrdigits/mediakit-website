import { db } from './db';

export async function seedDemoData() {
  const accountCount = await db.accounts.count();
  if (accountCount > 0) return;

  const accounts = [
    { name: 'Amex Platinum', type: 'Credit Card' as const, accountNumber: '2-27000', currentBalance: -34107.31, isActive: true, createdAt: new Date() },
    { name: 'Amex Gold', type: 'Credit Card' as const, accountNumber: '', currentBalance: -7896.54, isActive: true, createdAt: new Date() },
    { name: 'Amex Blue', type: 'Credit Card' as const, accountNumber: '', currentBalance: -849.41, isActive: true, createdAt: new Date() },
    { name: 'TD CC 1091', type: 'Credit Card' as const, accountNumber: '1091', currentBalance: -2428.99, isActive: true, createdAt: new Date() },
    { name: 'KCB 1810', type: 'Bank' as const, accountNumber: '1810', currentBalance: 2706.69, isActive: true, createdAt: new Date() },
    { name: 'Me Only 8288', type: 'Bank' as const, accountNumber: '8288', currentBalance: 5994.03, isActive: true, createdAt: new Date() },
    { name: 'Shared 6708', type: 'Bank' as const, accountNumber: '6708', currentBalance: 852.74, isActive: true, createdAt: new Date() },
    { name: 'Silent Sound 4033', type: 'Bank' as const, accountNumber: '4033', currentBalance: 101.69, isActive: true, createdAt: new Date() },
  ];

  const accountIds = await db.accounts.bulkAdd(accounts, { allKeys: true }) as number[];

  const chartOfAccounts = [
    { accountNumber: '1000', name: 'Cash & Bank Accounts', type: 'Assets' as const, subtype: 'Current Assets', isActive: true },
    { accountNumber: '1100', name: 'Accounts Receivable', type: 'Assets' as const, subtype: 'Current Assets', isActive: true },
    { accountNumber: '1500', name: 'Fixed Assets', type: 'Assets' as const, subtype: 'Fixed Assets', isActive: true },
    { accountNumber: '2000', name: 'Credit Cards', type: 'Liabilities' as const, subtype: 'Current Liabilities', isActive: true },
    { accountNumber: '2100', name: 'Accounts Payable', type: 'Liabilities' as const, subtype: 'Current Liabilities', isActive: true },
    { accountNumber: '2500', name: 'Loans Payable', type: 'Liabilities' as const, subtype: 'Long-term Liabilities', isActive: true },
    { accountNumber: '3000', name: "Owner's Equity", type: 'Equity' as const, subtype: 'Equity', isActive: true },
    { accountNumber: '3100', name: "Owner's Draws", type: 'Equity' as const, subtype: 'Equity', isActive: true },
    { accountNumber: '4000', name: 'Service Revenue', type: 'Revenue' as const, subtype: 'Revenue', isActive: true },
    { accountNumber: '4100', name: 'Other Revenue', type: 'Revenue' as const, subtype: 'Revenue', isActive: true },
    { accountNumber: '5000', name: 'Software', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '5100', name: 'Meals', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '5200', name: 'Travel', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '5300', name: 'Marketing', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '5400', name: 'Office', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '5500', name: 'Continuing Education', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '5600', name: 'Utilities', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '5700', name: 'Internet', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '5800', name: 'Phone Charges', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '5900', name: 'Gas', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '6000', name: 'Vehicle Expenses', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '6100', name: 'Contract Labor', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '6200', name: 'Rental Insurance', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '6300', name: 'Bank Charges & Fees', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '6400', name: 'Gym', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '6500', name: 'Personal', type: 'Expenses' as const, subtype: 'Personal', isActive: true },
    { accountNumber: '6600', name: 'Due to/from Timmy Kent', type: 'Expenses' as const, subtype: 'Related Party', isActive: true },
    { accountNumber: '6700', name: 'Due to/from Mom', type: 'Expenses' as const, subtype: 'Related Party', isActive: true },
    { accountNumber: '6800', name: 'Amazon', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '6900', name: 'Credit Card Rewards', type: 'Revenue' as const, subtype: 'Other Income', isActive: true },
    { accountNumber: '7000', name: 'Boat', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '7100', name: 'Princess', type: 'Expenses' as const, subtype: 'Operating Expenses', isActive: true },
    { accountNumber: '7200', name: 'Amex Payment', type: 'Liabilities' as const, subtype: 'Credit Card Payment', isActive: true },
    { accountNumber: '7300', name: 'Unknown', type: 'Expenses' as const, subtype: 'Uncategorized', isActive: true },
  ];

  await db.chartOfAccounts.bulkAdd(chartOfAccounts);

  const vendors = [
    { name: 'Zoom', defaultAccount: 'Software', isActive: true, createdAt: new Date() },
    { name: 'Xero', defaultAccount: 'Software', isActive: true, createdAt: new Date() },
    { name: 'CPA Credits', defaultAccount: 'Continuing Education', isActive: true, createdAt: new Date() },
    { name: 'Apple', defaultAccount: 'Phone Charges', isActive: true, createdAt: new Date() },
    { name: 'Amazon', defaultAccount: 'Amazon', isActive: true, createdAt: new Date() },
    { name: 'AT&T', defaultAccount: 'Internet', isActive: true, createdAt: new Date() },
    { name: 'Restaurant/Grocery Vendor', defaultAccount: 'Meals', isActive: true, createdAt: new Date() },
    { name: 'Whole Foods', defaultAccount: 'Meals', isActive: true, createdAt: new Date() },
    { name: 'West Marine', defaultAccount: 'Boat', isActive: true, createdAt: new Date() },
    { name: 'Coco Park Animal Hospital', defaultAccount: 'Princess', isActive: true, createdAt: new Date() },
    { name: 'Healthmate Sauna', defaultAccount: 'Due to/from Timmy Kent', isActive: true, createdAt: new Date() },
    { name: 'AUM', defaultAccount: 'Utilities', isActive: true, createdAt: new Date() },
    { name: '7 Eleven', defaultAccount: 'Gas', isActive: true, createdAt: new Date() },
    { name: 'Airbnb', defaultAccount: 'Travel', isActive: true, createdAt: new Date() },
    { name: 'CapCut', defaultAccount: 'Software', isActive: true, createdAt: new Date() },
    { name: 'Brightline', defaultAccount: 'Travel', isActive: true, createdAt: new Date() },
    { name: 'American Airlines', defaultAccount: 'Travel', isActive: true, createdAt: new Date() },
    { name: 'Advance Auto Parts', defaultAccount: 'Vehicle Expenses', isActive: true, createdAt: new Date() },
    { name: 'Alo Yoga', defaultAccount: 'Gym', isActive: true, createdAt: new Date() },
    { name: 'Assurant Renters', defaultAccount: 'Rental Insurance', isActive: true, createdAt: new Date() },
    { name: '930co', defaultAccount: 'Marketing', isActive: true, createdAt: new Date() },
  ];

  await db.vendors.bulkAdd(vendors);

  const sampleTransactions = [
    { accountId: accountIds[0], date: new Date('2025-01-22'), description: 'ZOOM.COM 888-799-9666', amount: -15.99, cleanedAmount: -15.99, type: 'debit' as const, vendor: 'Zoom', chartAccountName: 'Software', statementPeriod: 'jan 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], date: new Date('2025-02-24'), description: 'ZOOM.COM 888-799-9666', amount: -15.99, cleanedAmount: -15.99, type: 'debit' as const, vendor: 'Zoom', chartAccountName: 'Software', statementPeriod: 'mar 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], date: new Date('2025-03-24'), description: 'ZOOM.COM 888-799-9666', amount: -15.99, cleanedAmount: -15.99, type: 'debit' as const, vendor: 'Zoom', chartAccountName: 'Software', statementPeriod: 'mar 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], date: new Date('2025-01-21'), description: 'XERO US INV-5953219', amount: -20.00, cleanedAmount: -20.00, type: 'debit' as const, vendor: 'Xero', chartAccountName: 'Software', statementPeriod: 'jan 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], date: new Date('2025-02-21'), description: 'XERO US INV-6034891', amount: -20.00, cleanedAmount: -20.00, type: 'debit' as const, vendor: 'Xero', chartAccountName: 'Software', statementPeriod: 'feb 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], date: new Date('2025-01-31'), description: 'WWW.CPACREDITS.COM', amount: -1525.00, cleanedAmount: -1525.00, type: 'debit' as const, vendor: 'CPA Credits', chartAccountName: 'Continuing Education', statementPeriod: 'feb 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], date: new Date('2025-04-17'), description: 'WWW.COCO-PARK.COM', amount: -635.47, cleanedAmount: -635.47, type: 'debit' as const, vendor: 'Coco Park Animal Hospital', chartAccountName: 'Princess', statementPeriod: 'apr 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], date: new Date('2025-05-21'), description: 'WWW.HEALTHMATESAUNA.COM', amount: -5300.00, cleanedAmount: -5300.00, type: 'debit' as const, vendor: 'Healthmate Sauna', chartAccountName: 'Due to/from Timmy Kent', statementPeriod: 'may 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], date: new Date('2025-04-18'), description: 'YARD HOUSE 0108338', amount: -103.21, cleanedAmount: -103.21, type: 'debit' as const, vendor: 'Restaurant/Grocery Vendor', chartAccountName: 'Meals', statementPeriod: 'apr 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], date: new Date('2025-05-29'), description: 'WEST MARINE DEERFIELD BEACH FL', amount: -177.84, cleanedAmount: -177.84, type: 'debit' as const, vendor: 'West Marine', chartAccountName: 'Boat', statementPeriod: 'jun 25', reconciled: false, createdAt: new Date() },
    { accountId: accountIds[2], date: new Date('2025-07-24'), description: '7-ELEVEN 10454 BOCA RATON FL', amount: -35.29, cleanedAmount: -35.29, type: 'debit' as const, vendor: '7 Eleven', chartAccountName: 'Gas', statementPeriod: 'aug 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[2], date: new Date('2025-10-23'), description: 'AIRBNB HM2QHN5MF8 SAN FRANCISCO CA', amount: -635.13, cleanedAmount: -635.13, type: 'debit' as const, vendor: 'Airbnb', chartAccountName: 'Travel', statementPeriod: 'nov 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[2], date: new Date('2025-07-23'), description: 'APPLE.COM/BILL', amount: -38.99, cleanedAmount: -38.99, type: 'debit' as const, vendor: 'Apple', chartAccountName: 'Phone Charges', statementPeriod: 'aug 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[3], date: new Date('2025-10-28'), description: 'CAPCUT WWW.TIKTOK.COM', amount: -11.99, cleanedAmount: -11.99, type: 'debit' as const, vendor: 'CapCut', chartAccountName: 'Software', statementPeriod: 'nov 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[4], date: new Date('2025-01-24'), description: 'ATT BILL PAYMENT 800 331 0500', amount: -63.75, cleanedAmount: -63.75, type: 'debit' as const, vendor: 'AT&T', chartAccountName: 'Internet', statementPeriod: 'jan 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[4], date: new Date('2025-02-24'), description: 'ATT BILL PAYMENT 800 331 0500', amount: -63.75, cleanedAmount: -63.75, type: 'debit' as const, vendor: 'AT&T', chartAccountName: 'Internet', statementPeriod: 'feb 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[5], date: new Date('2025-06-17'), description: 'AMEX EPAYMENT ACH PMT', amount: -16000, cleanedAmount: -16000, type: 'debit' as const, vendor: 'Amex Payment', chartAccountName: 'Amex Payment', statementPeriod: 'jun 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[5], date: new Date('2025-01-22'), description: 'AUM PAYMENT ****864036', amount: -113.91, cleanedAmount: -113.91, type: 'debit' as const, vendor: 'AUM', chartAccountName: 'Utilities', statementPeriod: 'feb 25', reconciled: true, createdAt: new Date() },
    { accountId: accountIds[5], date: new Date('2025-02-21'), description: 'AUM PAYMENT ****864036', amount: -114.86, cleanedAmount: -114.86, type: 'debit' as const, vendor: 'AUM', chartAccountName: 'Utilities', statementPeriod: 'mar 25', reconciled: true, createdAt: new Date() },
  ];

  await db.transactions.bulkAdd(sampleTransactions);

  const sampleReconciliations = [
    { accountId: accountIds[0], period: 'jan 25', statementDate: new Date('2025-01-25'), previousBalance: 17149.99, payments: 8591.99, charges: 5378.93, fees: 0, interest: 146.13, newBalance: 14083.06, inExcelBalance: 14083.06, variance: 0, isReconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], period: 'feb 25', statementDate: new Date('2025-02-25'), previousBalance: 14083.06, payments: 3138.68, charges: 11858.46, fees: 325, interest: 307.20, newBalance: 23435.04, inExcelBalance: 23435.04, variance: 0, isReconciled: true, createdAt: new Date() },
    { accountId: accountIds[0], period: 'mar 25', statementDate: new Date('2025-03-25'), previousBalance: 23435.04, payments: 15164.77, charges: 8408.66, fees: 0, interest: 285.27, newBalance: 16964.20, inExcelBalance: 16964.20, variance: 0, isReconciled: true, createdAt: new Date() },
    { accountId: accountIds[4], period: 'jan 25', statementDate: new Date('2025-01-31'), previousBalance: 554.39, payments: -4877.74, charges: 0, fees: 0, interest: 0, newBalance: 575.00, inExcelBalance: 575.00, variance: 0, isReconciled: true, createdAt: new Date() },
    { accountId: accountIds[5], period: 'jan 25', statementDate: new Date('2025-01-20'), previousBalance: 4064.84, payments: -7207.91, charges: 0, fees: 0, interest: 0, newBalance: 5994.03, inExcelBalance: 5994.03, variance: 0, isReconciled: true, createdAt: new Date() },
  ];

  await db.reconciliations.bulkAdd(sampleReconciliations);
}
