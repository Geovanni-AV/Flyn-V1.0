
import React, { useContext, useState } from 'react';
import { TransactionContext } from '../TransactionContext';

export const AccountFilter: React.FC = () => {
    const { accounts, selectedAccountId, setSelectedAccountId } = useContext(TransactionContext);
    const [isOpen, setIsOpen] = useState(false);

    const selectedAccount = accounts.find(a => a.id === selectedAccountId);

    return (
        <div className="relative z-50">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${selectedAccountId
                    ? 'bg-primary text-white border-primary shadow-md shadow-primary/20'
                    : 'bg-white dark:bg-surface-dark text-text-secondary border-gray-200 dark:border-gray-700 hover:border-primary/50'
                    }`}
            >
                <span className="material-symbols-outlined text-sm">
                    {selectedAccountId ? 'filter_alt' : 'filter_list'}
                </span>
                <span className="max-w-[100px] truncate hidden sm:inline-block">
                    {selectedAccount ? selectedAccount.name : 'Todas'}
                </span>
                <span className="sm:hidden">
                    {selectedAccount ? selectedAccount.name.substring(0, 8) + (selectedAccount.name.length > 8 ? '...' : '') : 'Todas'}
                </span>
                <span className="material-symbols-outlined text-sm">expand_more</span>
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-0" onClick={() => setIsOpen(false)}></div>
                    <div className="absolute top-full right-0 mt-2 w-56 bg-white/90 dark:bg-surface-dark/95 backdrop-blur-xl rounded-xl shadow-xl overflow-hidden z-[999] animate-in fade-in zoom-in-95 duration-200">
                        <div className="p-2 space-y-1">
                            <div className="px-3 py-2 text-[10px] font-bold text-text-secondary uppercase tracking-wider">
                                Filtrar vista por:
                            </div>
                            <button
                                onClick={() => { setSelectedAccountId(null); setIsOpen(false); }}
                                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${!selectedAccountId
                                    ? 'bg-primary/10 text-primary'
                                    : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-text-main dark:text-white'
                                    }`}
                            >
                                <span className="material-symbols-outlined text-sm">apps</span>
                                Todas las cuentas
                            </button>
                            <div className="h-px bg-gray-100 dark:bg-gray-800 my-1"></div>
                            <div className="max-h-60 overflow-y-auto no-scrollbar space-y-1">
                                {accounts.map(acc => (
                                    <button
                                        key={acc.id}
                                        onClick={() => { setSelectedAccountId(acc.id); setIsOpen(false); }}
                                        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${selectedAccountId === acc.id
                                            ? 'bg-primary/10 text-primary'
                                            : 'hover:bg-gray-50 dark:hover:bg-gray-800 text-text-main dark:text-white'
                                            }`}
                                    >
                                        <div className={`size-2.5 rounded-full ${acc.color} shrink-0`}></div>
                                        <span className="truncate text-left flex-1">{acc.name}</span>
                                        {selectedAccountId === acc.id && <span className="material-symbols-outlined text-xs">check</span>}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};
