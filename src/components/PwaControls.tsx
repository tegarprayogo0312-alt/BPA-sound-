import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Laptop,
  Monitor,
  QrCode,
  ShieldCheck,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import {
  GOFILE_APK_DOWNLOAD_URL,
  GOFILE_PROMO_VIDEO_URL,
  PERMANENT_DOWNLOAD_PORTAL_URL,
  PERMANENT_MOBILE_INSTALLER_URL,
} from '../cloud/stageCloudSync';
import gta6PromoVerticalImg from '../assets/images/pamflet_v205_ori_9x16_1796771842349.jpg';
import gta6PromoSquareImg from '../assets/images/pamflet_v205_ori_1x1_1796771842894.jpg';
import gta6PromoBannerImg from '../assets/images/pamflet_v205_ori_16x9_1796771843504.jpg';
import gta6PromoCompleteImg from '../assets/images/pamflet_v205_ori_lengkap_3x4_1796771839834.jpg';

export const PrivacyPolicyContent: React.FC<{ onClose?: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 pointer-events-auto">
    <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950 text-zinc-100 shadow-2xl">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <h3 className="font-display text-sm font-bold tracking-wide text-amber-400">
            KEBIJAKAN PRIVASI — BPA LIVE SOUND SIMULATOR
          </h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-3 overflow-y-auto px-4 py-3 text-xs leading-relaxed text-zinc-300">
        <p>
          <strong>BPA Live Sound Simulator</strong> menghargai privasi pengguna. Dokumen ini menjelaskan data apa saja yang digunakan saat Anda menjalankan aplikasi ini.
        </p>
        <div>
          <h4 className="font-semibold text-zinc-100">1. Penyimpanan Lokal (LocalStorage & Cache)</h4>
          <p className="mt-0.5 text-zinc-400">
            Pengaturan mixer, tata letak boks speaker, dan aset aplikasi disimpan secara lokal di perangkat Anda agar aplikasi dapat berjalan lancar termasuk dalam mode offline.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-zinc-100">2. File Audio MP3 Pilihan Pengguna</h4>
          <p className="mt-0.5 text-zinc-400">
            File audio MP3/WAV yang Anda pilih hanya diproses secara lokal di memori perangkat untuk diputar melalui mesin audio simulator dan tidak pernah diunggah ke server mana pun.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-zinc-100">3. Akun Google & Sinkronisasi Cloud (Opsional)</h4>
          <p className="mt-0.5 text-zinc-400">
            Jika Anda memilih masuk dengan akun Google (Firebase Authentication), hanya alamat email dan data tata letak panggung yang Anda simpan ke cloud (Firestore) yang disimpan untuk keperluan sinkronisasi tata letak.
          </p>
        </div>
        <div>
          <h4 className="font-semibold text-zinc-100">4. Kontak Pengembang</h4>
          <p className="mt-0.5 text-zinc-400">
            Untuk pertanyaan mengenai aplikasi atau penghapusan data cloud, silakan hubungi: tegarprayogo0312@gmail.com.
          </p>
        </div>
      </div>

      {onClose && (
        <div className="border-t border-zinc-800 bg-zinc-900/70 px-4 py-2.5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
          >
            Tutup
          </button>
        </div>
      )}
    </div>
  </div>
);

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isMac, isDesktop, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  const isNativeCapacitor =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());

  if (isInstalled || isNativeCapacitor) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  const buttonLabel = isIOS
    ? 'Instal iOS'
    : isDesktop
      ? 'Instal Laptop/HP'
      : 'Instal App';

  return (
    <>
      <button
        onClick={handleClick}
        className={`flex items-center gap-1 rounded-lg border border-emerald-500/60 bg-emerald-500/15 font-bold text-emerald-300 hover:bg-emerald-500 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-1 text-[10.5px] sm:text-[11px]' : 'px-2.5 py-1.5 text-xs'
        }`}
        title="Pasang aplikasi BPA Sound di iPhone/iPad (iOS), Laptop/PC (Windows/Mac), atau Android"
      >
        {isDesktop ? (
          <Laptop className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Download className="h-3.5 w-3.5 shrink-0" />
        )}
        <span className="hidden md:inline">{buttonLabel}</span>
        <span className="md:hidden">Instal</span>
      </button>

      {showGuideModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-4 pointer-events-auto">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-zinc-700 bg-zinc-950 text-zinc-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3">
              <div className="flex items-center gap-2">
                {isDesktop ? (
                  <Laptop className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Smartphone className="h-4 w-4 text-emerald-400" />
                )}
                <h3 className="font-display text-sm font-bold tracking-wide text-amber-400">
                  INSTAL APLIKASI — iOS, LAPTOP &amp; ANDROID
                </h3>
              </div>
              <button
                onClick={() => setShowGuideModal(false)}
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto p-4 text-xs leading-relaxed text-zinc-300">
              {isInstallable && (
                <button
                  onClick={async () => {
                    const ok = await install();
                    if (ok) setShowGuideModal(false);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-zinc-950 shadow-lg hover:bg-emerald-400 transition-colors"
                >
                  <Download className="h-4 w-4" />
                  <span>1-Klik Instal Langsung di Perangkat Ini</span>
                </button>
              )}

              {/* iPhone / iPad (iOS) */}
              <div
                className={`rounded-xl border p-3.5 space-y-2 ${
                  isIOS
                    ? 'border-amber-400 bg-amber-950/35 shadow-lg'
                    : 'border-zinc-800 bg-zinc-900/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Smartphone className="h-4 w-4 shrink-0" />
                    <span>iPhone &amp; iPad (iOS) — Layar Penuh Permanen</span>
                  </p>
                  {isIOS && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                      Perangkat Anda
                    </span>
                  )}
                </div>
                <ol className="list-decimal space-y-1 pl-4 text-zinc-200">
                  <li>
                    <strong>Cara 1 (Profil iOS):</strong> Buka di <strong>Safari</strong> → ketuk{' '}
                    <strong>Unduh Installer iOS</strong> → pilih <strong>Izinkan</strong> → buka{' '}
                    <strong>Pengaturan → Profil Diunduh → Instal</strong>.
                  </li>
                  <li>
                    <strong>Cara 2 (2 Ketukan Safari):</strong> Ketuk ikon{' '}
                    <strong>Bagikan (Share)</strong> di Safari → pilih{' '}
                    <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong> → <strong>Tambah</strong>.
                  </li>
                </ol>
                <a
                  href="/BPA_SOUND_SIMULATOR_iOS.mobileconfig"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh Installer iOS (.mobileconfig)</span>
                </a>
              </div>

              {/* Laptop / PC (Windows, MacBook, Chromebook) */}
              <div
                className={`rounded-xl border p-3.5 space-y-2 ${
                  isDesktop
                    ? 'border-sky-400 bg-sky-950/35 shadow-lg'
                    : 'border-zinc-800 bg-zinc-900/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sky-300 flex items-center gap-1.5">
                    <Monitor className="h-4 w-4 shrink-0" />
                    <span>Laptop &amp; PC (Windows 10/11, MacBook, Chromebook)</span>
                  </p>
                  {isDesktop && (
                    <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-200">
                      Perangkat Anda
                    </span>
                  )}
                </div>
                <ol className="list-decimal space-y-1 pl-4 text-zinc-200">
                  <li>
                    <strong>Google Chrome / Microsoft Edge:</strong> Buka link aplikasi di tab baru (bukan
                    preview), klik ikon <strong>Instal (⊕)</strong> di ujung kanan kolom alamat (atau menu{' '}
                    <strong>⋮ → Aplikasi → Instal BPA Live Sound Simulator</strong>). Langsung muncul di
                    Desktop / Start Menu!
                  </li>
                  <li>
                    <strong>{isMac ? 'Safari MacBook (macOS):' : 'Pengguna MacBook (Safari):'}</strong>{' '}
                    Klik menu <strong>File → Add to Dock…</strong> di pojok kiri atas untuk memasang ikon
                    aplikasi di Dock Mac.
                  </li>
                </ol>
                <a
                  href={PERMANENT_MOBILE_INSTALLER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3 py-2 text-xs font-bold text-zinc-950 hover:bg-sky-400 transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Buka Halaman Installer Tab Penuh (iOS &amp; Laptop)</span>
                </a>
              </div>

              {/* Android */}
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3.5 space-y-2">
                <p className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <Smartphone className="h-4 w-4 shrink-0" />
                  <span>Android — APK Resmi V20.5.0 (43,2 MB · Tanpa PW)</span>
                </p>
                <p className="text-[11px] text-zinc-300">
                  Bisa pasang lewat file <strong>APK Resmi Gofile</strong> atau <strong>Menu Chrome (⋮) → Instal aplikasi</strong>.
                </p>
                <a
                  href={GOFILE_APK_DOWNLOAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download APK Android V20.5.0 (Gofile)</span>
                </a>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={() => {
                    setShowGuideModal(false);
                    setShowPrivacy(true);
                  }}
                  className="flex items-center gap-1.5 text-[11px] font-medium text-sky-400 hover:text-sky-300"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Lihat Kebijakan Privasi</span>
                </button>
                <button
                  onClick={() => setShowGuideModal(false)}
                  className="rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400"
                >
                  Mengerti
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showPrivacy && <PrivacyPolicyContent onClose={() => setShowPrivacy(false)} />}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const isNativeCapacitor =
    typeof window !== 'undefined' &&
    Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.());

  if (isOnline || isNativeCapacitor) return null;

  return (
    <div className="pointer-events-none fixed bottom-3 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-lg border border-amber-400/50 bg-amber-600/95 px-3 py-1.5 text-xs font-semibold text-white shadow-xl">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Mode Offline — Menggunakan cache aplikasi</span>
    </div>
  );
};

const WA_ORDER_NUMBER = '0813-3026-2733';
const TIKTOK_PROMO_VIDEO_URL = '/promo/BPA_TIKTOK_PROMO_V20_GTA6.mp4';

const PROMO_SLIDES = [
  {
    src: gta6PromoCompleteImg,
    file: 'BPA-Pamflet-V20.5-Lengkap-100K-3x4.jpg',
    title: 'Pamflet Lengkap 1 Foto 3:4 (Semua Fitur + Harga 100K + WA) — V20.5',
    aspect: 'aspect-[3/4]',
  },
  {
    src: gta6PromoVerticalImg,
    file: 'BPA-Pamflet-V20.5-Promo-100K-9x16.jpg',
    title: 'Pamflet Ultra HD 9:16 (TikTok / Reels / WA Story) — V20.5 Promo 100K',
    aspect: 'aspect-[9/16]',
  },
  {
    src: gta6PromoSquareImg,
    file: 'BPA-Pamflet-V20.5-Promo-100K-1x1.jpg',
    title: 'Pamflet Katalog 1:1 (WA Business / FB / IG) — V20.5 Promo 100K',
    aspect: 'aspect-square',
  },
  {
    src: gta6PromoBannerImg,
    file: 'BPA-Banner-V20.5-Promo-100K-16x9.jpg',
    title: 'Banner & Thumbnail 16:9 (YouTube / Cover FB / Live) — V20.5 Promo 100K',
    aspect: 'aspect-video',
  },
  {
    src: '/promo/shots/v205_fitur1_panggung_malam.jpg',
    file: 'BPA-V20.5-Foto1-Panggung-Malam-DMX-Videotron.jpg',
    title: 'Foto Fitur 1 — Panggung Konser Malam, Line Array, DMX & Videotron 9×3m',
    aspect: 'aspect-video',
  },
  {
    src: '/promo/shots/v205_fitur2_studio_foh.jpg',
    file: 'BPA-V20.5-Foto2-Studio-FOH-Mixer32Ch-Rak.jpg',
    title: 'Foto Fitur 2 — Studio FOH Mixer 32-Ch, Rak Power & Meja DMX Bisa Digeser',
    aspect: 'aspect-video',
  },
  {
    src: '/promo/shots/v205_fitur3_markas_armada.jpg',
    file: 'BPA-V20.5-Foto3-Markas-2Lt-4Truk-Kendaraan.jpg',
    title: 'Foto Fitur 3 — Markas Gudang 2 Lantai, 4 Truk Canter, Genset 150 kVA & Kendaraan PBR',
    aspect: 'aspect-video',
  },
  {
    src: '/promo/shots/v205_fitur4_map_desa_suramadu.jpg',
    file: 'BPA-V20.5-Foto4-Desa-Nyata-Tol-Suramadu.jpg',
    title: 'Foto Fitur 4 — Dunia Desa Nyata, Mushola/TOA, Warung, PLN & Jembatan Suramadu',
    aspect: 'aspect-video',
  },
  {
    src: '/promo/shots/03_fullmap_modal.png',
    file: 'BPA-V20.5-Foto5-FullMap-Desa-4Arena.png',
    title: 'Foto Fitur 5 — Peta Full Map Trans-Jawa, Desa & 4 Arena Konser',
    aspect: 'aspect-video',
  },
];

const TIKTOK_CAPTION_SHORT = `🔥 PROMO SPESIAL! BPA SOUND SIMULATOR V20.5.0 FULL REAL-LIFE (GRAFIK ULTRA HD) 🔥
Game simulator sound system 3D paling realistis karya BANGTO PRO AUDIO!

🎧 FITUR LENGKAP V20.5.0 FULL REAL-LIFE (BUKAN KARTUN 3D, REALISTIS SEPERTI NYATA):
✅ Optik Kamera 35mm Sinematik, Bayangan Awan Real-Time, Aspal Hotmix Basah & Genangan Cermin Beriak Hujan
✅ Semua Motor Matic, Mobil MPV/SUV, L300 Diesel, Ambulans & Truk 3D Realistis PBR + Roda Berputar & Cat Clearcoat
✅ Detail Kampung Nyata: Kabel PLN 3-Lapis, Polisi Tidur, Cermin Tikungan, Warung/Mushola/TOA, Semak Bougainvillea & Suramadu
✅ Optimasi Grafis Otomatis (Auto / Quality / Balanced / Performance) + Tajam & Anti Lag di HP Android
✅ Mixer FOH, Rak ACC, Laptop & Meja DMX Bisa Digeser/Putar + Saklar ON/OFF Studio
✅ Ada Kru Kameramen 1 & 2, Tukang Lighting & Putar Video Sendiri di Layar Panggung 9×3m
✅ Putar MP3 Sendiri dari HP + Efek DSP Live (Bass Horeg, Sub Octaver, Gema Lapangan, RTA Live)
✅ 4 Truk Canter BPA, Gudang 2 Lantai, Genset 150 kVA, Gaji Kru & Tol Trans-Jawa

💥 HARGA PROMO V20.5.0 FULL: Rp 100.000 (100K) — Normal 200K! (Sekali Bayar Permanen)
⬇️ PORTAL DOWNLOAD RESMI (TANPA PW): ${PERMANENT_DOWNLOAD_PORTAL_URL}
📦 LINK APK LANGSUNG GOFILE (TANPA PW): ${GOFILE_APK_DOWNLOAD_URL}
📱 INSTALLER ANDROID / iOS: ${PERMANENT_MOBILE_INSTALLER_URL}
🎬 VIDEO PROMO TIKTOK GOFILE: ${GOFILE_PROMO_VIDEO_URL}
📲 ORDER / KONFIRMASI WHATSAPP: ${WA_ORDER_NUMBER}

#soundhoreg #ceksound #soundsystemindonesia #simulatorsound #bpasound #linearray #gameandroid #simulator3d #fyp`;

const UPTODOWN_STORE_INFO = `Nama Aplikasi: BPA SOUND SIMULATOR V20.5.0 FULL REAL-LIFE RESMI
Developer: BANGTO PRO AUDIO
Package Name: com.bpa.livesoundsimulator
Versi Rilis: V20.5.0 FULL REAL-LIFE (Grafik Ultra HD 3D + Motor/Mobil/Dunia Nyata PBR + Optimasi Grafis Otomatis)
Harga Promo: Rp 100.000 (100K) · Normal Rp 200.000
Link Portal Download Resmi: ${PERMANENT_DOWNLOAD_PORTAL_URL}
Link APK Langsung V20.5.0 (43.2 MB · Tanpa Password): ${GOFILE_APK_DOWNLOAD_URL}
Installer Cepat Android / iOS: ${PERMANENT_MOBILE_INSTALLER_URL}
Video Promo TikTok Android (Gofile): ${GOFILE_PROMO_VIDEO_URL}
Order WhatsApp: ${WA_ORDER_NUMBER}

Fitur Unggulan Versi V20.5.0 FULL REAL-LIFE:
• Grafik Real-Life Ultra HD 3D: Optik kamera 35mm, bayangan awan bergerak real-time, aspal hotmix bertekstur, genangan air cermin beriak hujan, detail kampung nyata (kabel PLN multi-lapis, polisi tidur, cermin cembung tikungan, tong sampah drum, semak & bunga bougainvillea, kubah + TOA Mushola, Jembatan Suramadu kabel baja).
• Motor, Mobil MPV/SUV, Colt L300 Diesel, Ambulans & Rumah Desa semuanya dirombak jadi model 3D realistis PBR dengan cat clearcoat, velg & ban ukir berputar, rem cakram, interior kabin & lampu lensa kaca.
• Optimasi Grafis Otomatis (Auto / Quality / Balanced / Performance) dengan penajaman adaptif & kontrol FPS mulus di HP Android & PC.
• Studio Realistis Lengkap: Kru 2 Kameramen (Broadcast & Gimbal), Tukang Lighting DMX, Mixer/Rak/Laptop/Meja DMX bisa digeser bebas, plus Saklar ON/OFF Studio & Phantom +48V.
• Layar Videotron Panggung 9×3m bisa memutar Video Sendiri dari galeri HP sesuai ukuran layar (Pas Penuh / Utuh Asli / Regang).
• Pemutar MP3 Sendiri langsung dari HP + Akustik Lapangan Terbuka HD & RTA Real-Time.
• Full Map Trans-Jawa lengkap (Rumah BPA, Gudang 2 Lantai, 4 Truk Canter, 4 Arena Job, Gaji Kru, Kas BPA, SPBU & Tol).`;

export const PromoGalleryModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [copied, setCopied] = useState(false);
  const [copiedUptodown, setCopiedUptodown] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const handleInstallNow = async () => {
    if (isInstallable) {
      await install();
    }
  };

  const handleCopyGofileUrl = async () => {
    try {
      await navigator.clipboard.writeText(GOFILE_APK_DOWNLOAD_URL);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      setCopiedUrl(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(TIKTOK_CAPTION_SHORT);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyUptodown = async () => {
    try {
      await navigator.clipboard.writeText(UPTODOWN_STORE_INFO);
      setCopiedUptodown(true);
      setTimeout(() => setCopiedUptodown(false), 2000);
    } catch {
      setCopiedUptodown(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 pointer-events-auto">
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-amber-500/40 bg-zinc-950 text-zinc-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-3">
          <div>
            <h3 className="font-display text-sm font-bold tracking-wide text-amber-400">
              PAMFLET PROMO ULTRA HD &amp; FOTO FITUR — BPA V20.5 RESMI (100K)
            </h3>
            <p className="text-[11px] text-zinc-400">
              Desain Real-Life Terbaru (3:4 Lengkap, 9:16, 1:1, 16:9) + 5 Foto Fitur Asli · Promo Rp 100.000 · WA {WA_ORDER_NUMBER}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* FEATURED V20.5 RESMI ULTRA HD PROMO 100K PAMPHLETS */}
          <div className="rounded-xl border border-amber-500/50 bg-zinc-900/90 p-3.5 sm:p-4">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="flex flex-wrap items-end justify-center gap-2.5 shrink-0">
                <div className="w-36 sm:w-40 overflow-hidden rounded-xl border-2 border-rose-500/90 shadow-xl bg-zinc-950 aspect-[9/16]">
                  <video
                    src={TIKTOK_PROMO_VIDEO_URL}
                    poster={gta6PromoVerticalImg}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="w-32 sm:w-36 overflow-hidden rounded-xl border-2 border-amber-400 shadow-xl bg-zinc-950 aspect-[3/4]">
                  <img
                    src="/promo/bpa_pamflet_khusus_android_v205.jpg"
                    alt="Pamflet Khusus Android Only Donasi 10K + QR APK + QR DANA BPA Sound Simulator V20.5"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="w-32 sm:w-36 overflow-hidden rounded-xl border-2 border-emerald-400/70 shadow-xl bg-zinc-950 aspect-square hidden sm:block">
                  <img
                    src={gta6PromoSquareImg}
                    alt="Pamflet Katalog 1:1 BPA Sound Simulator V20.5 Resmi Promo 100K"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div className="flex-1 space-y-2.5 text-center sm:text-left">
                <div className="text-[11px] font-bold tracking-wide text-emerald-400">
                  EDISI ULTRA HD V20.5.0 FULL REAL-LIFE · KHUSUS GAME ANDROID · PROMO 100K · WA {WA_ORDER_NUMBER}
                </div>
                <h4 className="font-display text-sm sm:text-base font-bold text-zinc-100">
                  Video TikTok Game Android &amp; Pamflet Resmi — BPA V20.5.0 FULL (PROMO 100K)
                </h4>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Video vertikal 9:16 khusus Game Android (1080×1920 + Bass Horeg 128 BPM) dan pamflet sinematik real-life lengkap dengan Motor/Mobil/Truk Realistis PBR, Optimasi Grafis Otomatis Anti Lag, Hujan Riak Genangan, Studio Realistis, Kru Kameramen &amp; Lighting, Mixer/Rak bisa digeser, Saklar ON/OFF, Video Layar Panggung, harga promo <span className="font-bold text-amber-300">Rp 100.000 (100K)</span>, dan <span className="font-mono text-emerald-300">WA {WA_ORDER_NUMBER}</span>.
                </p>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                  <a
                    href={TIKTOK_PROMO_VIDEO_URL}
                    download="BPA-Video-TikTok-Game-Android-V20.5-100K.mp4"
                    className="flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-400 transition-colors shadow-lg"
                  >
                    <Film className="h-4 w-4" />
                    <span>Download Video TikTok Android (.MP4)</span>
                  </a>
                  <a
                    href={GOFILE_PROMO_VIDEO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-lg bg-rose-500/20 border border-rose-400/60 px-3.5 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500 hover:text-white transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Link Video Gofile</span>
                  </a>
                  <a
                    href="/promo/bpa_pamflet_khusus_android_v205.jpg"
                    download="BPA-Pamflet-Khusus-Android-V20.5-10K.jpg"
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-300 transition-colors shadow-lg"
                  >
                    <Download className="h-4 w-4" />
                    <span>Pamflet Khusus Android (10K + Dual QR)</span>
                  </a>
                  <a
                    href={gta6PromoVerticalImg}
                    download="BPA-Pamflet-V20.5-Promo-100K-9x16.jpg"
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors shadow-lg"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download 9:16 (TikTok/WA)</span>
                  </a>
                  <a
                    href={gta6PromoSquareImg}
                    download="BPA-Pamflet-V20.5-Promo-100K-1x1.jpg"
                    className="flex items-center gap-1.5 rounded-lg bg-amber-400/20 border border-amber-400/60 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-400 hover:text-zinc-950 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download 1:1 (FB/IG/Katalog)</span>
                  </a>
                  <a
                    href={gta6PromoBannerImg}
                    download="BPA-Banner-V20.5-Promo-100K-16x9.jpg"
                    className="flex items-center gap-1.5 rounded-lg bg-sky-500/20 border border-sky-400/60 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500 hover:text-zinc-950 transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download 16:9 (Banner/YT)</span>
                  </a>
                  <a
                    href={PERMANENT_DOWNLOAD_PORTAL_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-cyan-400 transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Portal Download Resmi</span>
                  </a>
                  <a
                    href={PERMANENT_MOBILE_INSTALLER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-sky-400 transition-colors"
                  >
                    <Smartphone className="h-4 w-4" />
                    <span>Installer Android / iOS</span>
                  </a>
                  <a
                    href={GOFILE_APK_DOWNLOAD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 transition-colors"
                  >
                    <Smartphone className="h-4 w-4" />
                    <span>Link Gofile APK V20.5</span>
                  </a>
                  <button
                    onClick={handleCopyGofileUrl}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/60 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500 hover:text-zinc-950 transition-colors"
                  >
                    {copiedUrl ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedUrl ? 'Link Gofile Tersalin!' : 'Salin Link Gofile'}</span>
                  </button>
                  {!isInstalled && isInstallable && (
                    <button
                      onClick={handleInstallNow}
                      className="flex items-center gap-1.5 rounded-lg border border-sky-500/60 bg-sky-600/20 px-3 py-2 text-xs font-bold text-sky-200 hover:bg-sky-600 hover:text-white transition-colors"
                    >
                      <Smartphone className="h-4 w-4" />
                      <span>Install PWA</span>
                    </button>
                  )}
                  <button
                    onClick={handleCopyUptodown}
                    className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-bold text-zinc-300 hover:bg-zinc-800 transition-colors"
                  >
                    {copiedUptodown ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    <span>{copiedUptodown ? 'Info Produk Tersalin!' : 'Salin Info Produk'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {PROMO_SLIDES.map((slide) => (
              <div
                key={slide.src}
                className="flex flex-col overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/80"
              >
                <div className={`${slide.aspect} w-full bg-zinc-950 overflow-hidden`}>
                  <img
                    src={slide.src}
                    alt={slide.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-2.5 flex flex-col gap-2">
                  <span className="text-[11px] font-semibold text-zinc-200 line-clamp-2">
                    {slide.title}
                  </span>
                  <a
                    href={slide.src}
                    download={slide.file}
                    className="flex items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download Gambar</span>
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* QR CODE V20 & QRIS PEMBAYARAN SIAP JUAL */}
          <div className="rounded-xl border border-emerald-500/40 bg-zinc-900/80 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <QrCode className="h-4 w-4" />
                <span>QR CODE V20 TERBARU &amp; QRIS PEMBAYARAN RESMI</span>
              </div>
              <a
                href="/?download=1"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 underline"
              >
                Buka Portal QR V20 →
              </a>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950/90 p-2.5">
                <img
                  src="/promo/qr_download_portal.png"
                  alt="QR Portal Download V20"
                  className="h-20 w-20 shrink-0 rounded-md bg-white p-1 object-contain"
                />
                <div className="min-w-0 space-y-1.5">
                  <div className="text-xs font-bold text-zinc-100">QR Portal V20 (Tanpa PW)</div>
                  <p className="text-[10px] text-zinc-400 leading-tight">
                    Scan buka Portal V20 — semua APK langsung main tanpa password.
                  </p>
                  <a
                    href="/promo/qr_download_portal.png"
                    download="BPA-QR-Portal-V20.png"
                    className="inline-flex items-center gap-1 rounded bg-amber-500 px-2.5 py-1 text-[10px] font-bold text-zinc-950 hover:bg-amber-400"
                  >
                    <Download className="h-3 w-3" />
                    <span>Simpan QR</span>
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950/90 p-2.5">
                <img
                  src="/promo/qr_download_gofile.png"
                  alt="QR APK Langsung V20 Tanpa Password"
                  className="h-20 w-20 shrink-0 rounded-md bg-white p-1 object-contain"
                />
                <div className="min-w-0 space-y-1.5">
                  <div className="text-xs font-bold text-zinc-100">QR APK V20.5 (43,2 MB · Tanpa PW)</div>
                  <p className="text-[10px] text-zinc-400 leading-tight">
                    Scan langsung download APK V20 terbaru tanpa password.
                  </p>
                  <a
                    href="/promo/qr_download_gofile.png"
                    download="BPA-QR-APK-V20-Gofile.png"
                    className="inline-flex items-center gap-1 rounded bg-emerald-500 px-2.5 py-1 text-[10px] font-bold text-zinc-950 hover:bg-emerald-400"
                  >
                    <Download className="h-3 w-3" />
                    <span>Simpan QR</span>
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg border border-zinc-800 bg-zinc-950/90 p-2.5">
                <img
                  src="/promo/qr_dana_qris_clean.png"
                  alt="QRIS DANA BANGTO PRO AUDIO"
                  className="h-20 w-20 shrink-0 rounded-md bg-white p-1 object-contain"
                />
                <div className="min-w-0 space-y-1.5">
                  <div className="text-xs font-bold text-zinc-100">QRIS Promo 100K</div>
                  <p className="text-[10px] text-zinc-400 leading-tight">
                    DANA/Bank · Konfirmasi WA 0813-3026-2733.
                  </p>
                  <a
                    href="/promo/qr_dana_qris_clean.png"
                    download="QRIS-DANA-Bangto-Pro-Audio.png"
                    className="inline-flex items-center gap-1 rounded bg-sky-500 px-2.5 py-1 text-[10px] font-bold text-zinc-950 hover:bg-sky-400"
                  >
                    <Download className="h-3 w-3" />
                    <span>Simpan QRIS</span>
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold text-amber-400">
                Caption Siap Posting TikTok / WA / FB (V20 · Promo 100K · WA 0813-3026-2733)
              </span>
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-500 transition-colors"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Tersalin!' : 'Salin Caption'}</span>
              </button>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-zinc-300 bg-zinc-950 rounded-lg p-3 border border-zinc-800/80">
              {TIKTOK_CAPTION_SHORT}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

