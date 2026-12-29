import React, { useState } from 'react';
import { ChevronRight, Volume2, Trophy, Sliders, X } from 'lucide-react';

interface V40OnboardingModalProps {
  open: boolean;
  onFinish: () => void;
}

const STEPS = [
  {
    icon: Sliders,
    accent: 'text-amber-400',
    badge: 'LANGKAH 1 / 3',
    title: 'Bangun & Atur Sound Systemmu',
    body: 'Pilih nama branding & livery truk di menu V40, atur jenis box subwoofer (CLA, CBS, Planar, Turbo, Scoop), dan nyalakan musik dari DJ Deck atau file MP3 lokalmu.',
    tip: 'File MP3/WAV diputar 100% di HP — tidak diunggah ke server.',
  },
  {
    icon: Volume2,
    accent: 'text-cyan-400',
    badge: 'LANGKAH 2 / 3',
    title: 'Cek Sound, Basuri & Mode Rekam',
    body: 'Uji kekuatan SPL (dB) langsung, bunyikan klakson Basuri/Telolet & rem angin saat menyetir, lalu aktifkan mode Bersih + Drone Orbit otomatis untuk rekam konten TikTok.',
    tip: 'Pakai tombol GRAFIS → HP Kentang bila perangkat terasa berat.',
  },
  {
    icon: Trophy,
    accent: 'text-emerald-400',
    badge: 'LANGKAH 3 / 3',
    title: 'Battle Sound & Konvoi Multiplayer',
    body: 'Tantang rig AI untuk menang hadiah Kas BPA, naikkan peringkat SPL global, bagikan preset livery ke komunitas, atau buat ruang konvoi & ngobrol lewat Radio HT.',
    tip: 'Kamu bisa main penuh offline; login Google opsional untuk cloud & multiplayer.',
  },
];

export const V40OnboardingModal: React.FC<V40OnboardingModalProps> = ({ open, onFinish }) => {
  const [stepIdx, setStepIdx] = useState(0);

  if (!open) return null;
  const step = STEPS[stepIdx];
  const Icon = step.icon;
  const isLast = stepIdx === STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Panduan Cepat V40"
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-700 bg-zinc-950 p-5 text-zinc-100 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900">
              <Icon className={`h-5 w-5 ${step.accent}`} />
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-wider text-zinc-400">{step.badge}</p>
              <h2 className="text-base font-extrabold text-white">{step.title}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onFinish}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
            aria-label="Lewati panduan"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-zinc-300">{step.body}</p>
        <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          {step.tip}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex gap-1.5">
            {STEPS.map((s, idx) => (
              <span
                key={s.badge}
                className={`h-1.5 rounded-full transition-all ${
                  idx === stepIdx ? 'w-6 bg-amber-400' : 'w-2 bg-zinc-700'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onFinish}
              className="rounded-lg px-3 py-2 text-xs font-semibold text-zinc-400 hover:text-white"
            >
              Lewati
            </button>
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  onFinish();
                } else {
                  setStepIdx((prev) => prev + 1);
                }
              }}
              className="flex items-center gap-1 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400"
            >
              {isLast ? 'Mulai Main V40' : 'Lanjut'}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
