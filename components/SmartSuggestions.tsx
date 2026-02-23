import React, { useMemo } from 'react';
import { Transaction, Budget } from '../types';

interface Props {
    transactions: Transaction[];
    budgets: Budget[];
}

export const SmartSuggestions: React.FC<Props> = ({ transactions, budgets }) => {
    const suggestions = useMemo(() => {
        const tips: { icon: string; title: string; message: string; color: string; type: 'warning' | 'tip' | 'success' }[] = [];
        const now = new Date();
        const currentMonth = now.getMonth();

        // 1. Check for High Spending Categories (vs Budget)
        budgets.forEach(budget => {
            const spent = transactions
                .filter(t => t.type === 'expense' && t.category === budget.category && new Date(t.date).getMonth() === currentMonth)
                .reduce((acc, t) => acc + Math.abs(t.amount), 0);

            if (spent > budget.limit * 0.9 && spent <= budget.limit) {
                tips.push({
                    icon: 'warning',
                    title: `Cuidado con ${budget.category}`,
                    message: `Has consumido el 90% de tu presupuesto de ${budget.category}.`,
                    color: 'bg-orange-500/10 border border-orange-500/20 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400',
                    type: 'warning'
                });
            } else if (spent > budget.limit) {
                tips.push({
                    icon: 'error',
                    title: `Exceso en ${budget.category}`,
                    message: `Has superado tu límite de ${budget.category} por $${(spent - budget.limit).toLocaleString()}.`,
                    color: 'bg-red-500/10 border border-red-500/20 text-red-700 dark:bg-red-500/10 dark:text-red-400',
                    type: 'warning'
                });
            }
        });

        // 2. Savings Opportunities (Subscription Detection - simplified)
        // Detect recurring amounts on similar days? (Skipped for simple MVP)

        // 3. Positive Reinforcement
        const income = transactions.filter(t => t.type === 'income' && new Date(t.date).getMonth() === currentMonth).reduce((acc, t) => acc + t.amount, 0);
        const expense = transactions.filter(t => t.type === 'expense' && new Date(t.date).getMonth() === currentMonth).reduce((acc, t) => acc + Math.abs(t.amount), 0);

        if (income > 0 && expense < income * 0.5) {
            tips.push({
                icon: 'savings',
                title: 'Excelente Ahorro',
                message: 'Has gastado menos del 50% de tus ingresos este mes. ¡Gran trabajo!',
                color: 'bg-green-500/10 border border-green-500/20 text-green-700 dark:bg-green-500/10 dark:text-green-400',
                type: 'success'
            });
        }

        // 4. Default Tip if empty
        if (tips.length === 0) {
            tips.push({
                icon: 'lightbulb',
                title: 'Consejo Financiero',
                message: 'Intenta aplicar la regla 50/30/20: 50% necesidades, 30% gustos, 20% ahorro.',
                color: 'bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
                type: 'tip'
            });
        }

        return tips.slice(0, 2); // Show max 2
    }, [transactions, budgets]);

    if (suggestions.length === 0) return null;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {suggestions.map((tip, idx) => (
                <div key={idx} className={`p-4 rounded-2xl flex items-start gap-4 ${tip.color} glass-card border-none`}>
                    <div className="p-2 rounded-xl bg-white/20 backdrop-blur-sm shadow-sm">
                        <span className="material-symbols-outlined text-xl">{tip.icon}</span>
                    </div>
                    <div>
                        <h4 className="font-bold text-sm">{tip.title}</h4>
                        <p className="text-xs opacity-90 mt-1 leading-relaxed">{tip.message}</p>
                    </div>
                </div>
            ))}
        </div>
    );
};
