import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="pop-btn inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold border-2 border-slate-950 shadow-[0_2px_0_#09091a] cursor-pointer whitespace-nowrap"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Installer l’app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#161942] text-slate-800 dark:text-slate-100 text-xs font-semibold border border-slate-300 dark:border-[#353A82] cursor-pointer whitespace-nowrap"
        >
          <Smartphone className="w-3.5 h-3.5 text-amber-500" />
          <span className="hidden sm:inline">Installer iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#13153A] border-2 border-slate-950 dark:border-[#3D4396] p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Installer sur iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Fermer"
                  className="p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-slate-700 dark:text-slate-300 space-y-2 list-decimal pl-4">
                <li>
                  Appuie sur le bouton <strong>Partager</strong> dans Safari.
                </li>
                <li>
                  Fais défiler et choisis <strong>Sur l’écran d’accueil</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold text-sm border-2 border-slate-950 cursor-pointer"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ pendingSyncCount?: number }> = ({
  pendingSyncCount = 0,
}) => {
  const isOnline = useOnlineStatus();
  if (isOnline && pendingSyncCount === 0) return null;

  return (
    <div className="fixed bottom-20 left-4 z-40 inline-flex items-center gap-2 rounded-xl bg-amber-400 text-slate-950 border-2 border-slate-950 px-3 py-1.5 text-xs font-bold shadow-lg">
      <WifiOff className="w-3.5 h-3.5" />
      <span>
        {!isOnline
          ? pendingSyncCount > 0
            ? `Mode hors ligne — ${pendingSyncCount} révision(s) en file d’attente`
            : 'Mode hors ligne — données en cache'
          : `Synchronisation de ${pendingSyncCount} révision(s)...`}
      </span>
    </div>
  );
};
