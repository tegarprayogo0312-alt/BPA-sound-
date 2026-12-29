import React, { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import QRCode from 'qrcode';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Film,
  Gamepad2,
  Laptop,
  Lock,
  LogOut,
  MessageCircle,
  Monitor,
  Plus,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { auth, googleProvider } from '../firebase';
import {
  DEFAULT_APK_RELEASES,
  GOFILE_APK_DOWNLOAD_URL,
  GOFILE_PROMO_VIDEO_URL,
  isCloudOwnerUser,
  loadApkReleasesCatalog,
  PERMANENT_DOWNLOAD_PORTAL_URL,
  PERMANENT_MOBILE_INSTALLER_URL,
  saveApkReleasesCatalog,
  type ApkReleaseEntry,
} from '../cloud/stageCloudSync';
import gta6PromoVerticalImg from '../assets/images/pamflet_v205_ori_9x16_1796771842349.jpg';
import gta6PromoSquareImg from '../assets/images/pamflet_v205_ori_1x1_1796771842894.jpg';
import gta6PromoBannerImg from '../assets/images/pamflet_v205_ori_16x9_1796771843504.jpg';
import gta6PromoCompleteImg from '../assets/images/pamflet_v205_ori_lengkap_3x4_1796771839834.jpg';

const WA_ORDER_URL =
  'https://wa.me/6281330262733?text=Halo%20BANGTO%20PRO%20AUDIO%2C%20saya%20mau%20order%20PROMO%20BPA%20SOUND%20SIMULATOR%20V20%20RESMI%20(Rp%20100.000).';

const EMPTY_FORM: ApkReleaseEntry = {
  version: '',
  title: '',
  sizeLabel: '43.2 MB',
  downloadUrl: '',
  releaseDate: new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }),
  highlights: '',
  isRecommended: true,
};

export const DownloadPortalPage: React.FC = () => {
  const [releases, setReleases] = useState<ApkReleaseEntry[]>(DEFAULT_APK_RELEASES);
  const [latestVersion, setLatestVersion] = useState<string>(DEFAULT_APK_RELEASES[0].version);
  const [selectedVersion, setSelectedVersion] = useState<string>(DEFAULT_APK_RELEASES[0].version);
  const [catalogSource, setCatalogSource] = useState<'cloud' | 'default'>('default');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copiedPortal, setCopiedPortal] = useState<boolean>(false);
  const [copiedApkUrl, setCopiedApkUrl] = useState<boolean>(false);
  const { isInstallable, isInstalled, isIOS, isDesktop, isMac, install } = usePWAInstall();

  // Admin state (khusus pemilik tegarprayogo0312@gmail.com)
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(false);
  const [adminForm, setAdminForm] = useState<ApkReleaseEntry>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [adminMessage, setAdminMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [portalQrDataUrl, setPortalQrDataUrl] = useState<string>('');
  const [apkQrDataUrl, setApkQrDataUrl] = useState<string>('');

  const isOwner = isCloudOwnerUser(user);

  const refreshCatalog = async () => {
    setIsLoading(true);
    try {
      const cat = await loadApkReleasesCatalog();
      setReleases(cat.releases);
      setLatestVersion(cat.latestVersion);
      setCatalogSource(cat.source);
      setSelectedVersion((prev) =>
        cat.releases.some((r) => r.version === prev) ? prev : cat.latestVersion
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshCatalog();
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  const selectedRelease = useMemo(
    () =>
      releases.find((r) => r.version === selectedVersion) ??
      releases.find((r) => r.version === latestVersion) ??
      releases[0],
    [releases, selectedVersion, latestVersion]
  );

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(PERMANENT_DOWNLOAD_PORTAL_URL, {
      width: 420,
      margin: 2,
      color: { dark: '#09090b', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setPortalQrDataUrl(url);
      })
      .catch(() => {});

    if (selectedRelease?.downloadUrl) {
      void QRCode.toDataURL(selectedRelease.downloadUrl, {
        width: 420,
        margin: 2,
        color: { dark: '#09090b', light: '#ffffff' },
      })
        .then((url) => {
          if (active) setApkQrDataUrl(url);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [selectedRelease?.downloadUrl]);

  const handleCopyPortalLink = async () => {
    try {
      await navigator.clipboard.writeText(PERMANENT_DOWNLOAD_PORTAL_URL);
      setCopiedPortal(true);
      setTimeout(() => setCopiedPortal(false), 2000);
    } catch {
      setCopiedPortal(false);
    }
  };

  const handleCopyApkLink = async () => {
    const targetUrl = selectedRelease?.downloadUrl || GOFILE_APK_DOWNLOAD_URL;
    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopiedApkUrl(true);
      setTimeout(() => setCopiedApkUrl(false), 2000);
    } catch {
      setCopiedApkUrl(false);
    }
  };

  const handlePlayInBrowser = () => {
    const cleanUrl = window.location.pathname === '/download' ? '/' : window.location.pathname || '/';
    window.location.href = cleanUrl;
  };

  const handleAdminSignIn = async () => {
    setAdminMessage(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAdminMessage({
        type: 'err',
        text: error instanceof Error ? error.message : 'Gagal masuk dengan akun Google.',
      });
    }
  };

  const handleAdminSignOut = async () => {
    setAdminMessage(null);
    await signOut(auth);
  };

  const persistCatalog = async (nextReleases: ApkReleaseEntry[], nextLatest: string, okMsg: string) => {
    if (!user || !isOwner) {
      setAdminMessage({ type: 'err', text: 'Silakan login dengan akun pemilik resmi terlebih dahulu.' });
      return;
    }
    setIsSaving(true);
    setAdminMessage(null);
    try {
      const saved = await saveApkReleasesCatalog(user, {
        latestVersion: nextLatest,
        releases: nextReleases,
      });
      setReleases(saved.releases);
      setLatestVersion(saved.latestVersion);
      setSelectedVersion(saved.latestVersion);
      setCatalogSource('cloud');
      setAdminMessage({ type: 'ok', text: okMsg });
    } catch (error) {
      setAdminMessage({
        type: 'err',
        text: error instanceof Error ? error.message : 'Gagal menyimpan daftar versi ke server.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddOrUpdateVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    const version = adminForm.version.trim();
    const title = adminForm.title.trim();
    const sizeLabel = adminForm.sizeLabel.trim() || '30 MB';
    const downloadUrl = adminForm.downloadUrl.trim();
    const releaseDate = adminForm.releaseDate.trim() || 'Hari ini';
    const highlights = adminForm.highlights.trim() || 'Pembaruan stabilitas & fitur terbaru BPA Sound Simulator.';

    if (!version || !title) {
      setAdminMessage({ type: 'err', text: 'Nomor versi dan judul rilis wajib diisi.' });
      return;
    }
    if (!/^https:\/\/.+/.test(downloadUrl)) {
      setAdminMessage({
        type: 'err',
        text: 'Link download APK wajib diawali https:// (misal link Gofile / MediaFire / Google Drive).',
      });
      return;
    }

    const newItem: ApkReleaseEntry = {
      version,
      title,
      sizeLabel,
      downloadUrl,
      releaseDate,
      highlights,
      isRecommended: Boolean(adminForm.isRecommended),
    };

    const filtered = releases.filter((r) => r.version.toLowerCase() !== version.toLowerCase());
    const nextReleases = adminForm.isRecommended ? [newItem, ...filtered] : [...filtered, newItem];
    const nextLatest = adminForm.isRecommended ? version : latestVersion;

    await persistCatalog(
      nextReleases,
      nextLatest,
      `Versi ${version} berhasil dipublikasikan! QR Pamflet otomatis menampilkan versi ini sekarang.`
    );
    setAdminForm({ ...EMPTY_FORM });
  };

  const handleSetRecommended = async (version: string) => {
    const target = releases.find((r) => r.version === version);
    if (!target) return;
    const reordered = [target, ...releases.filter((r) => r.version !== version)];
    await persistCatalog(reordered, version, `Versi ${version} ditetapkan sebagai Versi Terbaru (Rekomendasi).`);
  };

  const handleDeleteVersion = async (version: string) => {
    if (releases.length <= 1) {
      setAdminMessage({ type: 'err', text: 'Minimal harus menyisakan 1 versi APK aktif.' });
      return;
    }
    const nextReleases = releases.filter((r) => r.version !== version);
    const nextLatest = version === latestVersion ? nextReleases[0].version : latestVersion;
    await persistCatalog(nextReleases, nextLatest, `Versi ${version} berhasil dihapus dari daftar.`);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#07090f] text-zinc-100 select-text touch-pan-y">
      {/* Subtle architectural top sheen */}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 h-72 opacity-60"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(245, 158, 11, 0.14) 0%, rgba(16, 185, 129, 0.06) 45%, transparent 75%)',
        }}
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-[#090c14]/96">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/bpa-uptodown-icon-512.png"
              alt="BPA Sound Simulator"
              className="h-10 w-10 shrink-0 rounded-xl border border-amber-500/60 object-cover shadow-md"
            />
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold tracking-wider text-amber-400 truncate">
                BPA SOUND SIMULATOR V20.5 FULL REAL-LIFE RESMI
              </h1>
              <p className="text-[11px] text-zinc-400 truncate">
                Portal Rilis V20.5.0 · Grafik Real-Life Ultra HD + Optimasi Otomatis + Dunia Nyata PBR · Promo Rp 100.000 (100K) · BANGTO PRO AUDIO
              </p>
            </div>
          </div>

          <button
            onClick={handlePlayInBrowser}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-100 hover:border-amber-500/60 hover:text-amber-300 transition-colors shrink-0"
          >
            <Gamepad2 className="h-4 w-4 text-amber-400" />
            <span className="hidden sm:inline">Main di Browser</span>
            <span className="sm:hidden">Main</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl space-y-6 px-4 py-6 pb-16">
        {/* HERO DOWNLOAD CARD — SELECTED / LATEST VERSION */}
        <section className="overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-b from-zinc-900/95 to-[#0b0f19] shadow-2xl">
          <div className="border-b border-zinc-800/80 px-5 py-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>
                {selectedRelease.version === latestVersion
                  ? `VERSI TERBARU ${selectedRelease.version.toUpperCase()} · OTOMATIS DIREKOMENDASIKAN`
                  : `VERSI PILIHAN · ${selectedRelease.version}`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => void refreshCatalog()}
                disabled={isLoading}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
                title="Muat ulang daftar versi terbaru"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-amber-400' : ''}`} />
                <span>Segarkan</span>
              </button>
              <button
                onClick={handleCopyPortalLink}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
              >
                {copiedPortal ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedPortal ? 'Link Tersalin' : 'Salin Link'}</span>
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="font-mono text-2xl sm:text-3xl font-bold tracking-tight text-amber-400">
                    {selectedRelease.version}
                  </span>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                    {selectedRelease.title}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 font-mono">
                  <span>Ukuran: <strong className="text-zinc-200">{selectedRelease.sizeLabel}</strong></span>
                  <span>Rilis: <strong className="text-zinc-200">{selectedRelease.releaseDate}</strong></span>
                  <span>Android 7.0+ · Signed Release APK</span>
                </div>
              </div>

              <div className="flex flex-col gap-2 shrink-0">
                <a
                  href={selectedRelease.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2.5 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 active:scale-[0.99] transition-all"
                >
                  <Download className="h-5 w-5" />
                  <span>Download APK {selectedRelease.version}</span>
                  <ExternalLink className="h-4 w-4 opacity-80" />
                </a>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyApkLink}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                  >
                    {copiedApkUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedApkUrl ? 'Link Gofile Tersalin' : 'Salin Link APK Gofile'}</span>
                  </button>
                  <a
                    href={PERMANENT_MOBILE_INSTALLER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-3 py-1.5 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/20 transition-colors"
                  >
                    <Laptop className="h-3.5 w-3.5" />
                    <span>Installer iOS / Laptop</span>
                  </a>
                </div>
              </div>
            </div>

            {selectedRelease.highlights && (
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5 text-xs sm:text-sm leading-relaxed text-zinc-300">
                <span className="font-semibold text-amber-300">Catatan Pembaruan: </span>
                {selectedRelease.highlights}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-zinc-800/70 pt-3.5 text-[11px] text-zinc-400">
              <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Langsung Main Tanpa Password (Bebas PW) · Signed APK &amp; PWA
              </span>
              <span className="flex items-center gap-1.5">
                <Monitor className="h-4 w-4 text-sky-400" />
                Bisa Diinstal di Android, iPhone/iPad (iOS) &amp; Laptop/PC (Windows/Mac) · Promo Rp 100.000 (100K)
              </span>
            </div>
          </div>
        </section>

        {/* INSTAL DI SEMUA PERANGKAT: iOS, LAPTOP/PC & ANDROID */}
        <section className="rounded-2xl border border-sky-500/35 bg-zinc-900/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold tracking-wide text-sky-300">
                INSTAL DI SEMUA PERANGKAT (iOS · LAPTOP / PC · ANDROID)
              </h3>
              <p className="text-xs text-zinc-400">
                Tidak cuma HP Android — BPA Sound Simulator V20.5.0 juga bisa diinstal penuh sebagai aplikasi di iPhone/iPad dan Laptop/PC Windows atau MacBook!
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* iPhone & iPad (iOS) */}
            <div
              className={`flex flex-col justify-between rounded-xl border p-4 space-y-3 ${
                isIOS
                  ? 'border-amber-400 bg-amber-950/30 shadow-lg'
                  : 'border-zinc-800 bg-zinc-950/85'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <Smartphone className="h-4 w-4" />
                    <span>iPhone &amp; iPad (iOS)</span>
                  </span>
                  {isIOS && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                      Perangkat Anda
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] leading-relaxed text-zinc-300">
                  Terpasang layar penuh permanen di Home Screen iPhone/iPad tanpa App Store &amp; tanpa batas 7 hari.
                </p>
                <ol className="list-decimal pl-4 text-[11px] text-zinc-400 space-y-0.5">
                  <li>Buka via <strong>Safari</strong> → ketuk tombol di bawah → <strong>Izinkan</strong>.</li>
                  <li>Buka <strong>Pengaturan → Profil Diunduh → Instal</strong>.</li>
                  <li>Atau di Safari: <strong>Share → Tambah ke Layar Utama</strong>.</li>
                </ol>
              </div>
              <a
                href="/BPA_SOUND_SIMULATOR_iOS.mobileconfig"
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
              >
                <Download className="h-4 w-4" />
                <span>Instal di iOS (.mobileconfig)</span>
              </a>
            </div>

            {/* Laptop & PC (Windows / Mac / Chromebook) */}
            <div
              className={`flex flex-col justify-between rounded-xl border p-4 space-y-3 ${
                isDesktop
                  ? 'border-sky-400 bg-sky-950/30 shadow-lg'
                  : 'border-zinc-800 bg-zinc-950/85'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-300">
                    <Laptop className="h-4 w-4" />
                    <span>Laptop &amp; PC (Windows / Mac)</span>
                  </span>
                  {isDesktop && (
                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                      Perangkat Anda
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] leading-relaxed text-zinc-300">
                  Instal sebagai aplikasi Desktop/Laptop mandiri di Start Menu, Desktop &amp; Dock MacBook dengan mode offline + GPU WebGL penuh.
                </p>
                <ol className="list-decimal pl-4 text-[11px] text-zinc-400 space-y-0.5">
                  <li><strong>Chrome / Edge:</strong> Klik ikon <strong>⊕ Instal</strong> di kanan kolom alamat atau tombol di bawah.</li>
                  <li><strong>{isMac ? 'Safari Mac:' : 'MacBook Safari:'}</strong> Menu <strong>File → Add to Dock…</strong></li>
                </ol>
              </div>
              {isInstallable && !isInstalled ? (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-400 px-3 py-2.5 text-xs font-bold text-zinc-950 hover:bg-sky-300 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  <span>1-Klik Instal ke Laptop / PC</span>
                </button>
              ) : (
                <a
                  href={PERMANENT_MOBILE_INSTALLER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2.5 text-xs font-bold text-zinc-950 hover:bg-sky-400 transition-colors"
                >
                  <Monitor className="h-4 w-4" />
                  <span>{isInstalled ? 'Sudah Terinstal di Perangkat' : 'Buka Panduan Instal Laptop'}</span>
                </a>
              )}
            </div>

            {/* Android */}
            <div className="flex flex-col justify-between rounded-xl border border-emerald-500/35 bg-zinc-950/85 p-4 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <Smartphone className="h-4 w-4" />
                    <span>Android (APK &amp; Chrome App)</span>
                  </span>
                </div>
                <p className="text-[11.5px] leading-relaxed text-zinc-300">
                  Unduh APK Signed Release V20.5.0 (43,2 MB · Bebas Password) atau instal langsung lewat Chrome Android tanpa unduh APK.
                </p>
                <ol className="list-decimal pl-4 text-[11px] text-zinc-400 space-y-0.5">
                  <li>Unduh file <strong>APK Gofile</strong> lalu ketuk <strong>Pasang</strong>.</li>
                  <li>Atau di Chrome Android: ketuk <strong>⋮ → Instal aplikasi</strong>.</li>
                </ol>
              </div>
              <a
                href={selectedRelease.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2.5 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
              >
                <Download className="h-4 w-4" />
                <span>Download APK Android (43,2 MB)</span>
              </a>
            </div>
          </div>
        </section>

        {/* VERSION PICKER LIST */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold tracking-wide text-zinc-100">
                VERSI APK RESMI YANG TERSEDIA
              </h3>
              <p className="text-xs text-zinc-400">
                Rilis Resmi BPA SOUND SIMULATOR V20.5.0 (Grafik Real-Life Ultra HD, Bayangan Awan Real-Time, Aspal Basah Riak Hujan, Motor/Mobil/Kampung PBR &amp; Optimasi Otomatis)
              </p>
            </div>
            <span className="font-mono text-xs text-zinc-400">
              {releases.length} versi tersedia
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {releases.map((item) => {
              const isLatest = item.version === latestVersion;
              const isSelected = item.version === selectedRelease.version;
              return (
                <div
                  key={item.version}
                  onClick={() => setSelectedVersion(item.version)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedVersion(item.version);
                    }
                  }}
                  className={`cursor-pointer rounded-xl border p-4 transition-all ${
                    isSelected
                      ? 'border-amber-500/80 bg-zinc-900/95 shadow-lg shadow-amber-500/10'
                      : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700 hover:bg-zinc-900/80'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-base font-bold text-amber-400">
                          {item.version}
                        </span>
                        <span className="text-sm font-semibold text-zinc-100">
                          {item.title}
                        </span>
                        {isLatest && (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold tracking-wide text-emerald-300">
                            <Star className="h-3 w-3 fill-emerald-400 text-emerald-400" />
                            TERBARU
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-zinc-400 font-mono">
                        <span>{item.sizeLabel}</span>
                        <span>·</span>
                        <span>Rilis {item.releaseDate}</span>
                      </div>
                      {item.highlights && (
                        <p className="text-xs text-zinc-300 leading-relaxed pt-1">
                          {item.highlights}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
                      <a
                        href={item.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors ${
                          isSelected || isLatest
                            ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                            : 'border border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700'
                        }`}
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* COMMERCIAL ORDER & QRIS DANA PAYMENT CARD */}
        <section className="rounded-2xl border border-amber-500/40 bg-zinc-900/80 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="w-44 shrink-0 overflow-hidden rounded-xl border-2 border-amber-400/80 bg-white p-2 shadow-lg">
              <img
                src="/promo/qr_dana_qris_clean.png"
                alt="QRIS DANA BANGTO PRO AUDIO"
                className="aspect-square w-full object-contain"
              />
            </div>

            <div className="flex-1 space-y-2.5 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-amber-400">
                <Sparkles className="h-4 w-4 text-amber-400" />
                <span>PROMO SPESIAL V20 RESMI · HARGA Rp 100.000 (100K) · NORMAL 200K</span>
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold text-white">
                BANGTO PRO AUDIO · QRIS DANA &amp; WHATSAPP 0813-3026-2733
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-zinc-300">
                Harga promo game <strong>BPA SOUND SIMULATOR V20.5 RESMI (Ultra HD Real-Life)</strong> hanya{' '}
                <strong className="text-amber-300">Rp 100.000 (100K)</strong> <span className="line-through text-zinc-500">Rp 200.000</span> sekali bayar permanen. Scan QRIS lewat{' '}
                <strong>DANA, GoPay, OVO, ShopeePay, atau Mobile Banking</strong>, lalu kirim bukti pembayaran ke WhatsApp{' '}
                <strong className="text-emerald-300">0813-3026-2733</strong>.
              </p>
              <div className="font-mono text-[11px] text-zinc-400">
                NMID: ID1026616567826 · A01 · Sekali Bayar Permanen
              </div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
                <a
                  href={WA_ORDER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>Order via WA 0813-3026-2733</span>
                </a>
                <a
                  href="/promo/qr_dana_qris_clean.png"
                  download="QRIS-DANA-Bangto-Pro-Audio.png"
                  className="flex items-center gap-1.5 rounded-lg border border-amber-500/60 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500 hover:text-zinc-950 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Simpan QRIS ke Galeri</span>
                </a>
                <button
                  onClick={handlePlayInBrowser}
                  className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700 transition-colors"
                >
                  <Gamepad2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Buka Simulator</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* QR CODE DOWNLOAD V20 CARDS */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-amber-400">
            <QrCode className="h-4 w-4" />
            <span>QR CODE RESMI VERSI V20 (SIAP SCAN &amp; CETAK PAMFLET)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5">
              <div className="h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-white p-1.5">
                {portalQrDataUrl && (
                  <img
                    src={portalQrDataUrl}
                    alt="QR Portal Download V20"
                    className="h-full w-full object-contain"
                  />
                )}
              </div>
              <div className="min-w-0 space-y-2">
                <div className="text-xs font-bold text-zinc-100">QR Portal Resmi V20 (Tanpa PW)</div>
                <p className="text-[11px] text-zinc-400 leading-snug">
                  Kode QR lama &amp; terbaru tetap aktif — semua APK di dalamnya langsung main tanpa password.
                </p>
                <a
                  href={portalQrDataUrl || '/promo/qr_download_portal.png'}
                  download="BPA-QR-Portal-V20.png"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-[11px] font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Simpan QR Portal</span>
                </a>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5">
              <div className="h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-white p-1.5">
                {apkQrDataUrl && (
                  <img
                    src={apkQrDataUrl}
                    alt="QR Download Langsung APK V20"
                    className="h-full w-full object-contain"
                  />
                )}
              </div>
              <div className="min-w-0 space-y-2">
                <div className="text-xs font-bold text-zinc-100">
                  QR APK Langsung ({selectedRelease.version} · Tanpa PW)
                </div>
                <p className="text-[11px] text-zinc-400 leading-snug">
                  Langsung membuka unduhan APK {selectedRelease.version} ({selectedRelease.sizeLabel}) bebas password.
                </p>
                <a
                  href={apkQrDataUrl || '/promo/qr_download_gofile.png'}
                  download={`BPA-QR-APK-${selectedRelease.version}.png`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Simpan QR APK V20</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* PAMFLET RESMI ULTRA HD & FOTO FITUR V20.5 PROMO 100K */}
        <section className="rounded-2xl border border-amber-500/40 bg-zinc-900/80 p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold tracking-wide text-amber-400">
                VIDEO TIKTOK HD &amp; PAMFLET PROMO V20.5 RESMI (100K)
              </h3>
              <p className="text-xs text-zinc-400">
                Siap simpan &amp; bagikan ke TikTok, WhatsApp Story, Facebook, Instagram, dan YouTube · WA 0813-3026-2733
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-rose-500/50 bg-zinc-950/90 p-4">
            <div className="w-44 sm:w-48 shrink-0 overflow-hidden rounded-xl border-2 border-rose-500/80 bg-zinc-950 aspect-[9/16] shadow-xl">
              <video
                src="/promo/BPA_TIKTOK_PROMO_V20_GTA6.mp4"
                poster={gta6PromoVerticalImg}
                controls
                playsInline
                preload="metadata"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex-1 space-y-2.5 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-rose-400">
                <Film className="h-3.5 w-3.5" />
                <span>VIDEO PROMO TIKTOK KHUSUS ANDROID · 1080×1920 HD · BASS HOREG 128 BPM</span>
              </div>
              <h4 className="font-display text-sm sm:text-base font-bold text-white">
                Video Iklan Jualan TikTok Game Android V20.5 Resmi (Grafik Real-Life Ultra HD · Promo 100K)
              </h4>
              <p className="text-xs leading-relaxed text-zinc-300">
                Video promosi khusus game Android (APK V20.5.0 Full Real-Life) menampilkan cuplikan asli Optimasi Grafis Otomatis, Motor/Mobil/Truk Realistis PBR, Grafik Real-Life Ultra HD + Bayangan Awan Real-Time + Hujan Riak Genangan, Studio FOH Mackie 32:8, Kru Kameramen &amp; Lighting, Mixer/Rak bisa digeser, Saklar ON/OFF, Layar Videotron 9×3m, Putar MP3 HP Android, Markas 2 Lantai + 4 Truk Canter, Full Map Tol Trans-Jawa, hingga kartu Promo <strong className="text-amber-300">Rp 100.000 (100K)</strong> &amp; <strong className="text-emerald-300">WA 0813-3026-2733</strong>.
              </p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                <a
                  href="/promo/BPA_TIKTOK_PROMO_V20_GTA6.mp4"
                  download="BPA-Video-TikTok-Game-Android-V20.5-100K.mp4"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-500 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-400 transition-colors shadow-lg"
                >
                  <Film className="h-4 w-4" />
                  <span>Download Video TikTok Android (.MP4)</span>
                </a>
                <a
                  href={GOFILE_PROMO_VIDEO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-rose-500/50 bg-rose-500/15 px-4 py-2.5 text-xs font-bold text-rose-200 hover:bg-rose-500 hover:text-white transition-colors"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Buka Video di Gofile</span>
                </a>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex flex-col overflow-hidden rounded-xl border border-amber-400/70 bg-zinc-950/90 shadow-lg">
              <div className="aspect-[3/4] max-h-80 w-full overflow-hidden bg-zinc-950">
                <img
                  src="/promo/bpa_pamflet_khusus_android_v205.jpg"
                  alt="Pamflet Khusus Android Only Donasi 10K + QR APK + QR DANA BPA Sound Simulator V20.5"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-3 space-y-2 mt-auto">
                <div className="text-xs font-bold text-amber-300">Pamflet Khusus Android Only · Donasi 10K + Dual QR</div>
                <a
                  href="/promo/bpa_pamflet_khusus_android_v205.jpg"
                  download="BPA-Pamflet-Khusus-Android-V20.5-10K.jpg"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-300 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Simpan Pamflet Android</span>
                </a>
              </div>
            </div>

            <div className="flex flex-col overflow-hidden rounded-xl border border-amber-500/40 bg-zinc-950/90">
              <div className="aspect-[9/16] max-h-80 w-full overflow-hidden bg-zinc-950">
                <img
                  src={gta6PromoVerticalImg}
                  alt="Pamflet 9:16 BPA V20.5 Promo 100K"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-3 space-y-2">
                <div className="text-xs font-bold text-zinc-100">Pamflet Vertical 9:16 (TikTok / WA Story)</div>
                <a
                  href={gta6PromoVerticalImg}
                  download="BPA-Pamflet-V20.5-Promo-100K-9x16.jpg"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Simpan Pamflet 9:16</span>
                </a>
              </div>
            </div>

            <div className="flex flex-col overflow-hidden rounded-xl border border-emerald-500/40 bg-zinc-950/90">
              <div className="aspect-square max-h-80 w-full overflow-hidden bg-zinc-950">
                <img
                  src={gta6PromoSquareImg}
                  alt="Pamflet 1:1 BPA V20.5 Promo 100K"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-3 space-y-2 mt-auto">
                <div className="text-xs font-bold text-zinc-100">Pamflet Katalog 1:1 (WA / IG / FB)</div>
                <a
                  href={gta6PromoSquareImg}
                  download="BPA-Pamflet-V20.5-Promo-100K-1x1.jpg"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Simpan Pamflet 1:1</span>
                </a>
              </div>
            </div>

            <div className="flex flex-col overflow-hidden rounded-xl border border-sky-500/40 bg-zinc-950/90">
              <div className="aspect-video max-h-80 w-full overflow-hidden bg-zinc-950 my-auto">
                <img
                  src={gta6PromoBannerImg}
                  alt="Banner 16:9 BPA V20.5 Promo 100K"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-3 space-y-2 mt-auto">
                <div className="text-xs font-bold text-zinc-100">Banner 16:9 (YouTube / Cover FB)</div>
                <a
                  href={gta6PromoBannerImg}
                  download="BPA-Banner-V20.5-Promo-100K-16x9.jpg"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-xs font-bold text-zinc-950 hover:bg-sky-400 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Simpan Banner 16:9</span>
                </a>
              </div>
            </div>
          </div>

          <div className="pt-2 space-y-3">
            <div className="text-xs font-bold tracking-wide text-zinc-200">
              4 FOTO SHOWCASE FITUR REAL-LIFE V20.5 (16:9 HD · SIAP POSTING)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                {
                  src: '/promo/shots/v205_fitur1_panggung_malam.jpg',
                  file: 'BPA-V20.5-Foto1-Panggung-Malam-DMX-Videotron.jpg',
                  title: 'Foto 1 — Panggung Konser Malam, Line Array, DMX & Videotron 9×3m',
                },
                {
                  src: '/promo/shots/v205_fitur2_studio_foh.jpg',
                  file: 'BPA-V20.5-Foto2-Studio-FOH-Mixer32Ch-Rak.jpg',
                  title: 'Foto 2 — Studio FOH Mixer 32-Ch, Rak Power & Meja DMX Bisa Digeser',
                },
                {
                  src: '/promo/shots/v205_fitur3_markas_armada.jpg',
                  file: 'BPA-V20.5-Foto3-Markas-2Lt-4Truk-Kendaraan.jpg',
                  title: 'Foto 3 — Markas 2 Lantai, 4 Truk Canter, Genset 150 kVA & Kendaraan',
                },
                {
                  src: '/promo/shots/v205_fitur4_map_desa_suramadu.jpg',
                  file: 'BPA-V20.5-Foto4-Desa-Nyata-Tol-Suramadu.jpg',
                  title: 'Foto 4 — Dunia Desa Nyata, Mushola/TOA, Warung, PLN & Suramadu',
                },
              ].map((shot) => (
                <div
                  key={shot.file}
                  className="flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/90"
                >
                  <div className="aspect-video w-full overflow-hidden bg-zinc-950">
                    <img
                      src={shot.src}
                      alt={shot.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 p-2.5">
                    <span className="text-[11px] font-semibold text-zinc-200 line-clamp-1">
                      {shot.title}
                    </span>
                    <a
                      href={shot.src}
                      download={shot.file}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-400 hover:text-zinc-950 transition-colors"
                    >
                      <Download className="h-3 w-3" />
                      <span>Simpan</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* OWNER ADMIN PANEL — AUTO-UPDATE VERSIONS WITHOUT EDITING QR */}
        <section className="rounded-2xl border border-zinc-800/90 bg-zinc-950/90 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdminPanel((v) => !v)}
            className="flex w-full items-center justify-between px-5 py-3.5 text-left hover:bg-zinc-900/60 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-zinc-400" />
              <div>
                <div className="text-xs font-bold text-zinc-200">
                  Panel Admin Pemilik — Tambah / Ubah Versi APK Otomatis
                </div>
                <div className="text-[11px] text-zinc-500">
                  Update link versi baru di sini tanpa perlu edit ulang pamflet atau QR Code TikTok
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-amber-400">
              {showAdminPanel ? 'Tutup' : 'Kelola'}
            </span>
          </button>

          {showAdminPanel && (
            <div className="border-t border-zinc-800 p-5 space-y-5">
              {!user ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                  <div className="text-xs text-zinc-300">
                    Masuk dengan akun Google pemilik untuk menambah, mengubah, atau menghapus pilihan versi APK pada QR Code permanen ini.
                  </div>
                  <button
                    type="button"
                    onClick={handleAdminSignIn}
                    className="flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors shrink-0"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Masuk Admin Google</span>
                  </button>
                </div>
              ) : !isOwner ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/20 p-4">
                  <div className="text-xs text-rose-200">
                    Akun <strong>{user.email}</strong> tidak memiliki izin admin untuk mengubah katalog versi APK.
                  </div>
                  <button
                    type="button"
                    onClick={handleAdminSignOut}
                    className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 shrink-0"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Ganti Akun</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/20 px-4 py-2.5 text-xs">
                    <div className="flex items-center gap-2 text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>
                        Login Admin Aktif: <strong>{user.email}</strong> · Sumber data:{' '}
                        <strong>{catalogSource === 'cloud' ? 'Cloud Live' : 'Default Lokal'}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() =>
                          void persistCatalog(
                            DEFAULT_APK_RELEASES,
                            DEFAULT_APK_RELEASES[0].version,
                            'QR Permanen Cloud berhasil disinkronkan ke V20.5.0 Full Real-Life (Tanpa V10)!'
                          )
                        }
                        className="rounded-lg bg-amber-500 px-3 py-1 text-[11px] font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-50 transition-colors"
                      >
                        Sinkronkan QR ke V20.5.0
                      </button>
                      <button
                        type="button"
                        onClick={handleAdminSignOut}
                        className="flex items-center gap-1 text-zinc-400 hover:text-zinc-200"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  </div>

                  {adminMessage && (
                    <div
                      className={`rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                        adminMessage.type === 'ok'
                          ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                          : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                      }`}
                    >
                      {adminMessage.text}
                    </div>
                  )}

                  {/* Add / Update Form */}
                  <form
                    onSubmit={handleAddOrUpdateVersion}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
                  >
                    <div className="sm:col-span-2 text-xs font-bold text-amber-400">
                      Tambah Versi Baru (atau Perbarui Nomor Versi yang Sama)
                    </div>

                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-zinc-400">Nomor Versi *</span>
                      <input
                        type="text"
                        required
                        placeholder="contoh: v21.0.0"
                        value={adminForm.version}
                        onChange={(e) => setAdminForm((f) => ({ ...f, version: e.target.value }))}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-zinc-400">Judul Rilis *</span>
                      <input
                        type="text"
                        required
                        placeholder="contoh: Update Panggung Baru & Truk"
                        value={adminForm.title}
                        onChange={(e) => setAdminForm((f) => ({ ...f, title: e.target.value }))}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1 sm:col-span-2">
                      <span className="text-[11px] font-medium text-zinc-400">
                        Link Download APK (Gofile / Google Drive / MediaFire · wajib https://) *
                      </span>
                      <input
                        type="url"
                        required
                        placeholder="https://gofile.io/d/..."
                        value={adminForm.downloadUrl}
                        onChange={(e) => setAdminForm((f) => ({ ...f, downloadUrl: e.target.value }))}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-zinc-400">Ukuran File</span>
                      <input
                        type="text"
                        placeholder="16.5 MB"
                        value={adminForm.sizeLabel}
                        onChange={(e) => setAdminForm((f) => ({ ...f, sizeLabel: e.target.value }))}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] font-medium text-zinc-400">Tanggal Rilis</span>
                      <input
                        type="text"
                        placeholder="25 Nov 2026"
                        value={adminForm.releaseDate}
                        onChange={(e) => setAdminForm((f) => ({ ...f, releaseDate: e.target.value }))}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
                      />
                    </label>

                    <label className="space-y-1 sm:col-span-2">
                      <span className="text-[11px] font-medium text-zinc-400">Catatan Pembaruan (Changelog)</span>
                      <textarea
                        rows={2}
                        placeholder="Jelaskan fitur baru atau perbaikan di versi ini..."
                        value={adminForm.highlights}
                        onChange={(e) => setAdminForm((f) => ({ ...f, highlights: e.target.value }))}
                        className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-amber-500 focus:outline-none"
                      />
                    </label>

                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(adminForm.isRecommended)}
                          onChange={(e) =>
                            setAdminForm((f) => ({ ...f, isRecommended: e.target.checked }))
                          }
                          className="h-4 w-4 rounded border-zinc-600 bg-zinc-950 accent-amber-500"
                        />
                        <span>Jadikan Versi Terbaru (Otomatis Terpilih Saat Scan QR)</span>
                      </label>

                      <button
                        type="submit"
                        disabled={isSaving}
                        className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                        <span>{isSaving ? 'Menyimpan...' : 'Publikasikan ke QR Permanen'}</span>
                      </button>
                    </div>
                  </form>

                  {/* Manage Existing Versions */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-zinc-300">
                      Kelola Daftar Versi Aktif di QR Permanen:
                    </div>
                    {releases.map((item) => (
                      <div
                        key={`admin_${item.version}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-amber-400">{item.version}</span>
                          <span className="mx-2 text-zinc-600">·</span>
                          <span className="text-zinc-200">{item.title}</span>
                          <div className="font-mono text-[10px] text-zinc-500 truncate max-w-md">
                            {item.downloadUrl}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.version !== latestVersion && (
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => void handleSetRecommended(item.version)}
                              className="rounded-md border border-emerald-500/50 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500 hover:text-zinc-950 transition-colors"
                            >
                              Jadikan Terbaru
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isSaving || releases.length <= 1}
                            onClick={() => void handleDeleteVersion(item.version)}
                            className="rounded-md border border-rose-500/40 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500 hover:text-white disabled:opacity-40 transition-colors"
                            title="Hapus versi ini"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
