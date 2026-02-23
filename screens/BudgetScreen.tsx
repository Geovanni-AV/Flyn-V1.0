import React, { useContext, useMemo } from 'react';
import { ScreenName } from '../types';
import { TransactionContext } from '../TransactionContext';
import { AccountFilter } from '../components/AccountFilter';

interface Props {
    onBack: () => void;
    onNavigate: (screen: ScreenName) => void;
}

export const BudgetScreen: React.FC<Props> = ({ onBack, onNavigate }) => {
    const { transactions, selectedAccountId, budgets } = useContext(TransactionContext);

    // Time Calculation for Trends
    const now = new Date();
    const currentDay = now.getDate();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const monthProgress = currentDay / daysInMonth;

    // Calculate real spending based on transactions
    const budgetsWithData = useMemo(() => {
        // Current Month Filter
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();

        return budgets.map(b => {
            // Filter transactions for this category AND the global account filter
            const categoryTransactions = transactions.filter(t => {
                const d = new Date(t.date);
                return (
                    t.category === b.category &&
                    t.type === 'expense' &&
                    d.getMonth() === currentMonth &&
                    d.getFullYear() === currentYear &&
                    (!selectedAccountId || t.accountId === selectedAccountId)
                );
            });

            const spent = categoryTransactions.reduce((acc, t) => acc + Math.abs(t.amount), 0);

            // TREND ANALYSIS: Linear Projection
            // If day 10 and spent 1000 -> Projected = (1000/10)*30 = 3000
            let projected = spent;
            if (currentDay > 1) {
                projected = (spent / currentDay) * daysInMonth;
            }

            // Determine warning level dynamically based on PROJECTION, not just current spend
            let warningLevel = b.warningLevel;
            if (spent > b.limit) warningLevel = 'exceeded';
            else if (projected > b.limit) warningLevel = 'critical'; // Will exceed if trend continues
            else if (spent > b.limit * 0.85) warningLevel = 'warning';
            else warningLevel = 'safe';

            return { ...b, spent, projected, warningLevel };
        });
    }, [transactions, selectedAccountId, currentDay, daysInMonth, budgets]);

    const totalBudget = budgetsWithData.reduce((acc, b) => acc + b.limit, 0);
    const totalSpent = budgetsWithData.reduce((acc, b) => acc + b.spent, 0);
    const totalProjected = budgetsWithData.reduce((acc, b) => acc + b.projected, 0);

    const totalProgress = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

    return (
        <div className="flex-1 p-6 lg:p-12 max-w-[1600px] mx-auto w-full space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <div className="relative z-50 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="lg:hidden size-10 flex items-center justify-center rounded-full hover:bg-white/10 transition-colors">
                        <span className="material-symbols-outlined text-2xl text-text-main dark:text-white">arrow_back</span>
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-text-main to-secondary dark:from-white dark:to-gray-400 tracking-tight">Presupuestos</h1>
                        <p className="text-text-secondary text-sm font-medium mt-1">
                            Día {currentDay} de {daysInMonth} • Proyección basada en tu ritmo actual
                        </p>
                    </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 items-center bg-white/40 dark:bg-black/20 p-2 rounded-2xl backdrop-blur-md border border-white/50 dark:border-white/10 shadow-sm">
                    <AccountFilter />
                    <div className="h-0.5 w-full sm:w-px sm:h-6 bg-gray-200 dark:bg-white/10 mx-1"></div>
                    <button className="text-primary hover:text-white hover:bg-primary font-bold text-xs bg-primary/10 px-5 py-2.5 rounded-xl transition-all shadow-sm">
                        Editar Presupuestos
                    </button>
                </div>
            </div>

            {/* Summary Card Full Width */}
            <div className="md:col-span-12">
                <div className="w-full h-80 lg:h-72 rounded-[2rem] bg-gradient-to-br from-blue-600 via-primary to-indigo-600 text-white shadow-2xl shadow-primary/20 relative overflow-hidden flex flex-col justify-between group transition-all duration-500 hover:shadow-primary/30">
                    {/* Abstract Background Shapes */}
                    <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:scale-110 transition-transform duration-700"></div>
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/4"></div>

                    <div className="relative z-10 p-8 lg:p-10 flex flex-col h-full justify-between">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                            <div>
                                <p className="text-blue-100/80 text-sm font-bold uppercase tracking-wider mb-2">Disponible Total (Mes)</p>
                                <h3 className="text-5xl lg:text-7xl font-bold tracking-tighter drop-shadow-sm">
                                    ${Math.max(0, totalBudget - totalSpent).toLocaleString()}
                                </h3>
                            </div>
                            <div className="glass px-6 py-4 rounded-2xl backdrop-blur-xl border-white/20 flex flex-col gap-1 min-w-[200px]">
                                <span className="text-xs font-medium text-white/80">Gastado Total</span>
                                <span className="text-2xl font-bold tracking-tight">${totalSpent.toLocaleString()}</span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex justify-between text-sm font-medium opacity-90">
                                <span>Progreso General</span>
                                <span>{Math.round(totalProgress)}% utilizado</span>
                            </div>
                            {/* Progress Bar with Prediction Marker */}
                            <div className="relative h-6 w-full bg-white/20 rounded-full overflow-hidden backdrop-blur-md border border-white/10 p-1">
                                <div className="absolute top-1 left-1 bottom-1 bg-white rounded-full transition-all duration-1000 ease-out shadow-lg" style={{ width: `calc(${Math.min(totalProgress, 100)}% - 8px)` }}></div>

                                {/* Projected Spend Marker (Ghost Bar) */}
                                {totalProjected > totalSpent && totalProjected < totalBudget && (
                                    <div className="absolute top-1 left-1 bottom-1 bg-white/30 rounded-full z-0 border-r-2 border-white/60 border-dashed" style={{ width: `calc(${Math.min((totalProjected / totalBudget) * 100, 100)}% - 8px)` }}></div>
                                )}
                            </div>

                            <div className="flex justify-between items-center text-xs text-blue-100/80 font-medium">
                                <span>Límite total: ${totalBudget.toLocaleString()}</span>
                                <span>
                                    Proyección de cierre: <span className="text-white font-bold ml-1">${totalProjected.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

                {/* List */}
                <div className="lg:col-span-2 space-y-6">
                    <h3 className="font-bold text-xl text-text-main dark:text-white pl-2 border-l-4 border-primary">Por Categoría</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {budgetsWithData.map((budget, i) => (
                            <div key={budget.id} className="glass-card rounded-[1.5rem] p-6 group relative overflow-hidden hover:-translate-y-1 transition-all duration-300"
                                style={{ animationDelay: `${i * 50}ms` }}
                            >
                                {/* Alert Stripe if Critical */}
                                {budget.warningLevel === 'critical' && <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-orange-500/20 to-transparent -mr-10 -mt-10 rounded-full pointer-events-none blur-xl"></div>}

                                <div className="flex items-center gap-4 mb-6 relative z-10">
                                    <div className={`size-14 rounded-2xl flex items-center justify-center text-white shadow-lg ${budget.color.replace('bg-', 'bg-gradient-to-br from-').replace('500', '400') + ' to-' + budget.color.split('-')[1] + '-600'} transition-transform group-hover:scale-110`}>
                                        <span className="material-symbols-outlined text-2xl">{budget.icon}</span>
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-center mb-1">
                                            <span className="font-bold text-lg text-text-main dark:text-white tracking-tight">{budget.category}</span>
                                            <span className="font-bold text-text-main dark:text-white text-lg">${budget.spent.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-xs text-text-secondary font-medium bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded-md">Meta: ${budget.limit.toLocaleString()}</span>

                                            {budget.warningLevel === 'exceeded' && <span className="text-[10px] text-danger font-bold uppercase bg-danger/10 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm"><span className="material-symbols-outlined text-[10px]">error</span> Excedido</span>}

                                            {budget.warningLevel === 'critical' && <span className="text-[10px] text-orange-600 dark:text-orange-400 font-bold uppercase bg-orange-100 dark:bg-orange-900/30 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-sm"><span className="material-symbols-outlined text-[10px]">trending_up</span> Crítico</span>}

                                            {budget.warningLevel === 'safe' && <span className="text-[10px] text-success font-bold uppercase bg-success/10 px-2 py-0.5 rounded-full shadow-sm">En orden</span>}
                                        </div>
                                    </div>
                                </div>

                                <div className="relative h-3 w-full bg-gray-100 dark:bg-black/20 rounded-full overflow-hidden mb-3 shadow-inner">
                                    {/* Actual Spend */}
                                    <div
                                        className={`absolute top-0 left-0 h-full rounded-full transition-all duration-1000 ease-out z-10 shadow-sm ${budget.warningLevel === 'exceeded' ? 'bg-danger' :
                                            budget.warningLevel === 'critical' ? 'bg-orange-500' :
                                                budget.warningLevel === 'warning' ? 'bg-yellow-500' : 'bg-primary'}`}
                                        style={{ width: `${Math.min((budget.spent / budget.limit) * 100, 100)}%` }}
                                    ></div>
                                    {/* Projected Spend (Ghost) */}
                                    {budget.projected > budget.spent && (
                                        <div
                                            className="absolute top-0 left-0 h-full bg-gray-300 dark:bg-white/10 rounded-full z-0" // Removed opacity, handled by color
                                            style={{ width: `${Math.min((budget.projected / budget.limit) * 100, 100)}%` }}
                                        >
                                            <div className="w-full h-full opacity-50 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPgo8cmVjdCB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjZmZmIi8+CjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9IiMwMDAiIGZpbGwtb3BhY2l0eT0iMC4xIi8+Cjwvc3ZnPg==')]"></div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex justify-between items-end border-t border-gray-100 dark:border-white/5 pt-3">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] uppercase font-bold text-text-secondary opacity-70 mb-0.5">Proyección</span>
                                        <p className="text-xs font-bold text-text-secondary">
                                            {budget.projected > budget.limit
                                                ? `$${budget.projected.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                                                : 'Estable'}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] uppercase font-bold text-text-secondary opacity-70 mb-0.5">Disponible</span>
                                        <p className="text-sm font-bold text-text-main dark:text-white">
                                            ${Math.max(0, budget.limit - budget.spent).toLocaleString()}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Sidebar Widgets */}
                <div className="space-y-6">
                    {/* AI Alert */}
                    {budgetsWithData.some(b => b.warningLevel === 'critical') && (
                        <div className="glass-card relative overflow-hidden rounded-[1.5rem] p-6 animate-in slide-in-from-right border-l-4 border-orange-500">
                            <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                            <div className="bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 p-3 rounded-xl w-fit mb-4 shadow-sm">
                                <span className="material-symbols-outlined text-2xl">smart_toy</span>
                            </div>
                            <p className="font-bold text-text-main dark:text-white text-lg mb-2">Alerta de Tendencia</p>
                            <p className="text-sm text-text-secondary leading-relaxed mb-4">
                                Al ritmo actual, superarás el límite de <span className="text-orange-600 dark:text-orange-400 font-bold">{budgetsWithData.find(b => b.warningLevel === 'critical')?.category}</span> antes de fin de mes.
                            </p>
                            <button className="w-full py-2.5 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 text-orange-600 dark:text-orange-400 font-bold text-sm rounded-xl hover:bg-orange-50 dark:hover:bg-orange-900/10 transition-colors">
                                Ver Detalles
                            </button>
                        </div>
                    )}

                    <div className="glass p-8 rounded-[2rem] text-center group hover:bg-white/40 dark:hover:bg-black/40 transition-colors border-2 border-dashed border-gray-200 dark:border-white/10">
                        <div className="size-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4 text-primary group-hover:scale-110 transition-transform">
                            <span className="material-symbols-outlined text-3xl">add</span>
                        </div>
                        <h4 className="font-bold text-text-main dark:text-white text-lg">Nuevo Presupuesto</h4>
                        <p className="text-xs text-text-secondary mt-2 mb-6 max-w-[200px] mx-auto">Crea categorías personalizadas para controlar mejor tus gastos.</p>
                        <button className="w-full py-3 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-dark active:scale-95 transition-all">
                            Crear Ahora
                        </button>
                    </div>
                </div>
            </div>
            <div className="h-24 lg:h-0"></div>
        </div>
    );
};
