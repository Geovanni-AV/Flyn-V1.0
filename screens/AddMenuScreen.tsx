
import React from 'react';
import { ScreenName } from '../types';

interface AddMenuProps {
    onNavigate: (screen: ScreenName) => void;
    onClose: () => void;
}

export const AddMenuScreen: React.FC<AddMenuProps> = ({ onNavigate, onClose }) => {
    return (
        <div className="flex-1 flex flex-col bg-background-light dark:bg-background-dark">
            {/* Header */}
            <div className="flex items-center p-4">
                <button onClick={onClose} className="size-10 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                    <span className="material-symbols-outlined text-2xl text-text-main dark:text-white">close</span>
                </button>
                <h2 className="flex-1 text-center text-lg font-bold text-text-main dark:text-white pr-10">Agregar Movimiento</h2>
            </div>

            <div className="flex-1 px-4 pt-4 pb-8 overflow-y-auto">
                <h3 className="text-2xl font-bold text-center text-text-main dark:text-white mb-2">
                    Registra tu movimiento
                </h3>
                <p className="text-center text-text-secondary text-sm mb-8">
                    Selecciona una opción para continuar
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <OptionCard
                        icon="edit_note"
                        title="Manual"
                        subtitle="Ingresa los detalles"
                        onClick={() => onNavigate('MANUAL_ENTRY')}
                    />
                    <OptionCard
                        icon="document_scanner"
                        title="Foto (OCR)"
                        subtitle="Escanea recibo"
                        onClick={() => onNavigate('OCR_SCAN')}
                    />
                    <OptionCard
                        icon="upload_file"
                        title="Cargar PDF"
                        subtitle="Sube estado de cuenta"
                        onClick={() => onNavigate('PDF_IMPORT')}
                    />
                    <OptionCard
                        icon="sync_alt"
                        title="Sincronizar"
                        subtitle="Conecta tu banco"
                        onClick={() => onNavigate('BANK_SYNC')}
                    />
                </div>

                {/* Smart Suggestions */}
                <div className="mt-8">
                    <div className="flex items-center gap-2 mb-4">
                        <span className="material-symbols-outlined text-primary text-[20px]">auto_awesome</span>
                        <h4 className="font-bold text-text-main dark:text-white">Sugerencias inteligentes</h4>
                    </div>

                    <div className="space-y-3 md:grid md:grid-cols-2 md:gap-4 md:space-y-0">
                        <SuggestionItem
                            icon="movie"
                            title="Netflix Standard"
                            desc="Gasto recurrente detectado"
                            action="Confirmar"
                        />
                        <SuggestionItem
                            icon="local_cafe"
                            title="Starbucks Coffee"
                            desc="Sugerido por ubicación"
                            action="Agregar"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

const OptionCard = ({ icon, title, subtitle, onClick }: any) => (
    <button onClick={onClick} className="flex flex-col gap-3 p-4 glass-card rounded-xl shadow-sm hover:shadow-md transition-all active:scale-[0.98] border border-transparent hover:border-primary/20 text-left group">
        <div className="w-full aspect-[4/3] bg-primary/10 dark:bg-primary/20 rounded-lg flex items-center justify-center group-hover:bg-primary/15 transition-colors">
            <span className="material-symbols-outlined text-primary text-4xl">{icon}</span>
        </div>
        <div>
            <p className="text-text-main dark:text-white text-base font-semibold">{title}</p>
            <p className="text-text-secondary text-sm">{subtitle}</p>
        </div>
    </button>
);

const SuggestionItem = ({ icon, title, desc, action }: any) => (
    <div className="flex items-center justify-between p-3 glass-card rounded-xl shadow-sm border border-transparent hover:border-primary/20">
        <div className="flex items-center gap-3">
            <div className="size-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                <span className="material-symbols-outlined text-text-main dark:text-white">{icon}</span>
            </div>
            <div>
                <p className="font-medium text-text-main dark:text-white text-sm">{title}</p>
                <p className="text-xs text-text-secondary">{desc}</p>
            </div>
        </div>
        <button className="bg-primary/10 text-primary hover:bg-primary hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors">
            {action}
        </button>
    </div>
);
