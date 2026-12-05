export type AppScreen =
  | 'catalog'
  | 'pdp'
  | 'studio'
  | 'compare'
  | 'lab'
  | 'servicing'
  | 'about'
  | 'portal'
  | 'admin';

export type ProductCategory =
  | 'All Products'
  | 'RO Purifier'
  | 'Gas Geyser'
  | 'Dispenser'
  | 'Filter Kits';

export type ArtworkKind =
  | 'wall-mount'
  | 'under-sink'
  | 'ionizer'
  | 'commercial'
  | 'filter-kit'
  | 'gas-geyser'
  | 'dispenser';

export type WaterSourceType = 'Municipal' | 'Borewell' | 'Mixed Supply';

export interface ProductVariant {
  id: string;
  label: string;
  capacity: string;
  finish: string;
  priceDelta: number;
}

export interface FiltrationStage {
  step: number;
  name: string;
  media: string;
  micronRating: string;
  purpose: string;
}

export interface PurifierProduct {
  id: string;
  sku: string;
  brand?: string;
  modelNumber?: string;
  badgeLabel?: string;
  name: string;
  category: Exclude<ProductCategory, 'All Products'>;
  subCategory: string;
  artwork: ArtworkKind;
  imageUrl: string;
  galleryUrls?: string[];
  warranty: string;
  warrantyMonths?: number;
  componentWarranty?: string;
  certification: string;
  hsnCode?: string;
  gstRatePct?: number;
  installationFeeInr?: number;
  amcAnnualFeeInr?: number;
  emiStartsInr?: number;
  countryOfOrigin?: string;
  mountingType?: string;
  bodyMaterial?: string;
  colorFinish?: string;
  weightKg?: string;
  voltageRange?: string;
  purificationTech?: string;
  suitableWaterSources?: string;
  gasType?: string;
  heatExchangerMaterial?: string;
  ignitionType?: string;
  maxWaterPressureBar?: string;
  safetyFeatures?: string[];
  dispensingTaps?: string;
  loadingType?: string;
  coolingType?: string;
  coolingCapacityLph?: string;
  heatingCapacityLph?: string;
  cabinetType?: string;
  childLock?: boolean;
  inTheBox?: string[];
  technologies: string[];
  purityStat: string;
  tdsReductionPct: number;
  maxInputTds: number;
  phRange: string;
  flowRateLph: number;
  flowLabel?: string;
  recoveryRatePct: number;
  stagesCount: number;
  tankCapacityL: number;
  tankMaterial: string;
  powerWatts: number;
  annualFilterCost: number;
  dimensionsMm: string;
  price: number;
  mrp: number;
  stockCount?: number;
  inStock?: boolean;
  isFeatured?: boolean;
  isBestseller?: boolean;
  isCustom?: boolean;
  shortDesc: string;
  highlights: string[];
  features: {
    copperInfusion: boolean;
    zeroWaterWastage: boolean;
    tdsController: boolean;
    alkalineBoost: boolean;
    uvcSterilization: boolean;
    smartFilterAlert: boolean;
  };
  variants: ProductVariant[];
  stages: FiltrationStage[];
}

export interface CartItem {
  key: string;
  productId: string;
  variantId: string;
  variantLabel: string;
  waterSource: WaterSourceType;
  includeAmc: boolean;
  quantity: number;
}

export type BookingStatus =
  | 'Confirmed'
  | 'Technician Assigned'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export interface ServiceBooking {
  id: string;
  serviceType:
    | 'Free Home Water Test'
    | 'New System Installation'
    | 'Filter Replacement'
    | 'AMC Care Plan'
    | 'Gas Geyser Servicing'
    | 'Dispenser Sanitization';
  fullName: string;
  phone: string;
  address: string;
  pinCode: string;
  waterSource: WaterSourceType;
  preferredDate: string;
  timeSlot: string;
  productName?: string;
  technicianName?: string;
  preTdsPpm?: number | null;
  postTdsPpm?: number | null;
  partsUsed?: string | null;
  serviceChargeInr?: number | null;
  notes?: string;
  status: BookingStatus;
  createdAt: string;
}

export type OrderStatus =
  | 'Pending Dispatch'
  | 'Out for Delivery'
  | 'Installed'
  | 'Cancelled';

export interface OrderRecord {
  orderId: string;
  invoiceNumber?: string | null;
  customerName: string;
  customerGstin?: string | null;
  phone: string;
  address: string;
  pinCode: string;
  paymentMethod: 'UPI / Card / Digital Pay' | 'Cash on Installation' | 'Card / Digital Pay';
  orderStatus?: OrderStatus;
  subtotalInr?: number | null;
  gstAmountInr?: number | null;
  totalAmount: number;
  itemCount: number;
  itemsSummary: string[];
  installationWindow: string;
  createdAt: string;
}

export interface LabContaminant {
  analyte: string;
  method: string;
  rawInput: string;
  postPureFlow: string;
  reduction: string;
  epaLimit: string;
  status: 'Pass' | 'Below Detection';
}

export interface InventoryRecord {
  productId: string;
  sku: string;
  brand?: string;
  modelNumber?: string | null;
  badgeLabel?: string | null;
  name: string;
  category: string;
  subCategory?: string | null;
  artwork?: string | null;
  imageUrl?: string | null;
  galleryUrls?: string[] | null;
  warranty?: string | null;
  warrantyMonths?: number;
  componentWarranty?: string | null;
  certification?: string | null;
  hsnCode?: string | null;
  gstRatePct?: number;
  dealerCostInr?: number | null;
  installationFeeInr?: number;
  amcAnnualFeeInr?: number;
  emiStartsInr?: number | null;
  reorderLevel?: number;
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
  specsJson?: Record<string, unknown> | null;
  price: number;
  mrp: number;
  stockCount: number;
  inStock: boolean;
  isFeatured?: boolean;
  isBestseller?: boolean;
  isActive?: boolean;
  updatedAt: string;
}

export interface BrandRecord {
  id: number;
  slug: string;
  name: string;
  categories: string[];
  authorizedDealer: boolean;
  serviceHelpline?: string | null;
  countryOfOrigin: string;
  isActive: boolean;
}

export type InquiryStatus = 'New' | 'Contacted' | 'Demo Scheduled' | 'Converted' | 'Closed';

export interface CustomerInquiryRecord {
  id: number;
  inquiryCode: string;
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
  sourceChannel: string;
  message?: string | null;
  quotedPriceInr?: number | null;
  status: InquiryStatus;
  followUpDate?: string | null;
  assignedTo?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface WarrantyRegistrationRecord {
  id: number;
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
  extendedWarrantyMonths: number;
  status: 'Active' | 'Expiring Soon' | 'Expired';
  notes?: string | null;
  createdAt: string;
}

export interface CouponRecord {
  id: number;
  code: string;
  title: string;
  discountType: 'flat' | 'percent';
  discountValue: number;
  minOrderInr: number;
  maxDiscountInr?: number | null;
  applicableCategory: string;
  validFrom: string;
  validUntil: string;
  usageLimit: number;
  usedCount: number;
  isActive: boolean;
}

export interface TechnicianRecord {
  id: number;
  name: string;
  phone: string;
  specialty: string;
  zone: string;
  active: boolean;
  createdAt: string;
}

export interface CareAlertRecord {
  id: number;
  contact: string;
  pinCode: string;
  createdAt: string;
}

export interface AdminUserRecord {
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  createdAt: string;
}

export interface ReviewRecord {
  id: number;
  productId: string;
  productSku: string;
  authorName: string;
  locality: string;
  rating: number;
  title: string;
  comment: string;
  verifiedBuyer: boolean;
  createdAt: string;
}

export type AmcStatus = 'Active' | 'Renewal Due' | 'Expired' | 'Renewed';

export interface AmcContractRecord {
  id: number;
  contractCode: string;
  userUid?: string | null;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  locality: string;
  productSku: string;
  productName: string;
  planTier: 'Silver Care' | 'Gold Comprehensive' | 'Platinum Zero-Cost';
  annualFeeInr: number;
  startDate: string;
  expiryDate: string;
  lastFilterChangeDate: string;
  nextFilterDueDate: string;
  status: AmcStatus;
  notes?: string | null;
  createdAt: string;
}

export interface CustomerPortalPayload {
  orders: OrderRecord[];
  bookings: ServiceBooking[];
  amcContracts: AmcContractRecord[];
}

export interface AdminAnalyticsPayload {
  monthlyRevenue: { label: string; revenueInr: number; orders: number }[];
  categoryMix: { category: string; revenueInr: number; stockValueInr: number; units: number }[];
  serviceStatusBreakdown: { status: string; count: number }[];
  technicianWorkload: { name: string; activeJobs: number; completedJobs: number }[];
}

export interface AdminOverviewPayload {
  metrics: {
    totalRevenue: number;
    totalOrders: number;
    pendingOrders: number;
    totalBookings: number;
    openBookings: number;
    lowStockCount: number;
    totalAlerts: number;
    totalCustomers: number;
    amcDueCount: number;
    filterDueCount: number;
    avgReviewRating: number;
    totalReviews: number;
    openInquiries: number;
    activeWarranties: number;
  };
  orders: OrderRecord[];
  bookings: ServiceBooking[];
  inventory: InventoryRecord[];
  technicians: TechnicianRecord[];
  alerts: CareAlertRecord[];
  customers: AdminUserRecord[];
  amcContracts: AmcContractRecord[];
  reviews: ReviewRecord[];
  brands: BrandRecord[];
  inquiries: CustomerInquiryRecord[];
  warranties: WarrantyRegistrationRecord[];
  coupons: CouponRecord[];
  analytics: AdminAnalyticsPayload;
}
