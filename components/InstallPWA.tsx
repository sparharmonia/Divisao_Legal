import React, { useState, useEffect } from 'react';
import { Download, X, Share, PlusSquare } from 'lucide-react';

const InstallPWA: React.FC = () => {
  const [supportsPWA, setSupportsPWA] = useState(false);
  const [promptInstall, setPromptInstall] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSPrompt, setShowIOSPrompt] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setIsInstalled(true);
      return;
    }

    // Check for iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    if (isIosDevice) {
       // Show prompt for iOS if not in standalone mode
       setSupportsPWA(true);
    }

    // Check for Android/Chrome
    const handler = (e: any) => {
      e.preventDefault();
      setPromptInstall(e);
      setSupportsPWA(true);
    };

    window.addEventListener('beforeinstallprompt', handler);

    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const onClick = (evt: React.MouseEvent) => {
    evt.preventDefault();
    if (isIOS) {
        setShowIOSPrompt(true);
    } else if (promptInstall) {
      promptInstall.prompt();
      promptInstall.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === 'accepted') {
            setSupportsPWA(false);
        }
        setPromptInstall(null);
      });
    }
  };

  const closePrompt = () => {
    setSupportsPWA(false);
    setShowIOSPrompt(false);
  };

  if (!supportsPWA || isInstalled) return null;

  return (
    <>
      {/* Banner flutuante inferior */}
      {!showIOSPrompt && (
        <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-8 md:w-96 z-50 animate-fade-in-up">
          <div className="bg-gray-800/90 backdrop-blur-md border border-emerald-500/50 p-4 rounded-xl shadow-2xl flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-emerald-500/20 p-2 rounded-lg">
                <Download className="w-6 h-6 text-emerald-400" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">Instalar App</h3>
                <p className="text-xs text-gray-400">Acesso rápido e offline</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
                <button 
                  onClick={closePrompt}
                  className="p-2 hover:bg-white/5 rounded-full text-gray-400 transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>
                <button 
                  onClick={onClick}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors"
                >
                  Instalar
                </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal específico para iOS */}
      {showIOSPrompt && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-gray-800 border border-gray-700 w-full max-w-md rounded-2xl p-6 shadow-2xl relative animate-fade-in-up">
                <button 
                    onClick={() => setShowIOSPrompt(false)}
                    className="absolute top-4 right-4 text-gray-400 hover:text-white"
                >
                    <X className="w-6 h-6" />
                </button>

                <div className="flex flex-col items-center text-center space-y-4">
                    <div className="w-16 h-16 bg-gray-700 rounded-2xl flex items-center justify-center mb-2 border border-emerald-500/30">
                        <img src="/icon.svg" alt="App Icon" className="w-10 h-10" />
                    </div>
                    <h3 className="text-xl font-bold text-white">Instalar Divisão Legal</h3>
                    <p className="text-sm text-gray-300">
                        Para instalar este aplicativo no seu iPhone/iPad:
                    </p>
                    
                    <div className="space-y-4 w-full bg-gray-900/50 p-4 rounded-xl text-left text-sm text-gray-300">
                        <div className="flex items-center gap-3">
                            <Share className="w-5 h-5 text-blue-400" />
                            <span>1. Toque no botão <strong>Compartilhar</strong> na barra inferior.</span>
                        </div>
                        <div className="w-full h-px bg-gray-700"></div>
                        <div className="flex items-center gap-3">
                            <PlusSquare className="w-5 h-5 text-gray-400" />
                            <span>2. Role para baixo e selecione <strong>Adicionar à Tela de Início</strong>.</span>
                        </div>
                    </div>
                </div>
                <div className="mt-6 w-full h-1 bg-gray-700 rounded-full overflow-hidden">
                     <div className="w-1/3 h-full bg-emerald-500"></div>
                </div>
            </div>
        </div>
      )}
    </>
  );
};

export default InstallPWA;