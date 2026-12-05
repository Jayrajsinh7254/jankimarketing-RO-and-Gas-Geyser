import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  createAmcContractRecord,
  createCatalogProductRecord,
  createOrderRecord,
  createReviewRecord,
  createServiceBookingRecord,
  createTechnicianRecord,
  createWaterCareAlert,
  deleteAmcContractRecord,
  deleteCareAlertRecord,
  deleteCatalogProductRecord,
  deleteReviewRecord,
  getAdminOverview,
  getCustomerPortalData,
  getPublicCatalogInventory,
  getPublicReviews,
  getUserBookings,
  getUserOrders,
  isOwnerAdminEmail,
  toggleTechnicianStatus,
  updateAmcContractRecord,
  updateCatalogInventoryItem,
  updateOrderStatus,
  updateServiceBookingAdmin,
  updateUserRoleRecord,
} from './src/db/repository.ts';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { requireAdmin, requireAuth } from './src/middleware/auth.ts';
import type { AuthRequest } from './src/middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('/src/assets/images/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('https://')
  );
}

// Health check endpoint for Cloud Run / Render / Railway probes
app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'janki-marketing' });
});

// Public Google Maps browser config (key is provisioned in env and scoped by HTTP referrers)
app.get('/api/maps-config', (_req, res) => {
  const apiKey =
    process.env.VITE_GOOGLE_MAPS_API_KEY ||
    process.env.GOOGLE_MAPS_API_KEY ||
    '';
  res.json({ apiKey });
});

// Public Live Catalog & Pricing Sync (includes Admin-created products)
app.get('/api/catalog-stock', async (_req, res) => {
  try {
    const items = await getPublicCatalogInventory();
    res.json(
      items.map((i) => ({
        productId: i.productId,
        sku: i.sku,
        name: i.name,
        category: i.category,
        subCategory: i.subCategory,
        artwork: i.artwork,
        imageUrl: i.imageUrl,
        warranty: i.warranty,
        certification: i.certification,
        hsnCode: i.hsnCode,
        shortDesc: i.shortDesc,
        specsJson: i.specsJson,
        price: i.price,
        mrp: i.mrp,
        stockCount: i.stockCount,
        inStock: i.inStock,
      }))
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to load catalog stock.';
    res.status(500).json({ error: msg });
  }
});

// Public Verified Local Reviews
app.get('/api/reviews', async (req, res) => {
  try {
    const productId = typeof req.query.productId === 'string' ? req.query.productId : undefined;
    const rows = await getPublicReviews(productId);
    res.json(
      rows.map((r) => ({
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
      }))
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to load customer reviews.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/reviews', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { productId, productSku, authorName, locality, rating, title, comment } = req.body ?? {};
    if (!productId || !authorName || !locality || !title || !comment || typeof rating !== 'number') {
      return res.status(400).json({ error: 'Rating, locality, title, and review comment are required.' });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
    }
    const created = await createReviewRecord({
      productId: String(productId).trim(),
      productSku: String(productSku ?? productId).trim(),
      userUid: req.user!.uid,
      authorName: String(authorName).trim().slice(0, 80),
      locality: String(locality).trim().slice(0, 80),
      rating: Math.round(rating),
      title: String(title).trim().slice(0, 120),
      comment: String(comment).trim().slice(0, 1000),
    });
    res.status(201).json({
      id: created.id,
      productId: created.productId,
      productSku: created.productSku,
      authorName: created.authorName,
      locality: created.locality,
      rating: created.rating,
      title: created.title,
      comment: created.comment,
      verifiedBuyer: created.verifiedBuyer,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to submit review.';
    res.status(500).json({ error: msg });
  }
});

// Current Signed-In User Role
app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
  const isAdmin = req.userRole === 'admin' || isOwnerAdminEmail(req.user?.email);
  res.json({
    uid: req.user!.uid,
    email: req.user?.email ?? '',
    displayName: typeof req.user?.name === 'string' ? req.user.name : '',
    role: isAdmin ? 'admin' : 'customer',
    isAdmin,
  });
});

// Authenticated Customer Account Portal (Orders + Service Visits + AMC Contracts)
app.get('/api/portal/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const portal = await getCustomerPortalData(req.user!.uid, req.user?.email);
    res.json(portal);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to load your customer portal.';
    res.status(500).json({ error: msg });
  }
});

// Authenticated Service Bookings (Customer)
app.get('/api/bookings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await getUserBookings(req.user!.uid);
    res.json(
      rows.map((r) => ({
        id: r.bookingId,
        serviceType: r.serviceType,
        fullName: r.fullName,
        phone: r.phone,
        address: r.address,
        pinCode: r.pinCode,
        waterSource: r.waterSource,
        preferredDate: r.preferredDate,
        timeSlot: r.timeSlot,
        productName: r.productName ?? undefined,
        technicianName: r.technicianName ?? undefined,
        preTdsPpm: r.preTdsPpm,
        postTdsPpm: r.postTdsPpm,
        partsUsed: r.partsUsed,
        serviceChargeInr: r.serviceChargeInr,
        notes: r.notes ?? undefined,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      }))
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to load bookings.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/bookings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = req.body ?? {};
    const {
      serviceType,
      fullName,
      phone,
      address,
      pinCode,
      waterSource,
      preferredDate,
      timeSlot,
      productName,
    } = body;

    if (!serviceType || !fullName || !phone || !address || !pinCode || !waterSource || !preferredDate || !timeSlot) {
      return res.status(400).json({ error: 'All appointment details are required.' });
    }

    const bookingId = `JM-SRV-${Math.floor(4000 + Math.random() * 5900)}`;
    const created = await createServiceBookingRecord({
      bookingId,
      userUid: req.user!.uid,
      serviceType: String(serviceType),
      fullName: String(fullName),
      phone: String(phone),
      address: String(address),
      pinCode: String(pinCode),
      waterSource: String(waterSource),
      preferredDate: String(preferredDate),
      timeSlot: String(timeSlot),
      productName: productName ? String(productName) : undefined,
    });

    res.status(201).json({
      id: created.bookingId,
      serviceType: created.serviceType,
      fullName: created.fullName,
      phone: created.phone,
      address: created.address,
      pinCode: created.pinCode,
      waterSource: created.waterSource,
      preferredDate: created.preferredDate,
      timeSlot: created.timeSlot,
      productName: created.productName ?? undefined,
      technicianName: created.technicianName ?? undefined,
      notes: created.notes ?? undefined,
      status: created.status,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to save booking.';
    res.status(500).json({ error: msg });
  }
});

// Authenticated Orders (Customer)
app.get('/api/orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await getUserOrders(req.user!.uid);
    res.json(
      rows.map((r) => ({
        orderId: r.orderId,
        invoiceNumber: r.invoiceNumber,
        customerName: r.customerName,
        customerGstin: r.customerGstin,
        phone: r.phone,
        address: r.address,
        pinCode: r.pinCode,
        paymentMethod: r.paymentMethod,
        orderStatus: r.orderStatus,
        subtotalInr: r.subtotalInr,
        gstAmountInr: r.gstAmountInr,
        totalAmount: r.totalAmount,
        itemCount: r.itemCount,
        itemsSummary: r.itemsSummary,
        installationWindow: r.installationWindow,
        createdAt: r.createdAt.toISOString(),
      }))
    );
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to load orders.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = req.body ?? {};
    const {
      customerName,
      customerGstin,
      phone,
      address,
      pinCode,
      paymentMethod,
      totalAmount,
      itemCount,
      itemsSummary,
      installationWindow,
    } = body;

    if (
      !customerName ||
      !phone ||
      !address ||
      !pinCode ||
      !paymentMethod ||
      typeof totalAmount !== 'number' ||
      typeof itemCount !== 'number' ||
      !Array.isArray(itemsSummary) ||
      !installationWindow
    ) {
      return res.status(400).json({ error: 'Complete order details are required.' });
    }

    const totalInr = Math.max(1, Math.round(totalAmount));
    const subtotalInr = Math.round(totalInr / 1.18);
    const gstAmountInr = totalInr - subtotalInr;
    const seq = Math.floor(1040 + Math.random() * 8900);
    const orderId = `JM-${seq}`;
    const invoiceNumber = `JM/2026-27/${seq}`;

    const created = await createOrderRecord({
      orderId,
      invoiceNumber,
      userUid: req.user!.uid,
      customerName: String(customerName).trim(),
      customerGstin: customerGstin ? String(customerGstin).trim().toUpperCase().slice(0, 20) : null,
      phone: String(phone).trim(),
      address: String(address).trim(),
      pinCode: String(pinCode).trim(),
      paymentMethod: String(paymentMethod),
      subtotalInr,
      gstAmountInr,
      totalAmount: totalInr,
      itemCount: Math.max(1, Math.round(itemCount)),
      itemsSummary: itemsSummary.map((s: unknown) => String(s)),
      installationWindow: String(installationWindow),
    });

    res.status(201).json({
      orderId: created.orderId,
      invoiceNumber: created.invoiceNumber,
      customerName: created.customerName,
      customerGstin: created.customerGstin,
      phone: created.phone,
      address: created.address,
      pinCode: created.pinCode,
      paymentMethod: created.paymentMethod,
      orderStatus: created.orderStatus,
      subtotalInr: created.subtotalInr,
      gstAmountInr: created.gstAmountInr,
      totalAmount: created.totalAmount,
      itemCount: created.itemCount,
      itemsSummary: created.itemsSummary,
      installationWindow: created.installationWindow,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to place order.';
    res.status(500).json({ error: msg });
  }
});

// Public / Optional-Auth Water Care Reminder Signup
app.post('/api/care-alerts', async (req, res) => {
  try {
    const contact = String(req.body?.contact ?? '').trim();
    const pinCode = String(req.body?.pinCode ?? '380008').trim();
    if (!contact) {
      return res.status(400).json({ error: 'Contact email or mobile number is required.' });
    }

    let userUid: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      try {
        const decoded = await adminAuth.verifyIdToken(authHeader.split('Bearer ')[1]);
        userUid = decoded.uid;
      } catch {
        userUid = null;
      }
    }

    const created = await createWaterCareAlert({ userUid, contact, pinCode });
    res.status(201).json({ id: created.id, status: 'Subscribed' });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to register reminder.';
    res.status(500).json({ error: msg });
  }
});

// ==================== ADMIN OPERATIONS API ====================

app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const overview = await getAdminOverview();
    res.json(overview);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to load admin overview.';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/admin/orders/:orderId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { orderId } = req.params;
    const orderStatus = String(req.body?.orderStatus ?? '').trim();
    if (!orderStatus) {
      return res.status(400).json({ error: 'Order status is required.' });
    }
    const updated = await updateOrderStatus(orderId, orderStatus);
    if (!updated) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    res.json({ orderId: updated.orderId, orderStatus: updated.orderStatus });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to update order.';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/admin/bookings/:bookingId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status, technicianName, notes, preTdsPpm, postTdsPpm, partsUsed, serviceChargeInr } =
      req.body ?? {};
    const updated = await updateServiceBookingAdmin(bookingId, {
      status: status !== undefined ? String(status) : undefined,
      technicianName:
        technicianName !== undefined ? (technicianName ? String(technicianName) : null) : undefined,
      notes: notes !== undefined ? (notes ? String(notes) : null) : undefined,
      preTdsPpm: typeof preTdsPpm === 'number' ? Math.max(0, Math.round(preTdsPpm)) : undefined,
      postTdsPpm: typeof postTdsPpm === 'number' ? Math.max(0, Math.round(postTdsPpm)) : undefined,
      partsUsed: partsUsed !== undefined ? (partsUsed ? String(partsUsed) : null) : undefined,
      serviceChargeInr:
        typeof serviceChargeInr === 'number' ? Math.max(0, Math.round(serviceChargeInr)) : undefined,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Service booking not found.' });
    }
    res.json({
      id: updated.bookingId,
      status: updated.status,
      technicianName: updated.technicianName ?? undefined,
      preTdsPpm: updated.preTdsPpm,
      postTdsPpm: updated.postTdsPpm,
      partsUsed: updated.partsUsed,
      serviceChargeInr: updated.serviceChargeInr,
      notes: updated.notes ?? undefined,
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to update service booking.';
    res.status(500).json({ error: msg });
  }
});

// Create New Product directly from Admin
app.post('/api/admin/products', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      name,
      sku,
      category,
      subCategory,
      artwork,
      imageUrl,
      warranty,
      certification,
      hsnCode,
      shortDesc,
      price,
      mrp,
      stockCount,
      technologies,
      purityStat,
      flowLabel,
      tankCapacityL,
    } = req.body ?? {};

    if (!name || !sku || !category || typeof price !== 'number' || typeof mrp !== 'number') {
      return res.status(400).json({ error: 'Name, SKU, category, INR price, and MRP are required.' });
    }

    const safeImage =
      typeof imageUrl === 'string' && isSafeImageUrl(imageUrl)
        ? imageUrl.trim()
        : '/src/assets/images/product_apex_ro_1794817506785.jpg';

    const slug = String(name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 28);
    const productId = `jm-custom-${slug}-${Math.floor(100 + Math.random() * 899)}`;

    const created = await createCatalogProductRecord({
      productId,
      sku: String(sku).trim().toUpperCase(),
      name: String(name).trim(),
      category: String(category).trim(),
      subCategory: String(subCategory || category).trim(),
      artwork: String(artwork || 'wall-mount').trim(),
      imageUrl: safeImage,
      warranty: String(warranty || '1 Yr On-Site Warranty').trim(),
      certification: String(certification || 'ISO 9001 Certified').trim(),
      hsnCode: String(
        hsnCode || (category === 'Gas Geyser' ? '8419' : category === 'Dispenser' ? '8418' : '8421')
      ).trim(),
      shortDesc: String(
        shortDesc || `${name} supplied and installed by Janki Marketing, Maninagar, Ahmedabad.`
      ).trim(),
      price: Math.max(1, Math.round(price)),
      mrp: Math.max(Math.round(price), Math.round(mrp)),
      stockCount: typeof stockCount === 'number' ? Math.max(0, Math.round(stockCount)) : 10,
      specsJson: {
        technologies: Array.isArray(technologies)
          ? technologies.map((t: unknown) => String(t))
          : ['OEM Certified', 'Maninagar Service'],
        purityStat: String(purityStat || 'Showroom Verified Performance'),
        flowLabel: flowLabel ? String(flowLabel) : undefined,
        tankCapacityL: typeof tankCapacityL === 'number' ? tankCapacityL : 10,
      },
    });

    res.status(201).json({
      productId: created.productId,
      sku: created.sku,
      name: created.name,
      category: created.category,
      price: created.price,
      mrp: created.mrp,
      stockCount: created.stockCount,
      inStock: created.inStock,
      imageUrl: created.imageUrl,
      hsnCode: created.hsnCode,
      updatedAt: created.updatedAt.toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to create product.';
    res.status(500).json({ error: msg });
  }
});

// Delete Product directly from Admin
app.delete('/api/admin/products/:productId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { productId } = req.params;
    const deleted = await deleteCatalogProductRecord(productId);
    if (!deleted) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    res.json({ deleted: true, productId: deleted.productId });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to delete product.';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/admin/inventory/:productId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { productId } = req.params;
    const { price, mrp, stockCount, inStock } = req.body ?? {};
    const updated = await updateCatalogInventoryItem(productId, {
      price: typeof price === 'number' ? price : undefined,
      mrp: typeof mrp === 'number' ? mrp : undefined,
      stockCount: typeof stockCount === 'number' ? stockCount : undefined,
      inStock: typeof inStock === 'boolean' ? inStock : undefined,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Inventory item not found.' });
    }
    res.json({
      productId: updated.productId,
      price: updated.price,
      mrp: updated.mrp,
      stockCount: updated.stockCount,
      inStock: updated.inStock,
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to update inventory.';
    res.status(500).json({ error: msg });
  }
});

// AMC Renewal & Filter Tracking CRUD
app.post('/api/admin/amc', requireAuth, requireAdmin, async (req, res) => {
  try {
    const {
      customerName,
      customerEmail,
      customerPhone,
      locality,
      productSku,
      productName,
      planTier,
      annualFeeInr,
      startDate,
      expiryDate,
      lastFilterChangeDate,
      nextFilterDueDate,
      notes,
    } = req.body ?? {};

    if (!customerName || !customerPhone || !locality || !productName || !startDate || !expiryDate) {
      return res.status(400).json({ error: 'Customer name, phone, locality, product, and dates are required.' });
    }

    const contractCode = `JM-AMC-${new Date().getFullYear()}-${Math.floor(200 + Math.random() * 799)}`;
    const created = await createAmcContractRecord({
      contractCode,
      customerName: String(customerName).trim(),
      customerEmail: customerEmail ? String(customerEmail).trim() : null,
      customerPhone: String(customerPhone).trim(),
      locality: String(locality).trim(),
      productSku: String(productSku || 'JM-RO-700').trim(),
      productName: String(productName).trim(),
      planTier: String(planTier || 'Gold Comprehensive'),
      annualFeeInr: typeof annualFeeInr === 'number' ? annualFeeInr : 1999,
      startDate: String(startDate),
      expiryDate: String(expiryDate),
      lastFilterChangeDate: String(lastFilterChangeDate || startDate),
      nextFilterDueDate: String(nextFilterDueDate || expiryDate),
      notes: notes ? String(notes).trim() : null,
    });

    res.status(201).json({
      ...created,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to create AMC contract.';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/admin/amc/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { status, expiryDate, lastFilterChangeDate, nextFilterDueDate, notes } = req.body ?? {};
    const updated = await updateAmcContractRecord(id, {
      status: status !== undefined ? String(status) : undefined,
      expiryDate: expiryDate !== undefined ? String(expiryDate) : undefined,
      lastFilterChangeDate:
        lastFilterChangeDate !== undefined ? String(lastFilterChangeDate) : undefined,
      nextFilterDueDate: nextFilterDueDate !== undefined ? String(nextFilterDueDate) : undefined,
      notes: notes !== undefined ? (notes ? String(notes) : null) : undefined,
    });
    if (!updated) {
      return res.status(404).json({ error: 'AMC contract not found.' });
    }
    res.json({ ...updated, createdAt: updated.createdAt.toISOString() });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to update AMC contract.';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/admin/amc/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await deleteAmcContractRecord(id);
    res.json({ deleted: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to delete AMC contract.';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/admin/reviews/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await deleteReviewRecord(id);
    res.json({ deleted: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to delete review.';
    res.status(500).json({ error: msg });
  }
});

app.post('/api/admin/technicians', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, phone, specialty, zone } = req.body ?? {};
    if (!name || !phone || !specialty || !zone) {
      return res.status(400).json({ error: 'Technician name, phone, specialty, and zone are required.' });
    }
    const created = await createTechnicianRecord({
      name: String(name).trim(),
      phone: String(phone).trim(),
      specialty: String(specialty).trim(),
      zone: String(zone).trim(),
    });
    res.status(201).json({
      id: created.id,
      name: created.name,
      phone: created.phone,
      specialty: created.specialty,
      zone: created.zone,
      active: created.active,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to add technician.';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/admin/technicians/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const active = Boolean(req.body?.active);
    const updated = await toggleTechnicianStatus(id, active);
    if (!updated) {
      return res.status(404).json({ error: 'Technician not found.' });
    }
    res.json({ id: updated.id, active: updated.active });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to update technician.';
    res.status(500).json({ error: msg });
  }
});

app.patch('/api/admin/users/:uid/role', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { uid } = req.params;
    const role = req.body?.role === 'admin' ? 'admin' : 'customer';
    const updated = await updateUserRoleRecord(uid, role);
    if (!updated) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json({ uid: updated.uid, role: updated.role });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to update user role.';
    res.status(500).json({ error: msg });
  }
});

app.delete('/api/admin/alerts/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await deleteCareAlertRecord(id);
    res.json({ deleted: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Unable to remove alert.';
    res.status(500).json({ error: msg });
  }
});

// Guarantee /api/* routes always return JSON and never fall through to SPA index.html
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.path.startsWith('/api')) {
    const msg = err instanceof Error ? err.message : 'Internal server error.';
    return res.status(500).json({ error: msg });
  }
  next(err);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Janki Marketing server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
