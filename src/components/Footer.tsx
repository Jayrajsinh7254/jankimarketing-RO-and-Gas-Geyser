import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { JANKI_BUSINESS_INFO } from '../data/products';
import { AppScreen, ProductCategory, ServiceBooking } from '../types/commerce';
import { buildWhatsAppUrl } from '../utils/whatsapp';

interface FooterProps {
  onNavigate: (screen: AppScreen) => void;
  onSelectCategory: (category: ProductCategory) => void;
  onBookService: (serviceType: ServiceBooking['serviceType']) => void;
  onOpenFinder?: () => void;
  pinCode: string;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onSelectCategory,
  onBookService,
  onOpenFinder,
  pinCode,
}) => {
  const { lang, t } = useLanguage();
  const [contactInput, setContactInput] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const whatsappUrl = buildWhatsAppUrl(
    `Hello Janki Marketing (Maninagar),\nI would like showroom pricing & technician info for PIN ${pinCode || JANKI_BUSINESS_INFO.defaultPin}.`
  );

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactInput.trim() || submitting) return;
    setSubmitting(true);
    try {
      await fetch('/api/care-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact: contactInput.trim(),
          pinCode: pinCode || JANKI_BUSINESS_INFO.defaultPin,
        }),
      });
      setSubscribed(true);
      setContactInput('');
    } catch {
      setSubscribed(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="no-print relative bg-[#0a2540] text-white border-t-[3px] border-[#0088ff] overflow-hidden">
      {/* Subtle aquatic top-right radial glow */}
      <div
        className="pointer-events-none absolute -top-36 -right-24 w-96 h-96 rounded-full bg-[#0088ff]/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 pt-12 pb-8 space-y-10">
        {/* Top Row: Brand Plaque + Filter Care Reminder Signup */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8 pb-10 border-b border-white/12">
          <div className="space-y-4 max-w-md">
            <div className="inline-flex items-center bg-white rounded-xl px-4 py-2.5 shadow-sm">
              <img
                src="/assets/aistudio/Janki_Marketing_Branding_Showcase_f8ea5b52.png"
                alt="Janki Marketing — Pure Water. Better Living."
                referrerPolicy="no-referrer"
                className="h-10 w-auto object-contain"
              />
            </div>
            <p className="text-sm text-[#c4dcff] leading-relaxed">
              {lang === 'gu'
                ? `મણિનગરનો ${JANKI_BUSINESS_INFO.yearsEstablished} વિશ્વાસપાત્ર શોરૂમ — RO વોટર પ્યુરિફાયર, ઇન્સ્ટન્ટ ગેસ ગીઝર અને હોટ/કોલ્ડ વોટર ડિસ્પેન્સર સેલ્સ અને સેમ-ડે હોમ સર્વિસ.`
                : `Maninagar’s trusted showroom and service hub for RO Water Purifiers, Instant Gas Geysers, and Hot/Cold Water Dispensers—backed by ${JANKI_BUSINESS_INFO.yearsEstablished} of local expertise.`}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>{t('hero.whatsapp')}</span>
              </a>
              {onOpenFinder && (
                <button
                  type="button"
                  onClick={onOpenFinder}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-white/10 hover:bg-white/15 text-[#c4dcff] text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#75d1ff]" aria-hidden="true" />
                  <span>{t('hero.smartFinder')}</span>
                </button>
              )}
            </div>
          </div>

          <div className="w-full lg:max-w-md bg-[#113152] border border-white/15 rounded-2xl p-5 space-y-3">
            <div>
              <h2 className="text-sm font-bold text-white">
                {lang === 'gu'
                  ? 'ફિલ્ટર કેર અને ગીઝર સર્વિસ રિમાઇન્ડર'
                  : 'Filter Care & Seasonal Geyser Reminders'}
              </h2>
              <p className="text-xs text-[#b0c8eb] mt-0.5">
                {lang === 'gu'
                  ? 'કાર્ટ્રિજ બદલવાની યાદ, ફ્રી હોમ TDS ચેક અને વાર્ષિક સર્વિસ એલર્ટ મેળવો.'
                  : 'Receive cartridge swap alerts, free home TDS checks, and annual service checkups.'}
              </p>
            </div>

            {subscribed ? (
              <div className="flex items-center gap-2 text-xs font-semibold text-[#75d1ff] bg-[#0a2540]/70 border border-[#00c2ff]/30 rounded-lg px-3.5 py-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#00c2ff] shrink-0" aria-hidden="true" />
                <span>Subscribed. Your local care reminder is active.</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={contactInput}
                  onChange={(e) => setContactInput(e.target.value)}
                  placeholder="Email or mobile number"
                  aria-label="Email or mobile number for water care reminders"
                  className="flex-1 h-11 px-3.5 rounded-lg bg-[#0a2540] border border-white/20 text-sm text-white placeholder:text-[#9bb6d8] focus:outline-none focus:ring-2 focus:ring-[#00c2ff]"
                />
                <button
                  type="submit"
                  className="h-11 px-5 rounded-lg bg-[#0074db] hover:bg-[#0088ff] text-white text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>Subscribe</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Middle 4-Column Architectural Directory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Column 1: Core Product Lines */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-tech font-bold tracking-wider text-[#75d1ff] uppercase">
              Product Pillars
            </h3>
            <ul className="space-y-2.5 text-sm text-[#d2e4ff]">
              {(
                [
                  { id: 'RO Purifier', label: `1. ${t('cat.ro')}` },
                  { id: 'Gas Geyser', label: `2. ${t('cat.geyser')}` },
                  { id: 'Dispenser', label: `3. ${t('cat.dispenser')}` },
                  { id: 'Filter Kits', label: t('cat.kits') },
                  { id: 'All Products', label: t('cat.all') },
                ] as { id: ProductCategory; label: string }[]
              ).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className="hover:text-white hover:translate-x-0.5 transition-all cursor-pointer text-left"
                  >
                    {cat.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Explore & Lab */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-tech font-bold tracking-wider text-[#75d1ff] uppercase">
              Studio &amp; Customer Hub
            </h3>
            <ul className="space-y-2.5 text-sm text-[#d2e4ff]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('portal')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  {t('nav.portal')} (Orders &amp; AMC)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Interactive 3D Studio
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('compare')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Compare Models Side-by-Side
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('lab')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Water Purity Lab &amp; TDS Assay
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  About &amp; Showroom Map
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Installation & Care */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-tech font-bold tracking-wider text-[#75d1ff] uppercase">
              Doorstep Services
            </h3>
            <ul className="space-y-2.5 text-sm text-[#d2e4ff]">
              <li>
                <button
                  type="button"
                  onClick={() => onBookService('Free Home Water Test')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Free Home TDS Water Test
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onBookService('Filter Replacement')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  RO Filter &amp; Membrane Swap
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onBookService('Gas Geyser Servicing')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Gas Geyser Ignition &amp; Burner Care
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onBookService('Dispenser Sanitization')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Dispenser Descaling &amp; Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onBookService('AMC Care Plan')}
                  className="hover:text-white transition-colors cursor-pointer text-left"
                >
                  Annual Maintenance Plan (₹1,999/yr)
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Maninagar Showroom & Contact */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-tech font-bold tracking-wider text-[#75d1ff] uppercase">
              Maninagar Showroom
            </h3>
            <ul className="space-y-3 text-sm text-[#d2e4ff]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#75d1ff] shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-xs leading-relaxed">
                  {JANKI_BUSINESS_INFO.shortAddress}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-[#75d1ff] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="font-tech text-xs space-y-0.5">
                  <div>{JANKI_BUSINESS_INFO.landline}</div>
                  <div>{JANKI_BUSINESS_INFO.phones[0]}</div>
                  <div>{JANKI_BUSINESS_INFO.phones[1]}</div>
                </div>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#75d1ff] shrink-0" aria-hidden="true" />
                <span className="text-xs">{JANKI_BUSINESS_INFO.hours}</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Certification Strip */}
        <div className="pt-6 border-t border-white/12 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#9bb6d8]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#75d1ff] shrink-0" aria-hidden="true" />
            <span>
              © {new Date().getFullYear()} Janki Marketing · GSTIN {JANKI_BUSINESS_INFO.gstin} · Maninagar, Ahmedabad.
            </span>
          </div>

          <div className="font-tech text-[11px] tracking-wide text-[#b0c8eb]">
            RO PURIFIERS · GAS GEYSERS · WATER DISPENSERS · ACTIVE PIN {pinCode || JANKI_BUSINESS_INFO.defaultPin}
          </div>
        </div>
      </div>
    </footer>
  );
};
