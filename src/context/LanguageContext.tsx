import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type AppLanguage = 'en' | 'gu';

const TRANSLATIONS: Record<string, { en: string; gu: string }> = {
  // Navigation
  'nav.products': { en: 'Products', gu: 'પ્રોડક્ટ્સ' },
  'nav.services': { en: 'Services', gu: 'સર્વિસ' },
  'nav.about': { en: 'About', gu: 'અમારા વિશે' },
  'nav.portal': { en: 'My Portal', gu: 'મારું પોર્ટલ' },
  'nav.admin': { en: 'Admin', gu: 'એડમિન' },
  'nav.cart': { en: 'Cart', gu: 'કાર્ટ' },
  'nav.bookVisit': { en: 'Book Visit', gu: 'વિઝિટ બુક કરો' },

  // Hero & Catalog
  'hero.kicker': {
    en: 'JANKI MARKETING · MANINAGAR, AHMEDABAD · EST. 20+ YEARS',
    gu: 'જાનકી માર્કેટિંગ · મણિનગર, અમદાવાદ · ૨૦+ વર્ષનો વિશ્વાસ',
  },
  'hero.title': {
    en: 'RO Purifiers, Gas Geysers & Water Dispensers.',
    gu: 'RO પ્યુરિફાયર, ગેસ ગીઝર અને વોટર ડિસ્પેન્સર.',
  },
  'hero.subtitle': {
    en: 'Precision RO + UV-C purifiers, LPG/PNG instant gas geysers, and 3-tap hot & cold dispensers—backed by Maninagar’s trusted showroom and same-day home servicing.',
    gu: 'મણિનગરના વિશ્વાસપાત્ર શોરૂમ અને સેમ-ડે હોમ સર્વિસિંગ સાથે RO + UV-C પ્યુરિફાયર, LPG/PNG ઇન્સ્ટન્ટ ગેસ ગીઝર અને ૩-ટેપ હોટ-કોલ્ડ ડિસ્પેન્સર.',
  },
  'hero.explore': { en: 'Explore All Products', gu: 'બધી પ્રોડક્ટ્સ જુઓ' },
  'hero.bookService': { en: 'Book Service Visit', gu: 'સર્વિસ બુક કરો' },
  'hero.smartFinder': { en: 'Find My Ideal Appliance', gu: 'યોગ્ય મોડેલ શોધો' },
  'hero.whatsapp': { en: 'WhatsApp Showroom', gu: 'વોટ્સએપ પૂછપરછ' },

  // Categories
  'cat.all': { en: 'All Products', gu: 'બધી પ્રોડક્ટ્સ' },
  'cat.ro': { en: 'RO Purifier', gu: 'RO પ્યુરિફાયર' },
  'cat.geyser': { en: 'Gas Geyser', gu: 'ગેસ ગીઝર' },
  'cat.dispenser': { en: 'Dispenser', gu: 'ડિસ્પેન્સર' },
  'cat.kits': { en: 'Filter Kits', gu: 'ફિલ્ટર કિટ્સ' },

  // Actions
  'btn.addToCart': { en: 'Add to Cart', gu: 'કાર્ટમાં ઉમેરો' },
  'btn.viewDetails': { en: 'View Details', gu: 'વિગતો જુઓ' },
  'btn.added': { en: 'Added', gu: 'ઉમેરાયું' },
  'btn.outOfStock': { en: 'Out of Stock', gu: 'સ્ટોકમાં નથી' },
  'btn.bookDemo': { en: 'Book Demo', gu: 'ડેમો બુક કરો' },
  'btn.bookInstall': { en: 'Book Install', gu: 'ઇન્સ્ટોલ બુક કરો' },
  'btn.whatsappAsk': { en: 'Ask on WhatsApp', gu: 'વોટ્સએપ પર પૂછો' },
  'btn.compare': { en: '+ Compare', gu: '+ સરખાવો' },
  'btn.comparing': { en: '✓ Comparing', gu: '✓ પસંદ કરેલ' },
  'btn.inspect3d': { en: '3D Studio', gu: '3D જુઓ' },
  'btn.printInvoice': { en: 'GST Invoice', gu: 'GST બિલ' },

  // Smart Finder Banner
  'finder.kicker': { en: 'SMART APPLIANCE FINDER · 30-SECOND MATCH', gu: 'સ્માર્ટ એપ્લાયન્સ ફાઇન્ડર · ૩૦ સેકન્ડમાં પસંદગી' },
  'finder.heading': {
    en: 'Unsure which RO TDS range, Gas Geyser LPM, or Dispenser fits your home?',
    gu: 'તમારા ઘરના પાણીના TDS માટે કયું RO, ગેસ ગીઝર કે ડિસ્પેન્સર શ્રેષ્ઠ છે?',
  },
  'finder.sub': {
    en: 'Answer 3 quick questions about your water supply and family size for an instant Maninagar engineer recommendation.',
    gu: 'પાણીના સ્ત્રોત અને પરિવારના સભ્યો વિશે ૩ સરળ પ્રશ્નોના જવાબ આપો અને શ્રેષ્ઠ મોડેલ મેળવો.',
  },
  'finder.cta': { en: 'Launch Smart Finder', gu: 'ફાઇન્ડર શરૂ કરો' },

  // Portal
  'portal.kicker': { en: 'CUSTOMER ACCOUNT PORTAL · LIVE TRACKING', gu: 'ગ્રાહક પોર્ટલ · લાઇવ ટ્રેકિંગ' },
  'portal.title': { en: 'My Orders, Service Visits & AMC Health', gu: 'મારા ઓર્ડર, સર્વિસ અને AMC ટ્રેકર' },
  'portal.titleShowcase': { en: 'My Service Visits & AMC Health', gu: 'મારી સર્વિસ અને AMC ટ્રેકર' },
  'portal.orders': { en: 'My Orders', gu: 'મારા ઓર્ડર' },
  'portal.bills': { en: 'Showroom Bills', gu: 'શોરૂમ બિલ' },
  'portal.services': { en: 'Service Visits', gu: 'સર્વિસ વિઝિટ' },
  'portal.amc': { en: 'AMC & Filter Health', gu: 'AMC અને ફિલ્ટર હેલ્થ' },

  // Services & Map
  'services.kicker': {
    en: 'JANKI MARKETING · AUTHORIZED APPLIANCE CARE IN MANINAGAR & AHMEDABAD',
    gu: 'જાનકી માર્કેટિંગ · મણિનગર અને અમદાવાદમાં અધિકૃત એપ્લાયન્સ કેર',
  },
  'services.title': {
    en: 'RO Purifier, Gas Geyser & Dispenser Services',
    gu: 'RO પ્યુરિફાયર, ગેસ ગીઝર અને ડિસ્પેન્સર સર્વિસ',
  },
  'map.title': {
    en: 'Maninagar Showroom & Ahmedabad Service Coverage',
    gu: 'મણિનગર શોરૂમ અને અમદાવાદ સર્વિસ વિસ્તાર',
  },
  'reviews.title': {
    en: 'Verified Local Customer Reviews',
    gu: 'અમદાવાદના ગ્રાહકોના રિવ્યુ',
  },
};

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return inrFormatter.format(safe);
}

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
  t: (key: string, fallback?: string) => string;
  formatPrice: (amount: number) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

const LANG_STORAGE_KEY = 'janki_lang_v1';

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'gu' ? 'gu' : 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
      document.documentElement.lang = lang === 'gu' ? 'gu' : 'en';
    } catch {
      // Ignore storage failures
    }
  }, [lang]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'en' ? 'gu' : 'en'));
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      const entry = TRANSLATIONS[key];
      if (!entry) return fallback ?? key;
      return entry[lang] ?? entry.en;
    },
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t,
      formatPrice: formatINR,
    }),
    [lang, setLang, toggleLang, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
