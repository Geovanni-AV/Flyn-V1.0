
import { Transaction, Budget, Account } from './types';

// Start with one default account so the user can perform actions, but with 0 balance.
export const ACCOUNTS: Account[] = [
  { id: 'acc-default', name: 'Efectivo', type: 'cash', balance: 0.00, currency: 'MXN', color: 'bg-green-600' },
  { id: 'acc-klar', name: 'Klar Credit', type: 'bank', balance: -12862.06, currency: 'MXN', color: 'bg-teal-600', bankName: 'Klar' },
];

export const ALL_TRANSACTIONS: Transaction[] = [
  { id: 'k1', title: 'The Italian Coffee Com', amount: -135.00, date: '2025-12-26', category: 'Comida', type: 'expense', icon: 'restaurant', accountId: 'acc-klar' },
  { id: 'k2', title: 'Es Gas Malecon', amount: -668.52, date: '2025-12-26', category: 'Gasolina', type: 'expense', icon: 'local_gas_station', accountId: 'acc-klar' },
  { id: 'k_h1', title: 'Hilton Advpurch80...', amount: -1978.57, date: '2025-12-24', category: 'Viajes', type: 'expense', icon: 'hotel', accountId: 'acc-klar' },
  { id: 'k_kfc', title: 'KFC', amount: -606.00, date: '2025-12-24', category: 'Comida', type: 'expense', icon: 'restaurant', accountId: 'acc-klar' },
  { id: 'k_tm', title: 'Todomoda Espacio ...', amount: -649.80, date: '2025-12-23', category: 'Hogar', type: 'expense', icon: 'shopping_bag', accountId: 'acc-klar' },
  { id: 'k_tur', title: 'Paypal Etnturistar M', amount: -608.00, date: '2025-11-07', category: 'Transporte', type: 'expense', icon: 'directions_car', accountId: 'acc-klar' },
  { id: 'k_ms', title: 'Microsoft [Recurrente]', amount: -249.00, date: '2025-11-16', category: 'Entretenimiento', type: 'expense', icon: 'movie', accountId: 'acc-klar' },
  { id: 'k_s1', title: 'Sams Encino', amount: -1728.35, date: '2025-12-19', category: 'Hogar', type: 'expense', icon: 'shopping_bag', accountId: 'acc-klar' },
  { id: 'k_s2', title: 'Carnes En Su Jugo', amount: -1069.20, date: '2025-12-22', category: 'Comida', type: 'expense', icon: 'restaurant', accountId: 'acc-klar' },
  { id: 'k_s3', title: 'Cantia Sa De Cv', amount: -417.00, date: '2025-12-22', category: 'Hogar', type: 'expense', icon: 'shopping_bag', accountId: 'acc-klar' },
  { id: 'k_m1', title: 'Klar Movimiento', amount: 16107.98, date: '2025-12-29', category: 'Transferencia', type: 'transfer', icon: 'sync_alt', accountId: 'acc-klar' },
  { id: 'k_est', title: 'Est Canina Kiba Kun', amount: -750.00, date: '2025-12-23', category: 'Hogar', type: 'expense', icon: 'shopping_bag', accountId: 'acc-klar' },
  { id: 'k_mer', title: 'Merpagofloryflor A', amount: -300.00, date: '2025-12-22', category: 'Hogar', type: 'expense', icon: 'shopping_bag', accountId: 'acc-klar' },
  { id: 'k_mic', title: 'Microsoft', amount: -179.00, date: '2025-08-21', category: 'Entretenimiento', type: 'expense', icon: 'movie', accountId: 'acc-klar', fromImport: true },
  { id: 'k12', title: 'Pago de Línea de crédito', amount: 18907.18, date: '2025-12-06', category: 'Transferencia', type: 'income', icon: 'sync_alt', accountId: 'acc-klar' },
];

// Default Budgets matching categories from PDF Import
export const BUDGETS: Budget[] = [
  { id: '1', category: 'Comida', limit: 4000, spent: 0, icon: 'restaurant', color: 'bg-orange-500', warningLevel: 'safe' },
  { id: '2', category: 'Transporte', limit: 2500, spent: 0, icon: 'directions_car', color: 'bg-blue-500', warningLevel: 'safe' },
  { id: '3', category: 'Hogar', limit: 3500, spent: 0, icon: 'shopping_bag', color: 'bg-purple-500', warningLevel: 'safe' },
  { id: '4', category: 'Gasolina', limit: 2000, spent: 0, icon: 'local_gas_station', color: 'bg-red-500', warningLevel: 'safe' },
  { id: '5', category: 'Entretenimiento', limit: 1500, spent: 0, icon: 'movie', color: 'bg-teal-500', warningLevel: 'safe' },
  { id: '6', category: 'Viajes', limit: 8000, spent: 0, icon: 'hotel', color: 'bg-indigo-500', warningLevel: 'safe' },
  { id: '7', category: 'Salud', limit: 2000, spent: 0, icon: 'medical_services', color: 'bg-rose-500', warningLevel: 'safe' },
];
