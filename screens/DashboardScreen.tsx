
import React, { useContext, useMemo } from 'react';
import { ScreenName } from '../types';
import { TransactionContext } from '../TransactionContext';
import { AreaChart, Area, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { AccountFilter } from '../components/AccountFilter';
import { SmartSuggestions } from '../components/SmartSuggestions';

interface DashboardProps {
    onNavigate: (screen: ScreenName) => void;
}

export const DashboardScreen: React.FC<DashboardProps> = ({ onNavigate }) => {
    const { transactions, accounts, budgets, selectedAccountId, exchangeRates } = useContext(TransactionContext);

    // 1. Filter Transactions by Account
    const filteredTransactions = useMemo(() => {
        if (!selectedAccountId) return transactions;
        return transactions.filter(tx =>
            tx.accountId === selectedAccountId ||
            tx.destinationAccountId === selectedAccountId
        );
    }, [transactions, selectedAccountId]);

    const activeAccount = useMemo(() => {
        if (!selectedAccountId) return null;
        return accounts.find(a => a.id === selectedAccountId);
    }, [accounts, selectedAccountId]);

    // 2. Calculate Total Balance
    const rawBalance = useMemo(() => {
        if (activeAccount) {
            let val = activeAccount.balance;
            if (activeAccount.subAccounts && activeAccount.subAccounts.length > 0) {
                val = activeAccount.subAccounts.reduce((sum, s) => sum + s.balance, 0);
            }
            return val;
        }

        return accounts.reduce((acc, account) => {
            let val = account.balance;
            if (account.subAccounts && account.subAccounts.length > 0) {
                val = account.subAccounts.reduce((sum, s) => sum + s.balance, 0);
            }
            if (account.currency === 'USD') val = val * exchangeRates.USD;
            return acc + val;
        }, 0);
    }, [accounts, activeAccount, exchangeRates]);

    const totalBalance = Math.abs(rawBalance) < 0.01 ? 0 : rawBalance;
    const displayCurrencySymbol = activeAccount ? (activeAccount.currency === 'USD' ? 'USD ' : 'MXN ') : 'MXN ';

    // 3. Calculate Real KPIs (Current Month vs Last Month)
    const kpiMetrics = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonth = lastMonthDate.getMonth();
        const lastMonthYear = lastMonthDate.getFullYear();

        let currentIncome = 0;
        let currentExpense = 0;
        let currentInvestment = 0;

        let lastIncome = 0;
        let lastExpense = 0;

        filteredTransactions.forEach(tx => {
            const d = new Date(tx.date);
            const isCurrent = d.getMonth() === currentMonth && d.getFullYear() === currentYear;
            const isLast = d.getMonth() === lastMonth && d.getFullYear() === lastMonthYear;

            const val = Math.abs(tx.amount);

            if (isCurrent) {
                if (tx.type === 'income') currentIncome += val;
                if (tx.type === 'expense') currentExpense += val;
                if (tx.type === 'investment' && (tx.quantity || 0) > 0) currentInvestment += val;
            }
            if (isLast) {
                if (tx.type === 'income') lastIncome += val;
                if (tx.type === 'expense') lastExpense += val;
            }
        });

        const currentSavings = currentIncome - currentExpense;
        const savingsRate = currentIncome > 0 ? (currentSavings / currentIncome) * 100 : 0;

        const incomeDelta = lastIncome > 0 ? ((currentIncome - lastIncome) / lastIncome) * 100 : 0;
        const expenseDelta = lastExpense > 0 ? ((currentExpense - lastExpense) / lastExpense) * 100 : 0;

        return {
            income: currentIncome,
            expense: currentExpense,
            savings: currentSavings,
            investment: currentInvestment,
            incomeDelta,
            expenseDelta,
            savingsRate
        };
    }, [filteredTransactions]);

    // 4. Chart Data
    const trendData = useMemo(() => {
        const data = [];
        let runningBalance = totalBalance;
        for (let i = 0; i < 30; i++) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().split('T')[0];

            const txsOnDate = filteredTransactions.filter(tx => tx.date === dateStr);

            const netChangeOnDate = txsOnDate.reduce((acc, tx) => {
                if (tx.type === 'income') return acc + tx.amount;
                if (tx.type === 'expense') return acc - Math.abs(tx.amount);
                if (tx.type === 'investment') return acc - tx.amount;
                return acc;
            }, 0);

            data.unshift({ day: i, value: runningBalance, date: dateStr });
            runningBalance -= netChangeOnDate;
        }
        return data;
    }, [totalBalance, filteredTransactions]);

    const sortedTransactions = [...filteredTransactions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const recentTransactions = sortedTransactions.slice(0, 7);

    return (
        <div className="flex-1 p-6 lg:p-12 max-w-[1600px] mx-auto w-full space-y-8 animate-in fade-in duration-500">

            {/* Header */}
            <div className="relative z-50 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-text-main to-text-secondary dark:from-white dark:to-gray-400 tracking-tight">
                        Dashboard
                    </h1>
                    <p className="text-text-secondary text-sm font-medium mt-1">Resumen de actividad financiera</p>
                </div>
                <div className="flex items-center gap-4 bg-white/40 dark:bg-black/20 p-1.5 rounded-2xl backdrop-blur-md border border-white/50 dark:border-white/10 shadow-sm">
                    <AccountFilter />
                    <div className="h-6 w-px bg-gray-200 dark:bg-white/10 mx-1"></div>
                    <button className="flex items-center justify-center rounded-xl size-10 hover:bg-white/50 dark:hover:bg-white/5 transition-colors text-text-secondary hover:text-primary">
                        <span className="material-symbols-outlined text-xl">notifications</span>
                    </button>
                    <button onClick={() => onNavigate('ADD_MENU')} className="bg-primary hover:bg-primary-dark text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 transition-all shadow-lg shadow-primary/25 active:scale-95">
                        <span className="material-symbols-outlined text-lg">add</span>
                        <span className="hidden sm:inline">Nuevo</span>
                    </button>
                </div>
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                {/* Left Column (Main Card & KPIs) */}
                <div className="lg:col-span-8 space-y-6">

                    {/* Main Balance Card - Premium Gradient */}
                    <div className={`w-full h-80 lg:h-96 rounded-[2rem] text-white shadow-2xl shadow-primary/20 relative overflow-hidden flex flex-col justify-between transition-all duration-500 group ${activeAccount ? activeAccount.color : 'bg-gradient-to-br from-blue-600 via-primary to-violet-600'}`}>

                        {/* Abstract Background Shapes */}
                        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:scale-110 transition-transform duration-700"></div>
                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/4"></div>

                        {/* Chart Layer */}
                        <div className="absolute inset-0 z-0 opacity-20 mix-blend-overlay">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={trendData}>
                                    <defs>
                                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#fff" stopOpacity={0.8} />
                                            <stop offset="95%" stopColor="#fff" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <Area type="monotone" dataKey="value" stroke="#fff" fillOpacity={1} fill="url(#colorValue)" strokeWidth={3} isAnimationActive={true} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Top Content */}
                        <div className="relative z-10 p-8 lg:p-10 flex flex-col gap-1">
                            <div className="flex items-center gap-2 opacity-90">
                                <span className="material-symbols-outlined text-xl">account_balance</span>
                                <span className="text-base font-medium tracking-wide border-b border-transparent hover:border-white/50 transition-colors cursor-default">
                                    {activeAccount ? activeAccount.name : 'Balance Total'}
                                </span>
                            </div>
                        </div>

                        {/* Bottom Content */}
                        <div className="relative z-10 px-8 lg:px-10 pb-10 flex justify-between items-end">
                            <div>
                                <h1 className="text-5xl lg:text-7xl font-bold tracking-tighter drop-shadow-sm">
                                    {totalBalance.toLocaleString('en-US', { style: 'currency', currency: displayCurrencySymbol.trim() })}
                                </h1>
                                <p className="opacity-80 mt-2 font-medium flex items-center gap-2">
                                    <span className="bg-white/20 px-2 py-0.5 rounded text-sm backdrop-blur-md">
                                        {trendData.length > 0 && trendData[0].value > trendData[trendData.length - 1].value ? '+' : ''}
                                        ${Math.abs(trendData[trendData.length - 1].value - trendData[0].value).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                    </span>
                                    <span className="text-sm">vs hace 30 días</span>
                                </p>
                            </div>

                            <button onClick={() => onNavigate('ANALYTICS')} className="size-12 rounded-full bg-white/20 backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-white/30 transition-all hover:scale-110 active:scale-95 group/btn">
                                <span className="material-symbols-outlined group-hover/btn:rotate-45 transition-transform">arrow_outward</span>
                            </button>
                        </div>
                    </div>

                    {/* KPI Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {[
                            { label: 'Ingresos', amount: kpiMetrics.income, color: 'text-success', delta: kpiMetrics.incomeDelta, isBad: false },
                            { label: 'Gastos', amount: kpiMetrics.expense, color: 'text-text-main dark:text-white', delta: kpiMetrics.expenseDelta, isBad: true },
                            { label: 'Ahorro', amount: kpiMetrics.savings, color: kpiMetrics.savings >= 0 ? 'text-primary' : 'text-danger', sub: `${Math.round(kpiMetrics.savingsRate)}%` },
                            { label: 'Inversión', amount: kpiMetrics.investment, color: 'text-secondary', sub: 'Activos' }
                        ].map((kpi, idx) => (
                            <div key={idx} className="glass-card p-5 rounded-2xl flex flex-col gap-2 hover:-translate-y-1 transition-transform duration-300">
                                <p className="text-xs font-bold text-text-secondary uppercase tracking-widest opacity-70">{kpi.label}</p>
                                <p className={`text-xl lg:text-2xl font-bold ${kpi.color}`}>
                                    {idx !== 1 && kpi.amount >= 0 ? '+' : ''}
                                    {idx === 1 ? '-' : ''}
                                    ${Math.abs(kpi.amount).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                                </p>

                                {(kpi.delta !== undefined) && (
                                    <div className="flex items-center gap-1 mt-auto">
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${(kpi.isBad ? kpi.delta <= 0 : kpi.delta >= 0)
                                            ? 'bg-success/10 text-success'
                                            : 'bg-danger/10 text-danger'
                                            }`}>
                                            {kpi.delta > 0 ? '↑' : '↓'} {Math.abs(kpi.delta).toFixed(0)}%
                                        </span>
                                    </div>
                                )}
                                {kpi.sub && (
                                    <span className="text-[10px] text-text-secondary font-bold bg-gray-100 dark:bg-white/5 py-0.5 px-2 rounded-md w-fit mt-auto">{kpi.sub}</span>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* Smart Suggestions */}
                    <div className="mt-4">
                        <SmartSuggestions transactions={transactions} budgets={budgets} />
                    </div>
                </div>

                {/* Right Column (Transactions Feed) */}
                <div className="lg:col-span-4 flex flex-col h-full">
                    <div className="glass p-6 rounded-[2rem] h-full flex flex-col relative overflow-hidden">
                        <div className="flex justify-between items-center mb-8 relative z-10">
                            <h3 className="text-xl font-bold text-text-main dark:text-white flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary">history</span>
                                Recientes
                            </h3>
                            <button onClick={() => onNavigate('ANALYTICS')} className="text-xs font-bold text-primary hover:text-white hover:bg-primary px-3 py-1.5 rounded-lg transition-all border border-primary/20">
                                Ver Todo
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto no-scrollbar space-y-3 relative z-10 -mx-2 px-2">
                            {recentTransactions.length > 0 ? recentTransactions.map((tx, i) => (
                                <div key={tx.id} className="flex items-center justify-between p-4 bg-white/50 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 rounded-2xl transition-all cursor-pointer group border border-transparent hover:border-white/20 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5 duration-300"
                                    style={{ animationDelay: `${i * 50}ms` }}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`size-12 rounded-2xl flex items-center justify-center bg-gradient-to-br from-white to-gray-50 dark:from-white/10 dark:to-white/5 text-text-secondary group-hover:text-primary shadow-sm ring-1 ring-black/5 dark:ring-white/10 transition-colors`}>
                                            <span className="material-symbols-outlined">{tx.icon}</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <p className="text-sm font-bold text-text-main dark:text-white leading-tight truncate max-w-[120px] group-hover:text-primary transition-colors">{tx.title}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className="text-[10px] font-mono text-text-secondary opacity-80">{tx.date}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className={`text-sm font-bold ${tx.type === 'income' ? 'text-success' : 'text-text-main dark:text-white'}`}>
                                            {tx.type === 'income' ? '+' : ''}{Math.abs(tx.amount).toLocaleString('en-US', { style: 'currency', currency: 'MXN' })}
                                        </p>
                                        <p className="text-[10px] text-text-secondary uppercase font-bold tracking-wider">{tx.category.substring(0, 12)}</p>
                                    </div>
                                </div>
                            )) : (
                                <div className="flex flex-col items-center justify-center h-full text-text-secondary opacity-60">
                                    <div className="size-16 rounded-full bg-gray-100 dark:bg-white/5 flex items-center justify-center mb-4">
                                        <span className="material-symbols-outlined text-3xl">receipt_long</span>
                                    </div>
                                    <span className="text-sm font-medium">Sin movimientos recientes</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

            </div>
            <div className="h-24 lg:h-0"></div>
        </div>
    );
};
