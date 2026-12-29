import React, { useEffect, useState } from 'react';
import {
  Activity,
  Backpack,
  CheckCircle2,
  CloudRain,
  Compass,
  Droplets,
  Fuel,
  Heart,
  Home,
  Navigation,
  Receipt,
  ShoppingBag,
  Smile,
  Sparkles,
  Store,
  Truck,
  Utensils,
  Wifi,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  Ets2CityNode,
  LifeSimState,
  ShopCatalogId,
  ShopItemSpec,
  WeatherMode,
} from '../types/sound';
import {
  ALL_BAG_ITEMS_MAP,
  ETS2_JATENG_JATIM_CITIES,
  LIFE_SHOPS,
} from '../data/lifeAndMapData';
import { formatRupiah } from '../data/crewRoster';

export type LifeSimTabId = 'shop' | 'bag' | 'bills' | 'gps';

interface LifeSimModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialShopId: ShopCatalogId | null;
  initialTab?: LifeSimTabId;
  lifeSim: LifeSimState;
  ownerBalance: number;
  kasSaldo: number;
  activeGpsCityId: string;
  isDrivingTruck: boolean;
  simDay?: number;
  weather?: WeatherMode;
  onPurchaseShopItem: (
    shopId: ShopCatalogId,
    item: ShopItemSpec,
    mode: 'use_now' | 'store_bag'
  ) => void;
  onUseBagItem: (itemId: string) => void;
  onSelectGpsCity: (city: Ets2CityNode) => void;
  onTollFastTravelCity: (city: Ets2CityNode) => void;
  onSleepBed: () => void;
  onBathWc: () => void;
  onPrayAction?: () => void;
  onStretchExercise?: () => void;
  onPayQuickBill?: (kind: 'pln' | 'pdam' | 'internet') => void;
}

const SHOP_LIST = Object.values(LIFE_SHOPS);

const ACCENT_BORDER: Record<string, string> = {
  red: 'border-red-500/50',
  blue: 'border-blue-500/50',
  rose: 'border-rose-500/50',
  amber: 'border-amber-500/50',
  teal: 'border-teal-500/50',
  emerald: 'border-emerald-500/50',
  sky: 'border-sky-500/50',
  indigo: 'border-indigo-500/50',
};

const formatEffectsInline = (item: ShopItemSpec): string => {
  const e = item.effects;
  const parts: string[] = [];
  if (e.hunger) parts.push(`Lapar +${e.hunger}%`);
  if (e.thirst) parts.push(`Haus +${e.thirst}%`);
  if (e.energy) parts.push(`Energi +${e.energy}%`);
  if (e.health) parts.push(`Sehat +${e.health}%`);
  if (e.hygiene) parts.push(`Bersih +${e.hygiene}%`);
  if (e.mood) parts.push(`Mood +${e.mood}%`);
  if (e.truckFuel) parts.push(`Solar +${e.truckFuel}%`);
  if (e.truckCondition) parts.push(`Mesin +${e.truckCondition}%`);
  if (e.truckOilHealth) parts.push(`Oli 100%`);
  if (e.truckWashCleanliness) parts.push(`Cuci Truk 100%`);
  if (e.eTollAdd) parts.push(`e-Toll +${formatRupiah(e.eTollAdd)}`);
  if (e.kasToOwner) parts.push(`Dompet +${formatRupiah(e.kasToOwner)}`);
  if (e.ownerToKas) parts.push(`Kas BPA +${formatRupiah(e.ownerToKas)}`);
  if (e.materialTriplek) parts.push(`Triplek +${e.materialTriplek}`);
  if (e.permitGrant) parts.push('Izin Resmi Aktif');
  if (e.rainCoat) parts.push('Anti Hujan Aktif');
  if (e.plnTokenAdd) parts.push(`Token PLN +${e.plnTokenAdd}%`);
  if (e.pdamPay) parts.push('PDAM Lunas');
  if (e.internetPay) parts.push('WiFi & Kuota Aktif');
  if (e.prayerMark) parts.push('Catatan Ibadah +1');
  return parts.join(' · ');
};

export const LifeSimModal: React.FC<LifeSimModalProps> = ({
  isOpen,
  onClose,
  initialShopId,
  initialTab = 'shop',
  lifeSim,
  ownerBalance,
  kasSaldo,
  activeGpsCityId,
  isDrivingTruck,
  simDay = 1,
  weather = 'cerah',
  onPurchaseShopItem,
  onUseBagItem,
  onSelectGpsCity,
  onTollFastTravelCity,
  onSleepBed,
  onBathWc,
  onPrayAction,
  onStretchExercise,
  onPayQuickBill,
}) => {
  const [activeTab, setActiveTab] = useState<LifeSimTabId>(initialTab);
  const [selectedShopId, setSelectedShopId] = useState<ShopCatalogId>(
    initialShopId ?? 'desa_alfamart'
  );
  const [provinceFilter, setProvinceFilter] = useState<'all' | 'Jateng' | 'Jatim'>('all');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    if (initialShopId && LIFE_SHOPS[initialShopId]) {
      setSelectedShopId(initialShopId);
    }
  }, [isOpen, initialShopId, initialTab]);

  if (!isOpen) return null;

  const activeShop = LIFE_SHOPS[selectedShopId] ?? LIFE_SHOPS.desa_alfamart;
  const ownedBagEntries = Object.entries(lifeSim.inventory).filter(
    ([itemId, qty]) => qty > 0 && Boolean(ALL_BAG_ITEMS_MAP[itemId])
  );
  const totalBagCount = ownedBagEntries.reduce((sum, [, qty]) => sum + qty, 0);

  const filteredCities = ETS2_JATENG_JATIM_CITIES.filter((c) => {
    if (provinceFilter === 'all') return true;
    if (provinceFilter === 'Jateng') return c.province === 'Jateng' || c.province === 'Markas';
    return c.province === 'Jatim' || c.province === 'Batas';
  });

  const vitalItems = [
    {
      label: 'Energi',
      val: Math.round(lifeSim.energy),
      icon: Zap,
      barCls: lifeSim.energy < 25 ? 'bg-red-500' : 'bg-amber-400',
      txtCls: lifeSim.energy < 25 ? 'text-red-300' : 'text-amber-300',
    },
    {
      label: 'Kenyang',
      val: Math.round(lifeSim.hunger),
      icon: Utensils,
      barCls: lifeSim.hunger < 25 ? 'bg-red-500' : 'bg-orange-400',
      txtCls: lifeSim.hunger < 25 ? 'text-red-300' : 'text-orange-300',
    },
    {
      label: 'Haus',
      val: Math.round(lifeSim.thirst),
      icon: Droplets,
      barCls: lifeSim.thirst < 25 ? 'bg-red-500' : 'bg-sky-400',
      txtCls: lifeSim.thirst < 25 ? 'text-red-300' : 'text-sky-300',
    },
    {
      label: 'Sehat',
      val: Math.round(lifeSim.health),
      icon: Heart,
      barCls: lifeSim.health < 35 ? 'bg-red-500' : 'bg-emerald-400',
      txtCls: lifeSim.health < 35 ? 'text-red-300' : 'text-emerald-300',
    },
    {
      label: 'Bersih',
      val: Math.round(lifeSim.hygiene),
      icon: Sparkles,
      barCls: lifeSim.hygiene < 30 ? 'bg-red-500' : 'bg-cyan-400',
      txtCls: lifeSim.hygiene < 30 ? 'text-red-300' : 'text-cyan-300',
    },
    {
      label: 'Mood',
      val: Math.round(lifeSim.mood ?? 88),
      icon: Smile,
      barCls: (lifeSim.mood ?? 88) < 30 ? 'bg-red-500' : 'bg-violet-400',
      txtCls: (lifeSim.mood ?? 88) < 30 ? 'text-red-300' : 'text-violet-300',
    },
  ];

  return (
    <div className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4">
      <div className="flex w-full max-w-4xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 text-zinc-100 shadow-2xl">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900 px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
              {activeTab === 'bag' ? (
                <Backpack className="h-4 w-4" />
              ) : activeTab === 'gps' ? (
                <Compass className="h-4 w-4" />
              ) : activeTab === 'bills' ? (
                <Receipt className="h-4 w-4" />
              ) : (
                <Store className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide text-amber-300 truncate">
                SIMULATOR KEHIDUPAN NYATA · HARI KE-{simDay}
              </h2>
              <p className="font-mono-tech text-[10px] sm:text-[11px] text-zinc-400 truncate tabular-nums">
                Dompet: <span className="text-emerald-300 font-bold">{formatRupiah(ownerBalance)}</span>
                {' · '}Kas BPA: <span className="text-sky-300 font-bold">{formatRupiah(kasSaldo)}</span>
                {' · '}e-Toll: <span className="text-amber-300 font-bold">{formatRupiah(lifeSim.eTollBalance)}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-zinc-300 hover:bg-red-600 hover:text-white transition-colors"
            title="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 6-Vital Human Status Bar */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 border-b border-zinc-800 bg-zinc-900/70 px-3.5 py-2">
          {vitalItems.map((v) => {
            const Icon = v.icon;
            return (
              <div
                key={v.label}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5"
              >
                <div className="flex items-center justify-between text-[10px]">
                  <span className="flex items-center gap-1 font-semibold text-zinc-300">
                    <Icon className={`h-3 w-3 ${v.txtCls}`} />
                    {v.label}
                  </span>
                  <span className={`font-mono-tech font-bold tabular-nums ${v.txtCls}`}>
                    {v.val}%
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className={`h-full rounded-full ${v.barCls}`}
                    style={{ width: `${Math.max(4, Math.min(100, v.val))}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Navigation Tabs + Quick Status */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-950 px-3.5 py-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveTab('shop')}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold whitespace-nowrap transition-colors ${
                activeTab === 'shop'
                  ? 'border-amber-400 bg-amber-500 text-zinc-950'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Belanja &amp; Desa</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bag')}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold whitespace-nowrap transition-colors ${
                activeTab === 'bag'
                  ? 'border-emerald-400 bg-emerald-500 text-zinc-950'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Backpack className="h-3.5 w-3.5" />
              <span className="tabular-nums">Tas &amp; Harian ({totalBagCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bills')}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold whitespace-nowrap transition-colors ${
                activeTab === 'bills'
                  ? 'border-violet-400 bg-violet-500 text-zinc-950'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              <span>Tagihan &amp; Armada</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gps')}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold whitespace-nowrap transition-colors ${
                activeTab === 'gps'
                  ? 'border-sky-400 bg-sky-500 text-zinc-950'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>Rute Tol ({ETS2_JATENG_JATIM_CITIES.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono-tech text-[10px] text-zinc-400 tabular-nums whitespace-nowrap">
            <span>Solar {Math.round(lifeSim.truckFuel)}%</span>
            <span>·</span>
            <span>Sholat {lifeSim.sholatTodayCount ?? 0}/5</span>
            <span>·</span>
            <span className={lifeSim.hasRaincoat ? 'text-sky-300 font-bold' : 'text-zinc-500'}>
              {lifeSim.hasRaincoat ? 'Jas Hujan OK' : weather === 'hujan' ? 'Butuh Mantel!' : 'No Mantel'}
            </span>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
          {activeTab === 'shop' && (
            <>
              {/* Quick Shop Selector Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {SHOP_LIST.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedShopId(s.id)}
                    className={`min-h-[40px] shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-colors ${
                      selectedShopId === s.id
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {s.title.split('&')[0].trim()}
                  </button>
                ))}
              </div>

              {/* Active Store Banner */}
              <div
                className={`rounded-xl border bg-zinc-900/90 p-3 ${
                  ACCENT_BORDER[activeShop.accentColor] ?? 'border-zinc-700'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">{activeShop.title}</div>
                    <div className="text-xs text-zinc-400 mt-0.5">{activeShop.subtitle}</div>
                  </div>
                  <span className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 font-mono-tech text-[10px] font-bold text-amber-300 whitespace-nowrap">
                    {activeShop.badge}
                  </span>
                </div>
              </div>

              {/* Catalog Items Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {activeShop.items.map((item) => {
                  const isTransferFromKas = Boolean(item.effects.kasToOwner);
                  const canAfford = isTransferFromKas
                    ? kasSaldo >= (item.effects.kasToOwner ?? 0)
                    : item.effects.ownerToKas
                      ? ownerBalance >= (item.effects.ownerToKas ?? 0)
                      : ownerBalance >= item.price;

                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900 p-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs sm:text-sm font-bold text-zinc-100">
                            {item.name}
                          </div>
                          <span className="font-mono-tech text-xs font-bold text-emerald-300 shrink-0 tabular-nums">
                            {item.price === 0 ? 'GRATIS' : formatRupiah(item.price)}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1">{item.desc}</p>
                        <div className="mt-1.5 font-mono-tech text-[10.5px] font-semibold text-amber-300 tabular-nums">
                          {formatEffectsInline(item)}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onPurchaseShopItem(activeShop.id, item, 'use_now')}
                          className={`flex-1 min-h-[44px] rounded-xl px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                            canAfford
                              ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                              : 'cursor-not-allowed bg-zinc-800 text-zinc-500'
                          }`}
                        >
                          {activeShop.id === 'house_kitchen'
                            ? item.category === 'drink'
                              ? 'Seduh & Minum'
                              : 'Masak & Makan'
                            : item.price === 0
                              ? isTransferFromKas || item.effects.ownerToKas
                                ? 'Proses Transaksi'
                                : 'Gunakan Sekarang'
                              : item.usableInBag
                                ? 'Beli & Pakai'
                                : 'Bayar & Proses'}
                        </button>

                        {item.usableInBag && (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onPurchaseShopItem(activeShop.id, item, 'store_bag')}
                            className={`min-h-[44px] rounded-xl border px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'border-sky-500/60 bg-sky-950/60 text-sky-200 hover:bg-sky-500 hover:text-zinc-950'
                                : 'cursor-not-allowed border-zinc-800 bg-zinc-900 text-zinc-500'
                            }`}
                          >
                            {activeShop.id === 'house_kitchen' ? '+ Bungkus Tas' : '+ Simpan Tas'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {activeShop.id === 'jateng_jatim_gerbang_tol' && (
                <div className="rounded-xl border border-sky-500/40 bg-sky-950/30 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-sky-200">
                    Ingin langsung meluncur lewat Tol Trans-Jawa ke kota Jateng atau Jatim?
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('gps')}
                    className="min-h-[44px] rounded-xl bg-sky-500 px-3.5 text-xs font-bold text-zinc-950 hover:bg-sky-400 whitespace-nowrap"
                  >
                    Buka Rute Tol Jateng–Jatim →
                  </button>
                </div>
              )}
            </>
          )}

          {activeTab === 'bag' && (
            <>
              {/* Quick Home & Daily Life Care Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedShopId('house_kitchen');
                    setActiveTab('shop');
                  }}
                  className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-orange-500/50 bg-orange-950/30 px-3 py-2 text-left hover:bg-orange-900/40 transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-orange-300">Masak &amp; Makan</div>
                    <div className="text-[10px] text-zinc-400">Dapur Gratis · Bekal Tas</div>
                  </div>
                  <Utensils className="h-4 w-4 text-orange-300 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={onSleepBed}
                  className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-zinc-900 px-3 py-2 text-left hover:bg-zinc-800 transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-amber-300">Istirahat / Tidur</div>
                    <div className="text-[10px] text-zinc-400">Energi 100% · Mood +18%</div>
                  </div>
                  <Home className="h-4 w-4 text-amber-300 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={onBathWc}
                  className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-zinc-900 px-3 py-2 text-left hover:bg-zinc-800 transition-colors"
                >
                  <div>
                    <div className="text-xs font-bold text-sky-300">Mandi &amp; Sikat Gigi</div>
                    <div className="text-[10px] text-zinc-400">Bersih 100% · Mood +12%</div>
                  </div>
                  <Droplets className="h-4 w-4 text-sky-300 shrink-0" />
                </button>
                {onPrayAction && (
                  <button
                    type="button"
                    onClick={onPrayAction}
                    className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-zinc-900 px-3 py-2 text-left hover:bg-zinc-800 transition-colors"
                  >
                    <div>
                      <div className="text-xs font-bold text-emerald-300">
                        Wudhu &amp; Sholat ({lifeSim.sholatTodayCount ?? 0}/5)
                      </div>
                      <div className="text-[10px] text-zinc-400">Tenang +Mood · Bersih +35%</div>
                    </div>
                    <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
                  </button>
                )}
                {onStretchExercise && (
                  <button
                    type="button"
                    onClick={onStretchExercise}
                    className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-violet-500/40 bg-zinc-900 px-3 py-2 text-left hover:bg-zinc-800 transition-colors"
                  >
                    <div>
                      <div className="text-xs font-bold text-violet-300">Olahraga Ringan</div>
                      <div className="text-[10px] text-zinc-400">Sehat +15% · Mood +16%</div>
                    </div>
                    <Activity className="h-4 w-4 text-violet-300 shrink-0" />
                  </button>
                )}
              </div>

              {/* Raincoat & Weather Readiness Notice */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs">
                <div className="flex items-center gap-2 text-zinc-300">
                  <CloudRain
                    className={`h-4 w-4 shrink-0 ${
                      lifeSim.hasRaincoat ? 'text-sky-400' : 'text-zinc-500'
                    }`}
                  />
                  <span>
                    {lifeSim.hasRaincoat
                      ? 'Jas Hujan Lapangan aktif di tas: tubuh terlindungi saat cek sound hujan.'
                      : 'Belum punya Jas Hujan: kehujanan di luar ruangan membuat kebersihan, mood & kesehatan turun.'}
                  </span>
                </div>
                {!lifeSim.hasRaincoat && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedShopId('desa_alfamart');
                      setActiveTab('shop');
                    }}
                    className="min-h-[38px] rounded-lg border border-sky-500/50 bg-sky-950/60 px-2.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500 hover:text-zinc-950"
                  >
                    Beli di Alfamart
                  </button>
                )}
              </div>

              {/* Owned Items in Backpack */}
              {ownedBagEntries.length === 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 text-center space-y-2">
                  <Sparkles className="h-6 w-6 text-zinc-500 mx-auto" />
                  <div className="text-sm font-bold text-zinc-200">Tas Ransel Masih Kosong</div>
                  <p className="text-xs text-zinc-400">
                    Mampir ke Alfamart, Indomaret, Pasar Bakso Solo, atau Puskesmas untuk menyetok makanan, minuman, &amp; obat.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('shop')}
                    className="mt-2 min-h-[44px] rounded-xl bg-amber-500 px-4 text-xs font-bold text-zinc-950 hover:bg-amber-400"
                  >
                    Belanja Logistik Sekarang
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {ownedBagEntries.map(([itemId, qty]) => {
                    const item = ALL_BAG_ITEMS_MAP[itemId];
                    if (!item) return null;
                    return (
                      <div
                        key={itemId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-tech rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 tabular-nums shrink-0">
                              x{qty}
                            </span>
                            <span className="text-xs sm:text-sm font-bold text-white truncate">
                              {item.name}
                            </span>
                          </div>
                          <div className="text-[10.5px] font-mono-tech text-amber-300 mt-1 tabular-nums">
                            {formatEffectsInline(item)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onUseBagItem(itemId)}
                          className="min-h-[44px] shrink-0 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-zinc-950 hover:bg-emerald-400 whitespace-nowrap"
                        >
                          Pakai
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {activeTab === 'bills' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Tagihan Rumah Tangga & Kebutuhan Nyata */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Tagihan &amp; Rumah Tangga Markas
                  </div>
                  <Receipt className="h-4 w-4 text-amber-300" />
                </div>

                {/* PLN Token */}
                <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                  <div>
                    <div className="text-xs font-bold text-zinc-100">Token Listrik PLN Prabayar</div>
                    <div className="font-mono-tech text-[10.5px] text-zinc-400 tabular-nums">
                      Sisa Token:{' '}
                      <span
                        className={
                          (lifeSim.plnTokenPct ?? 86) < 25
                            ? 'text-red-400 font-bold'
                            : 'text-emerald-300 font-bold'
                        }
                      >
                        {Math.round(lifeSim.plnTokenPct ?? 86)}%
                      </span>
                    </div>
                  </div>
                  {onPayQuickBill && (
                    <button
                      type="button"
                      disabled={ownerBalance < 50_000}
                      onClick={() => onPayQuickBill('pln')}
                      className={`min-h-[40px] rounded-lg px-2.5 text-[11px] font-bold whitespace-nowrap ${
                        ownerBalance >= 50_000
                          ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                          : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      Isi Rp 50rb
                    </button>
                  )}
                </div>

                {/* PDAM Air Bersih */}
                <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                  <div>
                    <div className="text-xs font-bold text-zinc-100">Tagihan Air Bersih PDAM</div>
                    <div className="font-mono-tech text-[10.5px]">
                      Status:{' '}
                      <span
                        className={
                          lifeSim.pdamActive !== false
                            ? 'text-emerald-300 font-bold'
                            : 'text-red-400 font-bold'
                        }
                      >
                        {lifeSim.pdamActive !== false ? 'LUNAS / LANCAR' : 'MENUNGGAK'}
                      </span>
                    </div>
                  </div>
                  {onPayQuickBill && (
                    <button
                      type="button"
                      disabled={ownerBalance < 65_000}
                      onClick={() => onPayQuickBill('pdam')}
                      className={`min-h-[40px] rounded-lg px-2.5 text-[11px] font-bold whitespace-nowrap ${
                        ownerBalance >= 65_000
                          ? 'bg-sky-500 text-zinc-950 hover:bg-sky-400'
                          : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      Bayar Rp 65rb
                    </button>
                  )}
                </div>

                {/* WiFi & Internet */}
                <div className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-2.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-100">
                      <Wifi className="h-3.5 w-3.5 text-sky-400" />
                      <span>WiFi Markas &amp; Kuota HP</span>
                    </div>
                    <div className="font-mono-tech text-[10.5px]">
                      Status:{' '}
                      <span
                        className={
                          lifeSim.internetActive !== false
                            ? 'text-emerald-300 font-bold'
                            : 'text-red-400 font-bold'
                        }
                      >
                        {lifeSim.internetActive !== false ? 'AKTIF' : 'PERLU PERPANJANG'}
                      </span>
                    </div>
                  </div>
                  {onPayQuickBill && (
                    <button
                      type="button"
                      disabled={ownerBalance < 120_000}
                      onClick={() => onPayQuickBill('internet')}
                      className={`min-h-[40px] rounded-lg px-2.5 text-[11px] font-bold whitespace-nowrap ${
                        ownerBalance >= 120_000
                          ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                          : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      }`}
                    >
                      Bayar Rp 120rb
                    </button>
                  )}
                </div>
              </div>

              {/* Kondisi Nyata Armada Truk Canter BPA */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
                    Perawatan Armada Truk Canter BPA
                  </div>
                  <Truck className="h-4 w-4 text-rose-300" />
                </div>

                <div className="grid grid-cols-2 gap-2 font-mono-tech text-[11px] tabular-nums">
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2">
                    <div className="text-zinc-400 text-[10px]">Solar Tangki</div>
                    <div
                      className={`font-bold text-sm ${
                        lifeSim.truckFuel < 20 ? 'text-red-400' : 'text-rose-300'
                      }`}
                    >
                      {Math.round(lifeSim.truckFuel)}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2">
                    <div className="text-zinc-400 text-[10px]">Mesin &amp; Rem</div>
                    <div className="font-bold text-sm text-emerald-300">
                      {Math.round(lifeSim.truckCondition)}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2">
                    <div className="text-zinc-400 text-[10px]">Oli Diesel</div>
                    <div
                      className={`font-bold text-sm ${
                        (lifeSim.truckOilHealth ?? 95) < 30 ? 'text-amber-300' : 'text-amber-200'
                      }`}
                    >
                      {Math.round(lifeSim.truckOilHealth ?? 95)}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-2">
                    <div className="text-zinc-400 text-[10px]">Kebersihan Body</div>
                    <div className="font-bold text-sm text-sky-300">
                      {Math.round(lifeSim.truckWashCleanliness ?? 92)}%
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono-tech text-[11px] tabular-nums">
                  <span className="text-zinc-400">Odometer Armada</span>
                  <span className="font-bold text-white">
                    {Math.round(lifeSim.truckKmDriven ?? 1248).toLocaleString('id-ID')} km
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedShopId('desa_pertashop_bengkel');
                      setActiveTab('shop');
                    }}
                    className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-rose-500 px-3 text-xs font-bold text-white hover:bg-rose-400"
                  >
                    <Fuel className="h-3.5 w-3.5" />
                    <span>SPBU, Cuci &amp; Bengkel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedShopId('desa_agen_brilink');
                      setActiveTab('shop');
                    }}
                    className="flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-indigo-500/50 bg-indigo-950/60 px-3 text-xs font-bold text-indigo-200 hover:bg-indigo-500 hover:text-zinc-950"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    <span>Agen BriLink</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'gps' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900 p-2.5">
                <div className="text-xs text-zinc-300">
                  Pilih kota tujuan GPS ETS2 {isDrivingTruck ? '(bersama Truk Canter yang sedang dikemudikan)' : '(jalan kaki / fast-travel tol)'}
                </div>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Semua (16)' },
                      { id: 'Jateng', label: 'Full Jateng' },
                      { id: 'Jatim', label: 'Full Jatim' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setProvinceFilter(f.id)}
                      className={`min-h-[40px] rounded-lg border px-2.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        provinceFilter === f.id
                          ? 'border-sky-400 bg-sky-500 text-zinc-950'
                          : 'border-zinc-700 bg-zinc-950 text-zinc-300 hover:bg-zinc-800'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredCities.map((city) => {
                  const isActiveGps = activeGpsCityId === city.id;
                  const enoughToll = lifeSim.eTollBalance >= city.tollFare;
                  const provCls =
                    city.province === 'Jatim'
                      ? 'text-rose-300 border-rose-500/40'
                      : city.province === 'Batas'
                        ? 'text-amber-300 border-amber-500/40'
                        : city.province === 'Markas'
                          ? 'text-sky-300 border-sky-500/40'
                          : 'text-emerald-300 border-emerald-500/40';

                  return (
                    <div
                      key={city.id}
                      className={`flex flex-col justify-between gap-2 rounded-xl border p-3 ${
                        isActiveGps
                          ? 'border-sky-400 bg-sky-950/35'
                          : 'border-zinc-800 bg-zinc-900'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs sm:text-sm font-bold text-white truncate">
                            {city.name}
                          </span>
                          <span
                            className={`rounded border bg-zinc-950 px-1.5 py-0.5 font-mono-tech text-[10px] font-bold shrink-0 tabular-nums ${provCls}`}
                          >
                            {city.province} · Plat {city.platePrefix}
                          </span>
                        </div>
                        <div className="font-mono-tech text-[10.5px] text-zinc-400 mt-1 tabular-nums">
                          {city.distanceKm} km · {city.tollRoute} · Tarif{' '}
                          <span className="text-amber-300 font-bold">
                            {city.tollFare === 0 ? 'GRATIS' : formatRupiah(city.tollFare)}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1">{city.description}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectGpsCity(city)}
                          className={`min-h-[44px] flex-1 rounded-xl border px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                            isActiveGps
                              ? 'border-sky-400 bg-sky-500 text-zinc-950'
                              : 'border-zinc-700 bg-zinc-950 text-zinc-200 hover:bg-zinc-800'
                          }`}
                        >
                          {isActiveGps ? 'GPS Aktif' : 'Set GPS'}
                        </button>
                        <button
                          type="button"
                          disabled={!enoughToll}
                          onClick={() => onTollFastTravelCity(city)}
                          className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                            enoughToll
                              ? 'bg-amber-500 text-zinc-950 hover:bg-amber-400'
                              : 'cursor-not-allowed bg-zinc-800 text-zinc-500'
                          }`}
                        >
                          <Truck className="h-3.5 w-3.5" />
                          <span>Lewat Tol / Warp</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Footer Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800 bg-zinc-900 px-3.5 py-2 text-[11px] text-zinc-400">
          <span className="tabular-nums">
            Total Lintasan Tol: {lifeSim.tolPassCount}x · Stok Triplek: {lifeSim.triplekStock} lbr · Izin:{' '}
            {lifeSim.permitActive ? 'Resmi OK' : 'Belum'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-xs font-bold text-zinc-200 hover:bg-zinc-800"
          >
            Kembali ke Lapangan
          </button>
        </div>
      </div>
    </div>
  );
};

