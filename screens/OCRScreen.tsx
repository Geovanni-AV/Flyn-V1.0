import React from 'react';
import { ScreenName } from '../types';

interface Props {
    onBack: () => void;
    onNavigate: (screen: ScreenName) => void;
}

export const OCRScreen: React.FC<Props> = ({ onBack, onNavigate }) => {
  return (
    <div className="flex-1 flex flex-col bg-black relative">
         <div className="flex items-center p-4 z-20 absolute top-0 w-full text-white">
             <button onClick={onBack} className="size-10 flex items-center justify-center rounded-full bg-black/20 backdrop-blur-md">
                <span className="material-symbols-outlined text-2xl">arrow_back</span>
            </button>
            <h2 className="flex-1 text-center text-lg font-bold pr-10">Escanear Recibo</h2>
        </div>

        {/* Viewfinder */}
        <div className="flex-1 relative overflow-hidden">
            {/* Simulated Camera Feed Background */}
            <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
                 <span className="text-gray-600 material-symbols-outlined text-6xl">photo_camera</span>
            </div>
            
            {/* Scrim */}
            <div className="absolute inset-0 bg-black/30"></div>
            
            {/* Frame */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] h-[70%] border-2 border-primary rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
                 <div className="absolute top-0 w-full h-1 bg-primary shadow-[0_0_10px_#0d7ff2] animate-[scan_2s_infinite]"></div>
            </div>

            <div className="absolute bottom-24 left-0 w-full flex justify-center">
                <div className="bg-black/50 backdrop-blur text-white px-4 py-2 rounded-full flex items-center gap-2 text-sm font-medium">
                    <span className="material-symbols-outlined text-sm animate-spin">sync</span>
                    Buscando bordes...
                </div>
            </div>
        </div>

        {/* Controls */}
        <div className="bg-white dark:bg-background-dark p-6 rounded-t-3xl relative z-10 flex flex-col gap-4">
             <div className="flex justify-around items-center">
                <button className="flex flex-col items-center gap-1 text-text-secondary">
                    <span className="material-symbols-outlined text-2xl">photo_library</span>
                    <span className="text-[10px]">Galería</span>
                </button>
                <button onClick={() => setTimeout(() => onNavigate('MANUAL_ENTRY'), 800)} className="size-16 rounded-full bg-primary flex items-center justify-center text-white border-4 border-white dark:border-surface-dark shadow-xl active:scale-90 transition-transform">
                    <span className="material-symbols-outlined text-3xl">camera_alt</span>
                </button>
                 <button className="flex flex-col items-center gap-1 text-text-secondary">
                    <span className="material-symbols-outlined text-2xl">flash_on</span>
                    <span className="text-[10px]">Flash</span>
                </button>
             </div>
        </div>

        <style>{`
            @keyframes scan {
                0% { top: 0%; opacity: 0; }
                10% { opacity: 1; }
                90% { opacity: 1; }
                100% { top: 100%; opacity: 0; }
            }
        `}</style>
    </div>
  );
};
