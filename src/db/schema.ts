import { relations } from 'drizzle-orm';
import { boolean, integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('customer'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderId: text('order_id').notNull().unique(),
  invoiceNumber: text('invoice_number'),
  userUid: text('user_uid')
    .references(() => users.uid)
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerGstin: text('customer_gstin'),
  phone: text('phone').notNull(),
  address: text('address').notNull(),
  pinCode: text('pin_code').notNull(),
  paymentMethod: text('payment_method').notNull(),
  orderStatus: text('order_status').notNull().default('Pending Dispatch'),
  subtotalInr: integer('subtotal_inr'),
  gstAmountInr: integer('gst_amount_inr'),
  totalAmount: integer('total_amount').notNull(),
  itemCount: integer('item_count').notNull(),
  itemsSummary: jsonb('items_summary').$type<string[]>().notNull(),
  installationWindow: text('installation_window').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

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
  technicianName: text('technician_name'),
  preTdsPpm: integer('pre_tds_ppm'),
  postTdsPpm: integer('post_tds_ppm'),
  partsUsed: text('parts_used'),
  serviceChargeInr: integer('service_charge_inr'),
  notes: text('notes'),
  status: text('status').notNull().default('Technician Assigned'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const waterCareAlerts = pgTable('water_care_alerts', {
  id: serial('id').primaryKey(),
  userUid: text('user_uid').references(() => users.uid),
  contact: text('contact').notNull(),
  pinCode: text('pin_code').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const catalogInventory = pgTable('catalog_inventory', {
  id: serial('id').primaryKey(),
  productId: text('product_id').notNull().unique(),
  sku: text('sku').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  subCategory: text('sub_category'),
  artwork: text('artwork'),
  imageUrl: text('image_url'),
  warranty: text('warranty'),
  certification: text('certification'),
  hsnCode: text('hsn_code').default('8421'),
  shortDesc: text('short_desc'),
  specsJson: jsonb('specs_json').$type<Record<string, unknown>>(),
  price: integer('price').notNull(),
  mrp: integer('mrp').notNull(),
  stockCount: integer('stock_count').notNull().default(12),
  inStock: boolean('in_stock').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const technicians = pgTable('technicians', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  specialty: text('specialty').notNull(),
  zone: text('zone').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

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
  planTier: text('plan_tier').notNull().default('Gold Comprehensive'),
  annualFeeInr: integer('annual_fee_inr').notNull().default(1999),
  startDate: text('start_date').notNull(),
  expiryDate: text('expiry_date').notNull(),
  lastFilterChangeDate: text('last_filter_change_date').notNull(),
  nextFilterDueDate: text('next_filter_due_date').notNull(),
  status: text('status').notNull().default('Active'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
  serviceBookings: many(serviceBookings),
  reviews: many(reviews),
  amcContracts: many(amcContracts),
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
}));
