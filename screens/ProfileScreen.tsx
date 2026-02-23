import React, { useState, useEffect, useContext } from 'react';
import { ScreenName } from '../types';
import { TransactionContext } from '../TransactionContext';

interface Props {
    onNavigate: (screen: ScreenName) => void;
}

export const ProfileScreen: React.FC<Props> = ({ onNavigate }) => {
    const { transactions, accounts, budgets } = useContext(TransactionContext);

    // --- Preferences State ---
    const [darkMode, setDarkMode] = useState(() => {
        return localStorage.getItem('theme') === 'dark' ||
            (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    });

    const [currency, setCurrency] = useState(() => localStorage.getItem('currencyPreference') || 'MXN');
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);

    // --- Effect for Dark Mode ---
    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [darkMode]);

    // --- Effect for Currency ---
    useEffect(() => {
        localStorage.setItem('currencyPreference', currency);
    }, [currency]);

    // --- Data Actions ---
    const handleExportData = () => {
        const data = {
            transactions,
            accounts,
            budgets,
            exportedAt: new Date().toISOString()
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `fyn_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleClearData = () => {
        if (confirm('¿Estás SEGURO? Esto borrará permanentemente todas tus transacciones, cuentas y presupuestos guardados localmente. Esta acción no se puede deshacer.')) {
            localStorage.clear();
            window.location.reload();
        }
    };

    return (
        <div className="flex-1 p-6 lg:p-12 max-w-[1200px] mx-auto w-full space-y-8 animate-in fade-in duration-500 pb-24">
            {/* Header */}
            <div className="flex flex-col md:flex-row items-center gap-6 mb-8 text-center md:text-left">
                <div className="relative group">
                    <div className="size-24 rounded-full bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white text-4xl font-bold shadow-xl ring-4 ring-white dark:ring-black">
                        AM
                    </div>
                    <div className="absolute bottom-0 right-0 p-2 bg-white dark:bg-black rounded-full shadow-md cursor-pointer hover:scale-110 transition-transform">
                        <span className="material-symbols-outlined text-primary text-sm">edit</span>
                    </div>
                </div>
                <div>
                    <h1 className="text-3xl lg:text-4xl font-bold text-text-main dark:text-white tracking-tight">Alex Morgan</h1>
                    <p className="text-text-secondary mt-1">alex.morgan@example.com</p>
                    <div className="flex items-center justify-center md:justify-start gap-2 mt-3">
                        <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-bold uppercase tracking-wider">Pro User</span>
                        <span className="px-3 py-1 bg-gray-100 dark:bg-white/10 text-text-secondary rounded-full text-xs font-bold">Ver. 1.2.0</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Visual Preferences */}
                <div className="glass-card p-8 rounded-[2rem] space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-3 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
                            <span className="material-symbols-outlined text-2xl">palette</span>
                        </div>
                        <h3 className="text-xl font-bold text-text-main dark:text-white">Apariencia</h3>
                    </div>

                    <div className="space-y-4">
                        <div
                            className="flex justify-between items-center p-4 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-2xl transition-all cursor-pointer group"
                            onClick={() => setDarkMode(!darkMode)}
                        >
                            <div className="flex items-center gap-4">
                                <span className="material-symbols-outlined text-text-secondary group-hover:text-primary transition-colors">dark_mode</span>
                                <span className="text-text-main dark:text-white font-medium">Modo Oscuro</span>
                            </div>
                            <div className={`w-12 h-7 rounded-full p-1 transition-colors ${darkMode ? 'bg-primary' : 'bg-gray-300'}`}>
                                <div className={`size-5 rounded-full bg-white shadow-sm transition-transform ${darkMode ? 'translate-x-5' : 'translate-x-0'}`}></div>
                            </div>
                        </div>

                        <div className="flex justify-between items-center p-4 bg-gray-50 dark:bg-white/5 hover:bg-gray-100 dark:hover:bg-white/10 rounded-2xl transition-all cursor-pointer group">
                            <div className="flex items-center gap-4">
                                <span className="material-symbols-outlined text-text-secondary group-hover:text-primary transition-colors">circle_notifications</span>
                                <span className="text-text-main dark:text-white font-medium">Notificaciones</span>
                            </div>
                            <div
                                className={`w-12 h-7 rounded-full p-1 transition-colors ${notificationsEnabled ? 'bg-success' : 'bg-gray-300'}`}
                                onClick={(e) => { e.stopPropagation(); setNotificationsEnabled(!notificationsEnabled); }}
                            >
                                <div className={`size-5 rounded-full bg-white shadow-sm transition-transform ${notificationsEnabled ? 'translate-x-5' : 'translate-x-0'}`}></div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Regional Preferences */}
                <div className="glass-card p-8 rounded-[2rem] space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-3 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                            <span className="material-symbols-outlined text-2xl">public</span>
                        </div>
                        <h3 className="text-xl font-bold text-text-main dark:text-white">Región y Moneda</h3>
                    </div>

                    <div className="space-y-4">
                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-2xl">
                            <label className="text-xs font-bold uppercase text-text-secondary mb-2 block">Moneda Principal</label>
                            <div className="flex gap-2">
                                {['MXN', 'USD', 'EUR'].map((curr) => (
                                    <button
                                        key={curr}
                                        onClick={() => setCurrency(curr)}
                                        className={`flex-1 py-2 rounded-xl font-bold text-sm transition-all border ${currency === curr
                                                ? 'bg-white dark:bg-gray-700 border-primary text-primary shadow-sm'
                                                : 'border-transparent hover:bg-gray-200 dark:hover:bg-white/10 text-text-secondary'
                                            }`}
                                    >
                                        {curr}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="p-4 bg-gray-50 dark:bg-white/5 rounded-2xl opacity-60 pointer-events-none">
                            <div className="flex justify-between items-center">
                                <span className="text-text-main dark:text-white font-medium">Idioma</span>
                                <span className="text-sm font-bold text-text-secondary">Español (México)</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Categories - Placeholder for Future V2 */}
                <div className="glass-card p-8 rounded-[2rem] space-y-6 md:col-span-2 relative overflow-hidden">
                    {/* Coming Soon Overlay */}
                    <div className="absolute top-0 right-0 px-4 py-1 bg-yellow-400 text-yellow-900 font-bold text-[10px] uppercase rounded-bl-xl z-20">Próximamente</div>

                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-3 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400">
                            <span className="material-symbols-outlined text-2xl">category</span>
                        </div>
                        <h3 className="text-xl font-bold text-text-main dark:text-white">Categorías Personalizadas</h3>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 opacity-70">
                        {['Comida', 'Transporte', 'Vivienda', 'Salud', 'Entretenimiento', 'Educación'].map(cat => (
                            <div key={cat} className="p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-dashed border-gray-200 dark:border-white/10 flex items-center justify-between">
                                <span className="text-sm font-medium text-text-main dark:text-white">{cat}</span>
                                <span className="material-symbols-outlined text-xs text-text-secondary">lock</span>
                            </div>
                        ))}
                    </div>
                    <p className="text-xs text-text-secondary text-center mt-2">La gestión avanzada de categorías estará disponible en la versión 2.0</p>
                </div>

                {/* Data Management */}
                <div className="glass-card p-8 rounded-[2rem] space-y-6 md:col-span-2">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-3 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400">
                            <span className="material-symbols-outlined text-2xl">database</span>
                        </div>
                        <h3 className="text-xl font-bold text-text-main dark:text-white">Gestión de Datos</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <button
                            onClick={handleExportData}
                            className="p-5 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/10 transition-all group flex items-center gap-4 text-left"
                        >
                            <div className="size-12 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <span className="material-symbols-outlined">download</span>
                            </div>
                            <div>
                                <h4 className="font-bold text-text-main dark:text-white">Exportar Backup</h4>
                                <p className="text-xs text-text-secondary mt-0.5">Descargar JSON con tus datos</p>
                            </div>
                        </button>

                        <button
                            onClick={handleClearData}
                            className="p-5 rounded-2xl bg-red-50 dark:bg-red-900/5 border border-red-100 dark:border-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/10 transition-all group flex items-center gap-4 text-left"
                        >
                            <div className="size-12 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <span className="material-symbols-outlined">delete_forever</span>
                            </div>
                            <div>
                                <h4 className="font-bold text-red-600 dark:text-red-400">Eliminar Todo</h4>
                                <p className="text-xs text-red-600/70 dark:text-red-400/70 mt-0.5">Borrar datos locales y reiniciar</p>
                            </div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
