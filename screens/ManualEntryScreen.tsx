
import React, { useState, useContext, useEffect } from 'react';
import { ScreenName, Transaction } from '../types';
import { TransactionContext } from '../TransactionContext';

interface Props {
    onBack: () => void;
    onNavigate: (screen: ScreenName) => void;
}

const CATEGORY_ICONS: Record<string, string> = {
    'Comida': 'restaurant',
    'Transporte': 'directions_car',
    'Hogar': 'shopping_cart',
    'Entretenimiento': 'movie',
    'Vivienda': 'home',
    'Deudas': 'credit_card',
    'Salud': 'medical_services',
    'Nómina': 'account_balance',
    'Freelance': 'work',
    'Inversiones': 'trending_up',
    'Regalos': 'card_giftcard',
    'Transferencia': 'sync_alt',
    'Otros': 'sell'
};

export const ManualEntryScreen: React.FC<Props> = ({ onBack, onNavigate }) => {
  const { addTransaction, accounts } = useContext(TransactionContext);
  
  // Form State
  const [type, setType] = useState<'expense' | 'income' | 'transfer'>('expense');
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(''); 
  const [category, setCategory] = useState('');
  const [customCategory, setCustomCategory] = useState('');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<string>('');
  const [destinationAccount, setDestinationAccount] = useState<string>('');
  const [showToast, setShowToast] = useState(false);

  // Initialize Defaults
  useEffect(() => {
      const today = new Date().toISOString().split('T')[0];
      setDate(today);
      if (accounts.length > 0) {
          setSelectedAccount(accounts[0].id); // Default source
          if (accounts.length > 1) {
              setDestinationAccount(accounts[1].id); // Default dest
          } else {
              setDestinationAccount(accounts[0].id);
          }
      }
  }, [accounts]);

  const CATEGORIES = {
      expense: ['Comida', 'Transporte', 'Hogar', 'Entretenimiento', 'Vivienda', 'Deudas', 'Salud', 'Otros'],
      income: ['Nómina', 'Freelance', 'Inversiones', 'Regalos', 'Otros'],
      transfer: ['Transferencia', 'Ahorro', 'Pago Tarjeta']
  };

  const handleSave = () => {
      if (!amount) {
          alert("Ingresa un monto.");
          return;
      }
      if (type === 'transfer' && selectedAccount === destinationAccount) {
          alert("La cuenta origen y destino no pueden ser la misma.");
          return;
      }

      // Default Category Logic
      let finalCategory = isCustomCategory ? customCategory : category;
      if (!finalCategory) {
          finalCategory = type === 'transfer' ? 'Transferencia' : 'Otros';
      }

      const numAmount = parseFloat(amount);
      // For context logic: 
      // Expense = negative, Income = positive stored in 'amount'.
      // Transfer = absolute value stored, logic handled in App.tsx.
      let finalAmount = Math.abs(numAmount);
      if (type === 'expense') finalAmount = -finalAmount;
      
      const icon = CATEGORY_ICONS[finalCategory] || 'sell';
      const finalAccount = selectedAccount || accounts[0]?.id;

      const newTransaction: Transaction = {
          id: Date.now().toString(),
          title: description || finalCategory, 
          amount: finalAmount,
          date: date,
          category: finalCategory,
          type: type,
          icon: icon,
          accountId: finalAccount,
          destinationAccountId: type === 'transfer' ? destinationAccount : undefined
      };

      addTransaction(newTransaction);
      
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2500);
      
      setAmount('');
      setDescription('');
  };

  return (
    <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark pb-6 relative">
        {/* Toast Notification */}
        {showToast && (
            <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-gray-900 text-white px-6 py-3 rounded-full shadow-xl z-50 flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-300">
                <span className="material-symbols-outlined text-green-400">check_circle</span>
                <span className="font-bold text-sm">Movimiento guardado</span>
            </div>
        )}

        {/* Header */}
         <div className="flex items-center p-4">
             <button onClick={onBack} className="size-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <span className="material-symbols-outlined text-2xl text-text-main dark:text-white">close</span>
            </button>
            <h2 className="flex-1 text-center text-lg font-bold text-text-main dark:text-white pr-10">Nuevo Registro</h2>
        </div>

        <div className="flex-1 px-4 overflow-y-auto">
            {/* Toggle */}
            <div className="flex justify-center mb-6">
                <div className="bg-gray-200 dark:bg-surface-dark p-1 rounded-xl flex w-full transition-colors">
                    <button 
                        onClick={() => { setType('expense'); setCategory(''); }}
                        className={`flex-1 py-2 rounded-lg text-[10px] sm:text-xs font-bold transition-all ${type === 'expense' ? 'bg-white dark:bg-gray-700 text-danger shadow-sm' : 'text-text-secondary'}`}
                    >
                        Gasto
                    </button>
                    <button 
                        onClick={() => { setType('income'); setCategory(''); }}
                        className={`flex-1 py-2 rounded-lg text-[10px] sm:text-xs font-bold transition-all ${type === 'income' ? 'bg-white dark:bg-gray-700 text-success shadow-sm' : 'text-text-secondary'}`}
                    >
                        Ingreso
                    </button>
                    <button 
                        onClick={() => { setType('transfer'); setCategory(''); }}
                        className={`flex-1 py-2 rounded-lg text-[10px] sm:text-xs font-bold transition-all ${type === 'transfer' ? 'bg-white dark:bg-gray-700 text-primary shadow-sm' : 'text-text-secondary'}`}
                    >
                        Transferencia
                    </button>
                </div>
            </div>

            {/* Amount */}
            <div className="flex flex-col items-center justify-center mb-8">
                <p className="text-text-secondary text-xs font-bold uppercase tracking-wider mb-2">Monto</p>
                <div className="flex items-center relative">
                    <span className={`text-3xl font-bold mr-1 ${type === 'expense' ? 'text-text-main dark:text-white' : type === 'income' ? 'text-success' : 'text-primary'}`}>$</span>
                    <input 
                        autoFocus 
                        type="number" 
                        placeholder="0.00" 
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className={`text-5xl font-bold bg-transparent border-none text-center w-64 focus:ring-0 p-0 placeholder-gray-300 dark:placeholder-gray-700 ${type === 'expense' ? 'text-text-main dark:text-white' : type === 'income' ? 'text-success' : 'text-primary'}`}
                    />
                </div>
            </div>

             {/* Main Form Fields */}
             <div className="space-y-4">
                
                {/* Description Input */}
                <div className="bg-white dark:bg-surface-dark rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 flex items-center gap-3">
                    <span className="material-symbols-outlined text-text-secondary">edit_note</span>
                    <input 
                        type="text" 
                        placeholder="Descripción (ej. Tacos, Uber)" 
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="flex-1 bg-transparent border-none p-0 text-text-main dark:text-white font-medium focus:ring-0 text-base" 
                    />
                </div>

                {/* Account Selector (Logic based on Type) */}
                <div className="flex gap-4">
                    {/* Source Account (Always visible) */}
                    <div className="bg-white dark:bg-surface-dark rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 flex items-center gap-3 relative flex-1">
                        <span className="material-symbols-outlined text-text-secondary">account_balance_wallet</span>
                        <div className="flex-1 min-w-0">
                            <label className="text-[10px] font-bold text-text-secondary uppercase truncate">
                                {type === 'income' ? 'Destino' : 'Desde'}
                            </label>
                            <select 
                                value={selectedAccount} 
                                onChange={(e) => setSelectedAccount(e.target.value)}
                                className="w-full bg-transparent font-medium text-text-main dark:text-white outline-none appearance-none text-sm truncate pr-4"
                            >
                                {accounts.map(acc => (
                                    <option key={acc.id} value={acc.id}>{acc.name} (${acc.balance.toLocaleString()})</option>
                                ))}
                            </select>
                        </div>
                        <span className="material-symbols-outlined text-text-secondary pointer-events-none absolute right-2 text-sm">expand_more</span>
                    </div>

                    {/* Destination Account (Only for Transfer) */}
                    {type === 'transfer' && (
                        <div className="bg-white dark:bg-surface-dark rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 flex items-center gap-3 relative flex-1">
                            <div className="flex-1 min-w-0">
                                <label className="text-[10px] font-bold text-text-secondary uppercase truncate">Hacia</label>
                                <select 
                                    value={destinationAccount} 
                                    onChange={(e) => setDestinationAccount(e.target.value)}
                                    className="w-full bg-transparent font-medium text-text-main dark:text-white outline-none appearance-none text-sm truncate pr-4"
                                >
                                    {accounts.map(acc => (
                                        <option key={acc.id} value={acc.id}>{acc.name} (${acc.balance.toLocaleString()})</option>
                                    ))}
                                </select>
                            </div>
                            <span className="material-symbols-outlined text-text-secondary pointer-events-none absolute right-2 text-sm">expand_more</span>
                        </div>
                    )}
                </div>

                {/* Date Input */}
                <div className="bg-white dark:bg-surface-dark rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-800 flex items-center gap-3">
                    <span className="material-symbols-outlined text-text-secondary">calendar_today</span>
                    <div className="flex-1">
                        <label className="text-[10px] font-bold text-text-secondary uppercase block">Fecha</label>
                        <input 
                            type="date" 
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full bg-transparent border-none p-0 text-text-main dark:text-white font-medium focus:ring-0 text-base h-auto" 
                        />
                    </div>
                </div>

                {/* Categories Grid */}
                <div className="pt-2">
                    <div className="flex justify-between items-center mb-3 px-1">
                        <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">Categoría</span>
                        {!isCustomCategory && (
                            <button onClick={() => setIsCustomCategory(true)} className="text-xs text-primary font-bold">
                                + Crear Personalizada
                            </button>
                        )}
                    </div>

                    {!isCustomCategory ? (
                        <div className="grid grid-cols-4 gap-3">
                            {CATEGORIES[type].map(cat => (
                                <button 
                                    key={cat}
                                    onClick={() => setCategory(cat)}
                                    className={`flex flex-col items-center justify-center gap-2 p-2 rounded-xl transition-all aspect-square border ${
                                        category === cat 
                                        ? 'bg-primary/10 border-primary text-primary' 
                                        : 'bg-white dark:bg-surface-dark border-transparent hover:border-gray-200 dark:hover:border-gray-700 text-text-secondary'
                                    }`}
                                >
                                    <span className="material-symbols-outlined text-2xl">
                                        {CATEGORY_ICONS[cat] || 'category'}
                                    </span>
                                    <span className="text-[10px] font-medium text-center leading-none truncate w-full">
                                        {cat}
                                    </span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white dark:bg-surface-dark rounded-2xl p-4 shadow-sm border border-primary/50 flex items-center gap-3">
                             <span className="material-symbols-outlined text-primary">new_label</span>
                             <input 
                                type="text" 
                                placeholder="Nombre de la nueva categoría"
                                autoFocus
                                value={customCategory}
                                onChange={(e) => setCustomCategory(e.target.value)}
                                className="flex-1 bg-transparent border-none p-0 text-text-main dark:text-white font-medium focus:ring-0 text-base"
                            />
                            <button onClick={() => setIsCustomCategory(false)} className="text-xs text-text-secondary font-bold">Cancelar</button>
                        </div>
                    )}
                </div>

             </div>
        </div>

        <div className="px-4 mt-4">
            <button onClick={handleSave} className="w-full h-14 bg-primary text-white font-bold rounded-2xl shadow-lg shadow-primary/30 flex items-center justify-center gap-2 active:scale-95 transition-transform hover:bg-blue-600">
                <span className="material-symbols-outlined">add_circle</span>
                Guardar y Agregar Otro
            </button>
        </div>
    </div>
  );
};
