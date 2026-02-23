
import React from 'react';
import { ScreenName } from '../types';

interface NavigationProps {
  currentScreen: ScreenName;
  onNavigate: (screen: ScreenName) => void;
}



export const BottomNavigation: React.FC<NavigationProps> = ({ currentScreen, onNavigate }) => {
  const getIconStyle = (screen: ScreenName) => {
    return currentScreen === screen
      ? "text-primary fill-current scale-110"
      : "text-text-secondary hover:text-primary transition-colors";
  };

  const getTextStyle = (screen: ScreenName) => {
    return currentScreen === screen
      ? "text-primary font-bold"
      : "text-text-secondary font-medium";
  }

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 w-full glass border-t-0 pb-safe pt-2 px-6 flex justify-between items-center h-20 z-50 transition-all duration-300 rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.1)]">

      <button onClick={() => onNavigate('DASHBOARD')} className={`flex flex-col items-center gap-1 transition-all duration-200 ${currentScreen === 'DASHBOARD' ? '-translate-y-1' : ''}`}>
        <span className={`material-symbols-outlined text-[24px] ${getIconStyle('DASHBOARD')}`}>grid_view</span>
        <span className={`text-[10px] ${getTextStyle('DASHBOARD')}`}>Inicio</span>
      </button>

      <button onClick={() => onNavigate('ANALYTICS')} className={`flex flex-col items-center gap-1 transition-all duration-200 ${currentScreen === 'ANALYTICS' ? '-translate-y-1' : ''}`}>
        <span className={`material-symbols-outlined text-[24px] ${getIconStyle('ANALYTICS')}`}>analytics</span>
        <span className={`text-[10px] ${getTextStyle('ANALYTICS')}`}>Reportes</span>
      </button>

      <div className="relative -top-6">
        <button
          onClick={() => onNavigate('ADD_MENU')}
          className="flex items-center justify-center size-14 rounded-full bg-gradient-to-br from-primary to-secondary text-white shadow-lg shadow-primary/40 hover:scale-110 active:scale-95 transition-all duration-300 border-4 border-[#f5f7f8] dark:border-[#101922]"
        >
          <span className="material-symbols-outlined text-[32px]">add</span>
        </button>
      </div>

      <button onClick={() => onNavigate('ACCOUNTS')} className={`flex flex-col items-center gap-1 transition-all duration-200 ${currentScreen === 'ACCOUNTS' ? '-translate-y-1' : ''}`}>
        <span className={`material-symbols-outlined text-[24px] ${getIconStyle('ACCOUNTS')}`}>account_balance_wallet</span>
        <span className={`text-[10px] ${getTextStyle('ACCOUNTS')}`}>Cuentas</span>
      </button>

      <button onClick={() => onNavigate('PROFILE')} className={`flex flex-col items-center gap-1 transition-all duration-200 ${currentScreen === 'PROFILE' ? '-translate-y-1' : ''}`}>
        <span className={`material-symbols-outlined text-[24px] ${getIconStyle('PROFILE')}`}>settings</span>
        <span className={`text-[10px] ${getTextStyle('PROFILE')}`}>Ajustes</span>
      </button>
    </div>
  );
};

export const SideNavigation: React.FC<NavigationProps> = ({ currentScreen, onNavigate }) => {
  const NavItem = ({ screen, icon, label }: { screen: ScreenName, icon: string, label: string }) => {
    const isActive = currentScreen === screen;
    return (
      <button
        onClick={() => onNavigate(screen)}
        className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-300 group ${isActive
          ? 'bg-primary/10 text-primary shadow-sm'
          : 'text-text-secondary hover:bg-white/50 dark:hover:bg-white/10 hover:text-text-main dark:hover:text-white'
          }`}
      >
        <div className={`size-8 rounded-lg flex items-center justify-center transition-colors duration-300 ${isActive ? 'bg-primary text-white shadow-md shadow-primary/30' : 'bg-transparent'}`}>
          <span className={`material-symbols-outlined text-[20px] ${isActive ? 'text-white' : 'text-text-secondary group-hover:text-text-main dark:group-hover:text-white'}`}>{icon}</span>
        </div>
        <span className={`font-semibold text-sm ${isActive ? 'translate-x-1' : ''} transition-transform`}>{label}</span>
        {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></span>}
      </button>
    );
  };

  return (
    <aside className="hidden lg:flex flex-col w-80 h-screen glass border-r border-white/20 p-6 z-40 relative">
      <div className="absolute top-0 right-0 w-px h-full bg-gradient-to-b from-transparent via-gray-200 dark:via-gray-700 to-transparent opacity-50"></div>

      {/* Brand */}
      <div className="flex items-center gap-3 mb-12 px-2">
        <div className="size-12 rounded-2xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/25 ring-2 ring-white/50 dark:ring-white/10">
          <span className="material-symbols-outlined text-white text-3xl">monitoring</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-text-main to-text-secondary dark:from-white dark:to-gray-400 tracking-tight">Fyn</h1>
          <p className="text-[10px] text-text-secondary font-bold tracking-[0.2em] uppercase">Finance OS</p>
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 space-y-8 overflow-y-auto no-scrollbar py-2">
        <div>
          <p className="px-4 text-[11px] font-bold text-text-secondary uppercase tracking-widest mb-4 opacity-70 flex items-center gap-2">
            <span className="w-8 h-px bg-current opacity-30"></span> Menu
          </p>
          <div className="space-y-2">
            <NavItem screen="DASHBOARD" icon="grid_view" label="Dashboard" />
            <NavItem screen="ACCOUNTS" icon="account_balance_wallet" label="Mis Cuentas" />
            <NavItem screen="ANALYTICS" icon="analytics" label="Análisis y Reportes" />
            <NavItem screen="BUDGETS" icon="pie_chart" label="Presupuestos" />
          </div>
        </div>

        <div>
          <p className="px-4 text-[11px] font-bold text-text-secondary uppercase tracking-widest mb-4 mt-2 opacity-70 flex items-center gap-2">
            <span className="w-8 h-px bg-current opacity-30"></span> Herramientas
          </p>
          <div className="space-y-2">
            <NavItem screen="ADD_MENU" icon="add_circle" label="Registrar" />
            <NavItem screen="BANK_SYNC" icon="sync_alt" label="Conexiones" />
          </div>
        </div>
      </div>

      {/* User Profile Snippet */}
      <div className="mt-8 pt-6 border-t border-gray-100/50 dark:border-gray-700/50">
        <button onClick={() => onNavigate('PROFILE')} className="flex items-center gap-3 w-full p-2 rounded-2xl hover:bg-white/50 dark:hover:bg-white/10 transition-all text-left group">
          <div className="size-10 rounded-full bg-gradient-to-tr from-gray-200 to-gray-300 p-[2px] ring-2 ring-transparent group-hover:ring-primary/30 transition-all">
            <div className="size-full rounded-full bg-cover bg-center" style={{ backgroundImage: 'url("https://picsum.photos/100/100")' }}></div>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-text-main dark:text-white truncate group-hover:text-primary transition-colors">Alex Morgan</p>
            <p className="text-xs text-text-secondary truncate">Configuración</p>
          </div>
          <span className="material-symbols-outlined text-text-secondary group-hover:text-primary transition-colors text-xl">navigate_next</span>
        </button>
      </div>
    </aside>
  );
};
