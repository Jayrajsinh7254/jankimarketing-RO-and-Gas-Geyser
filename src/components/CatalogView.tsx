import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  Droplets,
  Flame,
  GitCompare,
  GlassWater,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Wrench,
} from 'lucide-react';
import { ONLINE_CHECKOUT_ENABLED } from '../config/storeMode';
import { useLanguage } from '../context/LanguageContext';
import { JANKI_BUSINESS_INFO, lookupPinProfile, PURIFIER_PRODUCTS } from '../data/products';
import { ProductCategory, PurifierProduct, ReviewRecord, ServiceBooking } from '../types/commerce';
import { buildProductInquiryMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { PurifierArtwork } from './PurifierArtwork';

interface CatalogViewProps {
  products?: PurifierProduct[];
  selectedCategory: ProductCategory;
  onSelectCategory: (category: ProductCategory) => void;
  onSelectProduct: (product: PurifierProduct) => void;
  onAddToCart: (product: PurifierProduct) => void;
  onBookService: (serviceType: ServiceBooking['serviceType'], productName?: string) => void;
  onOpenFinder?: () => void;
  compareIds: string[];
  onToggleCompare: (productId: string) => void;
  onGoToCompare: () => void;
  onOpen3D: (productId: string) => void;
  pinCode: string;
  onPinChange: (pin: string) => void;
}

const CATEGORIES: ProductCategory[] = [
  'All Products',
  'RO Purifier',
  'Gas Geyser',
  'Dispenser',
  'Filter Kits',
];

const CATEGORY_TRANSLATION_KEY: Record<ProductCategory, string> = {
  'All Products': 'cat.all',
  'RO Purifier': 'cat.ro',
  'Gas Geyser': 'cat.geyser',
  Dispenser: 'cat.dispenser',
  'Filter Kits': 'cat.kits',
};

export const CatalogView: React.FC<CatalogViewProps> = ({
  products = PURIFIER_PRODUCTS,
  selectedCategory,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  onBookService,
  onOpenFinder,
  compareIds,
  onToggleCompare,
  onGoToCompare,
  onOpen3D,
  pinCode,
  onPinChange,
}) => {
  const { lang, t, formatPrice } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'flow'>('featured');
  const [heroMode, setHeroMode] = useState<'exterior' | 'cutaway' | 'dimensions'>('exterior');
  const [pinChecked, setPinChecked] = useState(true);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [ratingMap, setRatingMap] = useState<Record<string, { avg: number; count: number }>>({});

  useEffect(() => {
    let active = true;
    fetch('/api/reviews')
      .then((res) => (res.ok ? res.json() : []))
      .then((rows: ReviewRecord[]) => {
        if (!active || !Array.isArray(rows)) return;
        const grouped: Record<string, { sum: number; count: number }> = {};
        for (const r of rows) {
          const cur = grouped[r.productId] ?? { sum: 0, count: 0 };
          cur.sum += Number(r.rating || 5);
          cur.count += 1;
          grouped[r.productId] = cur;
        }
        const next: Record<string, { avg: number; count: number }> = {};
        for (const [id, v] of Object.entries(grouped)) {
          next[id] = { avg: Number((v.sum / v.count).toFixed(1)), count: v.count };
        }
        setRatingMap(next);
      })
      .catch(() => {
        // Keep ratings optional if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const flagship = products[0] ?? PURIFIER_PRODUCTS[0];
  const flagshipSavings = Math.max(0, flagship.mrp - flagship.price);
  const pinProfile = useMemo(
    () => lookupPinProfile(pinCode || JANKI_BUSINESS_INFO.defaultPin),
    [pinCode]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((item) => {
      const catMatch = selectedCategory === 'All Products' || item.category === selectedCategory;
      const queryMatch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.subCategory.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q) ||
        item.technologies.some((tech) => tech.toLowerCase().includes(q)) ||
        item.sku.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortBy === 'flow') return [...list].sort((a, b) => b.flowRateLph - a.flowRateLph);
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  const handleQuickAdd = (product: PurifierProduct) => {
    onAddToCart(product);
    setAddedId(product.id);
    window.setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1200);
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinCode.trim().length >= 4) {
      setPinChecked(true);
    }
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('purifier-catalog');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handlePillarJump = (cat: ProductCategory) => {
    onSelectCategory(cat);
    scrollToCatalog();
  };

  const showroomWaUrl = buildWhatsAppUrl(
    `Hello Janki Marketing (Maninagar),\nI need guidance on RO Purifier / Gas Geyser / Water Dispenser for PIN ${pinCode || JANKI_BUSINESS_INFO.defaultPin}.`
  );

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Section: 12-col split */}
      <section className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 pt-6 lg:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Narrative Column */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: 'easeOut' }}
            className="lg:col-span-6 flex flex-col justify-between bg-white border border-[#d6e6f5] rounded-2xl p-6 sm:p-10 shadow-[0_4px_16px_-2px_rgba(10,37,64,0.04)]"
          >
            <div className="space-y-5">
              <p className="text-xs font-tech font-semibold tracking-wider text-[#005baf]">
                {t('hero.kicker')}
              </p>

              <h1
                className="text-[clamp(2.05rem,3.4vw,3.25rem)] font-extrabold text-[#0a2540] leading-[1.12] tracking-[-0.02em]"
                style={{ textWrap: 'balance' }}
              >
                {t('hero.title')}
              </h1>

              <p className="text-base sm:text-lg text-[#404754] leading-relaxed max-w-xl">
                {t('hero.subtitle')}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={scrollToCatalog}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005baf]"
                >
                  <span>{t('hero.explore')}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                {onOpenFinder ? (
                  <button
                    type="button"
                    onClick={onOpenFinder}
                    className="inline-flex items-center justify-center gap-2 h-12 px-5 rounded-lg bg-[#0a2540] hover:bg-[#16385d] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0a2540]"
                  >
                    <Sparkles className="w-4 h-4 text-[#75d1ff]" aria-hidden="true" />
                    <span>{t('hero.smartFinder')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onBookService('Free Home Water Test')}
                    className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-lg bg-[#0a2540] hover:bg-[#16385d] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <Droplets className="w-4 h-4 text-[#75d1ff]" aria-hidden="true" />
                    <span>{t('hero.bookService')}</span>
                  </button>
                )}

                <a
                  href={showroomWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 h-12 px-4 rounded-lg border border-[#00a86b] text-[#007a4d] hover:bg-[#ecfdf5] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-[#00a86b]" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Inline 3-Pillar Quick Switcher Strip */}
            <div className="grid grid-cols-3 gap-3 border-t border-[#d6e6f5] pt-6 mt-8">
              <button
                type="button"
                onClick={() => handlePillarJump('RO Purifier')}
                className="p-3 rounded-xl bg-[#f4f9fd] hover:bg-[#eaf4fc] border border-[#d6e6f5] text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-tech font-bold text-[#005baf]">
                  <Droplets className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>01</span>
                </div>
                <div className="text-sm font-bold text-[#0a2540] mt-1">{t('cat.ro')}</div>
                <div className="text-[11px] text-[#404754]">Domestic &amp; 50 LPH</div>
              </button>

              <button
                type="button"
                onClick={() => handlePillarJump('Gas Geyser')}
                className="p-3 rounded-xl bg-[#f4f9fd] hover:bg-[#eaf4fc] border border-[#d6e6f5] text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-tech font-bold text-[#005baf]">
                  <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>02</span>
                </div>
                <div className="text-sm font-bold text-[#0a2540] mt-1">{t('cat.geyser')}</div>
                <div className="text-[11px] text-[#404754]">6L &amp; 10L LPG/PNG</div>
              </button>

              <button
                type="button"
                onClick={() => handlePillarJump('Dispenser')}
                className="p-3 rounded-xl bg-[#f4f9fd] hover:bg-[#eaf4fc] border border-[#d6e6f5] text-left transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-tech font-bold text-[#005baf]">
                  <GlassWater className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>03</span>
                </div>
                <div className="text-sm font-bold text-[#0a2540] mt-1">{t('cat.dispenser')}</div>
                <div className="text-[11px] text-[#404754]">Hot, Normal &amp; Cold</div>
              </button>
            </div>
          </motion.div>

          {/* Right Flagship Studio Interactive Card */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.06, ease: 'easeOut' }}
            className="lg:col-span-6 card-aquatic rounded-2xl overflow-hidden flex flex-col justify-between"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#d6e6f5] bg-[#f9fcff]">
              <div>
                <span className="text-xs font-tech font-semibold text-[#404754]">
                  FLAGSHIP · {flagship.sku}
                </span>
                <h2 className="text-base font-bold text-[#0a2540]">{flagship.name}</h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#eaf4fc] rounded-lg border border-[#d6e6f5]">
                {(['exterior', 'cutaway', 'dimensions'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setHeroMode(m)}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md capitalize whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      heroMode === m
                        ? 'bg-white text-[#005baf] shadow-xs'
                        : 'text-[#404754] hover:text-[#0a2540]'
                    }`}
                  >
                    {m === 'cutaway' ? '7-Stage' : m === 'dimensions' ? 'Specs' : 'Unit'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 min-h-[270px] flex items-center justify-center">
              <PurifierArtwork kind={flagship.artwork} mode={heroMode} product={flagship} />
            </div>

            <div className="px-6 py-4 border-t border-[#d6e6f5] bg-white flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 text-xs text-[#404754]">
                <span className="font-tech font-semibold text-[#0a2540]">
                  640 ppm → <span className="text-[#00a86b]">28 ppm Out</span>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-tech tabular-nums">
                  {formatPrice(flagship.price)}
                  {flagshipSavings > 0 ? ` (Save ${formatPrice(flagshipSavings)})` : ''}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpen3D(flagship.id)}
                  className="text-xs font-semibold text-[#0a2540] hover:text-[#005baf] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t('btn.inspect3d')}
                </button>
                <button
                  type="button"
                  onClick={() => onSelectProduct(flagship)}
                  className="text-xs font-semibold text-[#005baf] hover:text-[#004d94] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Inspect Full Datasheet</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Full-Width 4-Column Serviceability & Trust Strip below Hero Split */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {/* Interactive PIN Checker */}
          <form
            onSubmit={handlePinSubmit}
            className="card-aquatic rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0a2540] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#005baf]" aria-hidden="true" />
                <span>Service &amp; Water Check</span>
              </span>
              <span className="font-tech text-xs text-[#00a86b] font-semibold">
                {pinChecked ? 'Available' : 'Enter PIN'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={pinCode}
                onChange={(e) => onPinChange(e.target.value)}
                placeholder="380008"
                aria-label="Enter PIN code for Ahmedabad installation check"
                className="flex-1 min-w-0 h-10 px-3 rounded-lg bg-white border border-[#d6e6f5] text-sm font-tech text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
              />
              <button
                type="submit"
                className="h-10 px-3 rounded-lg bg-[#0a2540] hover:bg-[#16385d] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Check
              </button>
            </div>
            <p className="text-xs text-[#404754] truncate">
              {pinProfile.zone} · Avg <span className="font-tech text-[#0a2540]">{pinProfile.avgTds} ppm</span>
            </p>
          </form>

          {/* Trust Module 1 */}
          <div className="card-aquatic rounded-xl p-4 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#eaf4fc] border border-[#d6e6f5] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-[#0a2540]" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0a2540]">Pure Copper Infusion</h3>
              <p className="text-xs text-[#404754] mt-0.5">
                Cu2+ mineral RO guards &amp; oxygen-free copper geyser coils.
              </p>
            </div>
          </div>

          {/* Trust Module 2 */}
          <div className="card-aquatic rounded-xl p-4 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#eaf4fc] border border-[#d6e6f5] flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-[#0a2540]" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0a2540]">LPG / PNG Safety Certified</h3>
              <p className="text-xs text-[#404754] mt-0.5">
                Instant 6L–10L gas geysers with dual solenoid flame lock.
              </p>
            </div>
          </div>

          {/* Trust Module 3 */}
          <div className="card-aquatic rounded-xl p-4 flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-[#eaf4fc] border border-[#d6e6f5] flex items-center justify-center shrink-0">
              <Wrench className="w-5 h-5 text-[#0a2540]" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0a2540]">Same-Day Installation</h3>
              <p className="text-xs text-[#404754] mt-0.5">
                Next slot: <span className="font-medium text-[#005baf]">{pinProfile.technicianWindow}</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Smart Appliance Finder Guided Banner */}
      {onOpenFinder && (
        <section className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12">
          <div className="rounded-2xl bg-gradient-to-r from-[#0a2540] via-[#0d3258] to-[#005baf] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-[0_8px_24px_-6px_rgba(10,37,64,0.22)]">
            <div className="space-y-2 max-w-2xl">
              <p className="font-tech text-[11px] font-bold tracking-wider text-[#75d1ff] uppercase">
                {t('finder.kicker')}
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">
                {t('finder.heading')}
              </h2>
              <p className="text-sm text-[#c4dcff]">{t('finder.sub')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenFinder}
                className="inline-flex items-center gap-2 h-12 px-6 rounded-xl bg-white hover:bg-[#eaf4fc] text-[#0a2540] text-sm font-bold transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#005baf]" aria-hidden="true" />
                <span>{t('finder.cta')}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onBookService('Free Home Water Test')}
                className="inline-flex items-center gap-2 h-12 px-5 rounded-xl border border-white/25 hover:bg-white/10 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>{t('hero.bookService')}</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Catalog Section */}
      <section id="purifier-catalog" className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#d6e6f5] pb-5">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0a2540] tracking-tight">
              {lang === 'gu'
                ? 'RO પ્યુરિફાયર, ગેસ ગીઝર અને વોટર ડિસ્પેન્સર'
                : 'RO Purifiers, Gas Geysers & Dispensers'}
            </h2>
            <p className="text-sm text-[#404754] mt-1">
              {lang === 'gu'
                ? 'કેટેગરી, ફ્લો રેટ અથવા SKU મુજબ શોધો. દરેક મોડેલમાં ફ્રી ઇન્સ્ટોલેશન અને લોકલ વોરંટી સપોર્ટ સામેલ છે.'
                : 'Filter by appliance category, flow rate, or SKU. All showroom INR prices include GST & local warranty support.'}
            </p>
          </div>

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#717785] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search RO, Geyser, Dispenser..."
                aria-label="Search products"
                className="w-full sm:w-64 h-12 pl-10 pr-4 rounded-lg bg-white border border-[#d6e6f5] text-sm text-[#0a2540] placeholder:text-[#717785] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
              />
            </div>

            <div className="relative flex items-center">
              <SlidersHorizontal
                className="w-4 h-4 text-[#404754] absolute left-3.5 pointer-events-none"
                aria-hidden="true"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort products"
                className="h-12 pl-10 pr-8 rounded-lg bg-white border border-[#d6e6f5] text-sm font-medium text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf] cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High (₹)</option>
                <option value="price-desc">Price: High to Low (₹)</option>
                <option value="flow">Highest Flow</option>
              </select>
            </div>
          </div>
        </div>

        {/* Interactive Category Chips + Compare Tray */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter by product category">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectCategory(category)}
                  className={`inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#eaf4fc] border-[1.5px] border-[#005baf] text-[#005baf]'
                      : 'bg-white border border-[#d6e6f5] text-[#0a2540] hover:border-[#0088ff]'
                  }`}
                >
                  {category === 'Gas Geyser' && <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  {category === 'Dispenser' && <GlassWater className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  {(category === 'RO Purifier' || category === 'All Products') && active && (
                    <Droplets className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{t(CATEGORY_TRANSLATION_KEY[category], category)}</span>
                </button>
              );
            })}
          </div>

          {compareIds.length > 0 && (
            <button
              type="button"
              onClick={onGoToCompare}
              className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-[#0a2540] hover:bg-[#16385d] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
            >
              <GitCompare className="w-3.5 h-3.5 text-[#75d1ff]" aria-hidden="true" />
              <span>Compare Selected ({compareIds.length}/3)</span>
            </button>
          )}
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="card-aquatic rounded-2xl p-12 text-center space-y-3">
            <p className="text-base font-bold text-[#0a2540]">No products match your filters.</p>
            <p className="text-sm text-[#404754]">
              Try clearing your search query or switching back to All Products.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('All Products');
                setSearchQuery('');
              }}
              className="h-10 px-5 rounded-lg bg-[#005baf] text-white text-sm font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product, index) => {
              const discountPct =
                product.mrp > product.price
                  ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
                  : 0;
              const isCompared = compareIds.includes(product.id);
              const isJustAdded = addedId === product.id;
              const ratingSummary = ratingMap[product.id];

              const serviceForProduct: ServiceBooking['serviceType'] =
                product.category === 'Gas Geyser'
                  ? 'Gas Geyser Servicing'
                  : product.category === 'Dispenser'
                    ? 'Dispenser Sanitization'
                    : 'Free Home Water Test';

              const serviceBtnLabel =
                product.category === 'RO Purifier' || product.category === 'Filter Kits'
                  ? t('btn.bookDemo')
                  : t('btn.bookInstall');

              const waLink = buildWhatsAppUrl(
                buildProductInquiryMessage({
                  productName: product.name,
                  sku: product.sku,
                  priceInr: product.price,
                  pinCode,
                })
              );

              return (
                <motion.article
                  key={product.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: Math.min(index * 0.03, 0.24) }}
                  className="card-aquatic card-aquatic-interactive rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  {/* Visual Enclosure (clickable to PDP) */}
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="w-full aspect-[4/3] border-b border-[#d6e6f5] overflow-hidden text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#005baf]"
                    aria-label={`View details for ${product.name}`}
                  >
                    <PurifierArtwork kind={product.artwork} product={product} />
                  </button>

                  {/* Card Body — Strict Identical Field Order */}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      {/* 1. Clean unboxed metadata kicker */}
                      <div className="flex items-center justify-between gap-2 text-xs text-[#404754]">
                        <span className="truncate">
                          {product.category} <span aria-hidden="true">·</span> {product.warranty}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {ratingSummary && (
                            <span className="inline-flex items-center gap-1 font-tech text-xs font-bold text-[#0a2540]">
                              <Star className="w-3.5 h-3.5 text-[#f59e0b] fill-[#f59e0b]" aria-hidden="true" />
                              {ratingSummary.avg}
                              <span className="text-[#717785] font-normal">({ratingSummary.count})</span>
                            </span>
                          )}
                          <ShieldCheck className="w-4 h-4 text-[#005baf] shrink-0" aria-hidden="true" />
                        </div>
                      </div>

                      {/* 2. Product Title */}
                      <h3 className="text-lg font-bold text-[#0a2540] leading-snug">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left hover:text-[#005baf] transition-colors cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>

                      {/* 3. Unboxed Technology Line */}
                      <p className="text-xs font-medium text-[#404754]">
                        {product.technologies.join(' · ')}
                      </p>

                      {/* 4. Space Grotesk Performance Stat */}
                      <p className="font-tech text-sm font-bold text-[#005baf] tabular-nums">
                        {product.purityStat} <span className="text-[#717785] font-normal">·</span>{' '}
                        <span className="text-[#0a2540]">
                          {product.flowLabel ?? `${product.flowRateLph} L/hr`}
                        </span>
                      </p>
                    </div>

                    <div className="space-y-4 pt-2 border-t border-[#eaf4fc]">
                      {/* 5. Pricing Row */}
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-tech text-2xl font-bold text-[#0a2540] tabular-nums">
                            {formatPrice(product.price)}
                          </span>
                          {discountPct > 0 && (
                            <>
                              <span className="font-tech text-xs text-[#717785] line-through tabular-nums">
                                {formatPrice(product.mrp)}
                              </span>
                              <span className="font-tech text-xs font-semibold text-[#00a86b] tabular-nums">
                                Save {discountPct}%
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onOpen3D(product.id)}
                            className="text-xs font-semibold text-[#404754] hover:text-[#005baf] whitespace-nowrap cursor-pointer"
                          >
                            3D
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleCompare(product.id)}
                            className={`text-xs font-semibold whitespace-nowrap cursor-pointer ${
                              isCompared ? 'text-[#005baf]' : 'text-[#404754] hover:text-[#0a2540]'
                            }`}
                          >
                            {isCompared ? t('btn.comparing') : t('btn.compare')}
                          </button>
                        </div>
                      </div>

                      {/* 6. Button Row + One-Tap WhatsApp */}
                      <div className="flex items-center gap-2">
                        {ONLINE_CHECKOUT_ENABLED ? (
                          <button
                            type="button"
                            disabled={product.inStock === false}
                            onClick={() => handleQuickAdd(product)}
                            className={`flex-1 h-11 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors flex items-center justify-center gap-1.5 ${
                              product.inStock === false
                                ? 'bg-[#e2e8f0] text-[#64748b] cursor-not-allowed'
                                : isJustAdded
                                  ? 'bg-[#00a86b] text-white cursor-pointer'
                                  : 'bg-[#005baf] hover:bg-[#004d94] text-white cursor-pointer'
                            }`}
                          >
                            {product.inStock === false ? (
                              <span>{t('btn.outOfStock')}</span>
                            ) : isJustAdded ? (
                              <>
                                <Check className="w-4 h-4" aria-hidden="true" />
                                <span>{t('btn.added')}</span>
                              </>
                            ) : (
                              <span>{t('btn.addToCart')}</span>
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectProduct(product)}
                            className="flex-1 h-11 px-3 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold whitespace-nowrap transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <span>
                              {product.inStock === false
                                ? `${t('btn.outOfStock')} · ${t('btn.viewDetails')}`
                                : t('btn.viewDetails')}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => onBookService(serviceForProduct, product.name)}
                          className="h-11 px-3 rounded-lg border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
                        >
                          {serviceBtnLabel}
                        </button>

                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Ask about ${product.name} on WhatsApp`}
                          aria-label={`Ask about ${product.name} on WhatsApp`}
                          className="h-11 w-11 rounded-lg border border-[#00a86b]/40 bg-[#ecfdf5] hover:bg-[#d1fae5] text-[#007a4d] flex items-center justify-center shrink-0 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4 text-[#00a86b]" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
