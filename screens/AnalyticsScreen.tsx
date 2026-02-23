
import React, { useState, useMemo, useContext } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, Tooltip as RechartsTooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { TransactionContext } from '../TransactionContext';
import { AccountFilter } from '../components/AccountFilter';

// Colors for charts
const COLORS_MAP: Record<string, string> = {
    // Gastos
    'Vivienda': '#3b82f6', // Blue
    'Comida': '#f59e0b', // Amber
    'Transporte': '#10b981', // Emerald
    'Hogar': '#ec4899', // Pink
    'Entretenimiento': '#8b5cf6', // Violet
    'Deudas': '#ef4444', // Red
    'Salud': '#06b6d4', // Cyan
    'Ropa': '#f43f5e', // Rose
    'Educación': '#6366f1', // Indigo
    'Personal': '#d946ef', // Fuchsia
    // Ingresos
    'Nómina': '#2563eb',
    'Freelance': '#10b981',
    'Inversiones': '#8b5cf6',
    'Regalos': '#ec4899',
    'Otros': '#64748b',
    'Default': '#94a3b8'
};

type TimeRange = 'MONTH' | 'YEAR';
type ChartType = 'EXPENSE' | 'INCOME' | 'ALL';

export const AnalyticsScreen: React.FC = () => {
    const { transactions, selectedAccountId, accounts } = useContext(TransactionContext);
    const [timeRange, setTimeRange] = useState<TimeRange>('MONTH');
    const [chartType, setChartType] = useState<ChartType>('EXPENSE');
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    // --- Date Helpers ---
    const getMonthName = (date: Date) => date.toLocaleString('es-ES', { month: 'long', year: 'numeric' });
    const getYearName = (date: Date) => date.getFullYear().toString();

    const handlePrevDate = () => {
        const newDate = new Date(currentDate);
        if (timeRange === 'MONTH') {
            newDate.setMonth(newDate.getMonth() - 1);
        } else {
            newDate.setFullYear(newDate.getFullYear() - 1);
        }
        setCurrentDate(newDate);
        setSelectedCategory(null);
    };

    const handleNextDate = () => {
        const newDate = new Date(currentDate);
        if (timeRange === 'MONTH') {
            newDate.setMonth(newDate.getMonth() + 1);
        } else {
            newDate.setFullYear(newDate.getFullYear() + 1);
        }
        setCurrentDate(newDate);
        setSelectedCategory(null);
    };

    // --- Data Processing ---

    // 1. Filter Transactions by Date Range AND Account
    const filteredTransactions = useMemo(() => {
        let relevant = transactions;

        // Account Filter
        if (selectedAccountId) {
            relevant = relevant.filter(tx =>
                tx.accountId === selectedAccountId ||
                tx.destinationAccountId === selectedAccountId
            );
        }

        return relevant.filter(tx => {
            const txDate = new Date(tx.date);
            // EXCLUDE TRANSFERS from analytics to avoid double counting
            if (tx.type === 'transfer') return false;

            if (timeRange === 'MONTH') {
                return txDate.getMonth() === currentDate.getMonth() && txDate.getFullYear() === currentDate.getFullYear();
            } else {
                return txDate.getFullYear() === currentDate.getFullYear();
            }
        });
    }, [currentDate, timeRange, transactions, selectedAccountId]);

    // 2. Metrics & KPIs
    const metrics = useMemo(() => {
        let totalIncome = 0;
        let totalExpense = 0;
        const daysInPeriod = timeRange === 'MONTH'
            ? new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate()
            : 365;

        filteredTransactions.forEach(tx => {
            if (tx.type === 'income') totalIncome += tx.amount;
            if (tx.type === 'expense') totalExpense += Math.abs(tx.amount);
        });

        // Safe normalization
        totalIncome = Math.abs(totalIncome) < 0.01 ? 0 : totalIncome;
        totalExpense = Math.abs(totalExpense) < 0.01 ? 0 : totalExpense;

        const netSavings = totalIncome - totalExpense;
        const savingsRate = totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0;
        const dailyAverage = totalExpense / daysInPeriod;

        return {
            totalIncome,
            totalExpense,
            netSavings,
            savingsRate,
            dailyAverage
        };
    }, [filteredTransactions, timeRange, currentDate]);

    // 3. Aggregate Data for Pie Chart & Category Breakdown
    const categoryData = useMemo(() => {
        let relevantTx = filteredTransactions;
        if (chartType === 'EXPENSE') relevantTx = filteredTransactions.filter(tx => tx.type === 'expense');
        if (chartType === 'INCOME') relevantTx = filteredTransactions.filter(tx => tx.type === 'income');

        const aggregation: Record<string, number> = {};
        let total = 0;

        relevantTx.forEach(tx => {
            const val = Math.abs(tx.amount);
            aggregation[tx.category] = (aggregation[tx.category] || 0) + val;
            total += val;
        });

        // Avoid division by zero issues
        total = total < 0.01 ? 0 : total;

        return {
            data: Object.keys(aggregation).map(cat => ({
                name: cat,
                value: aggregation[cat],
                percent: total > 0 ? (aggregation[cat] / total) * 100 : 0
            })).sort((a, b) => b.value - a.value),
            total
        };
    }, [filteredTransactions, chartType]);

    // 4. Aggregate Data for Cashflow Bar Chart
    const cashflowData = useMemo(() => {
        const aggregation: Record<string, { name: string, income: number, expense: number, order: number }> = {};

        filteredTransactions.forEach(tx => {
            const date = new Date(tx.date);
            let key = '';
            let name = '';
            let order = 0;

            if (timeRange === 'MONTH') {
                const day = date.getDate();
                key = day.toString();
                name = day.toString();
                order = day;
            } else {
                const month = date.getMonth();
                key = month.toString();
                name = date.toLocaleString('es-ES', { month: 'short' });
                order = month;
            }

            if (!aggregation[key]) {
                aggregation[key] = { name, income: 0, expense: 0, order };
            }

            if (tx.type === 'income') {
                aggregation[key].income += tx.amount;
            } else {
                aggregation[key].expense += Math.abs(tx.amount);
            }
        });

        return Object.values(aggregation).sort((a, b) => a.order - b.order);
    }, [filteredTransactions, timeRange]);

    // 5. List Logic: Filter by Type AND Category
    const listTransactions = useMemo(() => {
        let txs = filteredTransactions;

        if (chartType === 'EXPENSE') txs = txs.filter(tx => tx.type === 'expense');
        if (chartType === 'INCOME') txs = txs.filter(tx => tx.type === 'income');

        if (selectedCategory) {
            txs = txs.filter(tx => tx.category === selectedCategory);
        }

        return txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [filteredTransactions, selectedCategory, chartType]);

    const getCategoryColor = (cat: string) => COLORS_MAP[cat] || COLORS_MAP['Default'];

    return (
        <div className="flex-1 p-6 lg:p-12 max-w-[1600px] mx-auto w-full animate-in fade-in duration-500">
            {/* Header */}
            <div className="relative z-50 flex flex-col md:flex-row md:items-center justify-between mb-8 gap-6">
                <div>
                    <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-text-main to-secondary dark:from-white dark:to-gray-400 tracking-tight">Análisis</h1>
                    <p className="text-text-secondary text-sm font-medium mt-1">Desglose detallado de tus finanzas</p>
                </div>

                <div className="relative z-[60] flex flex-col sm:flex-row items-center gap-4 bg-white/40 dark:bg-black/20 p-2 rounded-2xl backdrop-blur-md border border-white/50 dark:border-white/10 shadow-sm">
                    <AccountFilter />

                    {/* Date & Range Controls */}
                    <div className="flex items-center bg-white/50 dark:bg-white/5 p-1 rounded-xl">
                        <button onClick={handlePrevDate} className="size-8 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-white/10 transition-colors">
                            <span className="material-symbols-outlined text-text-main dark:text-white text-lg">chevron_left</span>
                        </button>
                        <div className="flex flex-col items-center min-w-[120px] px-2 cursor-pointer select-none">
                            <span className="text-sm font-bold text-text-main dark:text-white capitalize leading-none">
                                {timeRange === 'MONTH' ? currentDate.toLocaleString('es-ES', { month: 'long' }) : currentDate.getFullYear()}
                            </span>
                            {timeRange === 'MONTH' && <span className="text-[10px] text-text-secondary font-medium leading-none mt-1">{currentDate.getFullYear()}</span>}
                        </div>
                        <button onClick={handleNextDate} className="size-8 flex items-center justify-center rounded-lg hover:bg-white dark:hover:bg-white/10 transition-colors">
                            <span className="material-symbols-outlined text-text-main dark:text-white text-lg">chevron_right</span>
                        </button>
                    </div>

                    <div className="flex bg-gray-100/50 dark:bg-white/5 rounded-xl p-1">
                        <button
                            onClick={() => { setTimeRange('MONTH'); setSelectedCategory(null); }}
                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${timeRange === 'MONTH' ? 'bg-white text-primary shadow-sm' : 'text-text-secondary hover:text-text-main dark:hover:text-white'}`}
                        >
                            Mensual
                        </button>
                        <button
                            onClick={() => { setTimeRange('YEAR'); setSelectedCategory(null); }}
                            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${timeRange === 'YEAR' ? 'bg-white text-primary shadow-sm' : 'text-text-secondary hover:text-text-main dark:hover:text-white'}`}
                        >
                            Anual
                        </button>
                    </div>
                </div>
            </div>

            {/* KPI / Metrics Grid */}
            <div className="relative z-0 grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="glass-card p-6 rounded-3xl flex items-center justify-between group hover:-translate-y-1 transition-transform">
                    <div>
                        <span className="text-xs text-text-secondary uppercase font-bold tracking-widest mb-2 block">Ahorro Neto</span>
                        <span className={`text-3xl font-bold tracking-tight ${metrics.netSavings >= 0 ? 'text-success' : 'text-danger'}`}>
                            {metrics.netSavings >= 0 ? '+' : ''}{metrics.netSavings.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}
                        </span>
                    </div>
                    <div className="size-14 rounded-2xl bg-gradient-to-br from-green-400/20 to-emerald-600/20 text-success flex items-center justify-center shadow-inner">
                        <span className="material-symbols-outlined text-3xl">savings</span>
                    </div>
                </div>
                <div className="glass-card p-6 rounded-3xl flex items-center justify-between group hover:-translate-y-1 transition-transform">
                    <div>
                        <span className="text-xs text-text-secondary uppercase font-bold tracking-widest mb-2 block">Tasa de Ahorro</span>
                        <span className={`text-3xl font-bold tracking-tight ${metrics.savingsRate > 20 ? 'text-success' : metrics.savingsRate > 0 ? 'text-warning' : 'text-danger'}`}>
                            {Math.round(metrics.savingsRate)}%
                        </span>
                    </div>
                    <div className="size-14 rounded-2xl bg-gradient-to-br from-blue-400/20 to-blue-600/20 text-primary flex items-center justify-center shadow-inner">
                        <span className="material-symbols-outlined text-3xl">trending_up</span>
                    </div>
                </div>
                <div className="glass-card p-6 rounded-3xl flex items-center justify-between group hover:-translate-y-1 transition-transform">
                    <div>
                        <span className="text-xs text-text-secondary uppercase font-bold tracking-widest mb-2 block">Gasto Diario Prom.</span>
                        <span className="text-3xl font-bold text-text-main dark:text-white tracking-tight">
                            {metrics.dailyAverage.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}
                        </span>
                    </div>
                    <div className="size-14 rounded-2xl bg-gradient-to-br from-gray-200 to-gray-300 dark:from-white/10 dark:to-white/5 text-text-secondary flex items-center justify-center shadow-inner">
                        <span className="material-symbols-outlined text-3xl">calendar_today</span>
                    </div>
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                {/* Cashflow Chart */}
                <div className="glass p-8 rounded-[2rem] flex flex-col h-[450px]">
                    <div className="flex justify-between items-center mb-8">
                        <h3 className="text-xl font-bold text-text-main dark:text-white">Flujo de Caja</h3>
                        <div className="flex gap-4">
                            <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded-full bg-primary shadow shadow-primary/50"></div>
                                <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">Ingresos</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded-full bg-gray-300 dark:bg-gray-600"></div>
                                <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">Gastos</span>
                            </div>
                        </div>
                    </div>

                    {cashflowData.length > 0 ? (
                        <div className="flex-1 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={cashflowData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }} barGap={6}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.05)" />
                                    <XAxis
                                        dataKey="name"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                                        interval={timeRange === 'MONTH' ? 4 : 0}
                                        dy={10}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 600 }}
                                        tickFormatter={(value) => `$${value / 1000}k`}
                                    />
                                    <RechartsTooltip
                                        cursor={{ fill: 'rgba(0,0,0,0.02)', radius: 8 }}
                                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)', padding: '16px', background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(8px)' }}
                                        formatter={(value: number) => [`$${value.toLocaleString()}`, '']}
                                        labelStyle={{ color: '#64748b', marginBottom: '4px', fontSize: '12px', fontWeight: 'bold' }}
                                    />
                                    <Bar dataKey="income" fill="url(#gradientIncome)" radius={[6, 6, 6, 6]} maxBarSize={40} />
                                    <Bar dataKey="expense" fill="rgba(148, 163, 184, 0.5)" radius={[6, 6, 6, 6]} maxBarSize={40} />
                                    <defs>
                                        <linearGradient id="gradientIncome" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
                                            <stop offset="100%" stopColor="#2563eb" stopOpacity={1} />
                                        </linearGradient>
                                    </defs>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="flex-1 flex items-center justify-center text-text-secondary text-sm">
                            No hay datos para este periodo
                        </div>
                    )}
                </div>

                {/* Categories Analysis */}
                <div className="glass p-8 rounded-[2rem] flex flex-col h-[450px]">
                    <div className="flex justify-between items-center mb-8">
                        <h3 className="text-xl font-bold text-text-main dark:text-white">Por Categoría</h3>
                        <div className="flex bg-gray-100 dark:bg-white/5 rounded-xl p-1">
                            <button
                                onClick={() => { setChartType('EXPENSE'); setSelectedCategory(null); }}
                                className={`px-4 py-1.5 text-xs font-bold transition-all rounded-lg ${chartType === 'EXPENSE' ? 'bg-white text-text-main shadow-sm' : 'text-text-secondary hover:text-text-main'}`}
                            >
                                Gastos
                            </button>
                            <button
                                onClick={() => { setChartType('INCOME'); setSelectedCategory(null); }}
                                className={`px-4 py-1.5 text-xs font-bold transition-all rounded-lg ${chartType === 'INCOME' ? 'bg-white text-text-main shadow-sm' : 'text-text-secondary hover:text-text-main'}`}
                            >
                                Ingresos
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row items-center gap-8 h-full">
                        {categoryData.data.length > 0 ? (
                            <>
                                <div className="h-full w-full md:w-5/12 relative flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={categoryData.data}
                                                innerRadius={60}
                                                outerRadius={80}
                                                paddingAngle={4}
                                                cornerRadius={6}
                                                dataKey="value"
                                                stroke="none"
                                                onClick={(data) => setSelectedCategory(data.name === selectedCategory ? null : data.name)}
                                            >
                                                {categoryData.data.map((entry, index) => (
                                                    <Cell
                                                        key={`cell-${index}`}
                                                        fill={getCategoryColor(entry.name)}
                                                        opacity={selectedCategory && selectedCategory !== entry.name ? 0.3 : 1}
                                                        stroke={selectedCategory === entry.name ? '#fff' : 'none'}
                                                        strokeWidth={2}
                                                        className="transition-all duration-300 cursor-pointer hover:opacity-80"
                                                    />
                                                ))}
                                            </Pie>
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                        <span className="text-[10px] text-text-secondary font-bold uppercase tracking-widest mb-1 opacity-70">
                                            {selectedCategory || 'Total'}
                                        </span>
                                        <span className="text-xl font-bold text-text-main dark:text-white tracking-tight">
                                            ${(selectedCategory
                                                ? categoryData.data.find(d => d.name === selectedCategory)?.value
                                                : categoryData.total)?.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                        </span>
                                    </div>
                                </div>

                                {/* Legend / List */}
                                <div className="w-full md:w-7/12 h-full overflow-y-auto no-scrollbar space-y-3 pr-2 mask-linear">
                                    {categoryData.data.map((entry, index) => (
                                        <button
                                            key={index}
                                            onClick={() => setSelectedCategory(entry.name === selectedCategory ? null : entry.name)}
                                            className={`w-full group ${selectedCategory && selectedCategory !== entry.name ? 'opacity-30 blur-[1px]' : 'opacity-100'} transition-all duration-300 p-3 hover:bg-white/50 dark:hover:bg-white/5 rounded-2xl border border-transparent hover:border-white/20`}
                                        >
                                            <div className="flex justify-between text-xs mb-2">
                                                <div className="flex items-center gap-2">
                                                    <div className="size-2.5 rounded-full shadow-sm" style={{ backgroundColor: getCategoryColor(entry.name) }}></div>
                                                    <span className="font-bold text-text-main dark:text-white">{entry.name}</span>
                                                </div>
                                                <span className="text-text-secondary font-bold">{Math.round(entry.percent)}%</span>
                                            </div>
                                            <div className="h-2 w-full bg-gray-100 dark:bg-black/20 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full rounded-full transition-all duration-700 ease-out relative overflow-hidden"
                                                    style={{ width: `${entry.percent}%`, backgroundColor: getCategoryColor(entry.name) }}
                                                >
                                                    <div className="absolute inset-0 bg-white/20"></div>
                                                </div>
                                            </div>
                                            <div className="text-right text-[11px] font-bold text-text-secondary mt-1.5 group-hover:text-text-main dark:group-hover:text-white transition-colors">
                                                ${entry.value.toLocaleString()}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-text-secondary opacity-60">
                                <span className="material-symbols-outlined text-4xl mb-2">donut_small</span>
                                <p className="text-sm">No hay registros.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Transactions List */}
            <div className="glass p-8 rounded-[2rem] mb-20">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-text-main dark:text-white flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary">history</span>
                        Historial {selectedCategory ? `(${selectedCategory})` : ''}
                    </h3>
                    {selectedCategory && (
                        <button onClick={() => setSelectedCategory(null)} className="text-xs text-primary font-bold bg-primary/10 hover:bg-primary hover:text-white px-3 py-1.5 rounded-lg transition-all">
                            Limpiar Filtro
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {listTransactions.length > 0 ? (
                        listTransactions.map((tx, i) => (
                            <div key={tx.id} className="flex items-center justify-between p-4 bg-white/50 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 rounded-2xl border border-transparent hover:border-white/20 transition-all shadow-sm hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-0.5 group"
                                style={{ animationDelay: `${i * 30}ms` }}
                            >
                                <div className="flex items-center gap-4">
                                    <div className={`size-12 rounded-2xl flex items-center justify-center bg-white dark:bg-white/10 text-text-secondary shadow-sm group-hover:scale-110 group-hover:text-primary transition-all`}>
                                        <span className="material-symbols-outlined">{tx.icon}</span>
                                    </div>
                                    <div className="flex flex-col">
                                        <p className="text-sm font-bold text-text-main dark:text-white truncate max-w-[150px]">{tx.title}</p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className="text-[9px] bg-gray-200 dark:bg-white/10 px-1.5 py-0.5 rounded text-text-secondary font-bold uppercase tracking-wider">{tx.category}</span>
                                            <p className="text-[10px] text-text-secondary font-medium opacity-70">{tx.date}</p>
                                        </div>
                                    </div>
                                </div>
                                <span className={`text-base font-bold tracking-tight ${tx.type === 'income' ? 'text-success' : 'text-text-main dark:text-white'}`}>
                                    {tx.type === 'income' ? '+' : ''}${Math.abs(tx.amount).toLocaleString()}
                                </span>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-full text-center py-12 opacity-50">
                            <span className="material-symbols-outlined text-4xl mb-2">receipt_long</span>
                            <p className="text-sm font-medium">No hay movimientos en este filtro</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
