import React, { useContext, useState, useEffect, useCallback } from 'react';
import { ScreenName, Account, SubAccount, Currency } from '../types';
import { TransactionContext } from '../TransactionContext';
import { AccountFilter } from '../components/AccountFilter';

interface Props {
    onNavigate: (screen: ScreenName) => void;
}

export const AccountsScreen: React.FC<Props> = ({ onNavigate }) => {
    const { accounts, addAccount, updateAccount, deleteAccount, selectedAccountId, setSelectedAccountId, exchangeRates } = useContext(TransactionContext);

    const [displayCurrency, setDisplayCurrency] = useState<Currency>('MXN');
    const [isEditing, setIsEditing] = useState(false);
    const [editingAccount, setEditingAccount] = useState<Partial<Account> | null>(null);

    // Real-time Data State
    const [livePrices, setLivePrices] = useState<Record<string, number>>({});
    const [isLoadingPrices, setIsLoadingPrices] = useState(false);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

    // FETCH REAL MARKET DATA
    const fetchRealTimePrices = useCallback(async () => {
        setIsLoadingPrices(true);

        const uniqueSymbols: string[] = Array.from(new Set(accounts.flatMap(a => a.holdings?.map(h => h.symbol) || [])));

        if (uniqueSymbols.length === 0) {
            setIsLoadingPrices(false);
            return;
        }

        const newPrices: Record<string, number> = { ...livePrices };

        // Fetch concurrently
        await Promise.all(uniqueSymbols.map(async (symbol) => {
            try {
                // Using CORS proxy to access Yahoo Finance Public API
                const response = await fetch(`https://corsproxy.io/?https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d`);
                if (!response.ok) throw new Error('Network response was not ok');

                const data: any = await response.json();
                const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;

                if (price) {
                    newPrices[symbol] = price;
                }
            } catch (e) {
                console.warn(`Could not fetch price for ${symbol}, keeping previous value.`);
            }
        }));

        setLivePrices(newPrices);
        setLastUpdated(new Date());
        setIsLoadingPrices(false);
    }, [accounts, livePrices]);

    // Initial Fetch on Mount
    useEffect(() => {
        fetchRealTimePrices();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const getAccountTotal = (acc: Account): number => {
        // 1. Subaccounts (Cash)
        let total = acc.balance;
        if (acc.subAccounts && acc.subAccounts.length > 0) {
            total = acc.subAccounts.reduce((sum, sub) => sum + sub.balance, 0);
        }

        // 2. Holdings (Investments)
        if (acc.holdings && acc.holdings.length > 0) {
            const portfolioValue = acc.holdings.reduce((sum, h) => {
                // Priority: 1. Live Price, 2. Imported Market Price (Snapshot), 3. Average Cost
                const price = livePrices[h.symbol] || h.currentPrice || h.averageCost;
                return sum + (h.quantity * price);
            }, 0);
            // For calculation of Net Worth, we sum Cash + Portfolio Value
            total += portfolioValue;
        }

        return total;
    };

    const totalHeldMXN = accounts.filter(a => a.currency === 'MXN').reduce((sum, a) => sum + getAccountTotal(a), 0);
    const totalHeldUSD = accounts.filter(a => a.currency === 'USD').reduce((sum, a) => sum + getAccountTotal(a), 0);

    const netWorth = displayCurrency === 'MXN'
        ? totalHeldMXN + (totalHeldUSD * exchangeRates.USD)
        : (totalHeldMXN / exchangeRates.USD) + totalHeldUSD;

    const handleSelectAccount = (id: string) => {
        if (selectedAccountId === id) setSelectedAccountId(null);
        else setSelectedAccountId(id);
    };

    const handleEditClick = (e: React.MouseEvent, account: Account) => {
        e.stopPropagation();
        const accCopy = JSON.parse(JSON.stringify(account));
        setEditingAccount(accCopy);
        setIsEditing(true);
    };

    const handleAddClick = () => {
        setEditingAccount({
            id: Date.now().toString(),
            name: '',
            type: 'bank',
            balance: 0,
            currency: 'MXN',
            subAccounts: [],
            holdings: [],
            color: 'bg-gradient-to-br from-blue-600 to-blue-800'
        });
        setIsEditing(true);
    };

    const handleSaveAccount = () => {
        if (!editingAccount || !editingAccount.name) return;
        const newAcc = editingAccount as Account;
        const exists = accounts.find(a => a.id === newAcc.id);
        if (exists) updateAccount(newAcc); else addAccount(newAcc);
        setIsEditing(false);
        setEditingAccount(null);
    };

    const handleDeleteAccount = () => {
        if (!editingAccount || !editingAccount.id) return;

        if (window.confirm("¿Estás seguro de que deseas eliminar esta cuenta? Esta acción no se puede deshacer y borrará permanentemente la cuenta de tu lista.")) {
            deleteAccount(editingAccount.id);
            setIsEditing(false);
            setEditingAccount(null);
        }
    };

    const COLORS = ['bg-gradient-to-br from-blue-600 to-blue-800', 'bg-gradient-to-br from-red-600 to-red-800', 'bg-gradient-to-br from-green-600 to-green-800', 'bg-gradient-to-br from-purple-600 to-purple-800', 'bg-gradient-to-br from-gray-800 to-black', 'bg-gradient-to-br from-yellow-600 to-yellow-800', 'bg-gradient-to-br from-teal-600 to-teal-800', 'bg-gradient-to-br from-indigo-600 to-indigo-800'];

    const renderAccountCard = (account: Account) => {
        const isSelected = selectedAccountId === account.id;

        // --- Investment Logic ---
        let cashBalance = account.balance;
        if (account.subAccounts && account.subAccounts.length > 0) {
            cashBalance = account.subAccounts.reduce((s, sub) => s + sub.balance, 0);
        }

        let portfolioMarketValue = 0;
        let portfolioCostBasis = 0;

        // Sort holdings by Value (High to Low)
        const sortedHoldings = account.holdings ? [...account.holdings].sort((a, b) => {
            const priceA = livePrices[a.symbol] || a.currentPrice || a.averageCost;
            const priceB = livePrices[b.symbol] || b.currentPrice || b.averageCost;
            return (b.quantity * priceB) - (a.quantity * priceA);
        }) : [];

        if (sortedHoldings.length > 0) {
            sortedHoldings.forEach(h => {
                // If live price is 0 or unavailable, check if we have a PDF snapshot price, otherwise cost.
                const currentPrice = livePrices[h.symbol] || h.currentPrice || h.averageCost;
                portfolioMarketValue += h.quantity * currentPrice;
                portfolioCostBasis += h.quantity * h.averageCost;
            });
        }

        // Net Liquidation Value
        const totalAccountValue = cashBalance + portfolioMarketValue;
        const isInvestment = account.type === 'investment' || (sortedHoldings.length > 0);

        // P/L Calculation (Strictly on Portfolio)
        const plValue = portfolioMarketValue - portfolioCostBasis;
        const plPercent = portfolioCostBasis > 0 ? (plValue / portfolioCostBasis) * 100 : 0;

        return (
            <div
                key={account.id}
                onClick={() => handleSelectAccount(account.id)}
                className={`p-6 rounded-[2rem] text-white shadow-lg relative overflow-hidden mb-4 md:mb-0 ${account.color || 'bg-gradient-to-br from-blue-600 to-blue-800'} 
                cursor-pointer transition-all duration-300 group hover:shadow-xl hover:-translate-y-1
                ${isSelected ? 'ring-4 ring-offset-4 ring-primary scale-[1.01] z-10' : 'opacity-100 hover:scale-[1.02]'}`}
            >
                {/* Abstract Background pattern */}
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMDUiLz48L3N2Zz4=')] opacity-30"></div>
                <div className="absolute -right-8 -top-8 text-white opacity-10 rotate-12 group-hover:rotate-6 transition-transform duration-700">
                    <span className="material-symbols-outlined text-[150px]">
                        {isInvestment ? 'candlestick_chart' : account.type === 'bank' ? 'account_balance' : 'credit_card'}
                    </span>
                </div>

                {isSelected && (
                    <div className="absolute top-3 right-3 z-20 bg-white text-primary rounded-full p-1.5 shadow-md animate-in zoom-in">
                        <span className="material-symbols-outlined text-sm font-bold">check</span>
                    </div>
                )}

                <div className="relative z-10">
                    <div className="flex justify-between items-start mb-6">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-white/60 text-[10px] font-bold uppercase tracking-widest border border-white/20 px-2 py-0.5 rounded-full backdrop-blur-sm">
                                    {account.type === 'bank' ? 'Banco' : account.type === 'investment' ? 'Inversión' : account.type === 'cash' ? 'Efectivo' : 'Crédito'}
                                </span>
                                <span className="text-[10px] font-bold bg-black/20 text-white/90 px-2 py-0.5 rounded-md backdrop-blur-md border border-white/10">{account.currency}</span>
                            </div>
                            <h3 className="font-bold text-xl md:text-2xl tracking-tight text-white drop-shadow-sm">{account.name}</h3>
                            {account.bankName && <p className="text-white/70 text-sm font-medium">{account.bankName}</p>}
                        </div>

                        <div className="flex gap-2">
                            {isInvestment && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); fetchRealTimePrices(); }}
                                    className="group/refresh size-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition-all border border-white/10"
                                >
                                    <span className={`material-symbols-outlined text-sm text-white ${isLoadingPrices ? 'animate-spin' : 'group-hover/refresh:rotate-180 transition-transform'}`}>refresh</span>
                                </button>
                            )}
                            <button onClick={(e) => handleEditClick(e, account)} className="size-8 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md transition-all border border-white/10">
                                <span className="material-symbols-outlined text-white text-sm">edit</span>
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1 mb-4">
                        <p className="text-white/60 text-xs font-medium uppercase tracking-wider">Valor Total</p>
                        <p className="text-3xl md:text-4xl font-bold tracking-tighter text-white drop-shadow-sm">
                            {totalAccountValue.toLocaleString('en-US', { style: 'currency', currency: account.currency })}
                        </p>
                    </div>

                    {isInvestment && (
                        <div className="flex gap-3 mb-2">
                            <div className="flex-1 bg-black/20 p-3 rounded-xl backdrop-blur-md border border-white/5">
                                <p className="text-[9px] text-white/50 uppercase font-bold mb-1">Portafolio (Activos)</p>
                                <p className="font-bold text-sm md:text-base text-white">{portfolioMarketValue.toLocaleString('en-US', { style: 'currency', currency: account.currency })}</p>
                            </div>
                            <div className="flex-1 bg-black/20 p-3 rounded-xl backdrop-blur-md border border-white/5">
                                <p className="text-[9px] text-white/50 uppercase font-bold mb-1">Efectivo Disp.</p>
                                <p className={`font-bold text-sm md:text-base ${cashBalance < 0 ? 'text-red-300' : 'text-white'}`}>{cashBalance.toLocaleString('en-US', { style: 'currency', currency: account.currency })}</p>
                            </div>
                        </div>
                    )}

                    {isInvestment && (
                        <div className="flex justify-between items-center py-2 border-t border-white/10 mt-2">
                            <p className="text-white/60 text-xs font-medium">Rendimiento Histórico</p>
                            <div className={`flex items-center gap-1 ${plValue >= 0 ? 'text-green-300' : 'text-red-300'}`}>
                                <span className="material-symbols-outlined text-sm">{plValue >= 0 ? 'trending_up' : 'trending_down'}</span>
                                <span className="font-bold text-sm shadow-black drop-shadow-sm">
                                    {plValue >= 0 ? '+' : ''}{plValue.toLocaleString('en-US', { style: 'currency', currency: account.currency })}
                                </span>
                                <span className="text-xs bg-white/10 px-1.5 py-0.5 rounded ml-1 font-bold">
                                    {plPercent.toFixed(2)}%
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Investment Portfolio Table */}
                    {isInvestment && sortedHoldings.length > 0 && isSelected && (
                        <div className="mt-4 pt-4 border-t border-white/20 animate-in slide-in-from-top-4 fade-in duration-500">
                            <div className="grid grid-cols-5 text-[10px] text-white/50 font-bold uppercase mb-3 px-1">
                                <span className="col-span-1">Activo</span>
                                <span className="text-right">Precio</span>
                                <span className="text-right">Costo</span>
                                <span className="text-right">P/L $</span>
                                <span className="text-right">Valor</span>
                            </div>
                            <div className="space-y-2 max-h-40 overflow-y-auto pr-1 customize-scrollbar">
                                {sortedHoldings.map((h, idx) => {
                                    const currPrice = livePrices[h.symbol] || h.currentPrice || h.averageCost;
                                    const val = h.quantity * currPrice;
                                    // Individual P/L
                                    const gainPerShare = (currPrice - h.averageCost);
                                    const gainTotal = gainPerShare * h.quantity;
                                    const gainPercent = h.averageCost > 0 ? (gainPerShare / h.averageCost) * 100 : 0;

                                    return (
                                        <div key={idx} className="grid grid-cols-5 text-xs items-center bg-white/5 p-2 rounded-lg hover:bg-white/10 transition-colors">
                                            <div className="col-span-1 flex flex-col">
                                                <span className="font-bold text-white">{h.symbol}</span>
                                                <span className="text-[9px] text-white/50">{h.quantity.toFixed(2)} acc.</span>
                                            </div>
                                            <div className="text-right font-medium text-white/90">
                                                ${currPrice.toFixed(2)}
                                            </div>
                                            <div className="text-right text-white/50">${h.averageCost.toFixed(2)}</div>
                                            <div className="text-right flex flex-col items-end">
                                                <span className={`font-bold ${gainTotal >= 0 ? 'text-green-300' : 'text-red-300'} text-[11px]`}>
                                                    {gainTotal >= 0 ? '+' : ''}{gainTotal.toLocaleString('en-US', { currency: account.currency, minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                                </span>
                                                <span className={`text-[9px] ${gainPercent >= 0 ? 'text-green-400' : 'text-red-400'} opacity-70`}>
                                                    {gainPercent.toFixed(1)}%
                                                </span>
                                            </div>
                                            <div className="text-right font-bold text-white">{val.toLocaleString('en-US', { style: 'currency', currency: account.currency })}</div>
                                        </div>
                                    )
                                })}
                            </div>
                            {lastUpdated && (
                                <div className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-white/40 bg-black/20 py-1.5 rounded-lg">
                                    <span className="material-symbols-outlined text-[12px]">schedule</span>
                                    <span>Actualizado: {lastUpdated.toLocaleTimeString()} via Yahoo Finance</span>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Standard Subaccounts */}
                    {!isInvestment && account.subAccounts && account.subAccounts.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-white/20 space-y-2">
                            {account.subAccounts.slice(0, 3).map(sub => (
                                <div key={sub.id} className="flex justify-between items-center text-xs text-white/90 bg-white/5 p-2 rounded-lg">
                                    <span className="font-medium">{sub.name}</span>
                                    <span className="font-bold text-white/80">{sub.balance.toLocaleString('en-US', { style: 'currency', currency: account.currency })}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark h-full min-h-0 animate-in fade-in duration-500">
            <div className="relative z-50 flex items-center p-6 bg-background-light dark:bg-background-dark shrink-0 border-b border-gray-100 dark:border-gray-800">
                <button onClick={() => onNavigate('DASHBOARD')} className="size-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors mr-2 lg:hidden">
                    <span className="material-symbols-outlined text-2xl text-text-main dark:text-white">arrow_back</span>
                </button>
                <div className="flex-1">
                    <h2 className="text-2xl font-bold text-text-main dark:text-white tracking-tight">Mis Cuentas</h2>
                    <p className="text-xs text-text-secondary">Gestiona tu patrimonio y activos</p>
                </div>

                <div className="flex items-center gap-3">
                    <AccountFilter />
                    <button
                        className="bg-primary text-white font-bold text-sm flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all active:scale-95"
                        onClick={handleAddClick}
                    >
                        <span className="material-symbols-outlined text-xl">add_circle</span>
                        <span className="hidden sm:inline">Nueva Cuenta</span>
                    </button>
                </div>
            </div>

            <div className="flex-1 px-6 md:px-8 overflow-y-auto no-scrollbar pb-32 pt-6">

                <div className="mb-8 w-full h-auto min-h-[180px] rounded-[2rem] bg-gradient-to-r from-gray-900 via-gray-800 to-black text-white p-8 shadow-xl relative overflow-hidden flex flex-col justify-center">
                    {/* Decorative elements */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>

                    <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
                        <div className="text-center md:text-left">
                            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
                                <div className="p-1.5 bg-white/10 rounded-lg backdrop-blur-md">
                                    <span className="material-symbols-outlined text-primary text-lg">monetization_on</span>
                                </div>
                                <p className="text-gray-400 text-sm font-bold uppercase tracking-widest">Patrimonio Neto Total</p>
                            </div>
                            <h1 className="text-5xl md:text-6xl font-bold tracking-tighter text-white drop-shadow-lg">
                                {netWorth.toLocaleString('en-US', { style: 'currency', currency: displayCurrency })}
                            </h1>
                            <button
                                onClick={() => setDisplayCurrency(prev => prev === 'MXN' ? 'USD' : 'MXN')}
                                className="mt-3 text-[10px] font-bold text-gray-400 hover:text-white flex items-center justify-center md:justify-start gap-1 transition-colors mx-auto md:mx-0"
                            >
                                <span className="material-symbols-outlined text-xs">swap_horiz</span>
                                Cambiar a {displayCurrency === 'MXN' ? 'USD' : 'MXN'}
                            </button>
                        </div>

                        <div className="flex gap-4 w-full md:w-auto">
                            <div className="flex-1 md:w-40 bg-white/5 border border-white/10 rounded-2xl p-4 text-center backdrop-blur-sm hover:bg-white/10 transition-colors">
                                <p className="text-[10px] text-gray-400 uppercase font-bold mb-1">En Pesos (MXN)</p>
                                <p className="font-bold text-lg text-white">{totalHeldMXN.toLocaleString('en-US', { style: 'currency', currency: 'MXN' })}</p>
                            </div>
                            <div className="flex-1 md:w-40 bg-white/5 border border-white/10 rounded-2xl p-4 text-center backdrop-blur-sm hover:bg-white/10 transition-colors">
                                <p className="text-[10px] text-gray-400 uppercase font-bold mb-1">En Dólares (USD)</p>
                                <p className="font-bold text-lg text-white">{totalHeldUSD.toLocaleString('en-US', { style: 'currency', currency: 'USD' })}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="space-y-6 md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:space-y-0">
                    {accounts.map(renderAccountCard)}
                </div>

            </div>

            {isEditing && editingAccount && (
                <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 animate-in fade-in duration-300">
                    <div className="bg-white dark:bg-surface-dark w-full max-w-lg rounded-3xl p-6 shadow-2xl animate-in slide-in-from-bottom-10 zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
                        <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-100 dark:border-gray-800">
                            <div>
                                <h3 className="text-2xl font-bold text-text-main dark:text-white">{accounts.find(a => a.id === editingAccount.id) ? 'Editar Cuenta' : 'Nueva Cuenta'}</h3>
                                <p className="text-xs text-text-secondary">Completa la información de tu cuenta</p>
                            </div>
                            <button onClick={() => setIsEditing(false)} className="bg-gray-100 dark:bg-gray-800 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"><span className="material-symbols-outlined text-text-main dark:text-white">close</span></button>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-5 pr-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="col-span-1 md:col-span-2">
                                    <label className="text-xs font-bold uppercase text-text-secondary mb-1.5 block">Nombre de la cuenta</label>
                                    <input
                                        type="text"
                                        value={editingAccount.name}
                                        onChange={e => setEditingAccount({ ...editingAccount, name: e.target.value })}
                                        className="w-full p-4 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none dark:text-white font-medium"
                                        placeholder="Ej. Banorte Nómina"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold uppercase text-text-secondary mb-1.5 block">Banco / Institución</label>
                                    <input
                                        type="text"
                                        value={editingAccount.bankName || ''}
                                        onChange={e => setEditingAccount({ ...editingAccount, bankName: e.target.value })}
                                        className="w-full p-3 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none dark:text-white font-medium text-sm"
                                        placeholder="Ej. BBVA"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold uppercase text-text-secondary mb-1.5 block">Últimos 4 dígitos</label>
                                    <input
                                        type="text"
                                        maxLength={4}
                                        value={editingAccount.last4 || ''}
                                        onChange={e => setEditingAccount({ ...editingAccount, last4: e.target.value.replace(/\D/g, '') })}
                                        className="w-full p-3 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none dark:text-white font-medium text-sm"
                                        placeholder="1234"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold uppercase text-text-secondary mb-1.5 block">Moneda</label>
                                    <div className="flex bg-gray-100 dark:bg-black/20 p-1 rounded-xl">
                                        <button onClick={() => setEditingAccount({ ...editingAccount, currency: 'MXN' })} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${editingAccount.currency === 'MXN' ? 'bg-white dark:bg-gray-700 shadow-sm text-text-main dark:text-white' : 'text-text-secondary'}`}>MXN</button>
                                        <button onClick={() => setEditingAccount({ ...editingAccount, currency: 'USD' })} className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all ${editingAccount.currency === 'USD' ? 'bg-white dark:bg-gray-700 shadow-sm text-text-main dark:text-white' : 'text-text-secondary'}`}>USD</button>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs font-bold uppercase text-text-secondary mb-1.5 block">Tipo</label>
                                    <select
                                        value={editingAccount.type}
                                        onChange={(e) => setEditingAccount({ ...editingAccount, type: e.target.value as any })}
                                        className="w-full p-3.5 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none dark:text-white text-sm font-bold"
                                    >
                                        <option value="bank">Banco</option>
                                        <option value="investment">Inversión</option>
                                        <option value="cash">Efectivo</option>
                                        <option value="credit">Crédito</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold uppercase text-text-secondary mb-1.5 block">Saldo / Balance Actual</label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary font-bold">$</span>
                                    <input
                                        type="number"
                                        value={editingAccount.balance}
                                        onChange={e => setEditingAccount({ ...editingAccount, balance: parseFloat(e.target.value) || 0 })}
                                        className="w-full p-4 pl-8 bg-gray-50 dark:bg-black/20 border border-gray-200 dark:border-gray-800 rounded-xl focus:ring-2 focus:ring-primary focus:outline-none dark:text-white font-bold text-xl"
                                        placeholder="0.00"
                                    />
                                </div>
                                <p className="text-[10px] text-text-secondary mt-1 ml-1 italic">* En caso de inversiones, este saldo representa el efectivo disponible.</p>
                            </div>

                            <div>
                                <label className="text-xs font-bold uppercase text-text-secondary mb-2 block">Color de Tarjeta</label>
                                <div className="grid grid-cols-4 gap-3">
                                    {COLORS.map((c, i) => (
                                        <button
                                            key={i}
                                            onClick={() => setEditingAccount({ ...editingAccount, color: c })}
                                            className={`h-10 rounded-xl ${c} ${editingAccount.color === c ? 'ring-4 ring-offset-2 ring-primary scale-105' : 'hover:scale-105'} transition-all shadow-sm`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 pt-6 mt-2 border-t border-gray-100 dark:border-gray-800">
                            {editingAccount.id && accounts.find(a => a.id === editingAccount.id) && (
                                <button onClick={handleDeleteAccount} className="px-6 py-3.5 bg-red-50 dark:bg-red-900/10 text-red-600 font-bold rounded-xl hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors">
                                    <span className="material-symbols-outlined text-xl">delete</span>
                                </button>
                            )}
                            <button onClick={handleSaveAccount} className="flex-1 py-3.5 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/25 hover:bg-primary-dark transition-all active:scale-95">
                                {accounts.find(a => a.id === editingAccount.id) ? 'Guardar Cambios' : 'Crear Cuenta'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
