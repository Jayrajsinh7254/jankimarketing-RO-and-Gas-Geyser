import { relations } from 'drizzle-orm';
import { boolean, integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

// 1. Registered Users & Customer CRM Profiles
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  phone: text('phone'),
  whatsappNumber: text('whatsapp_number'),
  defaultAddress: text('default_address'),
  locality: text('locality'),
  pinCode: text('pin_code'),
  gstin: text('gstin'),
  waterSourceType: text('water_source_type'),
  lastMeasuredTdsPpm: integer('last_measured_tds_ppm'),
  role: text('role').notNull().default('customer'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Authorized Brands Master (Kent, Aquaguard, AO Smith, PureFlow, Bajaj, Racold, Voltas, etc.)
export const brands = pgTable('brands', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  categories: jsonb('categories').$type<string[]>().notNull(),
  authorizedDealer: boolean('authorized_dealer').notNull().default(true),
  serviceHelpline: text('service_helpline'),
  countryOfOrigin: text('country_of_origin').notNull().default('India'),
  logoUrl: text('logo_url'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Comprehensive Home-Appliance Product Master (RO Purifiers, Gas Geysers, Water Dispensers & Filter Kits)
export const catalogInventory = pgTable('catalog_inventory', {
  id: serial('id').primaryKey(),
  productId: text('product_id').notNull().unique(),
  sku: text('sku').notNull(),
  slug: text('slug'),
  brand: text('brand').notNull().default('Janki PureFlow'),
  modelNumber: text('model_number'),
  name: text('name').notNull(),
  category: text('category').notNull(),
  subCategory: text('sub_category'),
  badgeLabel: text('badge_label'),
  artwork: text('artwork'),
  imageUrl: text('image_url'),
  galleryUrls: jsonb('gallery_urls').$type<string[]>(),
  brochureUrl: text('brochure_url'),
  shortDesc: text('short_desc'),
  highlights: jsonb('highlights').$type<string[]>(),
  inTheBox: jsonb('in_the_box').$type<string[]>(),

  // Pricing, GST, Margin & Stock Control
  price: integer('price').notNull(),
  mrp: integer('mrp').notNull(),
  dealerCostInr: integer('dealer_cost_inr'),
  gstRatePct: integer('gst_rate_pct').notNull().default(18),
  hsnCode: text('hsn_code').default('8421'),
  installationFeeInr: integer('installation_fee_inr').notNull().default(0),
  amcAnnualFeeInr: integer('amc_annual_fee_inr').notNull().default(1999),
  emiStartsInr: integer('emi_starts_inr'),
  stockCount: integer('stock_count').notNull().default(12),
  reorderLevel: integer('reorder_level').notNull().default(5),
  inStock: boolean('in_stock').notNull().default(true),
  isFeatured: boolean('is_featured').notNull().default(false),
  isBestseller: boolean('is_bestseller').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),

  // Physical, Build & Electrical Specifications
  mountingType: text('mounting_type'),
  bodyMaterial: text('body_material'),
  colorFinish: text('color_finish'),
  dimensionsMm: text('dimensions_mm'),
  weightKg: text('weight_kg'),
  voltageRange: text('voltage_range'),
  powerWatts: integer('power_watts'),
  countryOfOrigin: text('country_of_origin').default('India'),

  // RO Water Purifier Specific Attributes
  purificationTech: text('purification_tech'),
  purificationStages: integer('purification_stages'),
  storageCapacityL: text('storage_capacity_l'),
  flowRateLabel: text('flow_rate_label'),
  maxInputTdsPpm: integer('max_input_tds_ppm'),
  suitableWaterSources: text('suitable_water_sources'),
  waterRecoveryPct: integer('water_recovery_pct'),

  // Gas Geyser Specific Attributes
  gasType: text('gas_type'),
  heatExchangerMaterial: text('heat_exchanger_material'),
  ignitionType: text('ignition_type'),
  maxWaterPressureBar: text('max_water_pressure_bar'),
  safetyFeatures: jsonb('safety_features').$type<string[]>(),

  // Water Dispenser Specific Attributes
  dispensingTaps: text('dispensing_taps'),
  loadingType: text('loading_type'),
  coolingType: text('cooling_type'),
  coolingCapacityLph: text('cooling_capacity_lph'),
  heatingCapacityLph: text('heating_capacity_lph'),
  cabinetType: text('cabinet_type'),
  childLock: boolean('child_lock').default(false),

  // Warranty, Certification & SEO
  warranty: text('warranty'),
  warrantyMonths: integer('warranty_months').notNull().default(12),
  componentWarranty: text('component_warranty'),
  certification: text('certification'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  specsJson: jsonb('specs_json').$type<Record<string, unknown>>(),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. Product Variants (Finish / Capacity / LPG vs PNG / Tank Size)
export const productVariants = pgTable('product_variants', {
  id: serial('id').primaryKey(),
  productId: text('product_id')
    .references(() => catalogInventory.productId, { onDelete: 'cascade' })
    .notNull(),
  variantCode: text('variant_code').notNull(),
  label: text('label').notNull(),
  capacityLabel: text('capacity_label'),
  finishColor: text('finish_color'),
  fuelOrVoltage: text('fuel_or_voltage'),
  priceInr: integer('price_inr').notNull(),
  mrpInr: integer('mrp_inr').notNull(),
  stockCount: integer('stock_count').notNull().default(8),
  isDefault: boolean('is_default').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 5. Saved Customer Delivery & Installation Addresses
export const customerAddresses = pgTable('customer_addresses', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid')
    .references(() => users.uid, { onDelete: 'cascade' })
    .notNull(),
  label: text('label').notNull().default('Home'),
  recipientName: text('recipient_name').notNull(),
  phone: text('phone').notNull(),
  addressLine1: text('address_line1').notNull(),
  addressLine2: text('address_line2'),
  landmark: text('landmark'),
  locality: text('locality').notNull(),
  city: text('city').notNull().default('Ahmedabad'),
  state: text('state').notNull().default('Gujarat'),
  pinCode: text('pin_code').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 6. Showroom, WhatsApp & Website Product Inquiries / Quote Leads CRM
export const customerInquiries = pgTable('customer_inquiries', {
  id: serial('id').primaryKey(),
  inquiryCode: text('inquiry_code').notNull().unique(),
  userUid: text('user_uid').references(() => users.uid),
  productId: text('product_id'),
  productName: text('product_name').notNull(),
  productSku: text('product_sku'),
  category: text('category').notNull().default('RO Purifier'),
  customerName: text('customer_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  locality: text('locality').notNull().default('Maninagar, Ahmedabad'),
  pinCode: text('pin_code').notNull().default('380008'),
  waterSource: text('water_source'),
  sourceChannel: text('source_channel').notNull().default('Website Quote'),
  message: text('message'),
  quotedPriceInr: integer('quoted_price_inr'),
  status: text('status').notNull().default('New'),
  followUpDate: text('follow_up_date'),
  assignedTo: text('assigned_to'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 7. GST Orders & Showroom Bills
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderId: text('order_id').notNull().unique(),
  invoiceNumber: text('invoice_number'),
  userUid: text('user_uid')
    .references(() => users.uid)
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email'),
  customerGstin: text('customer_gstin'),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  pinCode: text('pin_code').notNull(),
  paymentMethod: text('payment_method').notNull(),
  paymentStatus: text('payment_status').notNull().default('Pending'),
  paymentGatewayRef: text('payment_gateway_ref'),
  orderStatus: text('order_status').notNull().default('Pending Dispatch'),
  orderSource: text('order_source').notNull().default('Website'),
  couponCode: text('coupon_code'),
  discountInr: integer('discount_inr').notNull().default(0),
  installationFeeInr: integer('installation_fee_inr').notNull().default(0),
  subtotalInr: integer('subtotal_inr'),
  cgstInr: integer('cgst_inr'),
  sgstInr: integer('sgst_inr'),
  gstAmountInr: integer('gst_amount_inr'),
  totalAmount: integer('total_amount').notNull(),
  itemCount: integer('item_count').notNull(),
  itemsSummary: jsonb('items_summary').$type<string[]>().notNull(),
  installationWindow: text('installation_window').notNull(),
  installedBy: text('installed_by'),
  warrantySerialNo: text('warranty_serial_no'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 8. Field Technicians Directory
export const technicians = pgTable('technicians', {
  id: serial('id').primaryKey(),
  employeeCode: text('employee_code'),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  whatsappNumber: text('whatsapp_number'),
  specialty: text('specialty').notNull(),
  zone: text('zone').notNull(),
  experienceYears: integer('experience_years').default(5),
  certifications: text('certifications'),
  ratingAvg: text('rating_avg').default('4.9'),
  completedJobsCount: integer('completed_jobs_count').notNull().default(0),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 9. Service Bookings & Technician Job Cards
export const serviceBookings = pgTable('service_bookings', {
  id: serial('id').primaryKey(),
  bookingId: text('booking_id').notNull().unique(),
  userUid: text('user_uid')
    .references(() => users.uid)
    .notNull(),
  serviceType: text('service_type').notNull(),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  pinCode: text('pin_code').notNull(),
  waterSource: text('water_source').notNull(),
  preferredDate: text('preferred_date').notNull(),
  timeSlot: text('time_slot').notNull(),
  productName: text('product_name'),
  productSku: text('product_sku'),
  applianceBrand: text('appliance_brand'),
  serialNumber: text('serial_number'),
  issueCategory: text('issue_category'),
  priority: text('priority').notNull().default('Normal'),
  underWarranty: boolean('under_warranty').notNull().default(false),
  amcContractCode: text('amc_contract_code'),
  technicianId: integer('technician_id').references(() => technicians.id),
  technicianName: text('technician_name'),
  preTdsPpm: integer('pre_tds_ppm'),
  postTdsPpm: integer('post_tds_ppm'),
  partsUsed: text('parts_used'),
  serviceChargeInr: integer('service_charge_inr'),
  paymentStatus: text('payment_status').notNull().default('Unpaid'),
  customerRating: integer('customer_rating'),
  notes: text('notes'),
  status: text('status').notNull().default('Technician Assigned'),
  completedAt: timestamp('completed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 10. AMC Contracts & Filter Replacement Schedules
export const amcContracts = pgTable('amc_contracts', {
  id: serial('id').primaryKey(),
  contractCode: text('contract_code').notNull().unique(),
  userUid: text('user_uid').references(() => users.uid),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email'),
  customerPhone: text('customer_phone').notNull(),
  locality: text('locality').notNull(),
  productSku: text('product_sku').notNull(),
  productName: text('product_name').notNull(),
  serialNumber: text('serial_number'),
  planTier: text('plan_tier').notNull().default('Gold Comprehensive'),
  annualFeeInr: integer('annual_fee_inr').notNull().default(1999),
  visitsIncluded: integer('visits_included').notNull().default(3),
  visitsCompleted: integer('visits_completed').notNull().default(0),
  startDate: text('start_date').notNull(),
  expiryDate: text('expiry_date').notNull(),
  lastFilterChangeDate: text('last_filter_change_date').notNull(),
  nextFilterDueDate: text('next_filter_due_date').notNull(),
  status: text('status').notNull().default('Active'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 11. Appliance Warranty & Serial Number Registry
export const warrantyRegistrations = pgTable('warranty_registrations', {
  id: serial('id').primaryKey(),
  registrationCode: text('registration_code').notNull().unique(),
  userUid: text('user_uid').references(() => users.uid),
  customerName: text('customer_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  productId: text('product_id'),
  productName: text('product_name').notNull(),
  brand: text('brand').notNull().default('Janki PureFlow'),
  serialNumber: text('serial_number').notNull(),
  invoiceNumber: text('invoice_number'),
  purchaseDate: text('purchase_date').notNull(),
  warrantyExpiryDate: text('warranty_expiry_date').notNull(),
  extendedWarrantyMonths: integer('extended_warranty_months').notNull().default(0),
  status: text('status').notNull().default('Active'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 12. Promo Coupons & Festival Offers (Ready for Future Online Checkout)
export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  title: text('title').notNull(),
  discountType: text('discount_type').notNull().default('flat'),
  discountValue: integer('discount_value').notNull(),
  minOrderInr: integer('min_order_inr').notNull().default(5000),
  maxDiscountInr: integer('max_discount_inr'),
  applicableCategory: text('applicable_category').notNull().default('All Products'),
  validFrom: text('valid_from').notNull(),
  validUntil: text('valid_until').notNull(),
  usageLimit: integer('usage_limit').notNull().default(100),
  usedCount: integer('used_count').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 13. Verified Local Customer Reviews & Ratings
export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  productId: text('product_id').notNull(),
  productSku: text('product_sku').notNull(),
  userUid: text('user_uid').references(() => users.uid),
  authorName: text('author_name').notNull(),
  locality: text('locality').notNull(),
  rating: integer('rating').notNull(),
  title: text('title').notNull(),
  comment: text('comment').notNull(),
  verifiedBuyer: boolean('verified_buyer').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 14. Water Care & Filter Change Reminder Subscribers
export const waterCareAlerts = pgTable('water_care_alerts', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').references(() => users.uid),
  contact: text('contact').notNull(),
  pinCode: text('pin_code').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ==================== DRIZZLE RELATIONS ====================

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  serviceBookings: many(serviceBookings),
  reviews: many(reviews),
  amcContracts: many(amcContracts),
  addresses: many(customerAddresses),
  inquiries: many(customerInquiries),
  warrantyRegistrations: many(warrantyRegistrations),
}));

export const catalogInventoryRelations = relations(catalogInventory, ({ many }) => ({
  variants: many(productVariants),
}));

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(catalogInventory, {
    fields: [productVariants.productId],
    references: [catalogInventory.productId],
  }),
}));

export const customerAddressesRelations = relations(customerAddresses, ({ one }) => ({
  customer: one(users, {
    fields: [customerAddresses.userUid],
    references: [users.uid],
  }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  customer: one(users, {
    fields: [orders.userUid],
    references: [users.uid],
  }),
}));

export const serviceBookingsRelations = relations(serviceBookings, ({ one }) => ({
  customer: one(users, {
    fields: [serviceBookings.userUid],
    references: [users.uid],
  }),
  technician: one(technicians, {
    fields: [serviceBookings.technicianId],
    references: [technicians.id],
  }),
}));
