
import React, { useState, useEffect } from 'react';
import { ScreenName, Transaction, Account, Currency, Holding, Budget } from './types';
import { ALL_TRANSACTIONS, ACCOUNTS, BUDGETS } from './mockData';
import { TransactionContext } from './TransactionContext';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { AnalyticsScreen } from './screens/AnalyticsScreen';
import { BottomNavigation, SideNavigation } from './components/Navigation';
import { AddMenuScreen } from './screens/AddMenuScreen';
import { ManualEntryScreen } from './screens/ManualEntryScreen';
import { OCRScreen } from './screens/OCRScreen';
import { PDFImportScreen } from './screens/PDFImportScreen';
import { BankSyncScreen } from './screens/BankSyncScreen';
import { BudgetScreen } from './screens/BudgetScreen';
import { AccountsScreen } from './screens/AccountsScreen';
import { ProfileScreen } from './screens/ProfileScreen';

const App: React.FC = () => {
    const [currentScreen, setCurrentScreen] = useState<ScreenName>('WELCOME');
    const [previousScreen, setPreviousScreen] = useState<ScreenName>('DASHBOARD');

    // 2. Manage Global State - With Persistence
    const [transactions, setTransactions] = useState<Transaction[]>(() => {
        const saved = localStorage.getItem('transactions');
        return saved ? JSON.parse(saved) : ALL_TRANSACTIONS;
    });
    const [accounts, setAccounts] = useState<Account[]>(() => {
        const saved = localStorage.getItem('accounts');
        return saved ? JSON.parse(saved) : ACCOUNTS;
    });

    useEffect(() => {
        localStorage.setItem('transactions', JSON.stringify(transactions));
    }, [transactions]);

    useEffect(() => {
        localStorage.setItem('accounts', JSON.stringify(accounts));
    }, [accounts]);

    const [budgets, setBudgets] = useState<Budget[]>(() => {
        const saved = localStorage.getItem('budgets');
        return saved ? JSON.parse(saved) : BUDGETS;
    });

    useEffect(() => {
        localStorage.setItem('budgets', JSON.stringify(budgets));
    }, [budgets]);
    const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);

    // Simple static exchange rates for demo (Base: MXN)
    const exchangeRates: Record<Currency, number> = {
        MXN: 1,
        USD: 20.50
    };

    const addTransaction = (newTx: Transaction) => {
        // --- SMART MATCHING LOGIC START (Duplicates/Transfers) ---
        let matchFound = false;
        let updatedTransactions = [...transactions];

        if (newTx.type !== 'transfer' && newTx.type !== 'investment') {
            const matchIndex = updatedTransactions.findIndex(existing => {
                if (existing.type === 'transfer') return false;
                if (existing.accountId === newTx.accountId) return false;

                const date1 = new Date(existing.date);
                const date2 = new Date(newTx.date);
                const diffTime = Math.abs(date2.getTime() - date1.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays > 2) return false;

                if (Math.abs(existing.amount) !== Math.abs(newTx.amount)) return false;

                const validPair = (existing.type === 'expense' && newTx.type === 'income') ||
                    (existing.type === 'income' && newTx.type === 'expense');

                return validPair;
            });

            if (matchIndex >= 0) {
                matchFound = true;
                const existing = updatedTransactions[matchIndex];
                const isNewTxExpense = newTx.type === 'expense';
                const sourceId = isNewTxExpense ? newTx.accountId : existing.accountId;
                const destId = isNewTxExpense ? existing.accountId : newTx.accountId;

                updatedTransactions[matchIndex] = {
                    ...existing,
                    type: 'transfer',
                    category: 'Transferencia',
                    title: `Transferencia: ${existing.title} ↔ ${newTx.title}`.substring(0, 60),
                    icon: 'sync_alt',
                    accountId: sourceId,
                    destinationAccountId: destId,
                    amount: -Math.abs(existing.amount)
                };
                setTransactions(updatedTransactions);
            }
        }

        if (!matchFound) {
            setTransactions(prev => [newTx, ...prev]);
        }

        // --- CRITICAL FIX: STOP HERE IF IMPORTED ---
        // If the transaction comes from a PDF Import, we assume the Account Balance/Holdings
        // were already set to the "Final Snapshot" value by the PDF parser.
        // We do NOT want to replay historical transactions against that final snapshot,
        // or we will double-count (inflate) the portfolio.
        if (newTx.fromImport) return;

        // --- ACCOUNT UPDATE LOGIC (Only for manual entries) ---
        const amount = Math.abs(newTx.amount);

        setAccounts(prevAccounts => prevAccounts.map(acc => {
            // Handle Investment Holdings Logic
            if (newTx.type === 'investment' && acc.id === newTx.accountId && newTx.symbol && newTx.quantity) {
                const currentHoldings = acc.holdings || [];
                const existingHoldingIndex = currentHoldings.findIndex(h => h.symbol === newTx.symbol);
                let updatedHoldings = [...currentHoldings];
                const qty = newTx.quantity;

                // BUY (qty > 0) or SELL (qty < 0)
                if (existingHoldingIndex >= 0) {
                    const h = updatedHoldings[existingHoldingIndex];

                    // If Buy, calculate new avg cost. If Sell, avg cost stays same (FIFO/Average logic simplified).
                    if (qty > 0) {
                        const totalCost = (h.quantity * h.averageCost) + (qty * (newTx.pricePerShare || 0));
                        const totalQty = h.quantity + qty;
                        updatedHoldings[existingHoldingIndex] = {
                            ...h,
                            quantity: totalQty,
                            averageCost: totalQty > 0 ? totalCost / totalQty : 0
                        };
                    } else {
                        // Selling: quantity reduces, average cost remains (until FIFO logic implemented)
                        const totalQty = h.quantity + qty; // qty is negative
                        updatedHoldings[existingHoldingIndex] = {
                            ...h,
                            quantity: Math.max(0, totalQty)
                        };
                        if (updatedHoldings[existingHoldingIndex].quantity === 0) {
                            updatedHoldings.splice(existingHoldingIndex, 1);
                        }
                    }
                } else if (qty > 0) {
                    // Initial Buy
                    updatedHoldings.push({
                        symbol: newTx.symbol,
                        quantity: qty,
                        averageCost: newTx.pricePerShare || 0,
                        name: newTx.title
                    });
                }

                const cashChange = qty > 0 ? -amount : amount;

                return { ...acc, holdings: updatedHoldings, balance: acc.balance + cashChange };
            }

            if (newTx.type === 'expense' && acc.id === newTx.accountId) {
                return { ...acc, balance: acc.balance - amount };
            }
            if (newTx.type === 'income' && acc.id === newTx.accountId) {
                return { ...acc, balance: acc.balance + amount };
            }
            if (newTx.type === 'transfer') {
                if (acc.id === newTx.accountId) {
                    return { ...acc, balance: acc.balance - amount };
                }
                if (acc.id === newTx.destinationAccountId) {
                    return { ...acc, balance: acc.balance + amount };
                }
            }
            return acc;
        }));
    };

    const addAccount = (account: Account) => {
        setAccounts(prev => [...prev, account]);
    };

    const updateAccount = (updatedAccount: Account) => {
        setAccounts(prev => prev.map(acc => acc.id === updatedAccount.id ? updatedAccount : acc));
    };

    const deleteAccount = (id: string) => {
        // 1. Remove the account itself
        setAccounts(prev => prev.filter(acc => acc.id !== id));

        // 2. Remove all transactions related to this account
        // (both as source accountId and as destinationAccountId for transfers)
        setTransactions(prev => {
            const filtered = prev.filter(tx => tx.accountId !== id && tx.destinationAccountId !== id);
            // Persist to localStorage immediately to keep state consistent after reload
            localStorage.setItem('transactions', JSON.stringify(filtered));
            return filtered;
        });

        // 3. Clear selection if it was the active account
        if (selectedAccountId === id) {
            setSelectedAccountId(null);
        }
    };

    const navigateTo = (screen: ScreenName) => {
        if (screen !== 'ADD_MENU' && screen !== 'MANUAL_ENTRY' && screen !== 'OCR_SCAN' && screen !== 'PDF_IMPORT' && screen !== 'BANK_SYNC') {
            setPreviousScreen(screen);
        }
        setCurrentScreen(screen);
    };

    const handleBack = () => {
        setCurrentScreen(previousScreen);
    }

    const renderScreen = () => {
        switch (currentScreen) {
            case 'WELCOME':
                return <WelcomeScreen onNavigate={navigateTo} />;
            case 'DASHBOARD':
                return <DashboardScreen onNavigate={navigateTo} />;
            case 'ANALYTICS':
                return <AnalyticsScreen />;
            case 'ADD_MENU':
                return <AddMenuScreen onNavigate={navigateTo} onClose={handleBack} />;
            case 'MANUAL_ENTRY':
                return <ManualEntryScreen onBack={handleBack} onNavigate={navigateTo} />;
            case 'OCR_SCAN':
                return <OCRScreen onBack={handleBack} onNavigate={navigateTo} />;
            case 'PDF_IMPORT':
                return <PDFImportScreen onBack={handleBack} onNavigate={navigateTo} />;
            case 'BANK_SYNC':
                return <BankSyncScreen onBack={handleBack} />;
            case 'ACCOUNTS':
                return <AccountsScreen onNavigate={navigateTo} />;
            case 'BUDGETS':
                return <BudgetScreen onBack={() => navigateTo('DASHBOARD')} onNavigate={navigateTo} />;
            case 'PROFILE':
                return <ProfileScreen onNavigate={navigateTo} />;
            default:
                return <div className="p-10 text-center">Screen {currentScreen} not implemented yet.</div>;
        }
    };

    const showNav = ['DASHBOARD', 'ANALYTICS', 'ACCOUNTS', 'BUDGETS', 'PROFILE'].includes(currentScreen);

    return (
        <TransactionContext.Provider value={{ transactions, accounts, budgets, selectedAccountId, setSelectedAccountId, addTransaction, addAccount, updateAccount, deleteAccount, exchangeRates }}>
            {/* Main Desktop Container: Full Width, Flex Row */}
            <div className="flex h-screen w-full font-display overflow-hidden relative selection:bg-primary/30 text-text-main dark:text-white">

                {/* Sidebar - Visible only on LG screens */}
                {showNav && (
                    <SideNavigation currentScreen={currentScreen} onNavigate={navigateTo} />
                )}

                {/* Main Content Area */}
                <div className="flex-1 flex flex-col h-full relative overflow-hidden transition-all duration-300">
                    <main className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar">
                        {renderScreen()}
                    </main>
                </div>

                {/* Bottom Nav - Visible only on Mobile/Tablet */}
                {showNav && (
                    <BottomNavigation currentScreen={currentScreen} onNavigate={navigateTo} />
                )}

            </div>
        </TransactionContext.Provider>
    );
};

export default App;
