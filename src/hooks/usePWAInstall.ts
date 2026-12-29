import { useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

declare global {
  interface Window {
    __bpaDeferredInstallPrompt?: BeforeInstallPromptEvent | null;
  }
}

export type DevicePlatformKind = 'ios' | 'android' | 'mac' | 'windows' | 'desktop';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(() =>
    typeof window !== 'undefined' ? window.__bpaDeferredInstallPrompt ?? null : null
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    const maxTouch = typeof window.navigator.maxTouchPoints === 'number' ? window.navigator.maxTouchPoints : 0;
    const isIOSDevice = /iphone|ipad|ipod/.test(ua) || (/macintosh/.test(ua) && maxTouch > 1);
    const isAndroidDevice = /android/.test(ua);
    const isMacDevice = /macintosh|mac os x/.test(ua) && !isIOSDevice;
    const isDesktopDevice = !isIOSDevice && !isAndroidDevice;

    setIsIOS(isIOSDevice);
    setIsAndroid(isAndroidDevice);
    setIsMac(isMacDevice);
    setIsDesktop(isDesktopDevice);

    if (window.__bpaDeferredInstallPrompt) {
      setDeferredPrompt(window.__bpaDeferredInstallPrompt);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEv = e as BeforeInstallPromptEvent;
      window.__bpaDeferredInstallPrompt = promptEv;
      setDeferredPrompt(promptEv);
    };

    const handleEarlyPromptReady = () => {
      if (window.__bpaDeferredInstallPrompt) {
        setDeferredPrompt(window.__bpaDeferredInstallPrompt);
      }
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      window.__bpaDeferredInstallPrompt = null;
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('bpa-install-ready', handleEarlyPromptReady);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('bpa-install-done', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('bpa-install-ready', handleEarlyPromptReady);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('bpa-install-done', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    const activePrompt = deferredPrompt ?? (typeof window !== 'undefined' ? window.__bpaDeferredInstallPrompt ?? null : null);
    if (!activePrompt) return false;
    await activePrompt.prompt();
    const { outcome } = await activePrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      window.__bpaDeferredInstallPrompt = null;
      return true;
    }
    return false;
  };

  const platform: DevicePlatformKind = isIOS
    ? 'ios'
    : isAndroid
      ? 'android'
      : isMac
        ? 'mac'
        : /windows/.test(typeof navigator !== 'undefined' ? navigator.userAgent.toLowerCase() : '')
          ? 'windows'
          : 'desktop';

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isAndroid,
    isMac,
    isDesktop,
    platform,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
