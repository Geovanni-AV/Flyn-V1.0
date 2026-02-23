import React from 'react';
import { ScreenName } from '../types';

interface Props {
    onNavigate: (screen: ScreenName) => void;
}

export const WelcomeScreen: React.FC<Props> = ({ onNavigate }) => {
  return (
    <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark relative overflow-hidden">
         {/* Background Decor */}
         <div className="absolute -top-[10%] -left-[10%] w-[60vh] h-[60vh] bg-primary/5 rounded-full blur-[100px]"></div>
         <div className="absolute top-[30%] -right-[15%] w-[50vh] h-[50vh] bg-green-500/5 rounded-full blur-[100px]"></div>

         <div className="flex-1 flex flex-col items-center justify-center p-6 z-10">
            <div className="w-64 h-64 bg-gradient-to-b from-white to-blue-50 dark:from-white/5 dark:to-transparent rounded-full shadow-sm border border-blue-100 dark:border-white/10 flex items-center justify-center mb-8 relative">
                 <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(13,127,242,0.1),transparent)] rounded-full"></div>
                 <span className="material-symbols-outlined text-[96px] text-primary relative z-10">monitoring</span>
            </div>

            <h1 className="text-3xl font-bold text-text-main dark:text-white mb-2 text-center">Bienvenida a Fyn</h1>
            <p className="text-text-secondary text-center max-w-xs">Tu dinero, claro y bajo control.</p>
         </div>

         <div className="p-6 pb-12 w-full max-w-md mx-auto z-10">
            <button onClick={() => onNavigate('DASHBOARD')} className="w-full h-14 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 mb-3 active:scale-95 transition-transform">
                Registrarse
            </button>
             <button onClick={() => onNavigate('DASHBOARD')} className="w-full h-14 bg-white dark:bg-white/5 border border-gray-200 dark:border-gray-700 text-text-main dark:text-white font-bold rounded-xl hover:bg-gray-50 dark:hover:bg-white/10 active:scale-95 transition-transform">
                Iniciar sesión
            </button>
         </div>
    </div>
  );
};
