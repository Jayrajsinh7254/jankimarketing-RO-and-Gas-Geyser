import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  GlassWater,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
  Wrench,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { JANKI_BUSINESS_INFO } from '../data/products';
import { AppScreen, ProductCategory, ServiceBooking } from '../types/commerce';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { ShowroomMapPanel } from './ShowroomMapPanel';

interface AboutViewProps {
  onSelectPillar: (category: ProductCategory) => void;
  onBookService: (serviceType: ServiceBooking['serviceType']) => void;
  onNavigate: (screen: AppScreen) => void;
  pinCode?: string;
  onPinChange?: (pin: string) => void;
}

export const AboutView: React.FC<AboutViewProps> = ({
  onSelectPillar,
  onBookService,
  onNavigate,
  pinCode = JANKI_BUSINESS_INFO.defaultPin,
  onPinChange,
}) => {
  const { lang } = useLanguage();

  const showroomWaUrl = buildWhatsAppUrl(
    'Hello Janki Marketing (Maninagar),\nI would like to visit your Daxini Society showroom for an RO / Gas Geyser / Dispenser demo.'
  );

  const pillars: {
    number: string;
    category: Exclude<ProductCategory, 'All Products'>;
    title: string;
    subtitle: string;
    description: string;
    highlights: string[];
    imageUrl: string;
    icon: React.ReactNode;
  }[] = [
    {
      number: '01',
      category: 'RO Purifier',
      title: 'RO Water Purifiers',
      subtitle: 'Domestic, Under-Sink, Alkaline & Commercial',
      description:
        'Authorized sales, multi-stage RO + UV + Copper systems, and genuine spare-part servicing engineered for high-TDS borewell and municipal supply across Maninagar & Ahmedabad.',
      highlights: [
        '7-Stage RO + UV-C + Copper & 8-Stage Alkaline Ionizers',
        '50 LPH Commercial Skids for clinics, schools, and offices',
        'Genuine TFC membranes, sediment filters & TDS calibration',
      ],
      imageUrl: '/src/assets/images/product_apex_ro_1794817506785.jpg',
      icon: <Droplets className="w-5 h-5 text-[#005baf]" aria-hidden="true" />,
    },
    {
      number: '02',
      category: 'Gas Geyser',
      title: 'Instant Gas Geysers',
      subtitle: '6L, 8L & 10L LPG / PNG Water Heaters',
      description:
        'Energy-saving instant gas water heaters with heavy oxygen-free copper heat exchangers, zero-pressure ignition, and multi-layer flame failure safety locks.',
      highlights: [
        'Compatible with LPG Cylinders and Piped Natural Gas (PNG)',
        'Digital temperature readout & Summer/Winter burner control',
        '20-minute thermal cut-off & overheat anti-dry protection',
      ],
      imageUrl: '/src/assets/images/product_gas_geyser_6l_1794822803311.jpg',
      icon: <Flame className="w-5 h-5 text-[#005baf]" aria-hidden="true" />,
    },
    {
      number: '03',
      category: 'Dispenser',
      title: 'Water Dispensers & Coolers',
      subtitle: 'Floor-Standing 3-Tap & Tabletop Units',
      description:
        'Hygienic SS304 hot, normal, and chilled water dispensers built for homes, medical clinics, retail showrooms, and corporate offices.',
      highlights: [
        'Child-lock hot water tap (90°C) & fast compressor cooling (8°C)',
        'Floor-standing models with 18L lower cooling cabinet',
        'Supports 20L jars or direct RO pipeline float-valve feed',
      ],
      imageUrl: '/src/assets/images/product_water_dispenser_floor_1794822804133.jpg',
      icon: <GlassWater className="w-5 h-5 text-[#005baf]" aria-hidden="true" />,
    },
  ];

  return (
    <div className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-12">
      {/* Top Heritage Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#d6e6f5] rounded-2xl p-6 sm:p-10 flex flex-col justify-between shadow-[0_4px_16px_-2px_rgba(10,37,64,0.04)]">
          <div className="space-y-4">
            <p className="text-xs font-tech font-semibold tracking-wider text-[#005baf] uppercase">
              {lang === 'gu'
                ? 'જાનકી માર્કેટિંગ વિશે · મણિનગર, અમદાવાદ'
                : 'ABOUT JANKI MARKETING · MANINAGAR, AHMEDABAD'}
            </p>
            <h1
              className="text-3xl sm:text-4xl font-extrabold text-[#0a2540] leading-tight tracking-[-0.02em]"
              style={{ textWrap: 'balance' }}
            >
              {lang === 'gu'
                ? 'અમદાવાદમાં ૨૦+ વર્ષથી શુદ્ધ પાણી અને હોમ યુટિલિટીનો વિશ્વાસપાત્ર શોરૂમ.'
                : 'Over two decades of trusted water & home utility engineering in Ahmedabad.'}
            </h1>
            <p className="text-base text-[#404754] leading-relaxed">
              Located in the heart of Daxini Society, Maninagar, <strong className="text-[#0a2540]">Janki Marketing</strong> is a dedicated appliance showroom and certified service hub specializing in <strong className="text-[#0a2540]">RO Water Purifiers</strong>, <strong className="text-[#0a2540]">Instant Gas Geysers</strong>, and <strong className="text-[#0a2540]">Water Dispensers</strong>.
            </p>
            <p className="text-sm text-[#404754] leading-relaxed">
              Whether a family needs hard borewell TDS balanced to crisp mineral purity, an apartment requires zero-pressure LPG/PNG hot water, or an office needs a 3-tap stainless water dispenser, our local technicians deliver same-day installation and sealed OEM spares with GST billing.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-[#d6e6f5] pt-6 mt-8">
            <div>
              <div className="font-tech text-2xl font-bold text-[#005baf] tabular-nums">
                {JANKI_BUSINESS_INFO.yearsEstablished}
              </div>
              <div className="text-xs text-[#404754] mt-0.5">Maninagar Heritage</div>
            </div>
            <div>
              <div className="font-tech text-2xl font-bold text-[#0a2540] tabular-nums flex items-center gap-1.5">
                <span>{JANKI_BUSINESS_INFO.rating} / 5</span>
                <Star className="w-4 h-4 text-[#005baf] fill-[#005baf]" aria-hidden="true" />
              </div>
              <div className="text-xs text-[#404754] mt-0.5">Verified Local Rating</div>
            </div>
            <div>
              <div className="font-tech text-2xl font-bold text-[#00a86b] tabular-nums">
                Same-Day
              </div>
              <div className="text-xs text-[#404754] mt-0.5">Technician Dispatch</div>
            </div>
          </div>
        </div>

        {/* Showroom & Direct Contact Card */}
        <aside className="lg:col-span-5 bg-[#0a2540] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
          <div
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#0088ff]/20 blur-3xl"
            aria-hidden="true"
          />
          <div className="relative space-y-5">
            <div className="inline-flex items-center bg-white rounded-xl px-4 py-2.5">
              <img
                src="/assets/aistudio/Janki_Marketing_Branding_Showcase_f8ea5b52.png"
                alt="Janki Marketing — Pure Water. Better Living."
                referrerPolicy="no-referrer"
                className="h-9 w-auto object-contain"
              />
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">Maninagar Showroom &amp; Service Desk</h2>
              <p className="text-xs text-[#b0c8eb] mt-0.5">
                Walk-in product demos, spare cartridges &amp; GST-invoiced service support
              </p>
            </div>

            <div className="space-y-3.5 text-sm text-[#d2e4ff] pt-2 border-t border-white/15">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#75d1ff] shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <div className="font-semibold text-white">{JANKI_BUSINESS_INFO.addressLine1}</div>
                  <div className="text-xs text-[#b0c8eb]">{JANKI_BUSINESS_INFO.addressLine2}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#75d1ff] shrink-0 mt-1" aria-hidden="true" />
                <div className="font-tech text-xs space-y-1">
                  <div>
                    <span className="text-[#9bb6d8]">Landline:</span>{' '}
                    <a href="tel:07925461309" className="text-white font-semibold hover:underline">
                      {JANKI_BUSINESS_INFO.landline}
                    </a>
                  </div>
                  <div>
                    <span className="text-[#9bb6d8]">Mobile:</span>{' '}
                    <a href="tel:+919426391638" className="text-white font-semibold hover:underline">
                      {JANKI_BUSINESS_INFO.phones[0]}
                    </a>{' '}
                    <span className="text-[#9bb6d8]">/</span>{' '}
                    <a href="tel:+919377791638" className="text-white font-semibold hover:underline">
                      {JANKI_BUSINESS_INFO.phones[1]}
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#75d1ff] shrink-0" aria-hidden="true" />
                <span className="text-xs font-medium">{JANKI_BUSINESS_INFO.hours}</span>
              </div>

              <div className="text-[11px] font-tech text-[#9bb6d8] pt-1">
                GSTIN: <span className="text-white font-semibold">{JANKI_BUSINESS_INFO.gstin}</span>
              </div>
            </div>
          </div>

          <div className="relative space-y-2.5 pt-6 mt-6 border-t border-white/15">
            <a
              href={showroomWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 px-4 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp Maninagar Showroom</span>
            </a>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onBookService('Free Home Water Test')}
                className="h-10 px-4 rounded-lg bg-[#0074db] hover:bg-[#0088ff] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Book Service</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectPillar('All Products')}
                className="h-10 px-4 rounded-lg bg-white text-[#0a2540] hover:bg-[#eaf4fc] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>View Catalog</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      </section>

      {/* Live Interactive Google Maps Maninagar Showroom & Service Coverage */}
      <ShowroomMapPanel pinCode={pinCode} onPinChange={onPinChange} />

      {/* Three Core Appliance Pillars */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#d6e6f5] pb-4">
          <div>
            <p className="text-xs font-tech font-semibold text-[#005baf] uppercase tracking-wider">
              OUR THREE SPECIALTIES
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0a2540] tracking-tight mt-1">
              RO Purifiers, Gas Geysers &amp; Water Dispensers
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className="text-xs font-semibold text-[#005baf] hover:text-[#004d94] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Open Interactive Water Purity Lab</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {pillars.map((pillar) => (
            <article
              key={pillar.category}
              className="card-aquatic card-aquatic-interactive rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] border-b border-[#d6e6f5] bg-[#e7f2fa] overflow-hidden">
                  <img
                    src={pillar.imageUrl}
                    alt={pillar.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-tech text-xs font-bold text-[#005baf]">
                      PILLAR {pillar.number} · {pillar.category.toUpperCase()}
                    </span>
                    {pillar.icon}
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-[#0a2540]">{pillar.title}</h3>
                    <p className="text-xs font-semibold text-[#404754] mt-0.5">{pillar.subtitle}</p>
                  </div>

                  <p className="text-sm text-[#404754] leading-relaxed">{pillar.description}</p>

                  <ul className="space-y-2 pt-2 border-t border-[#eaf4fc]">
                    {pillar.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-[#404754]">
                        <CheckCircle2
                          className="w-4 h-4 text-[#00a86b] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-6 pt-0">
                <button
                  type="button"
                  onClick={() => onSelectPillar(pillar.category)}
                  className="w-full h-11 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>Browse {pillar.category}s</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Why Families Trust Janki Marketing */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="card-aquatic rounded-2xl p-6 space-y-2.5">
          <Award className="w-6 h-6 text-[#005baf]" aria-hidden="true" />
          <h3 className="text-base font-bold text-[#0a2540]">Multi-Brand &amp; OEM Parts</h3>
          <p className="text-xs text-[#404754] leading-relaxed">
            Stocked with sealed TFC membranes, copper mineralizers, gas geyser brass valves, and SS304 dispenser taps—ready for immediate replacement.
          </p>
        </div>

        <div className="card-aquatic rounded-2xl p-6 space-y-2.5">
          <ShieldCheck className="w-6 h-6 text-[#005baf]" aria-hidden="true" />
          <h3 className="text-base font-bold text-[#0a2540]">Transparent GST Pricing &amp; TDS Check</h3>
          <p className="text-xs text-[#404754] leading-relaxed">
            Every RO service includes a calibrated digital TDS &amp; hardness measurement before and after servicing with clear upfront INR pricing.
          </p>
        </div>

        <div className="card-aquatic rounded-2xl p-6 space-y-2.5">
          <Wrench className="w-6 h-6 text-[#005baf]" aria-hidden="true" />
          <h3 className="text-base font-bold text-[#0a2540]">Dedicated Utility Technicians</h3>
          <p className="text-xs text-[#404754] leading-relaxed">
            Trained specialists for domestic RO plumbing, LPG/PNG gas geyser safety calibration, and commercial cooler/dispenser compressor diagnostics.
          </p>
        </div>
      </section>
    </div>
  );
};
