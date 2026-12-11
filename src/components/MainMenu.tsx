import React, { useState } from 'react';
import { RulesModal } from './RulesModal';

interface MainMenuProps {
  onStartSingle: () => void;
  onStartOnline: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onStartSingle,
  onStartOnline,
}) => {
  const [rulesOpen, setRulesOpen] = useState(false);

  return (
    <div className="relative min-h-screen overflow-hidden flex flex-col items-center justify-center bg-[#f8f9fa] font-['Caveat',cursive]">
      <style>
        {`
          @keyframes wave {
            0% { transform: translateX(0) translateZ(0) scaleY(1); }
            50% { transform: translateX(-25%) translateZ(0) scaleY(0.8); }
            100% { transform: translateX(-50%) translateZ(0) scaleY(1); }
          }
          .wave-layer {
            position: absolute;
            bottom: 0;
            left: 0;
            width: 200%;
            height: 100%;
            background: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320"><path fill="%230ea5e9" fill-opacity="0.2" d="M0,192L48,197.3C96,203,192,213,288,229.3C384,245,480,267,576,250.7C672,235,768,181,864,181.3C960,181,1056,235,1152,234.7C1248,235,1344,181,1392,154.7L1440,128L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"></path></svg>') repeat-x;
            background-size: 50% 100%;
            animation: wave 15s linear infinite;
          }
        `}
      </style>

      <div className="absolute inset-0 z-0">
        <div className="wave-layer" style={{ opacity: 0.6, animationDuration: '15s' }}></div>
        <div className="wave-layer" style={{ opacity: 0.4, animationDuration: '20s', bottom: '10px' }}></div>
      </div>

      <div className="relative z-10 flex flex-col items-center gap-6 bg-white/80 p-10 rounded-3xl shadow-xl backdrop-blur-sm border-2 border-blue-900/20">
        <div className="text-7xl mb-4 animate-bounce">🚢</div>
        <h1 className="text-5xl font-bold text-blue-900 mb-8 tracking-wider">Морской Бой</h1>

        <div className="flex flex-col gap-4 w-64">
          <button onClick={onStartSingle} className="px-6 py-3 bg-blue-900 text-white rounded-xl text-2xl font-bold hover:bg-blue-800 transition-colors shadow-md">
            Одиночная игра
          </button>
          
          <button onClick={onStartOnline} className="px-6 py-3 bg-blue-600 text-white rounded-xl text-2xl font-bold hover:bg-blue-500 transition-colors shadow-md">
            Онлайн игра
          </button>

          <button 
            onClick={() => setRulesOpen(true)} 
            className="px-6 py-3 bg-teal-600 text-white rounded-xl text-xl font-bold hover:bg-teal-500 transition-colors shadow-md"
          >
            Правила игры
          </button>

          <div className="h-4"></div>

          <button 
            onClick={() => {
              // @ts-ignore
              if (window.chrome && window.chrome.webview) {
                // @ts-ignore
                window.chrome.webview.postMessage("close-app");
              } else {
                alert("Выход доступен только в десктопном приложении.");
              }
            }} 
            className="px-6 py-2 bg-red-600/80 text-white rounded-xl text-lg font-bold hover:bg-red-600 transition-colors shadow-md"
          >
            Выйти из игры
          </button>
        </div>
      </div>

      <RulesModal isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
};