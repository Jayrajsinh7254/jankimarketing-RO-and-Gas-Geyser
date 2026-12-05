import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Helmet, HelmetProvider } from 'react-helmet-async';
import { motion } from 'motion/react';
import { AlertTriangle, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { AboutView } from './components/AboutView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { CartDrawer } from './components/CartDrawer';
import { CatalogView } from './components/CatalogView';
import { CompareView } from './components/CompareView';
import { CustomerPortalView } from './components/CustomerPortalView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LabReportView } from './components/LabReportView';
import { ProductDetailView } from './components/ProductDetailView';
import { PurifierStudio3D } from './components/PurifierStudio3D';
import { ServicingView } from './components/ServicingView';
import { SmartFinderModal } from './components/SmartFinderModal';
import { ONLINE_CHECKOUT_ENABLED } from './config/storeMode';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { JANKI_BUSINESS_INFO, PURIFIER_PRODUCTS } from './data/products';
import {
  AppScreen,
  ArtworkKind,
  CartItem,
  OrderRecord,
  ProductCategory,
  PurifierProduct,
  ServiceBooking,
  WaterSourceType,
} from './types/commerce';

const STORAGE_KEYS = {
  cart: 'pureflow_cart_v1',
  pin: 'janki_pin_v1',
};

interface CatalogStockRecord {
  productId: string;
  sku: string;
  brand?: string | null;
  modelNumber?: string | null;
  badgeLabel?: string | null;
  name: string;
  category: string;
  subCategory?: string | null;
  artwork?: string | null;
  imageUrl?: string | null;
  galleryUrls?: string[] | null;
  warranty?: string | null;
  warrantyMonths?: number | null;
  componentWarranty?: string | null;
  certification?: string | null;
  hsnCode?: string | null;
  gstRatePct?: number | null;
  installationFeeInr?: number | null;
  amcAnnualFeeInr?: number | null;
  emiStartsInr?: number | null;
  mountingType?: string | null;
  bodyMaterial?: string | null;
  colorFinish?: string | null;
  dimensionsMm?: string | null;
  weightKg?: string | null;
  voltageRange?: string | null;
  powerWatts?: number | null;
  countryOfOrigin?: string | null;
  purificationTech?: string | null;
  purificationStages?: number | null;
  storageCapacityL?: string | null;
  flowRateLabel?: string | null;
  maxInputTdsPpm?: number | null;
  suitableWaterSources?: string | null;
  waterRecoveryPct?: number | null;
  gasType?: string | null;
  heatExchangerMaterial?: string | null;
  ignitionType?: string | null;
  maxWaterPressureBar?: string | null;
  safetyFeatures?: string[] | null;
  dispensingTaps?: string | null;
  loadingType?: string | null;
  coolingType?: string | null;
  coolingCapacityLph?: string | null;
  heatingCapacityLph?: string | null;
  cabinetType?: string | null;
  childLock?: boolean | null;
  inTheBox?: string[] | null;
  highlights?: string[] | null;
  shortDesc?: string | null;
  specsJson?: {
    technologies?: string[];
    purityStat?: string;
    flowLabel?: string;
    tankCapacityL?: number;
  } | null;
  price: number;
  mrp: number;
  stockCount: number;
  inStock: boolean;
  isFeatured?: boolean;
  isBestseller?: boolean;
}

const VALID_ARTWORKS: ArtworkKind[] = [
  'wall-mount',
  'under-sink',
  'ionizer',
  'commercial',
  'filter-kit',
  'gas-geyser',
  'dispenser',
];

function hydrateCustomProduct(row: CatalogStockRecord): PurifierProduct {
  const category = (
    ['RO Purifier', 'Gas Geyser', 'Dispenser', 'Filter Kits'].includes(row.category)
      ? row.category
      : 'RO Purifier'
  ) as Exclude<ProductCategory, 'All Products'>;

  const artwork: ArtworkKind = VALID_ARTWORKS.includes(row.artwork as ArtworkKind)
    ? (row.artwork as ArtworkKind)
    : category === 'Gas Geyser'
      ? 'gas-geyser'
      : category === 'Dispenser'
        ? 'dispenser'
        : category === 'Filter Kits'
          ? 'filter-kit'
          : 'wall-mount';

  const techs =
    Array.isArray(row.specsJson?.technologies) && row.specsJson.technologies.length > 0
      ? row.specsJson.technologies
      : category === 'Gas Geyser'
        ? ['LPG/PNG', 'Copper Coil', 'Flame Lock']
        : category === 'Dispenser'
          ? ['Hot/Normal/Cold', 'SS304 Tank']
          : ['RO', 'UV-C', 'Mineral Guard'];

  return {
    id: row.productId,
    sku: row.sku,
    brand: row.brand || 'Janki Marketing',
    modelNumber: row.modelNumber || row.sku,
    badgeLabel: row.badgeLabel || undefined,
    name: row.name,
    category,
    subCategory: row.subCategory || category,
    artwork,
    imageUrl: row.imageUrl || '/src/assets/images/product_apex_ro_1794817506785.jpg',
    galleryUrls:
      Array.isArray(row.galleryUrls) && row.galleryUrls.length > 0
        ? row.galleryUrls
        : row.imageUrl
          ? [row.imageUrl]
          : undefined,
    warranty: row.warranty || '1 Yr On-Site Warranty',
    warrantyMonths: row.warrantyMonths ?? 12,
    componentWarranty: row.componentWarranty || undefined,
    certification: row.certification || 'ISO 9001 Certified',
    hsnCode: row.hsnCode || (category === 'Gas Geyser' ? '8419' : category === 'Dispenser' ? '8418' : '8421'),
    gstRatePct: row.gstRatePct ?? 18,
    installationFeeInr: row.installationFeeInr ?? 0,
    amcAnnualFeeInr: row.amcAnnualFeeInr ?? (category === 'Gas Geyser' ? 650 : 1999),
    emiStartsInr: row.emiStartsInr ?? undefined,
    countryOfOrigin: row.countryOfOrigin || 'India',
    mountingType: row.mountingType || undefined,
    bodyMaterial: row.bodyMaterial || undefined,
    colorFinish: row.colorFinish || undefined,
    weightKg: row.weightKg || undefined,
    voltageRange: row.voltageRange || undefined,
    purificationTech: row.purificationTech || undefined,
    suitableWaterSources: row.suitableWaterSources || undefined,
    gasType: row.gasType || undefined,
    heatExchangerMaterial: row.heatExchangerMaterial || undefined,
    ignitionType: row.ignitionType || undefined,
    maxWaterPressureBar: row.maxWaterPressureBar || undefined,
    safetyFeatures: Array.isArray(row.safetyFeatures) ? row.safetyFeatures : undefined,
    dispensingTaps: row.dispensingTaps || undefined,
    loadingType: row.loadingType || undefined,
    coolingType: row.coolingType || undefined,
    coolingCapacityLph: row.coolingCapacityLph || undefined,
    heatingCapacityLph: row.heatingCapacityLph || undefined,
    cabinetType: row.cabinetType || undefined,
    childLock: typeof row.childLock === 'boolean' ? row.childLock : undefined,
    inTheBox: Array.isArray(row.inTheBox) ? row.inTheBox : undefined,
    technologies: techs,
    purityStat: row.specsJson?.purityStat || 'Showroom Verified Performance',
    tdsReductionPct: category === 'RO Purifier' ? 92 : 0,
    maxInputTds: row.maxInputTdsPpm ?? (category === 'RO Purifier' ? 1800 : 1200),
    phRange: category === 'Gas Geyser' ? '35°C – 65°C' : category === 'Dispenser' ? '8°C Cold · 90°C Hot' : '7.2 – 7.8 pH',
    flowRateLph: 15,
    flowLabel: row.flowRateLabel || row.specsJson?.flowLabel || (category === 'Gas Geyser' ? '6 L/min' : '15 L/hr'),
    recoveryRatePct: row.waterRecoveryPct ?? (category === 'Gas Geyser' ? 85 : 60),
    stagesCount: row.purificationStages ?? (category === 'RO Purifier' ? 7 : 4),
    tankCapacityL: row.specsJson?.tankCapacityL ?? (category === 'Gas Geyser' ? 0 : 10),
    tankMaterial: row.bodyMaterial || 'Food-Grade SS304 / ABS',
    powerWatts: row.powerWatts ?? (category === 'Gas Geyser' ? 0 : 48),
    annualFilterCost: row.amcAnnualFeeInr ?? (category === 'Gas Geyser' ? 650 : 1999),
    dimensionsMm: row.dimensionsMm || '380 × 270 × 510 mm',
    price: row.price,
    mrp: Math.max(row.price, row.mrp),
    stockCount: row.stockCount,
    inStock: row.inStock,
    isFeatured: row.isFeatured,
    isBestseller: row.isBestseller,
    isCustom: true,
    shortDesc:
      row.shortDesc ||
      `${row.name} supplied, installed, and serviced by Janki Marketing, Maninagar, Ahmedabad.`,
    highlights:
      Array.isArray(row.highlights) && row.highlights.length > 0
        ? row.highlights
        : [
            'Supplied with Janki Marketing GST invoice & local Maninagar showroom warranty',
            'Complimentary same-day Ahmedabad installation & water/pressure calibration',
            '100% genuine OEM spares and optional annual maintenance contract (AMC)',
          ],
    features: {
      copperInfusion: category === 'RO Purifier' || category === 'Gas Geyser',
      zeroWaterWastage: false,
      tdsController: category === 'RO Purifier',
      alkalineBoost: false,
      uvcSterilization: category === 'RO Purifier',
      smartFilterAlert: true,
    },
    variants: [
      {
        id: 'std',
        label: 'Standard Showroom Edition',
        capacity: row.specsJson?.flowLabel || 'Standard',
        finish: 'Arctic White',
        priceDelta: 0,
      },
    ],
    stages: [
      {
        step: 1,
        name: 'Pre-Filtration / Inlet Safety Stage',
        media: 'Certified OEM Assembly',
        micronRating: '5 μm / Bar Guard',
        purpose: 'Protects core unit against Ahmedabad sediment and inlet line surges.',
      },
      {
        step: 2,
        name: 'Primary Processing Core',
        media: techs.join(' + '),
        micronRating: 'Precision Rated',
        purpose: 'Delivers consistent certified purity, temperature, or dispensing reliability.',
      },
    ],
  };
}

function isAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  return path === '/admin' || window.location.hash === '#admin';
}

interface AdminRouteProps {
  onBackToStorefront: () => void;
  children: ReactNode;
}

export function AdminRoute({ onBackToStorefront, children }: AdminRouteProps) {
  const {
    user,
    loading,
    roleLoading,
    role,
    hasAdminClaim,
    isAdmin,
    authError,
    signInWithGoogle,
    logout,
  } = useAuth();

  const isAuthorizedAdmin = Boolean(user && (hasAdminClaim || role === 'admin' || isAdmin));

  if (loading || roleLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#f4f9fd]">
        <div className="bg-white border border-[#d6e6f5] rounded-2xl p-8 w-full max-w-md text-center space-y-4 shadow-[0_8px_24px_-6px_rgba(10,37,64,0.08)]">
          <RefreshCw className="w-7 h-7 text-[#005baf] animate-spin mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#0a2540]">
            Verifying administrator credentials &amp; role…
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#f4f9fd]">
        <div className="bg-white border border-[#d6e6f5] rounded-2xl p-8 sm:p-10 w-full max-w-lg text-center space-y-6 shadow-[0_12px_32px_-8px_rgba(10,37,64,0.1)]">
          <img
            src="/assets/aistudio/Janki_Marketing_Branding_Showcase_f8ea5b52.png"
            alt="Janki Marketing"
            referrerPolicy="no-referrer"
            className="h-11 w-auto object-contain mix-blend-multiply mx-auto"
          />

          <div className="w-12 h-12 rounded-xl bg-[#eaf4fc] border border-[#d6e6f5] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-[#005baf]" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <p className="font-tech text-xs font-semibold text-[#005baf] uppercase tracking-wider">
              RESTRICTED STAFF PORTAL · MANINAGAR OPERATIONS
            </p>
            <h1 className="text-2xl font-extrabold text-[#0a2540]">Administrator Credential Login</h1>
            <p className="text-sm text-[#404754] leading-relaxed">
              Sign in with an authorized Janki Marketing administrator Google account to access GST invoices, technician job cards, AMC renewals, live inventory, and analytics.
            </p>
          </div>

          {authError && (
            <p className="text-xs font-semibold text-[#dc2626] bg-[#fef2f2] border border-[#fecaca] rounded-lg px-4 py-2.5">
              {authError}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="h-11 px-6 rounded-xl bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold cursor-pointer shadow-[0_4px_12px_-2px_rgba(0,91,175,0.3)] transition-colors"
            >
              Sign in with Google Admin
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="h-11 px-5 rounded-xl border border-[#d6e6f5] text-[#0a2540] hover:bg-[#f4f9fd] text-sm font-semibold cursor-pointer transition-colors"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#f4f9fd]">
        <div className="bg-white border border-[#fecaca] rounded-2xl p-8 sm:p-10 w-full max-w-lg text-center space-y-5 shadow-[0_12px_32px_-8px_rgba(10,37,64,0.08)]">
          <div className="w-12 h-12 rounded-xl bg-[#fef2f2] border border-[#fecaca] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6 text-[#dc2626]" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="font-tech text-xs font-semibold text-[#dc2626] uppercase tracking-wider">
              ACCESS DENIED · 403
            </p>
            <h1 className="text-xl font-extrabold text-[#0a2540]">Administrator Credentials Required</h1>
            <p className="text-sm text-[#404754]">
              Signed in as <strong className="text-[#0a2540]">{user.email}</strong>. This account does not have the required administrator custom claim or role.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 justify-center pt-1">
            <button
              type="button"
              onClick={logout}
              className="h-10 px-5 rounded-xl bg-[#0a2540] hover:bg-[#005baf] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Switch Google Account
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="h-10 px-5 rounded-xl border border-[#d6e6f5] text-[#0a2540] hover:bg-[#f4f9fd] text-xs font-semibold cursor-pointer transition-colors"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

interface ViewSeoHelmetProps {
  activeScreen: AppScreen;
  selectedCategory: ProductCategory;
  selectedProduct: PurifierProduct;
}

const DEFAULT_OG_IMAGE = '/assets/aistudio/Janki_Marketing_Branding_Showcase_f8ea5b52.png';

function ViewSeoHelmet({
  activeScreen,
  selectedCategory,
  selectedProduct,
}: ViewSeoHelmetProps) {
  const seo = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
    const canonicalUrl = origin ? `${origin}${pathname}` : '';

    switch (activeScreen) {
      case 'pdp': {
        const formattedPrice = `₹${selectedProduct.price.toLocaleString('en-IN')}`;
        const title = `${selectedProduct.name} — ${formattedPrice} | Janki Marketing`;
        const description = `Buy ${selectedProduct.name} (${selectedProduct.category}) in Maninagar, Ahmedabad for ${formattedPrice}. ${selectedProduct.warranty}, genuine GST invoice & same-day installation.`;
        const image = selectedProduct.imageUrl || DEFAULT_OG_IMAGE;
        const jsonLd = {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: selectedProduct.name,
          sku: selectedProduct.sku,
          category: selectedProduct.category,
          image: origin && image.startsWith('/') ? `${origin}${image}` : image,
          description: selectedProduct.shortDesc,
          brand: {
            '@type': 'Brand',
            name: 'Janki Marketing',
          },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: String(selectedProduct.price),
            availability:
              selectedProduct.inStock === false
                ? 'https://schema.org/OutOfStock'
                : 'https://schema.org/InStock',
            seller: {
              '@type': 'LocalBusiness',
              name: 'Janki Marketing, Maninagar, Ahmedabad',
            },
          },
        };
        return {
          title,
          description,
          robots: 'index, follow',
          ogType: 'product',
          ogImage: image,
          canonicalUrl,
          jsonLd,
        };
      }

      case 'servicing': {
        const title = 'RO, Gas Geyser & Dispenser Service in Maninagar | Janki';
        const description =
          'Book same-day RO repair, free home TDS water test, gas geyser descaling, dispenser sanitization & ₹1,999 annual AMC across Maninagar, Kankaria & Ahmedabad.';
        const jsonLd = {
          '@context': 'https://schema.org',
          '@type': 'Service',
          serviceType: 'RO Purifier, Instant Gas Geyser & Water Dispenser Repair and AMC',
          provider: {
            '@type': 'LocalBusiness',
            name: 'Janki Marketing',
            telephone: '+91-94263-91638',
            address: {
              '@type': 'PostalAddress',
              streetAddress: JANKI_BUSINESS_INFO.addressLine1,
              addressLocality: 'Maninagar, Ahmedabad',
              addressRegion: 'GJ',
              postalCode: '380008',
              addressCountry: 'IN',
            },
          },
          areaServed: JANKI_BUSINESS_INFO.serviceAreas,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: '1999',
            name: 'Annual Comprehensive RO Maintenance Contract (AMC)',
          },
        };
        return {
          title,
          description,
          robots: 'index, follow',
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          canonicalUrl,
          jsonLd,
        };
      }

      case 'admin':
        return {
          title: 'Staff Operations Console | Janki Marketing Maninagar',
          description:
            'Restricted Janki Marketing Maninagar administrator console for GST billing, technician job cards, AMC renewal alerts, inventory, and sales analytics.',
          robots: 'noindex, nofollow',
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          canonicalUrl,
          jsonLd: null,
        };

      case 'about':
        return {
          title: 'About Janki Marketing — Maninagar Showroom Since 2004',
          description:
            'Visit Janki Marketing at Daxini Society, Maninagar (380008). 20+ years serving Ahmedabad with RO purifiers, instant gas geysers, dispensers & AMC care.',
          robots: 'index, follow',
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          canonicalUrl,
          jsonLd: null,
        };

      case 'compare':
        return {
          title: 'Compare RO Purifiers, Geysers & Dispensers | Janki',
          description:
            'Compare TDS reduction, tank capacity, flow rate, warranty & INR pricing side by side for top home appliances at Janki Marketing, Maninagar, Ahmedabad.',
          robots: 'index, follow',
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          canonicalUrl,
          jsonLd: null,
        };

      case 'lab':
        return {
          title: 'Ahmedabad Water Quality & Lab TDS Report | Janki',
          description:
            'Review NABL-verified contaminant reduction and Maninagar borewell/municipal TDS benchmarks to choose the right RO water purifier for your home.',
          robots: 'index, follow',
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          canonicalUrl,
          jsonLd: null,
        };

      case 'studio':
        return {
          title: '3D Appliance Showroom — RO & Geysers | Janki Marketing',
          description:
            'Explore RO water purifiers, gas geysers & dispensers in interactive 3D before booking same-day delivery and installation in Maninagar, Ahmedabad.',
          robots: 'index, follow',
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          canonicalUrl,
          jsonLd: null,
        };

      case 'portal':
        return {
          title: 'My Orders, GST Bills & AMC Tracker | Janki Marketing',
          description:
            'Track your Maninagar appliance deliveries, download GST tax invoices, check technician visits, and monitor your RO filter & AMC renewal dates.',
          robots: 'noindex, nofollow',
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          canonicalUrl,
          jsonLd: null,
        };

      case 'catalog':
      default: {
        const isFiltered = selectedCategory !== 'All Products';
        const title = isFiltered
          ? `${selectedCategory} in Maninagar, Ahmedabad | Janki Marketing`
          : 'Janki Marketing Maninagar — RO Purifiers & Gas Geysers';
        const description = isFiltered
          ? `Shop ${selectedCategory} at Janki Marketing, Maninagar (380008). Genuine GST warranty, same-day Ahmedabad installation, free TDS test & annual AMC.`
          : 'Shop RO water purifiers, instant gas geysers & dispensers at Janki Marketing, Maninagar, Ahmedabad. Book same-day installation, free TDS test & AMC care.';
        return {
          title,
          description,
          robots: 'index, follow',
          ogType: 'website',
          ogImage: DEFAULT_OG_IMAGE,
          canonicalUrl,
          jsonLd: null,
        };
      }
    }
  }, [activeScreen, selectedCategory, selectedProduct]);

  return (
    <Helmet>
      <title>{seo.title}</title>
      <meta name="description" content={seo.description} />
      <meta name="robots" content={seo.robots} />
      {seo.canonicalUrl && <link rel="canonical" href={seo.canonicalUrl} />}
      <meta property="og:type" content={seo.ogType} />
      <meta property="og:title" content={seo.title} />
      <meta property="og:description" content={seo.description} />
      {seo.canonicalUrl && <meta property="og:url" content={seo.canonicalUrl} />}
      <meta property="og:image" content={seo.ogImage} />
      <meta name="twitter:title" content={seo.title} />
      <meta name="twitter:description" content={seo.description} />
      <meta name="twitter:image" content={seo.ogImage} />
      {seo.jsonLd && (
        <script type="application/ld+json">{JSON.stringify(seo.jsonLd)}</script>
      )}
    </Helmet>
  );
}

function PureFlowStorefront() {
  const { user, isAdmin, role, hasAdminClaim, roleLoading, getIdToken } = useAuth();
  const isAuthorizedAdmin = Boolean(
    user && !roleLoading && (hasAdminClaim || role === 'admin' || isAdmin)
  );

  const [activeScreen, setActiveScreen] = useState<AppScreen>(() =>
    isAdminLocation() ? 'admin' : 'catalog'
  );
  const lastStorefrontScreenRef = useRef<AppScreen>('catalog');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('All Products');
  const [selectedProductId, setSelectedProductId] = useState<string>(PURIFIER_PRODUCTS[0].id);
  const [studioProductId, setStudioProductId] = useState<string>(PURIFIER_PRODUCTS[0].id);
  const [compareIds, setCompareIds] = useState<string[]>([
    'pf-apex-7',
    'jm-geyser-6l',
    'jm-disp-floor',
  ]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isFinderOpen, setIsFinderOpen] = useState(false);
  const [catalogRows, setCatalogRows] = useState<CatalogStockRecord[] | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [pinCode, setPinCode] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.pin) ?? JANKI_BUSINESS_INFO.defaultPin;
    } catch {
      return JANKI_BUSINESS_INFO.defaultPin;
    }
  });

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.cart);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);

  const [servicePrefill, setServicePrefill] = useState<{
    serviceType: ServiceBooking['serviceType'];
    productName?: string;
  }>({ serviceType: 'Free Home Water Test' });

  // Tier 1/2 Google Maps Demo Key quota exceeded listener
  useEffect(() => {
    const onQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const loadCatalogStock = useCallback(async () => {
    try {
      const res = await fetch('/api/catalog-stock');
      if (!res.ok) return;
      const list = (await res.json()) as CatalogStockRecord[];
      if (Array.isArray(list)) {
        setCatalogRows(list);
      }
    } catch {
      // Fallback gracefully to static catalog defaults
    }
  }, []);

  useEffect(() => {
    loadCatalogStock();
  }, [loadCatalogStock]);

  const liveProducts = useMemo<PurifierProduct[]>(() => {
    if (!catalogRows || catalogRows.length === 0) {
      return PURIFIER_PRODUCTS;
    }

    const staticById = new Map(PURIFIER_PRODUCTS.map((p) => [p.id, p]));
    const dbById = new Map(catalogRows.map((row) => [row.productId, row]));

    // Preserve flagship display order for surviving static products, then append custom Admin products
    const ordered: PurifierProduct[] = [];
    for (const staticProd of PURIFIER_PRODUCTS) {
      const dbRow = dbById.get(staticProd.id);
      if (dbRow) {
        const mergedCover = dbRow.imageUrl || staticProd.imageUrl;
        const mergedGallery =
          Array.isArray(dbRow.galleryUrls) && dbRow.galleryUrls.length > 0
            ? dbRow.galleryUrls
            : [mergedCover];
        ordered.push({
          ...staticProd,
          name: dbRow.name || staticProd.name,
          imageUrl: mergedCover,
          galleryUrls: mergedGallery,
          brand: dbRow.brand || staticProd.brand,
          modelNumber: dbRow.modelNumber || staticProd.modelNumber,
          badgeLabel: dbRow.badgeLabel || staticProd.badgeLabel,
          warranty: dbRow.warranty || staticProd.warranty,
          warrantyMonths: dbRow.warrantyMonths ?? staticProd.warrantyMonths,
          componentWarranty: dbRow.componentWarranty || staticProd.componentWarranty,
          hsnCode: dbRow.hsnCode || staticProd.hsnCode,
          gstRatePct: dbRow.gstRatePct ?? staticProd.gstRatePct,
          installationFeeInr: dbRow.installationFeeInr ?? staticProd.installationFeeInr,
          amcAnnualFeeInr: dbRow.amcAnnualFeeInr ?? staticProd.amcAnnualFeeInr,
          emiStartsInr: dbRow.emiStartsInr ?? staticProd.emiStartsInr,
          countryOfOrigin: dbRow.countryOfOrigin || staticProd.countryOfOrigin,
          mountingType: dbRow.mountingType || staticProd.mountingType,
          bodyMaterial: dbRow.bodyMaterial || staticProd.bodyMaterial,
          colorFinish: dbRow.colorFinish || staticProd.colorFinish,
          dimensionsMm: dbRow.dimensionsMm || staticProd.dimensionsMm,
          weightKg: dbRow.weightKg || staticProd.weightKg,
          voltageRange: dbRow.voltageRange || staticProd.voltageRange,
          powerWatts: dbRow.powerWatts ?? staticProd.powerWatts,
          purificationTech: dbRow.purificationTech || staticProd.purificationTech,
          suitableWaterSources: dbRow.suitableWaterSources || staticProd.suitableWaterSources,
          maxInputTds: dbRow.maxInputTdsPpm ?? staticProd.maxInputTds,
          gasType: dbRow.gasType || staticProd.gasType,
          heatExchangerMaterial: dbRow.heatExchangerMaterial || staticProd.heatExchangerMaterial,
          ignitionType: dbRow.ignitionType || staticProd.ignitionType,
          maxWaterPressureBar: dbRow.maxWaterPressureBar || staticProd.maxWaterPressureBar,
          safetyFeatures: Array.isArray(dbRow.safetyFeatures) && dbRow.safetyFeatures.length > 0 ? dbRow.safetyFeatures : staticProd.safetyFeatures,
          dispensingTaps: dbRow.dispensingTaps || staticProd.dispensingTaps,
          loadingType: dbRow.loadingType || staticProd.loadingType,
          coolingType: dbRow.coolingType || staticProd.coolingType,
          coolingCapacityLph: dbRow.coolingCapacityLph || staticProd.coolingCapacityLph,
          heatingCapacityLph: dbRow.heatingCapacityLph || staticProd.heatingCapacityLph,
          cabinetType: dbRow.cabinetType || staticProd.cabinetType,
          childLock: typeof dbRow.childLock === 'boolean' ? dbRow.childLock : staticProd.childLock,
          inTheBox: Array.isArray(dbRow.inTheBox) && dbRow.inTheBox.length > 0 ? dbRow.inTheBox : staticProd.inTheBox,
          price: dbRow.price,
          mrp: dbRow.mrp,
          stockCount: dbRow.stockCount,
          inStock: dbRow.inStock,
          isFeatured: dbRow.isFeatured ?? staticProd.isFeatured,
          isBestseller: dbRow.isBestseller ?? staticProd.isBestseller,
        });
      }
    }

    for (const row of catalogRows) {
      if (!staticById.has(row.productId)) {
        ordered.push(hydrateCustomProduct(row));
      }
    }

    return ordered.length > 0 ? ordered : PURIFIER_PRODUCTS;
  }, [catalogRows]);

  const selectedProduct = useMemo(
    () => liveProducts.find((p) => p.id === selectedProductId) ?? liveProducts[0],
    [liveProducts, selectedProductId]
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.pin, pinCode);
    } catch {
      // Ignore storage quota errors
    }
  }, [pinCode]);

  const loadAccountData = useCallback(async () => {
    if (!user) {
      setBookings([]);
      setOrders([]);
      return;
    }
    setBookingsLoading(true);
    try {
      const token = await getIdToken();
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };
      const [bRes, oRes] = await Promise.all([
        fetch('/api/bookings', { headers }),
        fetch('/api/orders', { headers }),
      ]);
      if (bRes.ok) {
        setBookings((await bRes.json()) as ServiceBooking[]);
      }
      if (oRes.ok) {
        setOrders((await oRes.json()) as OrderRecord[]);
      }
    } catch {
      // Keep interactive flow resilient
    } finally {
      setBookingsLoading(false);
    }
  }, [user, getIdToken]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  const navigateTo = useCallback((screen: AppScreen) => {
    setActiveScreen(screen);
    if (screen === 'admin') {
      if (!isAdminLocation()) {
        window.history.pushState(null, '', '/admin');
      }
    } else if (isAdminLocation()) {
      window.history.pushState(null, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (activeScreen !== 'admin') {
      lastStorefrontScreenRef.current = activeScreen;
    }
  }, [activeScreen]);

  useEffect(() => {
    const syncRouteFromUrl = () => {
      if (isAdminLocation()) {
        setActiveScreen('admin');
      } else {
        setActiveScreen((prev) => (prev === 'admin' ? 'catalog' : prev));
      }
    };

    window.addEventListener('popstate', syncRouteFromUrl);
    window.addEventListener('hashchange', syncRouteFromUrl);
    return () => {
      window.removeEventListener('popstate', syncRouteFromUrl);
      window.removeEventListener('hashchange', syncRouteFromUrl);
    };
  }, []);

  useEffect(() => {
    if (!isAuthorizedAdmin) return;

    const handleAdminToggleShortcut = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const isModifierCombo = (e.ctrlKey || e.metaKey) && e.shiftKey && e.altKey;
      const isKeyA = e.code === 'KeyA' || e.key.toLowerCase() === 'a';

      if (isModifierCombo && isKeyA) {
        e.preventDefault();
        if (activeScreen === 'admin') {
          navigateTo(lastStorefrontScreenRef.current || 'catalog');
        } else {
          navigateTo('admin');
        }
      }
    };

    window.addEventListener('keydown', handleAdminToggleShortcut);
    return () => {
      window.removeEventListener('keydown', handleAdminToggleShortcut);
    };
  }, [isAuthorizedAdmin, activeScreen, navigateTo]);

  const handleSelectPillar = (category: ProductCategory) => {
    setSelectedCategory(category);
    setActiveScreen('catalog');
    window.setTimeout(() => {
      document.getElementById('purifier-catalog')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleSelectProduct = (product: PurifierProduct) => {
    setSelectedProductId(product.id);
    navigateTo('pdp');
  };

  const handleOpen3D = (productId: string) => {
    setStudioProductId(productId);
    navigateTo('studio');
  };

  const handleAddToCart = (
    product: PurifierProduct,
    variantId?: string,
    waterSource: WaterSourceType = 'Mixed Supply',
    includeAmc = false
  ) => {
    if (product.inStock === false) return;
    const safeVariants =
      product.variants && product.variants.length > 0
        ? product.variants
        : [{ id: 'std', label: 'Standard', capacity: 'Standard', finish: 'Showroom', priceDelta: 0 }];
    const resolvedVariant =
      safeVariants.find((v) => v.id === variantId) ?? safeVariants[0];
    const key = `${product.id}__${resolvedVariant.id}__${waterSource}__${includeAmc}`;

    setCartItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          variantId: resolvedVariant.id,
          variantLabel: resolvedVariant.label,
          waterSource,
          includeAmc,
          quantity: 1,
        },
      ];
    });
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleToggleAmc = (key: string) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.key === key ? { ...item, includeAmc: !item.includeAmc } : item
      )
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handlePlaceOrder = async (
    orderInput: Omit<OrderRecord, 'orderId' | 'createdAt'>
  ): Promise<OrderRecord> => {
    const token = await getIdToken();
    if (!token) {
      throw new Error('Please sign in with Google to place your order.');
    }
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(orderInput),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not place order.');
    }
    const record = data as OrderRecord;
    setOrders((prev) => [record, ...prev]);
    setCartItems([]);
    return record;
  };

  const handleBookService = (
    serviceType: ServiceBooking['serviceType'],
    productName?: string
  ) => {
    setServicePrefill({ serviceType, productName });
    navigateTo('servicing');
  };

  const handleCreateBooking = async (
    bookingInput: Omit<ServiceBooking, 'id' | 'status' | 'createdAt'>
  ): Promise<ServiceBooking> => {
    const token = await getIdToken();
    if (!token) {
      throw new Error('Please sign in with Google to schedule your appointment.');
    }
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(bookingInput),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not schedule appointment.');
    }
    const newBooking = data as ServiceBooking;
    setBookings((prev) => [newBooking, ...prev]);
    return newBooking;
  };

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), productId];
      }
      return [...prev, productId];
    });
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f9fd] text-[#0a2540]">
      <ViewSeoHelmet
        activeScreen={activeScreen}
        selectedCategory={selectedCategory}
        selectedProduct={selectedProduct}
      />

      {/* Google Maps Demo Key Quota Notice (only appears if quota is exceeded) */}
      {mapsQuotaExceeded && (
        <div
          role="status"
          className="no-print sticky top-0 z-50 bg-[#fffbeb] border-b border-[#fde68a] text-[#92400e] px-4 py-2.5 text-xs flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 max-w-[1344px] mx-auto flex-wrap">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#d97706]" aria-hidden="true" />
            <span>
              <strong>Google Maps demo quota exceeded</strong> — the embedded showroom map is temporarily rate-limited.{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-[#b45309] hover:text-[#78350f]"
              >
                Learn how to switch to your own Google Maps API key
              </a>
              .
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            aria-label="Dismiss map quota notice"
            className="p-1 rounded hover:bg-[#fef3c7] text-[#92400e] shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {activeScreen !== 'admin' && (
        <Header
          activeScreen={activeScreen}
          onNavigate={navigateTo}
          cartCount={totalCartCount}
          onOpenCart={() => setIsCartOpen(true)}
        />
      )}

      <main className="flex-1">
        <motion.div
          key={activeScreen}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {activeScreen === 'catalog' && (
            <CatalogView
              products={liveProducts}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onSelectProduct={handleSelectProduct}
              onAddToCart={(product) => handleAddToCart(product)}
              onBookService={handleBookService}
              onOpenFinder={() => setIsFinderOpen(true)}
              compareIds={compareIds}
              onToggleCompare={handleToggleCompare}
              onGoToCompare={() => navigateTo('compare')}
              onOpen3D={handleOpen3D}
              pinCode={pinCode}
              onPinChange={setPinCode}
            />
          )}

          {activeScreen === 'about' && (
            <AboutView
              onSelectPillar={handleSelectPillar}
              onBookService={(type) => handleBookService(type)}
              onNavigate={navigateTo}
              pinCode={pinCode}
              onPinChange={setPinCode}
            />
          )}

          {activeScreen === 'studio' && (
            <PurifierStudio3D
              products={liveProducts}
              initialProductId={studioProductId}
              onAddToCart={(product) => handleAddToCart(product)}
              onInspectProduct={handleSelectProduct}
            />
          )}

          {activeScreen === 'pdp' && (
            <ProductDetailView
              product={selectedProduct}
              onBack={() => navigateTo('catalog')}
              onAddToCart={handleAddToCart}
              onBookDemo={(name) =>
                handleBookService(
                  selectedProduct.category === 'Gas Geyser'
                    ? 'Gas Geyser Servicing'
                    : selectedProduct.category === 'Dispenser'
                      ? 'Dispenser Sanitization'
                      : 'Free Home Water Test',
                  name
                )
              }
              onOpenLabReport={() => navigateTo('lab')}
              onOpen3D={handleOpen3D}
              pinCode={pinCode}
              onPinChange={setPinCode}
            />
          )}

          {activeScreen === 'compare' && (
            <CompareView
              products={liveProducts}
              selectedIds={compareIds}
              onChangeSelectedIds={setCompareIds}
              onSelectProduct={handleSelectProduct}
              onAddToCart={(product) => handleAddToCart(product)}
            />
          )}

          {activeScreen === 'lab' && (
            <LabReportView
              products={liveProducts}
              onSelectProduct={handleSelectProduct}
              onAddToCart={(product) => handleAddToCart(product)}
            />
          )}

          {activeScreen === 'servicing' && (
            <ServicingView
              products={liveProducts}
              initialServiceType={servicePrefill.serviceType}
              initialProductName={servicePrefill.productName}
              bookings={bookings}
              bookingsLoading={bookingsLoading}
              onCreateBooking={handleCreateBooking}
              pinCode={pinCode}
              onPinChange={setPinCode}
            />
          )}

          {activeScreen === 'portal' && (
            <CustomerPortalView
              onBookService={handleBookService}
              onExploreCatalog={() => navigateTo('catalog')}
              onOpenAdmin={() => navigateTo('admin')}
            />
          )}

          {activeScreen === 'admin' && (
            <AdminRoute onBackToStorefront={() => navigateTo('catalog')}>
              <AdminDashboardView
                onBackToStorefront={() => navigateTo('catalog')}
                onInventoryChanged={loadCatalogStock}
              />
            </AdminRoute>
          )}
        </motion.div>
      </main>

      {activeScreen !== 'studio' && activeScreen !== 'admin' && (
        <Footer
          onNavigate={navigateTo}
          onSelectCategory={handleSelectPillar}
          onBookService={(type) => handleBookService(type)}
          onOpenFinder={() => setIsFinderOpen(true)}
          pinCode={pinCode}
        />
      )}

      {ONLINE_CHECKOUT_ENABLED && (
        <CartDrawer
          products={liveProducts}
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          items={cartItems}
          orders={orders}
          onUpdateQty={handleUpdateQty}
          onToggleAmc={handleToggleAmc}
          onRemoveItem={handleRemoveCartItem}
          onPlaceOrder={handlePlaceOrder}
          pinCode={pinCode}
        />
      )}

      <SmartFinderModal
        isOpen={isFinderOpen}
        onClose={() => setIsFinderOpen(false)}
        products={liveProducts}
        pinCode={pinCode}
        onSelectProduct={handleSelectProduct}
        onAddToCart={(product) => handleAddToCart(product)}
        onOpen3D={handleOpen3D}
      />
    </div>
  );
}

export default function App() {
  return (
    <HelmetProvider>
      <LanguageProvider>
        <AuthProvider>
          <PureFlowStorefront />
        </AuthProvider>
      </LanguageProvider>
    </HelmetProvider>
  );
}
