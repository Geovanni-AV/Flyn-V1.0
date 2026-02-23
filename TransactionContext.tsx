import React, { createContext } from 'react';
import { Transaction, Account, Currency, Budget } from './types';

export interface TransactionContextType {
  transactions: Transaction[];
  accounts: Account[];
  budgets: Budget[]; // Added Budgets

  // Global Filter State
  selectedAccountId: string | null;
  setSelectedAccountId: (id: string | null) => void;

  addTransaction: (transaction: Transaction) => void;
  // Account Management
  addAccount: (account: Account) => void;
  updateAccount: (account: Account) => void;
  deleteAccount: (id: string) => void;

  // Currency Utils
  exchangeRates: Record<Currency, number>;
}

export const TransactionContext = createContext<TransactionContextType>({
  transactions: [],
  accounts: [],
  budgets: [], // Added Default
  selectedAccountId: null,
  setSelectedAccountId: () => { },
  addTransaction: () => { },
  addAccount: () => { },
  updateAccount: () => { },
  deleteAccount: () => { },
  exchangeRates: { MXN: 1, USD: 20.50 }, // Default fallback
});
