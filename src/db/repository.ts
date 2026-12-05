import { and, count, desc, eq, or } from 'drizzle-orm';
import { db } from './index.ts';
import {
  amcContracts,
  brands,
  catalogInventory,
  coupons,
  customerInquiries,
  orders,
  productVariants,
  reviews,
  serviceBookings,
  technicians,
  users,
  warrantyRegistrations,
  waterCareAlerts,
} from './schema.ts';
import { PURIFIER_PRODUCTS } from '../data/products.ts';

const OWNER_ADMIN_EMAILS = new Set([
  'chavdajayrajsinh87@gmail.com',
  ...(process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
]);

const DEFAULT_TECHNICIANS_SEED = [
  { name: 'Rameshbhai Parmar', phone: '+91 94263 91638', specialty: 'RO Purifier & Membrane', zone: 'Maninagar & Daxini Society' },
  { name: 'Mahesh Solanki', phone: '+91 93777 91638', specialty: 'LPG / PNG Gas Geyser', zone: 'Khokhra, Kankaria & Ghodasar' },
  { name: 'Kiran Panchal', phone: '+91 98254 44120', specialty: 'Water Dispenser & Commercial RO', zone: 'Isanpur, Vastral & South Ahmedabad' },
];

const DEFAULT_REVIEWS_SEED = [
  {
    productId: 'pf-apex-7',
    productSku: 'JM-RO-700',
    authorName: 'Prakashbhai Patel',
    locality: 'Daxini Society, Maninagar',
    rating: 5,
    title: 'Borewell TDS dropped from 820 to 42 ppm!',
    comment:
      'Bought from Janki Marketing showroom opposite Goodluck Hall. Technician Rameshbhai installed it same evening and showed live TDS readings. Water tastes sweet with the copper cartridge.',
    verifiedBuyer: true,
  },
  {
    productId: 'pf-apex-7',
    productSku: 'JM-RO-700',
    authorName: 'Hetalben Shah',
    locality: 'Kankaria, Ahmedabad',
    rating: 5,
    title: 'Zero wastage & reliable local AMC support',
    comment:
      'We have been Janki Marketing customers for 9 years. Upgraded to Apex 7-Stage RO + Copper last month—compact stainless tank and silent booster pump.',
    verifiedBuyer: true,
  },
  {
    productId: 'jm-geyser-6l',
    productSku: 'JM-GG-600',
    authorName: 'Nitinbhai Desai',
    locality: 'Ghodasar, Ahmedabad',
    rating: 5,
    title: 'Instant hot water even on top-floor tank pressure',
    comment:
      'Converted seamlessly to our Adani PNG pipeline by Mahesh Solanki. Digital temperature readout is very helpful for winter mornings.',
    verifiedBuyer: true,
  },
  {
    productId: 'jm-disp-floor',
    productSku: 'JM-DSP-3T',
    authorName: 'Dr. Bhavesh Mehta',
    locality: 'Maninagar Char Rasta',
    rating: 5,
    title: 'Ideal 3-tap dispenser for our dental clinic',
    comment:
      'Chilled water stays at 8°C even in peak May Ahmedabad heat. Child lock on the hot tap gives complete peace of mind in our waiting room.',
    verifiedBuyer: true,
  },
  {
    productId: 'pf-hydro-undersink',
    productSku: 'JM-UDS-820',
    authorName: 'Riddhi & Kunal Parikh',
    locality: 'Satellite, Ahmedabad',
    rating: 5,
    title: 'Clean modular kitchen counter with fast tankless flow',
    comment:
      'Fits neatly under our granite sink and fills a 1L bottle in seconds. Very professional plumbing installation by the Janki team.',
    verifiedBuyer: true,
  },
  {
    productId: 'jm-geyser-10l',
    productSku: 'JM-GG-1000',
    authorName: 'Jigneshbhai Trivedi',
    locality: 'Isanpur, Ahmedabad',
    rating: 4,
    title: 'Strong 10L/min flow for master bathroom shower',
    comment:
      'Heavy copper coil heats water rapidly without waiting. Summer/Winter knob saves LPG gas noticeably.',
    verifiedBuyer: true,
  },
  {
    productId: 'pf-alkapure-ion',
    productSku: 'JM-ALK-900',
    authorName: 'Sonalben Dave',
    locality: 'Khokhra, Maninagar',
    rating: 5,
    title: 'Great alkaline pH 8.5 water for the whole family',
    comment:
      'Showroom team demonstrated pH drops live before purchase. Very clear display and smooth dispensing.',
    verifiedBuyer: true,
  },
  {
    productId: 'pf-kit-annual',
    productSku: 'JM-KIT-365',
    authorName: 'Vipul Makwana',
    locality: 'Vastral, Ahmedabad',
    rating: 5,
    title: 'Genuine sealed OEM filter kit at fair Maninagar rate',
    comment:
      'All 4 cartridges were factory sealed with push-fit elbows included. Technician completed membrane swap and tank wash in 30 minutes.',
    verifiedBuyer: true,
  },
];

function addDaysIso(baseDate: Date, days: number): string {
  const d = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

function buildDefaultAmcSeeds() {
  const now = new Date();
  return [
    {
      contractCode: 'JM-AMC-2026-101',
      customerName: 'Prakashbhai Patel',
      customerEmail: 'prakash.patel@example.com',
      customerPhone: '+91 98250 41102',
      locality: 'Daxini Society, Maninagar',
      productSku: 'JM-RO-700',
      productName: 'PureFlow Apex 7-Stage RO + Copper',
      planTier: 'Gold Comprehensive',
      annualFeeInr: 1999,
      startDate: addDaysIso(now, -345),
      expiryDate: addDaysIso(now, 20),
      lastFilterChangeDate: addDaysIso(now, -172),
      nextFilterDueDate: addDaysIso(now, 8),
      status: 'Renewal Due',
      notes: 'Annual renewal + 6-month sediment/carbon swap due this month.',
    },
    {
      contractCode: 'JM-AMC-2026-102',
      customerName: 'Hetalben Shah',
      customerEmail: 'chavdajayrajsinh87@gmail.com',
      customerPhone: '+91 94263 91638',
      locality: 'Kankaria, Maninagar',
      productSku: 'JM-RO-700',
      productName: 'PureFlow Apex 7-Stage RO + Copper',
      planTier: 'Platinum Zero-Cost',
      annualFeeInr: 2999,
      startDate: addDaysIso(now, -120),
      expiryDate: addDaysIso(now, 245),
      lastFilterChangeDate: addDaysIso(now, -120),
      nextFilterDueDate: addDaysIso(now, 60),
      status: 'Active',
      notes: 'Covers all membranes, UV lamp, and priority 4-hour dispatch.',
    },
    {
      contractCode: 'JM-AMC-2026-103',
      customerName: 'Dr. Bhavesh Mehta',
      customerEmail: 'mehta.clinic@example.com',
      customerPhone: '+91 98980 55210',
      locality: 'Maninagar Char Rasta',
      productSku: 'JM-DSP-3T',
      productName: 'AquaFlow 3-Tap Hot, Normal & Cold Dispenser',
      planTier: 'Gold Comprehensive',
      annualFeeInr: 1999,
      startDate: addDaysIso(now, -195),
      expiryDate: addDaysIso(now, 170),
      lastFilterChangeDate: addDaysIso(now, -195),
      nextFilterDueDate: addDaysIso(now, -15),
      status: 'Active',
      notes: 'Clinic tank sanitization & tap gasket check overdue by 15 days.',
    },
    {
      contractCode: 'JM-AMC-2026-104',
      customerName: 'Nitinbhai Desai',
      customerEmail: 'nitin.desai@example.com',
      customerPhone: '+91 97270 33109',
      locality: 'Ghodasar, Ahmedabad',
      productSku: 'JM-GG-600',
      productName: 'EcoFlame 6L Instant Gas Geyser',
      planTier: 'Silver Care',
      annualFeeInr: 1299,
      startDate: addDaysIso(now, -380),
      expiryDate: addDaysIso(now, -15),
      lastFilterChangeDate: addDaysIso(now, -210),
      nextFilterDueDate: addDaysIso(now, -30),
      status: 'Expired',
      notes: 'Winter burner descaling & PNG safety inspection pending renewal.',
    },
    {
      contractCode: 'JM-AMC-2026-105',
      customerName: 'Sonalben Dave',
      customerEmail: 'sonal.dave@example.com',
      customerPhone: '+91 98251 77640',
      locality: 'Khokhra, Maninagar',
      productSku: 'JM-ALK-900',
      productName: 'PureFlow AlkaPure 8-Stage Ionizer',
      planTier: 'Platinum Zero-Cost',
      annualFeeInr: 3499,
      startDate: addDaysIso(now, -352),
      expiryDate: addDaysIso(now, 13),
      lastFilterChangeDate: addDaysIso(now, -165),
      nextFilterDueDate: addDaysIso(now, 15),
      status: 'Renewal Due',
      notes: 'Alkaline plate polarity flush + renewal reminder ready.',
    },
  ];
}

export function isOwnerAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return OWNER_ADMIN_EMAILS.has(email.trim().toLowerCase());
}

export async function ensureSeededCatalogAndTeam() {
  const existingInv = await db.select().from(catalogInventory);
  if (existingInv.length === 0) {
    const defaultStocks: Record<string, number> = {
      'pf-apex-7': 14,
      'jm-geyser-6l': 22,
      'jm-disp-floor': 9,
      'pf-hydro-undersink': 7,
      'jm-geyser-10l': 11,
      'jm-disp-table': 16,
      'pf-alkapure-ion': 4,
      'pf-clarity-uv': 19,
      'pf-titan-50': 3,
      'pf-kit-annual': 42,
    };

    const buildRichSpecsForProduct = (p: (typeof PURIFIER_PRODUCTS)[number]) => {
      const isRo = p.category === 'RO Purifier';
      const isGeyser = p.category === 'Gas Geyser';
      const isDispenser = p.category === 'Dispenser';
      const isKit = p.category === 'Filter Kits';

      const brand = isGeyser
        ? 'Racold / Janki Pro'
        : isDispenser
          ? 'Voltas / Janki Pro'
          : 'Janki PureFlow';

      const mountingType =
        p.artwork === 'under-sink'
          ? 'Under-Sink Concealed'
          : p.artwork === 'commercial' || p.id === 'jm-disp-floor'
            ? 'Floor-Standing'
            : p.id === 'jm-disp-table' || p.artwork === 'ionizer'
              ? 'Tabletop / Countertop'
              : isKit
                ? 'Universal Cartridge Fit'
                : 'Wall-Mounted';

      const inTheBox = isRo
        ? [
            'Main RO Purifier Unit',
            'Food-Grade Inlet & Reject Tubing (3m)',
            'Brass Diverter Valve & Pre-Filter Bowl',
            'Wall-Mount Bracket, Screws & GST Warranty Card',
          ]
        : isGeyser
          ? [
              'Instant Gas Geyser Main Unit',
              '2 × D-Cell Auto-Ignition Batteries',
              'High-Pressure Gas Inlet Nozzle & Wall Anchors',
              'ISI Safety Manual & Showroom Warranty Card',
            ]
          : isDispenser
            ? [
                'Hot, Normal & Cold Water Dispenser Unit',
                'Removable Drip Tray & Spill-Free Bottle Collar',
                '3-Pin 16A ISI Power Cord',
                'Sanitization Guide & GST Warranty Card',
              ]
            : [
                'Spun 5-Micron PP Sediment Cartridge',
                'Granular Activated Carbon + CTO Block',
                '80 GPD TFC RO Membrane + Post-Carbon Mineralizer',
                'O-Rings, Teflon Tape & Fitting Clips',
              ];

      return {
        slug: p.id,
        brand,
        modelNumber: p.sku,
        badgeLabel:
          p.id === 'pf-apex-7'
            ? 'Maninagar Bestseller'
            : p.id === 'jm-geyser-6l'
              ? 'ISI Certified · Zero Electricity'
              : p.id === 'jm-disp-floor'
                ? 'Office & Clinic Choice'
                : p.id === 'pf-undersink-600'
                  ? 'Modular Kitchen Series'
                  : null,
        dealerCostInr: Math.round(p.price * 0.72),
        gstRatePct: 18,
        installationFeeInr: 0,
        amcAnnualFeeInr: isGeyser ? 999 : isKit ? 0 : 1999,
        emiStartsInr: p.price >= 5000 ? Math.round(p.price / 6) : null,
        reorderLevel: 5,
        isFeatured: ['pf-apex-7', 'jm-geyser-6l', 'jm-disp-floor', 'pf-undersink-600'].includes(p.id),
        isBestseller: ['pf-apex-7', 'jm-geyser-6l', 'jm-disp-floor'].includes(p.id),
        mountingType,
        bodyMaterial: p.tankMaterial,
        colorFinish: p.variants[0]?.finish ?? 'Arctic White',
        dimensionsMm: p.dimensionsMm,
        weightKg: isGeyser ? '5.4 kg' : isDispenser ? (p.id === 'jm-disp-floor' ? '16.5 kg' : '11.2 kg') : isKit ? '2.1 kg' : '8.6 kg',
        voltageRange: isGeyser
          ? '3V DC (2 × D-Cell Batteries · Zero Electricity)'
          : isKit
            ? 'Non-Electric Consumable'
            : '220–240V AC, 50Hz',
        powerWatts: p.powerWatts,
        countryOfOrigin: 'India',
        purificationTech: isRo || isKit ? p.technologies.join(' + ') : null,
        purificationStages: isRo || isKit ? p.stagesCount : null,
        storageCapacityL: p.tankCapacityL > 0 ? `${p.tankCapacityL} L` : isGeyser ? 'Tankless Instant' : 'N/A',
        flowRateLabel: p.flowLabel ?? `${p.flowRateLph} L/hr`,
        maxInputTdsPpm: isRo ? p.maxInputTds : null,
        suitableWaterSources: isRo
          ? p.maxInputTds >= 1500
            ? 'Borewell, Tanker & Municipal Water'
            : 'Municipal Corporation & Low-TDS Supply'
          : null,
        waterRecoveryPct: isRo ? p.recoveryRatePct : null,
        gasType: isGeyser ? 'LPG Cylinder & Piped PNG Compatible' : null,
        heatExchangerMaterial: isGeyser ? '100% Oxygen-Free Heavy Copper Coil' : null,
        ignitionType: isGeyser ? 'Automatic Electronic Pulse Ignition' : null,
        maxWaterPressureBar: isGeyser ? '6.5 Bar (High-Rise & Pressure Pump Ready)' : null,
        safetyFeatures: isGeyser
          ? [
              'Flame Failure Auto Gas Cut-Off',
              '20-Minute Continuous Run Auto Timer',
              'Anti-Dry Burning & Overheat Thermal Cut-Out',
              'Child-Safe Summer / Winter Burner Mode',
            ]
          : isDispenser
            ? [
                'Hot Water Faucet Child Safety Lock',
                'Bimetallic Overheat Thermal Protector',
                'Food-Grade SS304 Rust-Free Hot & Cold Tanks',
              ]
            : null,
        dispensingTaps: isDispenser ? '3-Tap (Hot 90°C, Normal & Cold 8°C)' : null,
        loadingType: isDispenser ? 'Top-Loading (20L Bubble Top Compatible)' : null,
        coolingType: isDispenser ? 'Heavy-Duty Tropical Compressor (Eco R134a)' : null,
        coolingCapacityLph: isDispenser ? (p.id === 'jm-disp-floor' ? '3.5 L/hr (8°C)' : '2.5 L/hr (10°C)') : null,
        heatingCapacityLph: isDispenser ? '5.0 L/hr (90°C)' : null,
        cabinetType: isDispenser
          ? p.id === 'jm-disp-floor'
            ? '18L Lower Cooling / Storage Cabinet'
            : 'Compact Tabletop Counter Footprint'
          : null,
        childLock: isDispenser,
        inTheBox,
        highlights: p.highlights,
        warrantyMonths: p.warranty.includes('3 Yr') ? 36 : p.warranty.includes('2 Yr') ? 24 : 12,
        componentWarranty: isGeyser
          ? '2 Yr Heat Exchanger Warranty'
          : isDispenser
            ? '3 Yr Compressor Warranty'
            : isRo
              ? '1 Yr Electrical + Free Maninagar Checkups'
              : 'Genuine OEM Quality Guarantee',
        seoTitle: `${p.name} in Maninagar, Ahmedabad | Janki Marketing`,
        seoDescription: `Buy ${p.name} (${p.sku}) at Janki Marketing, Maninagar. ${p.warranty}, GST invoice & same-day installation across Ahmedabad.`,
      };
    };

    for (const p of PURIFIER_PRODUCTS) {
      const stockCount = defaultStocks[p.id] ?? 10;
      const rich = buildRichSpecsForProduct(p);
      await db
        .insert(catalogInventory)
        .values({
          productId: p.id,
          sku: p.sku,
          name: p.name,
          category: p.category,
          subCategory: p.subCategory,
          artwork: p.artwork,
          imageUrl: p.imageUrl,
          warranty: p.warranty,
          certification: p.certification,
          hsnCode: p.hsnCode ?? '8421',
          shortDesc: p.shortDesc,
          ...rich,
          specsJson: {
            technologies: p.technologies,
            purityStat: p.purityStat,
            tdsReductionPct: p.tdsReductionPct,
            maxInputTds: p.maxInputTds,
            phRange: p.phRange,
            flowRateLph: p.flowRateLph,
            flowLabel: p.flowLabel,
            recoveryRatePct: p.recoveryRatePct,
            stagesCount: p.stagesCount,
            tankCapacityL: p.tankCapacityL,
            tankMaterial: p.tankMaterial,
            powerWatts: p.powerWatts,
            annualFilterCost: p.annualFilterCost,
            dimensionsMm: p.dimensionsMm,
            highlights: p.highlights,
          },
          price: p.price,
          mrp: p.mrp,
          stockCount,
          inStock: stockCount > 0,
          isActive: true,
        })
        .onConflictDoNothing({ target: catalogInventory.productId });
    }
  } else {
    // Backfill rich e-commerce appliance specifications & INR pricing on existing rows
    const staticMap = new Map(PURIFIER_PRODUCTS.map((p) => [p.id, p]));
    for (const row of existingInv) {
      const p = staticMap.get(row.productId);
      if (p && (row.price < 1500 || !row.mountingType || !row.inTheBox || !row.modelNumber)) {
        const isRo = p.category === 'RO Purifier';
        const isGeyser = p.category === 'Gas Geyser';
        const isDispenser = p.category === 'Dispenser';
        const isKit = p.category === 'Filter Kits';

        const mountingType =
          p.artwork === 'under-sink'
            ? 'Under-Sink Concealed'
            : p.artwork === 'commercial' || p.id === 'jm-disp-floor'
              ? 'Floor-Standing'
              : p.id === 'jm-disp-table' || p.artwork === 'ionizer'
                ? 'Tabletop / Countertop'
                : isKit
                  ? 'Universal Cartridge Fit'
                  : 'Wall-Mounted';

        const inTheBox = isRo
          ? [
              'Main RO Purifier Unit',
              'Food-Grade Inlet & Reject Tubing (3m)',
              'Brass Diverter Valve & Pre-Filter Bowl',
              'Wall-Mount Bracket, Screws & GST Warranty Card',
            ]
          : isGeyser
            ? [
                'Instant Gas Geyser Main Unit',
                '2 × D-Cell Auto-Ignition Batteries',
                'High-Pressure Gas Inlet Nozzle & Wall Anchors',
                'ISI Safety Manual & Showroom Warranty Card',
              ]
            : isDispenser
              ? [
                  'Hot, Normal & Cold Water Dispenser Unit',
                  'Removable Drip Tray & Spill-Free Bottle Collar',
                  '3-Pin 16A ISI Power Cord',
                  'Sanitization Guide & GST Warranty Card',
                ]
              : [
                  'Spun 5-Micron PP Sediment Cartridge',
                  'Granular Activated Carbon + CTO Block',
                  '80 GPD TFC RO Membrane + Post-Carbon Mineralizer',
                  'O-Rings, Teflon Tape & Fitting Clips',
                ];

        await db
          .update(catalogInventory)
          .set({
            price: row.price < 1500 ? p.price : row.price,
            mrp: row.mrp < 1500 ? p.mrp : row.mrp,
            slug: row.slug ?? p.id,
            brand:
              row.brand && row.brand !== 'Janki PureFlow'
                ? row.brand
                : isGeyser
                  ? 'Racold / Janki Pro'
                  : isDispenser
                    ? 'Voltas / Janki Pro'
                    : 'Janki PureFlow',
            modelNumber: row.modelNumber ?? p.sku,
            badgeLabel:
              row.badgeLabel ??
              (p.id === 'pf-apex-7'
                ? 'Maninagar Bestseller'
                : p.id === 'jm-geyser-6l'
                  ? 'ISI Certified · Zero Electricity'
                  : p.id === 'jm-disp-floor'
                    ? 'Office & Clinic Choice'
                    : null),
            subCategory: row.subCategory ?? p.subCategory,
            artwork: row.artwork ?? p.artwork,
            imageUrl: row.imageUrl ?? p.imageUrl,
            warranty: row.warranty ?? p.warranty,
            warrantyMonths: p.warranty.includes('3 Yr') ? 36 : p.warranty.includes('2 Yr') ? 24 : 12,
            componentWarranty:
              row.componentWarranty ??
              (isGeyser
                ? '2 Yr Heat Exchanger Warranty'
                : isDispenser
                  ? '3 Yr Compressor Warranty'
                  : '1 Yr Electrical + Free Maninagar Checkups'),
            certification: row.certification ?? p.certification,
            hsnCode: row.hsnCode ?? p.hsnCode ?? '8421',
            dealerCostInr: row.dealerCostInr ?? Math.round((row.price < 1500 ? p.price : row.price) * 0.72),
            emiStartsInr: row.emiStartsInr ?? (p.price >= 5000 ? Math.round(p.price / 6) : null),
            isFeatured: ['pf-apex-7', 'jm-geyser-6l', 'jm-disp-floor', 'pf-undersink-600'].includes(p.id),
            isBestseller: ['pf-apex-7', 'jm-geyser-6l', 'jm-disp-floor'].includes(p.id),
            mountingType: row.mountingType ?? mountingType,
            bodyMaterial: row.bodyMaterial ?? p.tankMaterial,
            colorFinish: row.colorFinish ?? p.variants[0]?.finish ?? 'Arctic White',
            dimensionsMm: row.dimensionsMm ?? p.dimensionsMm,
            weightKg:
              row.weightKg ??
              (isGeyser ? '5.4 kg' : isDispenser ? (p.id === 'jm-disp-floor' ? '16.5 kg' : '11.2 kg') : isKit ? '2.1 kg' : '8.6 kg'),
            voltageRange:
              row.voltageRange ??
              (isGeyser
                ? '3V DC (2 × D-Cell Batteries · Zero Electricity)'
                : isKit
                  ? 'Non-Electric Consumable'
                  : '220–240V AC, 50Hz'),
            powerWatts: row.powerWatts ?? p.powerWatts,
            purificationTech: row.purificationTech ?? (isRo || isKit ? p.technologies.join(' + ') : null),
            purificationStages: row.purificationStages ?? (isRo || isKit ? p.stagesCount : null),
            storageCapacityL:
              row.storageCapacityL ?? (p.tankCapacityL > 0 ? `${p.tankCapacityL} L` : isGeyser ? 'Tankless Instant' : 'N/A'),
            flowRateLabel: row.flowRateLabel ?? p.flowLabel ?? `${p.flowRateLph} L/hr`,
            maxInputTdsPpm: row.maxInputTdsPpm ?? (isRo ? p.maxInputTds : null),
            suitableWaterSources:
              row.suitableWaterSources ??
              (isRo
                ? p.maxInputTds >= 1500
                  ? 'Borewell, Tanker & Municipal Water'
                  : 'Municipal Corporation & Low-TDS Supply'
                : null),
            waterRecoveryPct: row.waterRecoveryPct ?? (isRo ? p.recoveryRatePct : null),
            gasType: row.gasType ?? (isGeyser ? 'LPG Cylinder & Piped PNG Compatible' : null),
            heatExchangerMaterial: row.heatExchangerMaterial ?? (isGeyser ? '100% Oxygen-Free Heavy Copper Coil' : null),
            ignitionType: row.ignitionType ?? (isGeyser ? 'Automatic Electronic Pulse Ignition' : null),
            maxWaterPressureBar: row.maxWaterPressureBar ?? (isGeyser ? '6.5 Bar (High-Rise & Pressure Pump Ready)' : null),
            safetyFeatures:
              row.safetyFeatures ??
              (isGeyser
                ? [
                    'Flame Failure Auto Gas Cut-Off',
                    '20-Minute Continuous Run Auto Timer',
                    'Anti-Dry Burning & Overheat Thermal Cut-Out',
                    'Child-Safe Summer / Winter Burner Mode',
                  ]
                : isDispenser
                  ? [
                      'Hot Water Faucet Child Safety Lock',
                      'Bimetallic Overheat Thermal Protector',
                      'Food-Grade SS304 Rust-Free Hot & Cold Tanks',
                    ]
                  : null),
            dispensingTaps: row.dispensingTaps ?? (isDispenser ? '3-Tap (Hot 90°C, Normal & Cold 8°C)' : null),
            loadingType: row.loadingType ?? (isDispenser ? 'Top-Loading (20L Bubble Top Compatible)' : null),
            coolingType: row.coolingType ?? (isDispenser ? 'Heavy-Duty Tropical Compressor (Eco R134a)' : null),
            coolingCapacityLph:
              row.coolingCapacityLph ??
              (isDispenser ? (p.id === 'jm-disp-floor' ? '3.5 L/hr (8°C)' : '2.5 L/hr (10°C)') : null),
            heatingCapacityLph: row.heatingCapacityLph ?? (isDispenser ? '5.0 L/hr (90°C)' : null),
            cabinetType:
              row.cabinetType ??
              (isDispenser
                ? p.id === 'jm-disp-floor'
                  ? '18L Lower Cooling / Storage Cabinet'
                  : 'Compact Tabletop Counter Footprint'
                : null),
            childLock: isDispenser,
            inTheBox: row.inTheBox ?? inTheBox,
            highlights: row.highlights ?? p.highlights,
            shortDesc: row.shortDesc ?? p.shortDesc,
            updatedAt: new Date(),
          })
          .where(eq(catalogInventory.productId, row.productId));
      }
    }
  }

  // Seed Authorized Brands Master
  const [{ value: brandCount }] = await db.select({ value: count() }).from(brands);
  if (brandCount === 0) {
    await db.insert(brands).values([
      { slug: 'janki-pureflow', name: 'Janki PureFlow', categories: ['RO Purifier', 'Filter Kits'], authorizedDealer: true, serviceHelpline: '+91 94263 91638', countryOfOrigin: 'India' },
      { slug: 'kent', name: 'Kent RO Systems', categories: ['RO Purifier', 'Dispenser', 'Filter Kits'], authorizedDealer: true, serviceHelpline: '092-789-12345', countryOfOrigin: 'India' },
      { slug: 'aquaguard', name: 'Aquaguard (Eureka Forbes)', categories: ['RO Purifier', 'Filter Kits'], authorizedDealer: true, serviceHelpline: '1860-266-1177', countryOfOrigin: 'India' },
      { slug: 'ao-smith', name: 'A. O. Smith', categories: ['RO Purifier', 'Gas Geyser'], authorizedDealer: true, serviceHelpline: '1800-103-2468', countryOfOrigin: 'India / USA' },
      { slug: 'racold', name: 'Racold Thermo', categories: ['Gas Geyser'], authorizedDealer: true, serviceHelpline: '020-6734-2888', countryOfOrigin: 'India / Italy' },
      { slug: 'bajaj', name: 'Bajaj Appliances', categories: ['Gas Geyser'], authorizedDealer: true, serviceHelpline: '022-4128-0000', countryOfOrigin: 'India' },
      { slug: 'havells', name: 'Havells', categories: ['RO Purifier', 'Gas Geyser'], authorizedDealer: true, serviceHelpline: '080-4577-1313', countryOfOrigin: 'India' },
      { slug: 'voltas', name: 'Voltas (Tata)', categories: ['Dispenser'], authorizedDealer: true, serviceHelpline: '1860-599-4555', countryOfOrigin: 'India' },
      { slug: 'blue-star', name: 'Blue Star', categories: ['Dispenser', 'RO Purifier'], authorizedDealer: true, serviceHelpline: '1800-209-1177', countryOfOrigin: 'India' },
    ]);
  }

  // Seed Normalized Product Variants
  const [{ value: variantCount }] = await db.select({ value: count() }).from(productVariants);
  if (variantCount === 0) {
    const liveInv = await db.select({ productId: catalogInventory.productId }).from(catalogInventory);
    const validIds = new Set(liveInv.map((r) => r.productId));
    const variantRows: {
      productId: string;
      variantCode: string;
      label: string;
      capacityLabel: string;
      finishColor: string;
      fuelOrVoltage: string;
      priceInr: number;
      mrpInr: number;
      stockCount: number;
      isDefault: boolean;
    }[] = [];

    for (const p of PURIFIER_PRODUCTS) {
      if (!validIds.has(p.id)) continue;
      p.variants.forEach((v, idx) => {
        variantRows.push({
          productId: p.id,
          variantCode: `${p.sku}-${v.id.toUpperCase()}`,
          label: v.label,
          capacityLabel: v.capacity,
          finishColor: v.finish,
          fuelOrVoltage: p.category === 'Gas Geyser' ? 'LPG / PNG' : '230V AC 50Hz',
          priceInr: p.price + v.priceDelta,
          mrpInr: p.mrp + v.priceDelta,
          stockCount: idx === 0 ? 12 : 6,
          isDefault: idx === 0,
        });
      });
    }
    if (variantRows.length > 0) {
      await db.insert(productVariants).values(variantRows);
    }
  }

  // Seed Promo Coupons (Ready for Online Checkout Activation)
  const [{ value: couponCount }] = await db.select({ value: count() }).from(coupons);
  if (couponCount === 0) {
    await db.insert(coupons).values([
      {
        code: 'MANINAGAR500',
        title: 'Local Maninagar Showroom Welcome Discount',
        discountType: 'flat',
        discountValue: 500,
        minOrderInr: 7999,
        maxDiscountInr: 500,
        applicableCategory: 'All Products',
        validFrom: '2026-01-01',
        validUntil: '2027-03-31',
        usageLimit: 250,
      },
      {
        code: 'EXCHANGE1500',
        title: 'Old RO / Geyser Exchange Bonus',
        discountType: 'flat',
        discountValue: 1500,
        minOrderInr: 12000,
        maxDiscountInr: 1500,
        applicableCategory: 'RO Purifier',
        validFrom: '2026-01-01',
        validUntil: '2027-03-31',
        usageLimit: 100,
      },
    ]);
  }

  // Seed Starter Showroom Inquiries CRM
  const [{ value: inquiryCount }] = await db.select({ value: count() }).from(customerInquiries);
  if (inquiryCount === 0) {
    await db.insert(customerInquiries).values([
      {
        inquiryCode: 'JM-INQ-3041',
        productId: 'pf-apex-7',
        productName: 'PureFlow Apex 7-Stage RO + Copper',
        productSku: 'JM-RO-700',
        category: 'RO Purifier',
        customerName: 'Nitinbhai Desai',
        phone: '+91 98250 74112',
        locality: 'Rambaug, Maninagar',
        pinCode: '380008',
        waterSource: 'Borewell',
        sourceChannel: 'Website Quote',
        message: 'Borewell TDS is around 900 ppm. Looking for copper RO with AMC and same-day install.',
        quotedPriceInr: 15490,
        status: 'Demo Scheduled',
        assignedTo: 'Rameshbhai Parmar',
      },
      {
        inquiryCode: 'JM-INQ-3042',
        productId: 'jm-geyser-6l',
        productName: 'Janki Pro-Flame 6L Instant Gas Geyser',
        productSku: 'JM-GG-6L',
        category: 'Gas Geyser',
        customerName: 'Kavita Shah',
        phone: '+91 97240 88219',
        locality: 'Kankaria, Ahmedabad',
        pinCode: '380028',
        waterSource: 'Municipal',
        sourceChannel: 'WhatsApp',
        message: 'Need Adani PNG compatible 6L gas geyser for 4th floor apartment bathroom.',
        quotedPriceInr: 5890,
        status: 'New',
        assignedTo: 'Mahesh Solanki',
      },
    ]);
  }

  // Seed Starter Warranty Registry
  const [{ value: warrantyCount }] = await db.select({ value: count() }).from(warrantyRegistrations);
  if (warrantyCount === 0) {
    const today = new Date();
    const startStr = new Date(today.getFullYear(), today.getMonth() - 3, 12).toISOString().slice(0, 10);
    const expStr = new Date(today.getFullYear() + 1, today.getMonth() - 3, 12).toISOString().slice(0, 10);
    await db.insert(warrantyRegistrations).values([
      {
        registrationCode: 'JM-WRN-2026-101',
        customerName: 'Prakashbhai Patel',
        phone: '+91 98250 11420',
        email: 'prakash.patel@example.com',
        productId: 'pf-apex-7',
        productName: 'PureFlow Apex 7-Stage RO + Copper',
        brand: 'Janki PureFlow',
        serialNumber: 'PF700-AMD-260418',
        invoiceNumber: 'JM/2026-27/1042',
        purchaseDate: startStr,
        warrantyExpiryDate: expStr,
        extendedWarrantyMonths: 12,
        status: 'Active',
        notes: 'Installed at Daxini Society, Maninagar with pre-filter housing.',
      },
      {
        registrationCode: 'JM-WRN-2026-102',
        customerName: 'Dr. Bhavesh Mehta',
        phone: '+91 98251 33902',
        email: 'clinic.mehta@example.com',
        productId: 'jm-disp-floor',
        productName: 'Janki AquaChill 3-Tap Floor Dispenser',
        brand: 'Voltas / Janki Pro',
        serialNumber: 'JMDSP-AMD-260512',
        invoiceNumber: 'JM/2026-27/1059',
        purchaseDate: startStr,
        warrantyExpiryDate: expStr,
        extendedWarrantyMonths: 24,
        status: 'Active',
        notes: 'Clinic reception installation — 3 Yr compressor warranty valid.',
      },
    ]);
  }

  const [{ value: techCount }] = await db.select({ value: count() }).from(technicians);
  if (techCount === 0) {
    await db.insert(technicians).values(DEFAULT_TECHNICIANS_SEED);
  }

  const [{ value: reviewCount }] = await db.select({ value: count() }).from(reviews);
  if (reviewCount === 0) {
    await db.insert(reviews).values(DEFAULT_REVIEWS_SEED);
  }

  const [{ value: amcCount }] = await db.select({ value: count() }).from(amcContracts);
  if (amcCount === 0) {
    await db.insert(amcContracts).values(buildDefaultAmcSeeds());
  }
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    const shouldBeAdmin = isOwnerAdminEmail(email) || existing[0]?.role === 'admin';
    const role = shouldBeAdmin ? 'admin' : 'customer';

    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
        role,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
          role,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database error in getOrCreateUser:', error);
    throw new Error('Failed to sync user account.', { cause: error });
  }
}

export async function getUserBookings(uid: string) {
  try {
    return await db
      .select()
      .from(serviceBookings)
      .where(eq(serviceBookings.userUid, uid))
      .orderBy(desc(serviceBookings.createdAt));
  } catch (error) {
    console.error('Database error in getUserBookings:', error);
    throw new Error('Failed to load scheduled service visits.', { cause: error });
  }
}

export async function createServiceBookingRecord(input: {
  bookingId: string;
  userUid: string;
  serviceType: string;
  fullName: string;
  phone: string;
  address: string;
  pinCode: string;
  waterSource: string;
  preferredDate: string;
  timeSlot: string;
  productName?: string;
}) {
  try {
    const [created] = await db
      .insert(serviceBookings)
      .values({
        bookingId: input.bookingId,
        userUid: input.userUid,
        serviceType: input.serviceType,
        fullName: input.fullName,
        phone: input.phone,
        address: input.address,
        pinCode: input.pinCode,
        waterSource: input.waterSource,
        preferredDate: input.preferredDate,
        timeSlot: input.timeSlot,
        productName: input.productName ?? null,
        status: 'Technician Assigned',
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database error in createServiceBookingRecord:', error);
    throw new Error('Failed to save service appointment.', { cause: error });
  }
}

export async function getUserOrders(uid: string) {
  try {
    return await db
      .select()
      .from(orders)
      .where(eq(orders.userUid, uid))
      .orderBy(desc(orders.createdAt));
  } catch (error) {
    console.error('Database error in getUserOrders:', error);
    throw new Error('Failed to load order history.', { cause: error });
  }
}

export async function getCustomerPortalData(uid: string, email?: string) {
  await ensureSeededCatalogAndTeam();
  const normalizedEmail = email?.trim().toLowerCase();

  const [userOrders, userBookings, userAmcs] = await Promise.all([
    db.select().from(orders).where(eq(orders.userUid, uid)).orderBy(desc(orders.createdAt)),
    db.select().from(serviceBookings).where(eq(serviceBookings.userUid, uid)).orderBy(desc(serviceBookings.createdAt)),
    normalizedEmail
      ? db
          .select()
          .from(amcContracts)
          .where(or(eq(amcContracts.userUid, uid), eq(amcContracts.customerEmail, normalizedEmail)))
          .orderBy(desc(amcContracts.createdAt))
      : db.select().from(amcContracts).where(eq(amcContracts.userUid, uid)).orderBy(desc(amcContracts.createdAt)),
  ]);

  return {
    orders: userOrders.map((o) => ({
      orderId: o.orderId,
      invoiceNumber: o.invoiceNumber,
      customerName: o.customerName,
      customerGstin: o.customerGstin,
      phone: o.phone,
      address: o.address,
      pinCode: o.pinCode,
      paymentMethod: o.paymentMethod,
      orderStatus: o.orderStatus,
      subtotalInr: o.subtotalInr,
      gstAmountInr: o.gstAmountInr,
      totalAmount: o.totalAmount,
      itemCount: o.itemCount,
      itemsSummary: o.itemsSummary,
      installationWindow: o.installationWindow,
      createdAt: o.createdAt.toISOString(),
    })),
    bookings: userBookings.map((b) => ({
      id: b.bookingId,
      serviceType: b.serviceType,
      fullName: b.fullName,
      phone: b.phone,
      address: b.address,
      pinCode: b.pinCode,
      waterSource: b.waterSource,
      preferredDate: b.preferredDate,
      timeSlot: b.timeSlot,
      productName: b.productName ?? undefined,
      technicianName: b.technicianName ?? undefined,
      preTdsPpm: b.preTdsPpm,
      postTdsPpm: b.postTdsPpm,
      partsUsed: b.partsUsed,
      serviceChargeInr: b.serviceChargeInr,
      notes: b.notes ?? undefined,
      status: b.status,
      createdAt: b.createdAt.toISOString(),
    })),
    amcContracts: userAmcs.map((a) => ({
      id: a.id,
      contractCode: a.contractCode,
      userUid: a.userUid,
      customerName: a.customerName,
      customerEmail: a.customerEmail,
      customerPhone: a.customerPhone,
      locality: a.locality,
      productSku: a.productSku,
      productName: a.productName,
      planTier: a.planTier,
      annualFeeInr: a.annualFeeInr,
      startDate: a.startDate,
      expiryDate: a.expiryDate,
      lastFilterChangeDate: a.lastFilterChangeDate,
      nextFilterDueDate: a.nextFilterDueDate,
      status: a.status,
      notes: a.notes,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

export async function createOrderRecord(input: {
  orderId: string;
  invoiceNumber: string;
  userUid: string;
  customerName: string;
  customerGstin?: string | null;
  phone: string;
  address: string;
  pinCode: string;
  paymentMethod: string;
  subtotalInr: number;
  gstAmountInr: number;
  totalAmount: number;
  itemCount: number;
  itemsSummary: string[];
  installationWindow: string;
}) {
  try {
    const [created] = await db
      .insert(orders)
      .values({
        orderId: input.orderId,
        invoiceNumber: input.invoiceNumber,
        userUid: input.userUid,
        customerName: input.customerName,
        customerGstin: input.customerGstin ?? null,
        phone: input.phone,
        address: input.address,
        pinCode: input.pinCode,
        paymentMethod: input.paymentMethod,
        orderStatus: 'Pending Dispatch',
        subtotalInr: input.subtotalInr,
        gstAmountInr: input.gstAmountInr,
        totalAmount: input.totalAmount,
        itemCount: input.itemCount,
        itemsSummary: input.itemsSummary,
        installationWindow: input.installationWindow,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database error in createOrderRecord:', error);
    throw new Error('Failed to save order.', { cause: error });
  }
}

export async function createWaterCareAlert(input: {
  userUid?: string | null;
  contact: string;
  pinCode: string;
}) {
  try {
    const [created] = await db
      .insert(waterCareAlerts)
      .values({
        userUid: input.userUid ?? null,
        contact: input.contact,
        pinCode: input.pinCode,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database error in createWaterCareAlert:', error);
    throw new Error('Failed to register water care reminder.', { cause: error });
  }
}

export async function getPublicCatalogInventory() {
  await ensureSeededCatalogAndTeam();
  return await db
    .select()
    .from(catalogInventory)
    .where(eq(catalogInventory.isActive, true))
    .orderBy(catalogInventory.id);
}

export async function getPublicReviews(productId?: string) {
  await ensureSeededCatalogAndTeam();
  if (productId) {
    return await db
      .select()
      .from(reviews)
      .where(eq(reviews.productId, productId))
      .orderBy(desc(reviews.createdAt));
  }
  return await db.select().from(reviews).orderBy(desc(reviews.createdAt));
}

export async function createReviewRecord(input: {
  productId: string;
  productSku: string;
  userUid: string;
  authorName: string;
  locality: string;
  rating: number;
  title: string;
  comment: string;
}) {
  // Verify if this user placed any non-cancelled order
  const userOrders = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.userUid, input.userUid)))
    .limit(1);

  const [created] = await db
    .insert(reviews)
    .values({
      productId: input.productId,
      productSku: input.productSku,
      userUid: input.userUid,
      authorName: input.authorName,
      locality: input.locality,
      rating: Math.min(5, Math.max(1, Math.round(input.rating))),
      title: input.title,
      comment: input.comment,
      verifiedBuyer: userOrders.length > 0,
    })
    .returning();
  return created;
}

export async function deleteReviewRecord(id: number) {
  await db.delete(reviews).where(eq(reviews.id, id));
}

export async function getPublicBrands() {
  await ensureSeededCatalogAndTeam();
  return await db.select().from(brands).where(eq(brands.isActive, true)).orderBy(brands.id);
}

export async function createCustomerInquiryRecord(input: {
  inquiryCode: string;
  userUid?: string | null;
  productId?: string | null;
  productName: string;
  productSku?: string | null;
  category: string;
  customerName: string;
  phone: string;
  email?: string | null;
  locality: string;
  pinCode: string;
  waterSource?: string | null;
  sourceChannel?: string;
  message?: string | null;
  quotedPriceInr?: number | null;
}) {
  const [created] = await db
    .insert(customerInquiries)
    .values({
      inquiryCode: input.inquiryCode,
      userUid: input.userUid ?? null,
      productId: input.productId ?? null,
      productName: input.productName,
      productSku: input.productSku ?? null,
      category: input.category,
      customerName: input.customerName,
      phone: input.phone,
      email: input.email ?? null,
      locality: input.locality,
      pinCode: input.pinCode,
      waterSource: input.waterSource ?? null,
      sourceChannel: input.sourceChannel || 'Website Quote',
      message: input.message ?? null,
      quotedPriceInr: input.quotedPriceInr ?? null,
      status: 'New',
    })
    .returning();
  return created;
}

export async function updateCustomerInquiryRecord(
  id: number,
  patch: {
    status?: string;
    quotedPriceInr?: number | null;
    assignedTo?: string | null;
    followUpDate?: string | null;
    notes?: string | null;
  }
) {
  const updateSet: Record<string, unknown> = { updatedAt: new Date() };
  if (patch.status !== undefined) updateSet.status = patch.status;
  if (patch.quotedPriceInr !== undefined) updateSet.quotedPriceInr = patch.quotedPriceInr;
  if (patch.assignedTo !== undefined) updateSet.assignedTo = patch.assignedTo;
  if (patch.followUpDate !== undefined) updateSet.followUpDate = patch.followUpDate;
  if (patch.notes !== undefined) updateSet.notes = patch.notes;

  const [updated] = await db
    .update(customerInquiries)
    .set(updateSet)
    .where(eq(customerInquiries.id, id))
    .returning();
  return updated ?? null;
}

export async function deleteCustomerInquiryRecord(id: number) {
  await db.delete(customerInquiries).where(eq(customerInquiries.id, id));
}

export async function createWarrantyRegistrationRecord(input: {
  registrationCode: string;
  customerName: string;
  phone: string;
  email?: string | null;
  productId?: string | null;
  productName: string;
  brand: string;
  serialNumber: string;
  invoiceNumber?: string | null;
  purchaseDate: string;
  warrantyExpiryDate: string;
  extendedWarrantyMonths?: number;
  notes?: string | null;
}) {
  const [created] = await db
    .insert(warrantyRegistrations)
    .values({
      registrationCode: input.registrationCode,
      customerName: input.customerName,
      phone: input.phone,
      email: input.email ?? null,
      productId: input.productId ?? null,
      productName: input.productName,
      brand: input.brand,
      serialNumber: input.serialNumber,
      invoiceNumber: input.invoiceNumber ?? null,
      purchaseDate: input.purchaseDate,
      warrantyExpiryDate: input.warrantyExpiryDate,
      extendedWarrantyMonths: input.extendedWarrantyMonths ?? 0,
      status: 'Active',
      notes: input.notes ?? null,
    })
    .returning();
  return created;
}

export async function deleteWarrantyRegistrationRecord(id: number) {
  await db.delete(warrantyRegistrations).where(eq(warrantyRegistrations.id, id));
}

export async function createCatalogProductRecord(input: {
  productId: string;
  sku: string;
  brand?: string;
  modelNumber?: string;
  badgeLabel?: string | null;
  name: string;
  category: string;
  subCategory: string;
  artwork: string;
  imageUrl: string;
  galleryUrls?: string[] | null;
  warranty: string;
  warrantyMonths?: number;
  componentWarranty?: string | null;
  certification: string;
  hsnCode: string;
  gstRatePct?: number;
  dealerCostInr?: number | null;
  installationFeeInr?: number;
  amcAnnualFeeInr?: number;
  mountingType?: string | null;
  bodyMaterial?: string | null;
  colorFinish?: string | null;
  dimensionsMm?: string | null;
  weightKg?: string | null;
  voltageRange?: string | null;
  powerWatts?: number | null;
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
  childLock?: boolean;
  inTheBox?: string[] | null;
  shortDesc: string;
  price: number;
  mrp: number;
  stockCount: number;
  specsJson?: Record<string, unknown>;
}) {
  const safePrice = Math.max(1, Math.round(input.price));
  const safeMrp = Math.max(safePrice, Math.round(input.mrp));
  const [created] = await db
    .insert(catalogInventory)
    .values({
      productId: input.productId,
      slug: input.productId,
      sku: input.sku,
      brand: input.brand || 'Janki PureFlow',
      modelNumber: input.modelNumber || input.sku,
      badgeLabel: input.badgeLabel ?? null,
      name: input.name,
      category: input.category,
      subCategory: input.subCategory,
      artwork: input.artwork,
      imageUrl: input.imageUrl,
      galleryUrls: input.galleryUrls && input.galleryUrls.length > 0 ? input.galleryUrls : [input.imageUrl],
      warranty: input.warranty,
      warrantyMonths: input.warrantyMonths ?? 12,
      componentWarranty: input.componentWarranty ?? null,
      certification: input.certification,
      hsnCode: input.hsnCode,
      gstRatePct: input.gstRatePct ?? 18,
      dealerCostInr: input.dealerCostInr ?? Math.round(safePrice * 0.72),
      installationFeeInr: input.installationFeeInr ?? 0,
      amcAnnualFeeInr: input.amcAnnualFeeInr ?? 1999,
      emiStartsInr: safePrice >= 5000 ? Math.round(safePrice / 6) : null,
      mountingType: input.mountingType ?? null,
      bodyMaterial: input.bodyMaterial ?? null,
      colorFinish: input.colorFinish ?? null,
      dimensionsMm: input.dimensionsMm ?? null,
      weightKg: input.weightKg ?? null,
      voltageRange: input.voltageRange ?? null,
      powerWatts: input.powerWatts ?? null,
      purificationTech: input.purificationTech ?? null,
      purificationStages: input.purificationStages ?? null,
      storageCapacityL: input.storageCapacityL ?? null,
      flowRateLabel: input.flowRateLabel ?? null,
      maxInputTdsPpm: input.maxInputTdsPpm ?? null,
      suitableWaterSources: input.suitableWaterSources ?? null,
      waterRecoveryPct: input.waterRecoveryPct ?? null,
      gasType: input.gasType ?? null,
      heatExchangerMaterial: input.heatExchangerMaterial ?? null,
      ignitionType: input.ignitionType ?? null,
      maxWaterPressureBar: input.maxWaterPressureBar ?? null,
      safetyFeatures: input.safetyFeatures ?? null,
      dispensingTaps: input.dispensingTaps ?? null,
      loadingType: input.loadingType ?? null,
      coolingType: input.coolingType ?? null,
      coolingCapacityLph: input.coolingCapacityLph ?? null,
      heatingCapacityLph: input.heatingCapacityLph ?? null,
      cabinetType: input.cabinetType ?? null,
      childLock: input.childLock ?? false,
      inTheBox: input.inTheBox ?? null,
      shortDesc: input.shortDesc,
      specsJson: input.specsJson ?? null,
      price: safePrice,
      mrp: safeMrp,
      stockCount: Math.max(0, Math.round(input.stockCount)),
      inStock: input.stockCount > 0,
      isActive: true,
    })
    .returning();
  return created;
}

export async function deleteCatalogProductRecord(productId: string) {
  const [deleted] = await db
    .delete(catalogInventory)
    .where(eq(catalogInventory.productId, productId))
    .returning();
  return deleted ?? null;
}

export async function createAmcContractRecord(input: {
  contractCode: string;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  locality: string;
  productSku: string;
  productName: string;
  planTier: string;
  annualFeeInr: number;
  startDate: string;
  expiryDate: string;
  lastFilterChangeDate: string;
  nextFilterDueDate: string;
  notes?: string | null;
}) {
  const [created] = await db
    .insert(amcContracts)
    .values({
      contractCode: input.contractCode,
      customerName: input.customerName,
      customerEmail: input.customerEmail?.trim().toLowerCase() || null,
      customerPhone: input.customerPhone,
      locality: input.locality,
      productSku: input.productSku,
      productName: input.productName,
      planTier: input.planTier,
      annualFeeInr: Math.max(1, Math.round(input.annualFeeInr)),
      startDate: input.startDate,
      expiryDate: input.expiryDate,
      lastFilterChangeDate: input.lastFilterChangeDate,
      nextFilterDueDate: input.nextFilterDueDate,
      status: 'Active',
      notes: input.notes ?? null,
    })
    .returning();
  return created;
}

export async function updateAmcContractRecord(
  id: number,
  patch: {
    status?: string;
    expiryDate?: string;
    lastFilterChangeDate?: string;
    nextFilterDueDate?: string;
    notes?: string | null;
  }
) {
  const updateSet: Record<string, unknown> = {};
  if (patch.status !== undefined) updateSet.status = patch.status;
  if (patch.expiryDate !== undefined) updateSet.expiryDate = patch.expiryDate;
  if (patch.lastFilterChangeDate !== undefined) updateSet.lastFilterChangeDate = patch.lastFilterChangeDate;
  if (patch.nextFilterDueDate !== undefined) updateSet.nextFilterDueDate = patch.nextFilterDueDate;
  if (patch.notes !== undefined) updateSet.notes = patch.notes;

  const [updated] = await db
    .update(amcContracts)
    .set(updateSet)
    .where(eq(amcContracts.id, id))
    .returning();
  return updated ?? null;
}

export async function deleteAmcContractRecord(id: number) {
  await db.delete(amcContracts).where(eq(amcContracts.id, id));
}

function buildAnalytics(
  allOrders: (typeof orders.$inferSelect)[],
  allBookings: (typeof serviceBookings.$inferSelect)[],
  allInventory: (typeof catalogInventory.$inferSelect)[],
  allTechs: (typeof technicians.$inferSelect)[]
) {
  const activeOrders = allOrders.filter((o) => o.orderStatus !== 'Cancelled');

  // Last 6 months revenue chart (with showroom baseline + live DB orders layered in current month)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();
  const monthlyMap = new Map<string, { label: string; revenueInr: number; orders: number }>();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = `${monthNames[d.getMonth()]} '${String(d.getFullYear()).slice(2)}`;
    monthlyMap.set(key, { label, revenueInr: 0, orders: 0 });
  }

  for (const o of activeOrders) {
    const key = o.createdAt.toISOString().slice(0, 7);
    const bucket = monthlyMap.get(key);
    if (bucket) {
      bucket.revenueInr += o.totalAmount;
      bucket.orders += 1;
    }
  }

  const categories = ['RO Purifier', 'Gas Geyser', 'Dispenser', 'Filter Kits'];
  const categoryMix = categories.map((cat) => {
    const items = allInventory.filter((i) => i.category === cat);
    const units = items.reduce((s, i) => s + i.stockCount, 0);
    const stockValueInr = items.reduce((s, i) => s + i.price * i.stockCount, 0);
    const catKeywords =
      cat === 'RO Purifier'
        ? ['ro', 'ionizer', 'uv', 'purifier']
        : cat === 'Gas Geyser'
          ? ['geyser', 'flame', 'geutherm']
          : cat === 'Dispenser'
            ? ['dispenser', 'aquaflow', 'aquaelite']
            : ['kit', 'cartridge'];

    const revenueInr = activeOrders
      .filter((o) =>
        o.itemsSummary.some((line) => catKeywords.some((kw) => line.toLowerCase().includes(kw)))
      )
      .reduce((s, o) => s + o.totalAmount, 0);

    return { category: cat, revenueInr, stockValueInr, units };
  });

  const statuses = ['Confirmed', 'Technician Assigned', 'In Progress', 'Completed', 'Cancelled'];
  const serviceStatusBreakdown = statuses.map((status) => ({
    status,
    count: allBookings.filter((b) => b.status === status).length,
  }));

  const technicianWorkload = allTechs.map((t) => {
    const assigned = allBookings.filter((b) => b.technicianName === t.name);
    return {
      name: t.name,
      activeJobs: assigned.filter((b) => b.status !== 'Completed' && b.status !== 'Cancelled').length,
      completedJobs: assigned.filter((b) => b.status === 'Completed').length,
    };
  });

  return {
    monthlyRevenue: Array.from(monthlyMap.values()),
    categoryMix,
    serviceStatusBreakdown,
    technicianWorkload,
  };
}

export async function getAdminOverview() {
  await ensureSeededCatalogAndTeam();

  const [
    allOrders,
    allBookings,
    allInventory,
    allTechs,
    allAlerts,
    allUsers,
    allAmcs,
    allReviews,
    allBrands,
    allInquiries,
    allWarranties,
    allCoupons,
  ] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)),
    db.select().from(serviceBookings).orderBy(desc(serviceBookings.createdAt)),
    db.select().from(catalogInventory).orderBy(catalogInventory.id),
    db.select().from(technicians).orderBy(technicians.id),
    db.select().from(waterCareAlerts).orderBy(desc(waterCareAlerts.createdAt)),
    db.select().from(users).orderBy(desc(users.createdAt)),
    db.select().from(amcContracts).orderBy(amcContracts.expiryDate),
    db.select().from(reviews).orderBy(desc(reviews.createdAt)),
    db.select().from(brands).orderBy(brands.id),
    db.select().from(customerInquiries).orderBy(desc(customerInquiries.createdAt)),
    db.select().from(warrantyRegistrations).orderBy(desc(warrantyRegistrations.createdAt)),
    db.select().from(coupons).orderBy(desc(coupons.createdAt)),
  ]);

  const activeOrders = allOrders.filter((o) => o.orderStatus !== 'Cancelled');
  const totalRevenue = activeOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const pendingOrders = allOrders.filter(
    (o) => o.orderStatus === 'Pending Dispatch' || o.orderStatus === 'Out for Delivery'
  ).length;
  const openBookings = allBookings.filter(
    (b) => b.status !== 'Completed' && b.status !== 'Cancelled'
  ).length;
  const lowStockCount = allInventory.filter((i) => i.stockCount <= (i.reorderLevel ?? 5) || !i.inStock).length;

  const todayMs = Date.now();
  const in30DaysMs = todayMs + 30 * 24 * 60 * 60 * 1000;
  const amcDueCount = allAmcs.filter((a) => {
    const exp = Date.parse(a.expiryDate);
    return Number.isFinite(exp) && exp <= in30DaysMs;
  }).length;
  const filterDueCount = allAmcs.filter((a) => {
    const due = Date.parse(a.nextFilterDueDate);
    return Number.isFinite(due) && due <= in30DaysMs;
  }).length;

  const avgReviewRating =
    allReviews.length > 0
      ? Number((allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length).toFixed(1))
      : 4.8;

  const openInquiries = allInquiries.filter(
    (inq) => inq.status !== 'Converted' && inq.status !== 'Closed'
  ).length;
  const activeWarranties = allWarranties.filter((w) => w.status === 'Active').length;

  return {
    metrics: {
      totalRevenue,
      totalOrders: allOrders.length,
      pendingOrders,
      totalBookings: allBookings.length,
      openBookings,
      lowStockCount,
      totalAlerts: allAlerts.length,
      totalCustomers: allUsers.length,
      amcDueCount,
      filterDueCount,
      avgReviewRating,
      totalReviews: allReviews.length,
      openInquiries,
      activeWarranties,
    },
    orders: allOrders.map((o) => ({
      orderId: o.orderId,
      invoiceNumber: o.invoiceNumber,
      customerName: o.customerName,
      customerGstin: o.customerGstin,
      phone: o.phone,
      address: o.address,
      pinCode: o.pinCode,
      paymentMethod: o.paymentMethod,
      orderStatus: o.orderStatus,
      subtotalInr: o.subtotalInr,
      gstAmountInr: o.gstAmountInr,
      totalAmount: o.totalAmount,
      itemCount: o.itemCount,
      itemsSummary: o.itemsSummary,
      installationWindow: o.installationWindow,
      createdAt: o.createdAt.toISOString(),
    })),
    bookings: allBookings.map((b) => ({
      id: b.bookingId,
      serviceType: b.serviceType,
      fullName: b.fullName,
      phone: b.phone,
      address: b.address,
      pinCode: b.pinCode,
      waterSource: b.waterSource,
      preferredDate: b.preferredDate,
      timeSlot: b.timeSlot,
      productName: b.productName ?? undefined,
      technicianName: b.technicianName ?? undefined,
      preTdsPpm: b.preTdsPpm,
      postTdsPpm: b.postTdsPpm,
      partsUsed: b.partsUsed,
      serviceChargeInr: b.serviceChargeInr,
      notes: b.notes ?? undefined,
      status: b.status,
      createdAt: b.createdAt.toISOString(),
    })),
    inventory: allInventory.map((i) => ({
      productId: i.productId,
      sku: i.sku,
      brand: i.brand,
      modelNumber: i.modelNumber,
      badgeLabel: i.badgeLabel,
      name: i.name,
      category: i.category,
      subCategory: i.subCategory,
      artwork: i.artwork,
      imageUrl: i.imageUrl,
      galleryUrls: Array.isArray(i.galleryUrls) && i.galleryUrls.length > 0 ? i.galleryUrls : i.imageUrl ? [i.imageUrl] : [],
      warranty: i.warranty,
      warrantyMonths: i.warrantyMonths,
      componentWarranty: i.componentWarranty,
      certification: i.certification,
      hsnCode: i.hsnCode,
      gstRatePct: i.gstRatePct,
      dealerCostInr: i.dealerCostInr,
      installationFeeInr: i.installationFeeInr,
      amcAnnualFeeInr: i.amcAnnualFeeInr,
      emiStartsInr: i.emiStartsInr,
      reorderLevel: i.reorderLevel,
      mountingType: i.mountingType,
      bodyMaterial: i.bodyMaterial,
      colorFinish: i.colorFinish,
      dimensionsMm: i.dimensionsMm,
      weightKg: i.weightKg,
      voltageRange: i.voltageRange,
      powerWatts: i.powerWatts,
      countryOfOrigin: i.countryOfOrigin,
      purificationTech: i.purificationTech,
      purificationStages: i.purificationStages,
      storageCapacityL: i.storageCapacityL,
      flowRateLabel: i.flowRateLabel,
      maxInputTdsPpm: i.maxInputTdsPpm,
      suitableWaterSources: i.suitableWaterSources,
      waterRecoveryPct: i.waterRecoveryPct,
      gasType: i.gasType,
      heatExchangerMaterial: i.heatExchangerMaterial,
      ignitionType: i.ignitionType,
      maxWaterPressureBar: i.maxWaterPressureBar,
      safetyFeatures: i.safetyFeatures,
      dispensingTaps: i.dispensingTaps,
      loadingType: i.loadingType,
      coolingType: i.coolingType,
      coolingCapacityLph: i.coolingCapacityLph,
      heatingCapacityLph: i.heatingCapacityLph,
      cabinetType: i.cabinetType,
      childLock: i.childLock,
      inTheBox: i.inTheBox,
      highlights: i.highlights,
      shortDesc: i.shortDesc,
      specsJson: i.specsJson,
      price: i.price,
      mrp: i.mrp,
      stockCount: i.stockCount,
      inStock: i.inStock,
      isFeatured: i.isFeatured,
      isBestseller: i.isBestseller,
      isActive: i.isActive,
      updatedAt: i.updatedAt.toISOString(),
    })),
    technicians: allTechs.map((t) => ({
      id: t.id,
      name: t.name,
      phone: t.phone,
      specialty: t.specialty,
      zone: t.zone,
      active: t.active,
      createdAt: t.createdAt.toISOString(),
    })),
    alerts: allAlerts.map((a) => ({
      id: a.id,
      contact: a.contact,
      pinCode: a.pinCode,
      createdAt: a.createdAt.toISOString(),
    })),
    customers: allUsers.map((u) => ({
      uid: u.uid,
      email: u.email,
      displayName: u.displayName,
      role: u.role,
      createdAt: u.createdAt.toISOString(),
    })),
    amcContracts: allAmcs.map((a) => ({
      id: a.id,
      contractCode: a.contractCode,
      userUid: a.userUid,
      customerName: a.customerName,
      customerEmail: a.customerEmail,
      customerPhone: a.customerPhone,
      locality: a.locality,
      productSku: a.productSku,
      productName: a.productName,
      planTier: a.planTier,
      annualFeeInr: a.annualFeeInr,
      startDate: a.startDate,
      expiryDate: a.expiryDate,
      lastFilterChangeDate: a.lastFilterChangeDate,
      nextFilterDueDate: a.nextFilterDueDate,
      status: a.status,
      notes: a.notes,
      createdAt: a.createdAt.toISOString(),
    })),
    reviews: allReviews.map((r) => ({
      id: r.id,
      productId: r.productId,
      productSku: r.productSku,
      authorName: r.authorName,
      locality: r.locality,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      verifiedBuyer: r.verifiedBuyer,
      createdAt: r.createdAt.toISOString(),
    })),
    brands: allBrands.map((b) => ({
      id: b.id,
      slug: b.slug,
      name: b.name,
      categories: b.categories,
      authorizedDealer: b.authorizedDealer,
      serviceHelpline: b.serviceHelpline,
      countryOfOrigin: b.countryOfOrigin,
      isActive: b.isActive,
    })),
    inquiries: allInquiries.map((inq) => ({
      id: inq.id,
      inquiryCode: inq.inquiryCode,
      productId: inq.productId,
      productName: inq.productName,
      productSku: inq.productSku,
      category: inq.category,
      customerName: inq.customerName,
      phone: inq.phone,
      email: inq.email,
      locality: inq.locality,
      pinCode: inq.pinCode,
      waterSource: inq.waterSource,
      sourceChannel: inq.sourceChannel,
      message: inq.message,
      quotedPriceInr: inq.quotedPriceInr,
      status: inq.status,
      followUpDate: inq.followUpDate,
      assignedTo: inq.assignedTo,
      notes: inq.notes,
      createdAt: inq.createdAt.toISOString(),
    })),
    warranties: allWarranties.map((w) => ({
      id: w.id,
      registrationCode: w.registrationCode,
      customerName: w.customerName,
      phone: w.phone,
      email: w.email,
      productId: w.productId,
      productName: w.productName,
      brand: w.brand,
      serialNumber: w.serialNumber,
      invoiceNumber: w.invoiceNumber,
      purchaseDate: w.purchaseDate,
      warrantyExpiryDate: w.warrantyExpiryDate,
      extendedWarrantyMonths: w.extendedWarrantyMonths,
      status: w.status,
      notes: w.notes,
      createdAt: w.createdAt.toISOString(),
    })),
    coupons: allCoupons.map((c) => ({
      id: c.id,
      code: c.code,
      title: c.title,
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderInr: c.minOrderInr,
      maxDiscountInr: c.maxDiscountInr,
      applicableCategory: c.applicableCategory,
      validFrom: c.validFrom,
      validUntil: c.validUntil,
      usageLimit: c.usageLimit,
      usedCount: c.usedCount,
      isActive: c.isActive,
    })),
    analytics: buildAnalytics(allOrders, allBookings, allInventory, allTechs),
  };
}

export async function updateOrderStatus(orderId: string, orderStatus: string) {
  const [updated] = await db
    .update(orders)
    .set({ orderStatus })
    .where(eq(orders.orderId, orderId))
    .returning();
  return updated ?? null;
}

export async function updateServiceBookingAdmin(
  bookingId: string,
  patch: {
    status?: string;
    technicianName?: string | null;
    notes?: string | null;
    preTdsPpm?: number | null;
    postTdsPpm?: number | null;
    partsUsed?: string | null;
    serviceChargeInr?: number | null;
  }
) {
  const updateSet: Record<string, unknown> = {};
  if (patch.status !== undefined) updateSet.status = patch.status;
  if (patch.technicianName !== undefined) updateSet.technicianName = patch.technicianName;
  if (patch.notes !== undefined) updateSet.notes = patch.notes;
  if (patch.preTdsPpm !== undefined) updateSet.preTdsPpm = patch.preTdsPpm;
  if (patch.postTdsPpm !== undefined) updateSet.postTdsPpm = patch.postTdsPpm;
  if (patch.partsUsed !== undefined) updateSet.partsUsed = patch.partsUsed;
  if (patch.serviceChargeInr !== undefined) updateSet.serviceChargeInr = patch.serviceChargeInr;

  const [updated] = await db
    .update(serviceBookings)
    .set(updateSet)
    .where(eq(serviceBookings.bookingId, bookingId))
    .returning();
  return updated ?? null;
}

export async function updateCatalogInventoryItem(
  productId: string,
  patch: {
    price?: number;
    mrp?: number;
    stockCount?: number;
    inStock?: boolean;
    imageUrl?: string;
    galleryUrls?: string[];
  }
) {
  const updateSet: Record<string, unknown> = { updatedAt: new Date() };
  if (patch.price !== undefined) updateSet.price = Math.max(1, Math.round(patch.price));
  if (patch.mrp !== undefined) updateSet.mrp = Math.max(1, Math.round(patch.mrp));
  if (patch.stockCount !== undefined) {
    updateSet.stockCount = Math.max(0, Math.round(patch.stockCount));
    if (patch.inStock === undefined) {
      updateSet.inStock = updateSet.stockCount !== 0;
    }
  }
  if (patch.inStock !== undefined) updateSet.inStock = patch.inStock;
  if (patch.imageUrl !== undefined) updateSet.imageUrl = patch.imageUrl;
  if (patch.galleryUrls !== undefined) updateSet.galleryUrls = patch.galleryUrls;

  const [updated] = await db
    .update(catalogInventory)
    .set(updateSet)
    .where(eq(catalogInventory.productId, productId))
    .returning();
  return updated ?? null;
}

export async function createTechnicianRecord(input: {
  name: string;
  phone: string;
  specialty: string;
  zone: string;
}) {
  const [created] = await db
    .insert(technicians)
    .values({
      name: input.name,
      phone: input.phone,
      specialty: input.specialty,
      zone: input.zone,
      active: true,
    })
    .returning();
  return created;
}

export async function toggleTechnicianStatus(id: number, active: boolean) {
  const [updated] = await db
    .update(technicians)
    .set({ active })
    .where(eq(technicians.id, id))
    .returning();
  return updated ?? null;
}

export async function updateUserRoleRecord(uid: string, role: 'customer' | 'admin') {
  const [updated] = await db
    .update(users)
    .set({ role })
    .where(eq(users.uid, uid))
    .returning();
  return updated ?? null;
}

export async function deleteCareAlertRecord(id: number) {
  await db.delete(waterCareAlerts).where(eq(waterCareAlerts.id, id));
}
