import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Droplets,
  Flame,
  GlassWater,
  MessageCircle,
  Sparkles,
  X,
} from 'lucide-react';
import { ONLINE_CHECKOUT_ENABLED } from '../config/storeMode';
import { useLanguage } from '../context/LanguageContext';
import { PurifierProduct } from '../types/commerce';
import { buildProductInquiryMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { PurifierArtwork } from './PurifierArtwork';

interface SmartFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: PurifierProduct[];
  pinCode: string;
  onSelectProduct: (product: PurifierProduct) => void;
  onAddToCart: (product: PurifierProduct) => void;
  onOpen3D: (productId: string) => void;
}

type FinderCategory = 'RO Purifier' | 'Gas Geyser' | 'Dispenser';

export const SmartFinderModal: React.FC<SmartFinderModalProps> = ({
  isOpen,
  onClose,
  products,
  pinCode,
  onSelectProduct,
  onAddToCart,
  onOpen3D,
}) => {
  const { lang, formatPrice } = useLanguage();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [category, setCategory] = useState<FinderCategory>('RO Purifier');
  const [condition, setCondition] = useState<string>('mixed');
  const [priority, setPriority] = useState<string>('copper');
  const [addedId, setAddedId] = useState<string | null>(null);

  const resetAndClose = () => {
    setStep(1);
    onClose();
  };

  const handleSelectCategory = (cat: FinderCategory) => {
    setCategory(cat);
    if (cat === 'RO Purifier') {
      setCondition('mixed');
      setPriority('copper');
    } else if (cat === 'Gas Geyser') {
      setCondition('single-bath');
      setPriority('lpg');
    } else {
      setCondition('office-clinic');
      setPriority('cabinet');
    }
    setStep(2);
  };

  const recommendations = useMemo(() => {
    const pool = products.filter((p) => p.category === category);
    if (pool.length === 0) return [];

    const scored = pool.map((p) => {
      let score = 50;
      const reasons: string[] = [];

      if (category === 'RO Purifier') {
        if (condition === 'municipal' && p.maxInputTds <= 400) {
          score += 45;
          reasons.push('Engineered for low-TDS AMC / Narmada municipal water with zero drain waste.');
        } else if (condition === 'borewell' && p.maxInputTds >= 1800) {
          score += 35;
          reasons.push(`Handles high-TDS Ahmedabad borewell water up to ${p.maxInputTds} ppm.`);
        } else if (condition === 'mixed' && p.tdsReductionPct >= 90) {
          score += 28;
          reasons.push('Auto-balances mixed society tank & municipal TDS with smart mineral control.');
        }

        if (priority === 'copper' && p.features.copperInfusion) {
          score += 30;
          reasons.push('Infuses pure antimicrobial Copper (Cu2+) ions into every glass.');
        } else if (priority === 'undersink' && p.artwork === 'under-sink') {
          score += 42;
          reasons.push('Slim tankless under-counter installation keeps your modular kitchen uncluttered.');
        } else if (priority === 'alkaline' && p.features.alkalineBoost) {
          score += 42;
          reasons.push('Delivers antioxidant pH 8.5–9.5 alkaline hydration with negative ORP.');
        } else if (priority === 'commercial' && p.flowRateLph >= 45) {
          score += 45;
          reasons.push('High-duty 50 LPH flow built for clinics, shops, and busy offices.');
        }
      } else if (category === 'Gas Geyser') {
        if (condition === 'multi-bath' && p.flowRateLph >= 500) {
          score += 40;
          reasons.push('High-flow 10 L/min copper heat exchanger serves simultaneous bathroom & tap loads.');
        } else if (condition === 'single-bath' && p.flowRateLph <= 400) {
          score += 35;
          reasons.push('Compact 6 L/min burner heats water instantaneously with minimal gas consumption.');
        }
        if (priority === 'png') {
          score += 15;
          reasons.push('Available with factory-calibrated Adani PNG piped natural gas jet option.');
        } else if (priority === 'low-pressure') {
          score += p.flowRateLph >= 500 ? 28 : 18;
          reasons.push('Ultra-low pressure startup valve works smoothly on top-floor overhead tanks.');
        }
      } else if (category === 'Dispenser') {
        if (condition === 'office-clinic' && p.tankCapacityL >= 15) {
          score += 40;
          reasons.push('Floor-standing 3-tap design with 18L refrigerated cabinet for clinics & teams.');
        } else if (condition === 'compact-home' && p.tankCapacityL < 15) {
          score += 40;
          reasons.push('Space-saving countertop footprint fits neatly on kitchen counters or desks.');
        }
        if (priority === 'ro-link') {
          score += 15;
          reasons.push('Supports direct RO pipeline float-valve link so you never lift 20L water jars.');
        }
      }

      if (reasons.length === 0) {
        reasons.push(p.highlights[0] ?? p.shortDesc);
      }

      return { product: p, score, reason: reasons.slice(0, 2).join(' ') };
    });

    return scored.sort((a, b) => b.score - a.score).slice(0, 2);
  }, [products, category, condition, priority]);

  if (!isOpen) return null;

  const step2Options =
    category === 'RO Purifier'
      ? [
          {
            id: 'municipal',
            label: lang === 'gu' ? 'AMC / નર્મદા મ્યુનિસિપલ (< 300 TDS)' : 'AMC / Narmada Municipal (< 300 TDS)',
            desc: 'Soft treated pipeline water — preserve natural minerals with zero wastage.',
          },
          {
            id: 'mixed',
            label: lang === 'gu' ? 'સોસાયટી ટાંકી / મિક્સ પાણી (300–800 TDS)' : 'Mixed Society Tank Supply (300–800 TDS)',
            desc: 'Common across Maninagar, Kankaria, Khokhra & Ghodasar apartments.',
          },
          {
            id: 'borewell',
            label: lang === 'gu' ? 'બોરવેલ હાર્ડ વોટર (800+ TDS)' : 'Hard Borewell Water (800–2,000+ TDS)',
            desc: 'High dissolved salts requiring high-rejection TFC RO membrane.',
          },
        ]
      : category === 'Gas Geyser'
        ? [
            {
              id: 'single-bath',
              label: lang === 'gu' ? '૧ બાથરૂમ / કિચન (6 L/min)' : 'Single Bathroom / Kitchen (6 L/min)',
              desc: 'Instant hot water for bucket bath or standard shower point.',
            },
            {
              id: 'multi-bath',
              label: lang === 'gu' ? 'મલ્ટી-પોઇન્ટ / રેઈન શાવર (10 L/min)' : 'Multi-Point / High-Flow Shower (10 L/min)',
              desc: 'Heavy-gauge 1.8 kg copper coil for simultaneous hot outlets.',
            },
          ]
        : [
            {
              id: 'office-clinic',
              label: lang === 'gu' ? 'ઓફિસ / ક્લિનિક / શોરૂમ (ફ્લોર-સ્ટેન્ડિંગ)' : 'Office, Clinic or Showroom (Floor-Standing)',
              desc: 'High daily footfall with chilled 8°C + piping hot 90°C water & cabinet.',
            },
            {
              id: 'compact-home',
              label: lang === 'gu' ? 'ઘરનું કિચન / કેબિન (ટેબલટોપ)' : 'Home Countertop or Executive Cabin (Tabletop)',
              desc: 'Compact brushed steel footprint with quiet compressor cooling.',
            },
          ];

  const step3Options =
    category === 'RO Purifier'
      ? [
          { id: 'copper', label: 'Pure Copper + UV-C Wall-Mount', desc: 'Best all-rounder for 3–6 member families.' },
          { id: 'undersink', label: 'Hidden Under-Sink Tankless RO', desc: 'Zero counter clutter in modern modular kitchens.' },
          { id: 'alkaline', label: 'Alkaline Ionizer (pH 8.5–9.5)', desc: 'Antioxidant negative-ORP wellness hydration.' },
          { id: 'commercial', label: 'Commercial Office / Clinic (50 LPH)', desc: 'Continuous high-volume purified water for 30–150 people.' },
        ]
      : category === 'Gas Geyser'
        ? [
            { id: 'lpg', label: 'LPG Gas Cylinder Ready', desc: 'Standard domestic cylinder connection with auto cut-off.' },
            { id: 'png', label: 'Adani Piped Natural Gas (PNG)', desc: 'Pre-tuned PNG jet calibration by Maninagar technicians.' },
            { id: 'low-pressure', label: 'Top-Floor Low Water Pressure', desc: 'Zero-bar startup sensor for flats below overhead tanks.' },
          ]
        : [
            { id: 'cabinet', label: '18L Lower Cooling Cabinet', desc: 'Store cups, milk bottles, or beverages chilled below.' },
            { id: 'ro-link', label: 'Direct RO Pipeline Auto-Fill', desc: 'No lifting heavy 20L water jars—connect directly to RO.' },
          ];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0a2540]/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Smart Appliance Finder"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 10 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-[#d6e6f5] rounded-2xl shadow-[0_24px_48px_-12px_rgba(10,37,64,0.22)] flex flex-col"
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#d6e6f5] bg-[#f9fcff] flex items-center justify-between gap-4 sticky top-0 z-10">
          <div>
            <p className="font-tech text-[11px] font-bold text-[#005baf] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Smart Appliance Finder · Step {Math.min(step, 3)} of 3</span>
            </p>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0a2540] mt-0.5">
              {step === 1 && (lang === 'gu' ? 'તમે કયું એપ્લાયન્સ શોધી રહ્યા છો?' : 'Which appliance are you shopping for?')}
              {step === 2 && (lang === 'gu' ? 'તમારા ઘરની પરિસ્થિતિ પસંદ કરો' : 'Tell us your water or usage condition')}
              {step === 3 && (lang === 'gu' ? 'તમારી મુખ્ય જરૂરિયાત શું છે?' : 'What is your top priority?')}
              {step === 4 && (lang === 'gu' ? 'તમારા માટે શ્રેષ્ઠ ભલામણો' : 'Your Personalized Showroom Match')}
            </h2>
          </div>

          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close appliance finder"
            className="p-2 rounded-lg hover:bg-[#eaf4fc] text-[#404754] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-[#eaf4fc] w-full">
          <div
            className="h-full bg-[#005baf] transition-all duration-200"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        {/* Body */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.16 }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-4"
              >
                {(
                  [
                    {
                      id: 'RO Purifier',
                      title: 'RO Water Purifier',
                      sub: 'Copper, UV-C, Tankless & Alkaline',
                      icon: <Droplets className="w-6 h-6 text-[#005baf]" />,
                    },
                    {
                      id: 'Gas Geyser',
                      title: 'Instant Gas Geyser',
                      sub: '6L & 10L LPG / Adani PNG Heaters',
                      icon: <Flame className="w-6 h-6 text-[#005baf]" />,
                    },
                    {
                      id: 'Dispenser',
                      title: 'Water Dispenser',
                      sub: 'Hot, Normal & Cold Floor/Tabletop',
                      icon: <GlassWater className="w-6 h-6 text-[#005baf]" />,
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectCategory(item.id)}
                    className="p-5 rounded-2xl border border-[#d6e6f5] bg-[#f9fcff] hover:bg-[#eaf4fc] hover:border-[#005baf] text-left space-y-3 transition-all cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-xl bg-white border border-[#d6e6f5] flex items-center justify-center">
                      {item.icon}
                    </div>
                    <div>
                      <div className="text-base font-bold text-[#0a2540]">{item.title}</div>
                      <div className="text-xs text-[#404754] mt-1 leading-relaxed">{item.sub}</div>
                    </div>
                  </button>
                ))}
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.16 }}
                className="space-y-3"
              >
                {step2Options.map((opt) => {
                  const active = condition === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setCondition(opt.id);
                        setStep(3);
                      }}
                      className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-4 ${
                        active
                          ? 'bg-[#eaf4fc] border-[#005baf]'
                          : 'bg-white border-[#d6e6f5] hover:border-[#0088ff]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-[#0a2540]">{opt.label}</div>
                        <div className="text-xs text-[#404754] mt-0.5">{opt.desc}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#005baf] shrink-0" />
                    </button>
                  );
                })}
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.16 }}
                className="space-y-3"
              >
                {step3Options.map((opt) => {
                  const active = priority === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setPriority(opt.id);
                        setStep(4);
                      }}
                      className={`w-full p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-4 ${
                        active
                          ? 'bg-[#eaf4fc] border-[#005baf]'
                          : 'bg-white border-[#d6e6f5] hover:border-[#0088ff]'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-[#0a2540]">{opt.label}</div>
                        <div className="text-xs text-[#404754] mt-0.5">{opt.desc}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#005baf] shrink-0" />
                    </button>
                  );
                })}
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.18 }}
                className="space-y-4"
              >
                {recommendations.map(({ product, reason }, index) => {
                  const waHref = buildWhatsAppUrl(
                    buildProductInquiryMessage({
                      productName: product.name,
                      sku: product.sku,
                      priceInr: product.price,
                      pinCode,
                    })
                  );
                  const isJustAdded = addedId === product.id;

                  return (
                    <div
                      key={product.id}
                      className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row gap-4 ${
                        index === 0
                          ? 'bg-[#f4f9fd] border-[#005baf]'
                          : 'bg-white border-[#d6e6f5]'
                      }`}
                    >
                      <div className="w-full sm:w-36 h-32 rounded-xl border border-[#d6e6f5] overflow-hidden shrink-0 bg-white">
                        <PurifierArtwork kind={product.artwork} product={product} />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-tech text-[11px] font-bold text-[#005baf] uppercase tracking-wider">
                            {index === 0 ? '★ Top Match for Your Home' : 'Strong Alternative'} · {product.sku}
                          </span>
                          <span className="font-tech text-lg font-bold text-[#0a2540] tabular-nums">
                            {formatPrice(product.price)}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-[#0a2540]">{product.name}</h3>
                        <p className="text-xs text-[#404754] leading-relaxed">{reason}</p>

                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          {ONLINE_CHECKOUT_ENABLED ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  onAddToCart(product);
                                  setAddedId(product.id);
                                  window.setTimeout(() => setAddedId(null), 1200);
                                }}
                                className={`h-9 px-4 rounded-lg text-xs font-semibold text-white cursor-pointer inline-flex items-center gap-1.5 ${
                                  isJustAdded ? 'bg-[#00a86b]' : 'bg-[#005baf] hover:bg-[#004d94]'
                                }`}
                              >
                                {isJustAdded ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Added</span>
                                  </>
                                ) : (
                                  <span>Add to Cart</span>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  resetAndClose();
                                  onSelectProduct(product);
                                }}
                                className="h-9 px-3.5 rounded-lg border border-[#d6e6f5] bg-white hover:border-[#005baf] text-xs font-semibold text-[#0a2540] cursor-pointer"
                              >
                                Full Specs
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                resetAndClose();
                                onSelectProduct(product);
                              }}
                              className="h-9 px-4 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-xs font-semibold text-white cursor-pointer"
                            >
                              View Full Specs
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              resetAndClose();
                              onOpen3D(product.id);
                            }}
                            className="h-9 px-3.5 rounded-lg border border-[#d6e6f5] bg-white hover:border-[#005baf] text-xs font-semibold text-[#005baf] cursor-pointer"
                          >
                            3D View
                          </button>

                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-9 px-3.5 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Controls */}
        <div className="px-6 py-4 border-t border-[#d6e6f5] bg-[#f9fcff] flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : 1))}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005baf] hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous Step</span>
            </button>
          ) : (
            <span className="text-xs text-[#717785]">Maninagar Engineer-Calibrated Selector</span>
          )}

          {step === 4 && (
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-xs font-semibold text-[#404754] hover:text-[#0a2540] cursor-pointer"
            >
              Start Over
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
};
