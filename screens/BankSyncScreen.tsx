import React from 'react';
import { ScreenName } from '../types';

interface Props {
    onBack: () => void;
}

export const BankSyncScreen: React.FC<Props> = ({ onBack }) => {
  const BANKS = [
      { name: 'BBVA', color: 'bg-blue-800' },
      { name: 'Santander', color: 'bg-red-600' },
      { name: 'Citibanamex', color: 'bg-blue-600' },
      { name: 'Nubank', color: 'bg-purple-600' },
      { name: 'Banorte', color: 'bg-red-700' },
      { name: 'HSBC', color: 'bg-red-500' },
  ];

  return (
    <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark pb-6">
         <div className="flex items-center p-4">
             <button onClick={onBack} className="size-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <span className="material-symbols-outlined text-2xl text-text-main dark:text-white">arrow_back</span>
            </button>
            <h2 className="flex-1 text-center text-lg font-bold text-text-main dark:text-white pr-10">Conectar Banco</h2>
        </div>

        <div className="flex-1 px-4 overflow-y-auto pt-2">
             <div className="mb-6">
                <h1 className="text-2xl font-bold text-text-main dark:text-white mb-2">Centraliza tus finanzas</h1>
                <p className="text-text-secondary leading-relaxed">Conecta tus cuentas de forma segura para que nuestra IA analice tus gastos.</p>
             </div>

             <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex gap-3 mb-6">
                <div className="bg-primary/20 text-primary p-2 rounded-full h-fit">
                    <span className="material-symbols-outlined text-sm">verified_user</span>
                </div>
                <div>
                    <h3 className="font-bold text-text-main dark:text-white text-sm">Seguridad grado bancario</h3>
                    <p className="text-xs text-text-secondary">Cifrado de 256-bits. Tus credenciales nunca se almacenan.</p>
                </div>
             </div>

             <div className="relative mb-6">
                 <span className="material-symbols-outlined absolute left-4 top-3.5 text-text-secondary">search</span>
                 <input type="text" placeholder="Buscar tu banco" className="w-full h-12 pl-12 pr-4 rounded-xl border-gray-200 dark:border-gray-700 bg-white dark:bg-surface-dark focus:ring-2 focus:ring-primary/50 text-sm font-medium" />
             </div>

             <h3 className="font-bold text-text-main dark:text-white mb-3">Bancos Populares</h3>
             <div className="grid grid-cols-3 gap-3">
                 {BANKS.map(bank => (
                     <button key={bank.name} className="flex flex-col items-center p-4 bg-white dark:bg-surface-dark border border-gray-100 dark:border-gray-800 rounded-xl hover:border-primary transition-colors shadow-sm gap-2">
                         <div className={`size-10 rounded-full ${bank.color} flex items-center justify-center text-white font-bold text-xs`}>
                             {bank.name.substring(0, 2)}
                         </div>
                         <span className="text-xs font-semibold text-text-main dark:text-white">{bank.name}</span>
                     </button>
                 ))}
             </div>
        </div>
        
        <div className="px-6 text-center opacity-50 mt-4">
             <p className="text-[10px] text-text-secondary">Conexión Segura SSL vía Open Finance</p>
        </div>
    </div>
  );
};
