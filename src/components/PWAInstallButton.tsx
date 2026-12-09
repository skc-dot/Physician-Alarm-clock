import React, {useState} from 'react';
import {Download, Smartphone, X} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-medium text-cyan-300 transition-colors hover:bg-cyan-500/20 whitespace-nowrap shrink-0"
      >
        {isInstallable ? (
          <Download className="h-3.5 w-3.5" />
        ) : (
          <Smartphone className="h-3.5 w-3.5" />
        )}
        {isInstallable
          ? 'Install App'
          : isIOS
            ? 'Install on iPhone'
            : 'Mobile & Store App'}
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-install-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-[#0F141E] p-6 text-slate-100">
            <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 id="mobile-install-title" className="text-base font-semibold">
                Install Physician Alarm Clock on iOS &amp; Android
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                aria-label="Close install instructions"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs leading-relaxed text-slate-300">
              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="font-semibold text-cyan-300">
                  1. iPhone / iPad (iOS Home Screen App)
                </p>
                <p className="mt-1.5">
                  Open this URL in <strong>Safari</strong>, tap the{' '}
                  <strong>Share</strong> icon in the toolbar, and select{' '}
                  <strong>Add to Home Screen</strong>. It launches full-screen offline with its own app icon.
                </p>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="font-semibold text-cyan-300">
                  2. Android (Chrome Installable App)
                </p>
                <p className="mt-1.5">
                  Open this URL in <strong>Chrome</strong>, tap the browser menu (⋮), and choose{' '}
                  <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>

              <div className="rounded-lg border border-slate-800 bg-[#07090E] p-4">
                <p className="font-semibold text-amber-300">
                  3. Apple App Store (.ipa) &amp; Google Play Store (.aab) Packaging
                </p>
                <p className="mt-1.5">
                  This project includes <code className="text-slate-100">capacitor.config.ts</code>. To compile native store binaries locally using Xcode (macOS) and Android Studio:
                </p>
                <pre className="mt-2 overflow-x-auto rounded border border-slate-800 bg-[#05070B] p-2.5 font-mono text-[11px] text-slate-200">
                  {`npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios\nnpm run build\nnpx cap add android && npx cap add ios\nnpx cap sync`}
                </pre>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[42px] rounded-lg bg-cyan-500 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
