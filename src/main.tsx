import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { DownloadPortalPage } from './components/DownloadPortalPage.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kendala saat memuat tampilan 3D.',
    };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    const splash = document.getElementById('bpa-boot-splash');
    if (splash && splash.parentNode) {
      splash.parentNode.removeChild(splash);
    }
  }

  private handleHardReload = async () => {
    try {
      if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if ('caches' in window && caches.keys) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      // Ignore cleanup errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen flex-col items-center justify-center bg-zinc-950 px-6 text-center text-zinc-100">
          <div className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-zinc-900 p-6 shadow-2xl">
            <h1 className="text-lg font-bold tracking-wide text-amber-400">
              BPA SOUND SIMULATOR
            </h1>
            <p className="mt-2 text-sm text-zinc-300">
              Tampilan sempat terhenti karena cache atau WebGL perangkat. Klik tombol di bawah untuk
              memuat ulang versi terbaru tanpa password.
            </p>
            <p className="mt-2 rounded-lg bg-zinc-950/80 px-3 py-2 text-xs text-zinc-400">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleHardReload}
              className="mt-4 w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
            >
              Muat Ulang Aplikasi Sekarang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const isNativeCapacitor =
  typeof window !== 'undefined' &&
  Boolean(
    (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
      ?.isNativePlatform?.()
  );

if (isNativeCapacitor && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations?.()
    .then((regs) => Promise.all(regs.map((r) => r.unregister())))
    .catch(() => {});
} else if (!isNativeCapacitor && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });
  registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, reg) {
      reg?.update().catch(() => {});
    },
  });
}

const isDownloadPortalRoute = (() => {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('download') === '1' || window.location.pathname === '/download';
})();

if (isDownloadPortalRoute && typeof document !== 'undefined') {
  const splash = document.getElementById('bpa-boot-splash');
  if (splash) {
    splash.remove();
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    {isDownloadPortalRoute ? <DownloadPortalPage /> : <App />}
  </AppErrorBoundary>
);
