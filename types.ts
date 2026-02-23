
export type ScreenName =
  | 'WELCOME'
  | 'DASHBOARD'
  | 'ANALYTICS'
  | 'ADD_MENU'
  | 'MANUAL_ENTRY'
  | 'OCR_SCAN'
  | 'PDF_IMPORT'
  | 'BANK_SYNC'
  | 'ACCOUNTS'
  | 'BUDGETS'
  | 'PROFILE';

export type Currency = 'MXN' | 'USD';

export interface SubAccount {
  id: string;
  name: string; // e.g., "Vista", "Inversión", "Apartados"
  balance: number;
}

export interface Holding {
  symbol: string; // AAPL, NVDA
  name?: string; // Apple Inc.
  quantity: number;
  averageCost: number;
  currentPrice?: number; // Fetched real-time or imported from PDF
}

export interface Account {
  id: string;
  name: string;
  type: 'bank' | 'cash' | 'credit' | 'investment';
  balance: number; // For investment, this represents Cash Balance + Portfolio Value usually, or just Cash. Logic defined in App.
  currency: Currency;
  subAccounts?: SubAccount[];
  holdings?: Holding[]; // New: Stock portfolio
  bankName?: string;
  last4?: string;
  color: string;
}

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  date: string;
  category: string;
  type: 'expense' | 'income' | 'transfer' | 'investment'; // Added investment type
  icon: string;
  accountId?: string;
  destinationAccountId?: string;
  color?: string;
  // Investment Metadata
  symbol?: string;
  pricePerShare?: number;
  quantity?: number;
  // System Metadata
  fromImport?: boolean; // Prevents double-counting logic in App.tsx
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number;
  icon: string;
  color: string;
  warningLevel: 'safe' | 'warning' | 'critical' | 'exceeded';
}

export interface ChartDataPoint {
  name: string;
  value: number;
}
