import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Boxes,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardList,
  Download,
  Droplets,
  FileText,
  Flame,
  GlassWater,
  ImagePlus,
  LayoutDashboard,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatINR } from '../context/LanguageContext';
import { JANKI_BUSINESS_INFO, PRESET_PRODUCT_IMAGES } from '../data/products';
import {
  AdminOverviewPayload,
  AmcContractRecord,
  BookingStatus,
  InquiryStatus,
  InventoryRecord,
  OrderStatus,
  ServiceBooking,
} from '../types/commerce';
import { compressProductPhoto } from '../utils/imageUpload';
import { buildAmcReminderMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { PrintableDocPayload, PrintableDocumentModal } from './PrintableDocumentModal';

interface AdminDashboardViewProps {
  onBackToStorefront: () => void;
  onInventoryChanged: () => void;
}

type AdminTab =
  | 'overview'
  | 'leads'
  | 'orders'
  | 'bookings'
  | 'amc'
  | 'inventory'
  | 'technicians'
  | 'customers';

const INQUIRY_STATUS_OPTIONS: InquiryStatus[] = [
  'New',
  'Contacted',
  'Demo Scheduled',
  'Converted',
  'Closed',
];

const ORDER_STATUS_OPTIONS: OrderStatus[] = [
  'Pending Dispatch',
  'Out for Delivery',
  'Installed',
  'Cancelled',
];

const BOOKING_STATUS_OPTIONS: BookingStatus[] = [
  'Confirmed',
  'Technician Assigned',
  'In Progress',
  'Completed',
  'Cancelled',
];

function getOrderBadgeClass(status?: string): string {
  switch (status) {
    case 'Installed':
      return 'text-[#16a34a] bg-[#f0fdf4] border-[#bbf7d0]';
    case 'Out for Delivery':
      return 'text-[#005baf] bg-[#eaf4fc] border-[#bfdbfe]';
    case 'Cancelled':
      return 'text-[#dc2626] bg-[#fef2f2] border-[#fecaca]';
    default:
      return 'text-[#d97706] bg-[#fffbeb] border-[#fde68a]';
  }
}

function getBookingBadgeClass(status: string): string {
  switch (status) {
    case 'Completed':
      return 'text-[#16a34a] bg-[#f0fdf4] border-[#bbf7d0]';
    case 'In Progress':
    case 'Technician Assigned':
      return 'text-[#005baf] bg-[#eaf4fc] border-[#bfdbfe]';
    case 'Cancelled':
      return 'text-[#dc2626] bg-[#fef2f2] border-[#fecaca]';
    default:
      return 'text-[#d97706] bg-[#fffbeb] border-[#fde68a]';
  }
}

function daysUntil(dateStr: string): number {
  const ts = Date.parse(dateStr);
  if (!Number.isFinite(ts)) return 999;
  return Math.ceil((ts - Date.now()) / (24 * 60 * 60 * 1000));
}

function addMonthsIso(baseDate: Date, months: number): string {
  const d = new Date(baseDate);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  onBackToStorefront,
  onInventoryChanged,
}) => {
  const { user, loading: authLoading, signInWithGoogle, logout, getIdToken, authError } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [forbidden, setForbidden] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Print Modal
  const [printDoc, setPrintDoc] = useState<PrintableDocPayload | null>(null);

  // Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('All');
  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('All');
  const [invCategoryFilter, setInvCategoryFilter] = useState<string>('All');
  const [invSearch, setInvSearch] = useState('');
  const [amcFilter, setAmcFilter] = useState<'all' | 'filter-due' | 'renewal-due' | 'healthy'>('all');

  // Inventory inline edits + Delete confirm
  const [invDrafts, setInvDrafts] = useState<
    Record<string, { price: number; mrp: number; stockCount: number; inStock: boolean }>
  >({});
  const [savingProductId, setSavingProductId] = useState<string | null>(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);

  // Create Product Modal
  const [showCreateProduct, setShowCreateProduct] = useState(false);
  const [prodName, setProdName] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodBrand, setProdBrand] = useState('PureFlow');
  const [prodCategory, setProdCategory] = useState<'RO Purifier' | 'Gas Geyser' | 'Dispenser' | 'Filter Kits'>('RO Purifier');
  const [prodPrice, setProdPrice] = useState('14990');
  const [prodMrp, setProdMrp] = useState('18500');
  const [prodDealerCost, setProdDealerCost] = useState('');
  const [prodStock, setProdStock] = useState('12');
  const [prodWarranty, setProdWarranty] = useState('2 Yr On-Site Warranty');
  const [prodWarrantyMonths, setProdWarrantyMonths] = useState('24');
  const [prodMountingType, setProdMountingType] = useState('Wall-Mount / Countertop');
  const [prodHsn, setProdHsn] = useState('8421');
  const [prodPurityStat, setProdPurityStat] = useState('Reduces TDS up to 95%');
  const [prodFlowLabel, setProdFlowLabel] = useState('15 L/hr');
  const [prodMaxTds, setProdMaxTds] = useState('2000');
  const [prodGasType, setProdGasType] = useState('LPG & Piped Natural Gas (PNG)');
  const [prodDispensingTaps, setProdDispensingTaps] = useState('3 Taps (Hot / Normal / Cold)');
  const [prodImageUrl, setProdImageUrl] = useState(PRESET_PRODUCT_IMAGES[0].url);
  const [prodGalleryUrls, setProdGalleryUrls] = useState<string[]>([]);
  const [prodPhotoUrlInput, setProdPhotoUrlInput] = useState('');
  const [prodPhotoUploading, setProdPhotoUploading] = useState(false);
  const [prodArtwork, setProdArtwork] = useState(PRESET_PRODUCT_IMAGES[0].artwork);
  const [prodShortDesc, setProdShortDesc] = useState('');
  const [creatingProduct, setCreatingProduct] = useState(false);

  // Manage Original Photos Modal (for any existing catalog product)
  const [editingPhotosProduct, setEditingPhotosProduct] = useState<InventoryRecord | null>(null);
  const [editPhotoList, setEditPhotoList] = useState<string[]>([]);
  const [editPhotoUrlInput, setEditPhotoUrlInput] = useState('');
  const [editPhotoUploading, setEditPhotoUploading] = useState(false);
  const [savingPhotos, setSavingPhotos] = useState(false);

  // Warranty Registration Form (in Leads & Warranties tab)
  const [warCustomerName, setWarCustomerName] = useState('');
  const [warPhone, setWarPhone] = useState('');
  const [warProductName, setWarProductName] = useState('PureFlow Apex 7-Stage RO + Copper');
  const [warBrand, setWarBrand] = useState('PureFlow');
  const [warSerial, setWarSerial] = useState('');
  const [warInvoice, setWarInvoice] = useState('');
  const [warPurchaseDate, setWarPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [warMonths, setWarMonths] = useState('12');
  const [creatingWarranty, setCreatingWarranty] = useState(false);

  // Job Card Edit Modal
  const [editingJobCard, setEditingJobCard] = useState<ServiceBooking | null>(null);
  const [jcPreTds, setJcPreTds] = useState('');
  const [jcPostTds, setJcPostTds] = useState('');
  const [jcParts, setJcParts] = useState('');
  const [jcCharge, setJcCharge] = useState('');
  const [jcNotes, setJcNotes] = useState('');
  const [savingJobCard, setSavingJobCard] = useState(false);

  // Add AMC Modal
  const [showCreateAmc, setShowCreateAmc] = useState(false);
  const [amcCustomerName, setAmcCustomerName] = useState('');
  const [amcCustomerEmail, setAmcCustomerEmail] = useState('');
  const [amcCustomerPhone, setAmcCustomerPhone] = useState('');
  const [amcLocality, setAmcLocality] = useState('Maninagar, Ahmedabad');
  const [amcProductName, setAmcProductName] = useState('PureFlow Apex 7-Stage RO + Copper');
  const [amcProductSku, setAmcProductSku] = useState('JM-RO-700');
  const [amcTier, setAmcTier] = useState<AmcContractRecord['planTier']>('Gold Comprehensive');
  const [amcFee, setAmcFee] = useState('1999');
  const [amcStartDate, setAmcStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [amcExpiryDate, setAmcExpiryDate] = useState(addMonthsIso(new Date(), 12));
  const [amcNextFilterDate, setAmcNextFilterDate] = useState(addMonthsIso(new Date(), 6));
  const [creatingAmc, setCreatingAmc] = useState(false);

  // New Technician form
  const [techName, setTechName] = useState('');
  const [techPhone, setTechPhone] = useState('');
  const [techSpecialty, setTechSpecialty] = useState('RO Purifier & Membrane');
  const [techZone, setTechZone] = useState('Maninagar & Daxini Society');
  const [addingTech, setAddingTech] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(''), 2600);
  };

  const loadOverview = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg('');
    setForbidden(false);
    try {
      const token = await getIdToken();
      if (!token) return;
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 403) {
        setForbidden(true);
        setData(null);
        return;
      }
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || 'Could not load admin dashboard.');
      }
      const overview = payload as AdminOverviewPayload;
      setData(overview);

      const drafts: Record<
        string,
        { price: number; mrp: number; stockCount: number; inStock: boolean }
      > = {};
      overview.inventory.forEach((item) => {
        drafts[item.productId] = {
          price: item.price,
          mrp: item.mrp,
          stockCount: item.stockCount,
          inStock: item.inStock,
        };
      });
      setInvDrafts(drafts);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load admin operations.');
    } finally {
      setLoading(false);
    }
  }, [user, getIdToken]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleOrderStatusChange = async (orderId: string, orderStatus: OrderStatus) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ orderStatus }),
    });
    if (res.ok) {
      showToast(`Order ${orderId} updated to ${orderStatus}`);
      await loadOverview();
    }
  };

  const handleBookingUpdate = async (
    bookingId: string,
    patch: {
      status?: BookingStatus;
      technicianName?: string;
      notes?: string;
      preTdsPpm?: number;
      postTdsPpm?: number;
      partsUsed?: string;
      serviceChargeInr?: number;
    }
  ) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      showToast(`Booking ${bookingId} updated`);
      await loadOverview();
    }
  };

  const openJobCardEditor = (b: ServiceBooking) => {
    setEditingJobCard(b);
    setJcPreTds(b.preTdsPpm != null ? String(b.preTdsPpm) : '');
    setJcPostTds(b.postTdsPpm != null ? String(b.postTdsPpm) : '');
    setJcParts(b.partsUsed ?? '');
    setJcCharge(b.serviceChargeInr != null ? String(b.serviceChargeInr) : '399');
    setJcNotes(b.notes ?? '');
  };

  const handleSaveJobCardDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingJobCard) return;
    setSavingJobCard(true);
    try {
      await handleBookingUpdate(editingJobCard.id, {
        preTdsPpm: jcPreTds.trim() ? Number(jcPreTds) : undefined,
        postTdsPpm: jcPostTds.trim() ? Number(jcPostTds) : undefined,
        partsUsed: jcParts.trim(),
        serviceChargeInr: jcCharge.trim() ? Number(jcCharge) : undefined,
        notes: jcNotes.trim(),
      });
      setEditingJobCard(null);
    } finally {
      setSavingJobCard(false);
    }
  };

  const handleSaveInventory = async (item: InventoryRecord) => {
    const draft = invDrafts[item.productId];
    if (!draft) return;
    const token = await getIdToken();
    if (!token) return;
    setSavingProductId(item.productId);
    try {
      const res = await fetch(`/api/admin/inventory/${encodeURIComponent(item.productId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        showToast(`${item.sku} pricing & stock saved`);
        onInventoryChanged();
        await loadOverview();
      }
    } finally {
      setSavingProductId(null);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodSku.trim()) return;
    const token = await getIdToken();
    if (!token) return;
    setCreatingProduct(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: prodName.trim(),
          sku: prodSku.trim().toUpperCase(),
          brand: prodBrand.trim() || 'Janki Marketing',
          category: prodCategory,
          artwork: prodArtwork,
          imageUrl: (prodGalleryUrls[0] || prodImageUrl).trim(),
          galleryUrls:
            prodGalleryUrls.length > 0 ? prodGalleryUrls : [prodImageUrl.trim()],
          warranty: prodWarranty.trim(),
          warrantyMonths: Number(prodWarrantyMonths) || 12,
          mountingType: prodMountingType.trim() || undefined,
          hsnCode: prodHsn.trim(),
          shortDesc: prodShortDesc.trim(),
          price: Number(prodPrice) || 9990,
          mrp: Number(prodMrp) || Number(prodPrice) || 12990,
          dealerCostInr: prodDealerCost ? Number(prodDealerCost) : undefined,
          stockCount: Number(prodStock) || 10,
          purityStat: prodPurityStat.trim(),
          flowLabel: prodFlowLabel.trim(),
          maxInputTdsPpm: prodCategory === 'RO Purifier' ? Number(prodMaxTds) || 2000 : undefined,
          suitableWaterSources:
            prodCategory === 'RO Purifier' ? 'Borewell, Tanker & Municipal Water' : undefined,
          gasType: prodCategory === 'Gas Geyser' ? prodGasType.trim() : undefined,
          dispensingTaps: prodCategory === 'Dispenser' ? prodDispensingTaps.trim() : undefined,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setErrorMsg(payload.error || 'Could not create product.');
        return;
      }
      setShowCreateProduct(false);
      setProdName('');
      setProdSku('');
      setProdDealerCost('');
      setProdShortDesc('');
      setProdGalleryUrls([]);
      setProdPhotoUrlInput('');
      showToast(`Created ${payload.name} (${payload.sku}) in live catalog`);
      onInventoryChanged();
      await loadOverview();
    } finally {
      setCreatingProduct(false);
    }
  };

  const handleUploadNewProductPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setProdPhotoUploading(true);
    setErrorMsg('');
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files).slice(0, 8)) {
        const dataUrl = await compressProductPhoto(file);
        uploaded.push(dataUrl);
      }
      if (uploaded.length > 0) {
        setProdGalleryUrls((prev) => {
          const next = Array.from(new Set([...prev, ...uploaded])).slice(0, 8);
          setProdImageUrl(next[0]);
          return next;
        });
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process image file.');
    } finally {
      setProdPhotoUploading(false);
    }
  };

  const handleAddNewProductPhotoUrl = () => {
    const clean = prodPhotoUrlInput.trim();
    if (!clean) return;
    if (!clean.startsWith('https://') && !clean.startsWith('http://') && !clean.startsWith('/')) {
      setErrorMsg('Please enter a valid https:// image URL.');
      return;
    }
    setProdGalleryUrls((prev) => {
      const next = Array.from(new Set([...prev, clean])).slice(0, 8);
      setProdImageUrl(next[0]);
      return next;
    });
    setProdPhotoUrlInput('');
  };

  const openManagePhotosModal = (item: InventoryRecord) => {
    const initial = Array.from(
      new Set(
        [item.imageUrl, ...(item.galleryUrls ?? [])].filter(
          (u): u is string => typeof u === 'string' && u.trim().length > 0
        )
      )
    );
    setEditingPhotosProduct(item);
    setEditPhotoList(initial);
    setEditPhotoUrlInput('');
  };

  const handleUploadExistingProductPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setEditPhotoUploading(true);
    setErrorMsg('');
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(files).slice(0, 8)) {
        const dataUrl = await compressProductPhoto(file);
        uploaded.push(dataUrl);
      }
      if (uploaded.length > 0) {
        setEditPhotoList((prev) => Array.from(new Set([...prev, ...uploaded])).slice(0, 8));
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process uploaded photo.');
    } finally {
      setEditPhotoUploading(false);
    }
  };

  const handleAddExistingPhotoUrl = () => {
    const clean = editPhotoUrlInput.trim();
    if (!clean) return;
    if (!clean.startsWith('https://') && !clean.startsWith('http://') && !clean.startsWith('/')) {
      setErrorMsg('Please enter a valid https:// photo URL.');
      return;
    }
    setEditPhotoList((prev) => Array.from(new Set([...prev, clean])).slice(0, 8));
    setEditPhotoUrlInput('');
  };

  const handleSaveProductPhotos = async () => {
    if (!editingPhotosProduct || editPhotoList.length === 0) return;
    const token = await getIdToken();
    if (!token) return;
    setSavingPhotos(true);
    setErrorMsg('');
    try {
      const res = await fetch(
        `/api/admin/inventory/${encodeURIComponent(editingPhotosProduct.productId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            imageUrl: editPhotoList[0],
            galleryUrls: editPhotoList,
          }),
        }
      );
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || 'Could not save product photos.');
      }
      showToast(`Saved ${editPhotoList.length} original photo(s) for ${editingPhotosProduct.name}`);
      setEditingPhotosProduct(null);
      onInventoryChanged();
      await loadOverview();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save photos.');
    } finally {
      setSavingPhotos(false);
    }
  };

  const handleInquiryStatusChange = async (id: number, status: InquiryStatus) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/inquiries/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast(`Inquiry updated to ${status}`);
      await loadOverview();
    }
  };

  const handleDeleteInquiry = async (id: number) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/inquiries/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      showToast('Inquiry lead removed');
      await loadOverview();
    }
  };

  const handleCreateWarranty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!warCustomerName.trim() || !warPhone.trim() || !warSerial.trim()) return;
    const token = await getIdToken();
    if (!token) return;
    setCreatingWarranty(true);
    try {
      const purchase = new Date(warPurchaseDate);
      const months = Math.max(6, Number(warMonths) || 12);
      const res = await fetch('/api/admin/warranties', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: warCustomerName.trim(),
          phone: warPhone.trim(),
          productName: warProductName.trim(),
          brand: warBrand.trim() || 'Janki Marketing',
          serialNumber: warSerial.trim().toUpperCase(),
          invoiceNumber: warInvoice.trim() || undefined,
          purchaseDate: warPurchaseDate,
          warrantyExpiryDate: addMonthsIso(purchase, months),
        }),
      });
      if (res.ok) {
        setWarCustomerName('');
        setWarPhone('');
        setWarSerial('');
        setWarInvoice('');
        showToast('Appliance serial warranty registered');
        await loadOverview();
      }
    } finally {
      setCreatingWarranty(false);
    }
  };

  const handleDeleteWarranty = async (id: number) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/warranties/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      showToast('Warranty registration deleted');
      await loadOverview();
    }
  };

  const handleDeleteProduct = async (item: InventoryRecord) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/products/${encodeURIComponent(item.productId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setConfirmDeleteProductId(null);
      showToast(`Removed ${item.name} (${item.sku}) from catalog`);
      onInventoryChanged();
      await loadOverview();
    }
  };

  const handleCreateAmc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amcCustomerName.trim() || !amcCustomerPhone.trim()) return;
    const token = await getIdToken();
    if (!token) return;
    setCreatingAmc(true);
    try {
      const res = await fetch('/api/admin/amc', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: amcCustomerName.trim(),
          customerEmail: amcCustomerEmail.trim() || null,
          customerPhone: amcCustomerPhone.trim(),
          locality: amcLocality.trim(),
          productSku: amcProductSku.trim(),
          productName: amcProductName.trim(),
          planTier: amcTier,
          annualFeeInr: Number(amcFee) || 1999,
          startDate: amcStartDate,
          expiryDate: amcExpiryDate,
          lastFilterChangeDate: amcStartDate,
          nextFilterDueDate: amcNextFilterDate,
        }),
      });
      if (res.ok) {
        setShowCreateAmc(false);
        setAmcCustomerName('');
        setAmcCustomerEmail('');
        setAmcCustomerPhone('');
        showToast('AMC contract registered in tracker');
        await loadOverview();
      }
    } finally {
      setCreatingAmc(false);
    }
  };

  const handleAmcLogFilter = async (c: AmcContractRecord) => {
    const token = await getIdToken();
    if (!token) return;
    const today = new Date();
    const res = await fetch(`/api/admin/amc/${c.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        lastFilterChangeDate: today.toISOString().slice(0, 10),
        nextFilterDueDate: addMonthsIso(today, 6),
      }),
    });
    if (res.ok) {
      showToast(`Filter swap logged for ${c.contractCode} — next due in 6 months`);
      await loadOverview();
    }
  };

  const handleAmcRenewYear = async (c: AmcContractRecord) => {
    const token = await getIdToken();
    if (!token) return;
    const base = Date.parse(c.expiryDate) > Date.now() ? new Date(c.expiryDate) : new Date();
    const res = await fetch(`/api/admin/amc/${c.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        expiryDate: addMonthsIso(base, 12),
        status: 'Renewed',
      }),
    });
    if (res.ok) {
      showToast(`${c.contractCode} renewed for +1 year`);
      await loadOverview();
    }
  };

  const handleDeleteAmc = async (id: number) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/amc/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      showToast('AMC contract removed');
      await loadOverview();
    }
  };

  const handleAddTechnician = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!techName.trim() || !techPhone.trim()) return;
    const token = await getIdToken();
    if (!token) return;
    setAddingTech(true);
    try {
      const res = await fetch('/api/admin/technicians', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: techName.trim(),
          phone: techPhone.trim(),
          specialty: techSpecialty,
          zone: techZone,
        }),
      });
      if (res.ok) {
        setTechName('');
        setTechPhone('');
        showToast('Technician added to Maninagar dispatch team');
        await loadOverview();
      }
    } finally {
      setAddingTech(false);
    }
  };

  const handleToggleTechnician = async (id: number, active: boolean) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/technicians/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ active }),
    });
    if (res.ok) {
      showToast(active ? 'Technician marked active' : 'Technician set off-duty');
      await loadOverview();
    }
  };

  const handleRoleToggle = async (uid: string, nextRole: 'customer' | 'admin') => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/users/${encodeURIComponent(uid)}/role`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ role: nextRole }),
    });
    if (res.ok) {
      showToast(`Account role updated to ${nextRole}`);
      await loadOverview();
    }
  };

  const handleDeleteAlert = async (id: number) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/alerts/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      showToast('Care alert cleared');
      await loadOverview();
    }
  };

  const handleDeleteReview = async (id: number) => {
    const token = await getIdToken();
    if (!token) return;
    const res = await fetch(`/api/admin/reviews/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      showToast('Customer review removed');
      await loadOverview();
    }
  };

  const handleExportOrdersCsv = () => {
    if (!data) return;
    const header = ['Order ID', 'GST Invoice', 'Customer', 'Phone', 'PIN', 'Status', 'Payment', 'Total (INR)', 'Items', 'Date'];
    const rows = data.orders.map((o) => [
      o.orderId,
      o.invoiceNumber || o.orderId,
      `"${o.customerName.replace(/"/g, '""')}"`,
      o.phone,
      o.pinCode,
      o.orderStatus ?? 'Pending Dispatch',
      o.paymentMethod,
      String(o.totalAmount),
      `"${o.itemsSummary.join('; ').replace(/"/g, '""')}"`,
      o.createdAt.slice(0, 10),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `janki-marketing-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    const q = orderSearch.trim().toLowerCase();
    return data.orders.filter((o) => {
      const statusOk = orderStatusFilter === 'All' || (o.orderStatus ?? 'Pending Dispatch') === orderStatusFilter;
      const qOk =
        !q ||
        o.orderId.toLowerCase().includes(q) ||
        (o.invoiceNumber ?? '').toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        o.pinCode.includes(q);
      return statusOk && qOk;
    });
  }, [data, orderSearch, orderStatusFilter]);

  const filteredBookings = useMemo(() => {
    if (!data) return [];
    const q = bookingSearch.trim().toLowerCase();
    return data.bookings.filter((b) => {
      const statusOk = bookingStatusFilter === 'All' || b.status === bookingStatusFilter;
      const qOk =
        !q ||
        b.id.toLowerCase().includes(q) ||
        b.fullName.toLowerCase().includes(q) ||
        b.serviceType.toLowerCase().includes(q) ||
        b.phone.toLowerCase().includes(q) ||
        b.pinCode.includes(q);
      return statusOk && qOk;
    });
  }, [data, bookingSearch, bookingStatusFilter]);

  const filteredInventory = useMemo(() => {
    if (!data) return [];
    const q = invSearch.trim().toLowerCase();
    return data.inventory.filter((item) => {
      const catOk = invCategoryFilter === 'All' || item.category === invCategoryFilter;
      const qOk =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [data, invCategoryFilter, invSearch]);

  const filteredAmc = useMemo(() => {
    if (!data) return [];
    return data.amcContracts.filter((c) => {
      const filterDays = daysUntil(c.nextFilterDueDate);
      const expDays = daysUntil(c.expiryDate);
      if (amcFilter === 'filter-due') return filterDays <= 14;
      if (amcFilter === 'renewal-due') return expDays <= 30 || c.status === 'Expired' || c.status === 'Renewal Due';
      if (amcFilter === 'healthy') return filterDays > 14 && expDays > 30;
      return true;
    });
  }, [data, amcFilter]);

  // 1. Standalone Credential Gate (Auth session check, Sign-In, or Unauthorized Block)
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#f4f9fd]">
        <div className="bg-white border border-[#d6e6f5] rounded-2xl p-8 w-full max-w-md text-center space-y-4 shadow-[0_8px_24px_-6px_rgba(10,37,64,0.08)]">
          <RefreshCw className="w-7 h-7 text-[#005baf] animate-spin mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-[#0a2540]">Verifying administrator credentials…</p>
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

  if (forbidden) {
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
              Signed in as <strong className="text-[#0a2540]">{user.email}</strong>. This account does not have store admin permissions.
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

  const navTabs: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Analytics Overview', icon: <LayoutDashboard className="w-4 h-4" aria-hidden="true" /> },
    {
      id: 'leads',
      label: 'Leads & Warranties',
      icon: <ClipboardList className="w-4 h-4" aria-hidden="true" />,
      badge: data?.metrics.openInquiries,
    },
    {
      id: 'orders',
      label: 'Orders & GST Bills',
      icon: <Package className="w-4 h-4" aria-hidden="true" />,
      badge: data?.metrics.pendingOrders,
    },
    {
      id: 'bookings',
      label: 'Service & Job Cards',
      icon: <Wrench className="w-4 h-4" aria-hidden="true" />,
      badge: data?.metrics.openBookings,
    },
    {
      id: 'amc',
      label: 'AMC & Filter Alerts',
      icon: <CalendarClock className="w-4 h-4" aria-hidden="true" />,
      badge: (data?.metrics.amcDueCount ?? 0) + (data?.metrics.filterDueCount ?? 0),
    },
    {
      id: 'inventory',
      label: 'Catalog & Products',
      icon: <Boxes className="w-4 h-4" aria-hidden="true" />,
      badge: data?.metrics.lowStockCount,
    },
    {
      id: 'technicians',
      label: 'Technicians',
      icon: <Users className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'customers',
      label: 'Customers & Reviews',
      icon: <BellRing className="w-4 h-4" aria-hidden="true" />,
      badge: data?.metrics.totalAlerts,
    },
  ];

  const activeTabLabel = navTabs.find((t) => t.id === activeTab)?.label ?? 'Analytics Overview';

  const maxMonthlyRev = Math.max(
    1,
    ...(data?.analytics?.monthlyRevenue?.map((m) => m.revenueInr) ?? [1])
  );

  return (
    <>
      <div className="no-print min-h-[calc(100vh-77px)] bg-[#f4f9fd] flex flex-col lg:flex-row">
        {/* Left Workspace Sidebar (256px) */}
        <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-r border-[#d6e6f5] shrink-0 flex flex-col justify-between p-4 lg:p-5">
          <div className="space-y-6">
            <div className="flex items-center justify-between lg:block space-y-1 px-2">
              <div className="font-tech text-[11px] font-bold text-[#005baf] uppercase tracking-wider">
                ADMIN WORKSPACE
              </div>
              <div className="text-sm font-extrabold text-[#0a2540]">
                {JANKI_BUSINESS_INFO.name}
              </div>
              <div className="text-[11px] text-[#717785] hidden lg:block">
                GSTIN {JANKI_BUSINESS_INFO.gstin}
              </div>
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0" aria-label="Admin sections">
              {navTabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#eaf4fc] text-[#005baf]'
                        : 'text-[#404754] hover:bg-[#f4f9fd] hover:text-[#0a2540]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {tab.icon}
                      <span>{tab.label}</span>
                    </span>
                    {typeof tab.badge === 'number' && tab.badge > 0 && (
                      <span className="font-tech text-[11px] font-bold px-1.5 py-0.5 rounded bg-white border border-[#d6e6f5] text-[#0a2540] tabular-nums">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="hidden lg:block pt-5 mt-6 border-t border-[#d6e6f5] space-y-3">
            <div className="px-2">
              <div className="text-[11px] font-semibold text-[#717785]">Signed in Admin</div>
              <div className="text-xs font-bold text-[#0a2540] truncate mt-0.5">{user.email}</div>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={onBackToStorefront}
                className="w-full h-9 px-3 rounded-lg border border-[#d6e6f5] text-xs font-semibold text-[#0a2540] hover:bg-[#f4f9fd] inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Storefront View</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="w-full h-9 px-3 rounded-lg text-xs font-semibold text-[#404754] hover:text-[#dc2626] hover:bg-[#fef2f2] inline-flex items-center gap-2 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* Top Workspace Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#d6e6f5]">
            <div>
              <div className="font-tech text-xs text-[#717785]">
                Janki Marketing / Admin / <span className="text-[#005baf] font-semibold">{activeTabLabel}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a2540] tracking-tight mt-0.5">
                {activeTabLabel}
              </h1>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={loadOverview}
                disabled={loading}
                className="h-10 px-4 rounded-lg bg-white border border-[#d6e6f5] hover:border-[#005baf] text-xs font-semibold text-[#0a2540] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh</span>
              </button>

              <button
                type="button"
                onClick={handleExportOrdersCsv}
                disabled={!data || data.orders.length === 0}
                className="h-10 px-4 rounded-lg bg-[#005baf] hover:bg-[#004d94] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export Orders CSV</span>
              </button>
            </div>
          </div>

          {toastMsg && (
            <div className="rounded-lg bg-[#f0fdf4] border border-[#bbf7d0] px-4 py-2.5 text-xs font-semibold text-[#16a34a] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{toastMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg bg-[#fef2f2] border border-[#fecaca] px-4 py-3 text-xs font-semibold text-[#dc2626]">
              {errorMsg}
            </div>
          )}

          {loading && !data ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="h-28 rounded-xl bg-white border border-[#d6e6f5] animate-pulse" />
              ))}
            </div>
          ) : !data ? null : (
            <>
              {/* ==================== TAB 1: ANALYTICS OVERVIEW ==================== */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* 4 KPI Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="bg-white border border-[#d6e6f5] rounded-xl p-5 space-y-1.5">
                      <div className="text-xs font-semibold text-[#404754]">Gross Revenue (INR)</div>
                      <div className="font-tech text-2xl font-bold text-[#0a2540] tabular-nums">
                        {formatINR(data.metrics.totalRevenue)}
                      </div>
                      <div className="text-[11px] text-[#16a34a] font-semibold">
                        Across {data.metrics.totalOrders} GST-invoiced orders
                      </div>
                    </div>

                    <div className="bg-white border border-[#d6e6f5] rounded-xl p-5 space-y-1.5">
                      <div className="text-xs font-semibold text-[#404754]">AMC &amp; Filter Alerts Due</div>
                      <div className="font-tech text-2xl font-bold text-[#d97706] tabular-nums">
                        {data.metrics.amcDueCount + data.metrics.filterDueCount}
                      </div>
                      <div className="text-[11px] text-[#404754]">
                        {data.metrics.amcDueCount} renewals · {data.metrics.filterDueCount} filter swaps
                      </div>
                    </div>

                    <div className="bg-white border border-[#d6e6f5] rounded-xl p-5 space-y-1.5">
                      <div className="text-xs font-semibold text-[#404754]">Active Service Visits</div>
                      <div className="font-tech text-2xl font-bold text-[#005baf] tabular-nums">
                        {data.metrics.openBookings}
                      </div>
                      <div className="text-[11px] text-[#404754]">
                        {data.metrics.totalBookings} total RO, Geyser &amp; Dispenser tickets
                      </div>
                    </div>

                    <div className="bg-white border border-[#d6e6f5] rounded-xl p-5 space-y-1.5">
                      <div className="text-xs font-semibold text-[#404754]">Verified Local Rating</div>
                      <div className="font-tech text-2xl font-bold text-[#0a2540] tabular-nums flex items-center gap-1.5">
                        <span>{data.metrics.avgReviewRating} / 5</span>
                        <Star className="w-4 h-4 text-[#f59e0b] fill-[#f59e0b]" aria-hidden="true" />
                      </div>
                      <div className="text-[11px] text-[#404754]">
                        {data.metrics.totalReviews} reviews · {data.metrics.lowStockCount} low-stock SKUs
                      </div>
                    </div>
                  </div>

                  {/* Visual Revenue & Service Analytics Row */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    {/* Monthly Revenue Trend SVG Bar Chart */}
                    <div className="xl:col-span-7 bg-white border border-[#d6e6f5] rounded-xl p-6 space-y-5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-base font-bold text-[#0a2540]">
                            Monthly Showroom Revenue Trend (INR)
                          </h2>
                          <p className="text-xs text-[#404754]">
                            6-month rolling order revenue &amp; dispatch volume
                          </p>
                        </div>
                        <span className="font-tech text-xs font-bold text-[#005baf] tabular-nums">
                          Peak: {formatINR(maxMonthlyRev)}
                        </span>
                      </div>

                      <div className="w-full overflow-x-auto">
                        <svg
                          viewBox="0 0 600 220"
                          className="w-full min-w-[460px] h-52"
                          role="img"
                          aria-label="Monthly Revenue Bar Chart"
                        >
                          {[0.25, 0.5, 0.75, 1].map((line) => (
                            <line
                              key={line}
                              x1="36"
                              x2="584"
                              y1={176 - line * 140}
                              y2={176 - line * 140}
                              stroke="#eaf4fc"
                              strokeWidth="1"
                            />
                          ))}
                          {data.analytics.monthlyRevenue.map((pt, idx) => {
                            const barCount = Math.max(1, data.analytics.monthlyRevenue.length);
                            const slotW = 540 / barCount;
                            const barW = Math.min(48, slotW * 0.55);
                            const x = 44 + idx * slotW + (slotW - barW) / 2;
                            const h = Math.max(10, Math.round((pt.revenueInr / maxMonthlyRev) * 140));
                            const y = 176 - h;
                            const isLatest = idx === barCount - 1;
                            return (
                              <g key={pt.label}>
                                <rect
                                  x={x}
                                  y={y}
                                  width={barW}
                                  height={h}
                                  rx="6"
                                  fill={isLatest ? '#005baf' : '#75c2ff'}
                                />
                                <text
                                  x={x + barW / 2}
                                  y={y - 6}
                                  textAnchor="middle"
                                  fontSize="10"
                                  fontWeight="700"
                                  fill="#0a2540"
                                >
                                  {pt.revenueInr >= 1000
                                    ? `₹${Math.round(pt.revenueInr / 1000)}k`
                                    : `₹${pt.revenueInr}`}
                                </text>
                                <text
                                  x={x + barW / 2}
                                  y="196"
                                  textAnchor="middle"
                                  fontSize="11"
                                  fontWeight="600"
                                  fill="#404754"
                                >
                                  {pt.label}
                                </text>
                                <text
                                  x={x + barW / 2}
                                  y="211"
                                  textAnchor="middle"
                                  fontSize="9"
                                  fill="#717785"
                                >
                                  {pt.orders} ord
                                </text>
                              </g>
                            );
                          })}
                        </svg>
                      </div>
                    </div>

                    {/* Service Status & Technician Workload */}
                    <div className="xl:col-span-5 bg-white border border-[#d6e6f5] rounded-xl p-6 space-y-5">
                      <div>
                        <h2 className="text-base font-bold text-[#0a2540]">
                          Technician Workload &amp; Service Pipeline
                        </h2>
                        <p className="text-xs text-[#404754]">
                          Active vs completed visits per Maninagar field technician
                        </p>
                      </div>

                      <div className="space-y-3">
                        {data.analytics.technicianWorkload.map((tech) => {
                          const total = Math.max(1, tech.activeJobs + tech.completedJobs);
                          const compPct = Math.round((tech.completedJobs / total) * 100);
                          return (
                            <div key={tech.name} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-[#0a2540]">{tech.name}</span>
                                <span className="font-tech text-[11px] text-[#404754] tabular-nums">
                                  {tech.activeJobs} active · {tech.completedJobs} done
                                </span>
                              </div>
                              <div className="h-2.5 rounded-full bg-[#eaf4fc] overflow-hidden flex">
                                <div
                                  className="h-full bg-[#00a86b]"
                                  style={{ width: `${compPct}%` }}
                                />
                                <div
                                  className="h-full bg-[#005baf]"
                                  style={{ width: `${Math.max(tech.activeJobs > 0 ? 15 : 0, 100 - compPct)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="pt-4 border-t border-[#eaf4fc]">
                        <p className="font-tech text-[11px] font-bold text-[#717785] uppercase mb-2.5">
                          Service Ticket Breakdown
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {data.analytics.serviceStatusBreakdown.map((s) => (
                            <div
                              key={s.status}
                              className="p-2.5 rounded-lg bg-[#f9fcff] border border-[#d6e6f5]"
                            >
                              <div className="text-[11px] text-[#404754] truncate">{s.status}</div>
                              <div className="font-tech text-base font-bold text-[#0a2540] tabular-nums">
                                {s.count}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Category Stock & Valuation Mix */}
                  <div className="bg-white border border-[#d6e6f5] rounded-xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-base font-bold text-[#0a2540]">
                          Showroom Inventory &amp; Valuation by Category
                        </h2>
                        <p className="text-xs text-[#404754]">
                          Live unit stock &amp; INR valuation across RO Purifiers, Gas Geysers, Water Dispensers &amp; Filter Kits
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('inventory')}
                        className="text-xs font-semibold text-[#005baf] hover:underline cursor-pointer"
                      >
                        Manage Products →
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {data.analytics.categoryMix.map((cat) => {
                        const maxUnits = Math.max(1, ...data.analytics.categoryMix.map((c) => c.units));
                        const pct = Math.round((cat.units / maxUnits) * 100);
                        return (
                          <div key={cat.category} className="p-4 rounded-xl bg-[#f9fcff] border border-[#d6e6f5] space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#0a2540] flex items-center gap-1.5">
                                {cat.category === 'Gas Geyser' ? (
                                  <Flame className="w-3.5 h-3.5 text-[#005baf]" aria-hidden="true" />
                                ) : cat.category === 'Dispenser' ? (
                                  <GlassWater className="w-3.5 h-3.5 text-[#005baf]" aria-hidden="true" />
                                ) : (
                                  <Droplets className="w-3.5 h-3.5 text-[#005baf]" aria-hidden="true" />
                                )}
                                <span>{cat.category}</span>
                              </span>
                              <span className="font-tech text-xs font-bold text-[#005baf] tabular-nums">
                                {cat.units} units
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-[#e2effa] overflow-hidden">
                              <div
                                className="h-full bg-[#005baf] rounded-full"
                                style={{ width: `${Math.max(10, pct)}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-[11px] text-[#717785] font-tech tabular-nums">
                              <span>Stock Val</span>
                              <span className="font-semibold text-[#0a2540]">{formatINR(cat.stockValueInr)}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== TAB 2: ORDERS & GST BILLS ==================== */}
              {activeTab === 'orders' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3 justify-between">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-4 h-4 text-[#717785] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="search"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Search Order ID, GST Invoice, customer, PIN..."
                        className="w-full h-10 pl-9 pr-3 rounded-lg bg-white border border-[#d6e6f5] text-xs text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {(['All', ...ORDER_STATUS_OPTIONS] as string[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setOrderStatusFilter(st)}
                          className={`h-9 px-3 rounded-lg text-xs font-semibold whitespace-nowrap border cursor-pointer ${
                            orderStatusFilter === st
                              ? 'bg-[#eaf4fc] border-[#005baf] text-[#005baf]'
                              : 'bg-white border-[#d6e6f5] text-[#404754]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-[#d6e6f5] rounded-xl overflow-x-auto">
                    {filteredOrders.length === 0 ? (
                      <div className="p-10 text-center text-xs text-[#404754]">
                        No orders match the current filter.
                      </div>
                    ) : (
                      <table className="w-full min-w-[920px] text-left border-collapse">
                        <thead>
                          <tr className="bg-[#f9fcff] border-b border-[#d6e6f5] text-[11px] font-bold text-[#404754] uppercase">
                            <th className="py-3 px-4">Order / GST No.</th>
                            <th className="py-3 px-4">Customer &amp; Contact</th>
                            <th className="py-3 px-4">Address / PIN</th>
                            <th className="py-3 px-4">Items</th>
                            <th className="py-3 px-4 text-right">Amount (₹)</th>
                            <th className="py-3 px-4">Fulfillment</th>
                            <th className="py-3 px-4 text-right">Invoice</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#eaf4fc] text-xs">
                          {filteredOrders.map((o) => (
                            <tr key={o.orderId} className="hover:bg-[#f9fcff]">
                              <td className="py-3 px-4 font-tech font-bold text-[#005baf] whitespace-nowrap">
                                {o.orderId}
                                <div className="text-[10px] font-normal text-[#717785]">
                                  {o.invoiceNumber || o.createdAt.slice(0, 10)}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-[#0a2540]">{o.customerName}</div>
                                <div className="font-tech text-[11px] text-[#404754]">{o.phone}</div>
                              </td>
                              <td className="py-3 px-4 max-w-[190px]">
                                <div className="truncate text-[#0a2540]">{o.address}</div>
                                <div className="font-tech text-[11px] text-[#717785]">PIN {o.pinCode}</div>
                              </td>
                              <td className="py-3 px-4 max-w-[210px]">
                                {o.itemsSummary.map((line) => (
                                  <div key={line} className="truncate text-[#404754]">
                                    {line}
                                  </div>
                                ))}
                              </td>
                              <td className="py-3 px-4 text-right font-tech font-bold text-[#0a2540] tabular-nums whitespace-nowrap">
                                {formatINR(o.totalAmount)}
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={o.orderStatus ?? 'Pending Dispatch'}
                                  onChange={(e) =>
                                    handleOrderStatusChange(o.orderId, e.target.value as OrderStatus)
                                  }
                                  aria-label={`Update status for ${o.orderId}`}
                                  className={`h-8 px-2.5 rounded-md border text-xs font-semibold cursor-pointer ${getOrderBadgeClass(o.orderStatus)}`}
                                >
                                  {ORDER_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => setPrintDoc({ type: 'invoice', order: o })}
                                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-[11px] font-semibold whitespace-nowrap cursor-pointer"
                                >
                                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>GST Bill</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TAB 3: SERVICE VISITS & JOB CARDS ==================== */}
              {activeTab === 'bookings' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3 justify-between">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-4 h-4 text-[#717785] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                      <input
                        type="search"
                        value={bookingSearch}
                        onChange={(e) => setBookingSearch(e.target.value)}
                        placeholder="Search Booking ID, customer, appliance..."
                        className="w-full h-10 pl-9 pr-3 rounded-lg bg-white border border-[#d6e6f5] text-xs text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {(['All', ...BOOKING_STATUS_OPTIONS] as string[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setBookingStatusFilter(st)}
                          className={`h-9 px-3 rounded-lg text-xs font-semibold whitespace-nowrap border cursor-pointer ${
                            bookingStatusFilter === st
                              ? 'bg-[#eaf4fc] border-[#005baf] text-[#005baf]'
                              : 'bg-white border-[#d6e6f5] text-[#404754]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white border border-[#d6e6f5] rounded-xl overflow-x-auto">
                    {filteredBookings.length === 0 ? (
                      <div className="p-10 text-center text-xs text-[#404754]">
                        No service visits match the current filter.
                      </div>
                    ) : (
                      <table className="w-full min-w-[980px] text-left border-collapse">
                        <thead>
                          <tr className="bg-[#f9fcff] border-b border-[#d6e6f5] text-[11px] font-bold text-[#404754] uppercase">
                            <th className="py-3 px-4">Booking</th>
                            <th className="py-3 px-4">Service &amp; Appliance</th>
                            <th className="py-3 px-4">Customer &amp; Address</th>
                            <th className="py-3 px-4">Schedule</th>
                            <th className="py-3 px-4">Technician</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Job Card</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#eaf4fc] text-xs">
                          {filteredBookings.map((b) => (
                            <tr key={b.id} className="hover:bg-[#f9fcff]">
                              <td className="py-3 px-4 font-tech font-bold text-[#005baf] whitespace-nowrap">
                                {b.id}
                                <div className="text-[10px] font-normal text-[#717785]">{b.waterSource}</div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-[#0a2540]">{b.serviceType}</div>
                                <div className="text-[11px] text-[#404754]">{b.productName ?? 'General Appliance'}</div>
                                {(b.preTdsPpm != null || b.postTdsPpm != null) && (
                                  <div className="font-tech text-[10px] text-[#00a86b] mt-0.5">
                                    TDS: {b.preTdsPpm ?? '—'} → {b.postTdsPpm ?? '—'} ppm
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-4 max-w-[200px]">
                                <div className="font-semibold text-[#0a2540]">
                                  {b.fullName} · <span className="font-tech">{b.phone}</span>
                                </div>
                                <div className="text-[11px] text-[#717785] truncate">
                                  {b.address} ({b.pinCode})
                                </div>
                              </td>
                              <td className="py-3 px-4 font-tech whitespace-nowrap">
                                <div className="text-[#0a2540] font-semibold">{b.preferredDate}</div>
                                <div className="text-[10px] text-[#717785]">{b.timeSlot}</div>
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={b.technicianName ?? ''}
                                  onChange={(e) =>
                                    handleBookingUpdate(b.id, {
                                      technicianName: e.target.value,
                                      status:
                                        e.target.value && b.status === 'Confirmed'
                                          ? 'Technician Assigned'
                                          : b.status,
                                    })
                                  }
                                  aria-label={`Assign technician for ${b.id}`}
                                  className="h-8 px-2 rounded-md bg-white border border-[#d6e6f5] text-xs text-[#0a2540] cursor-pointer"
                                >
                                  <option value="">Unassigned</option>
                                  {data.technicians.map((tech) => (
                                    <option key={tech.id} value={tech.name}>
                                      {tech.name}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={b.status}
                                  onChange={(e) =>
                                    handleBookingUpdate(b.id, { status: e.target.value as BookingStatus })
                                  }
                                  aria-label={`Update booking status for ${b.id}`}
                                  className={`h-8 px-2 rounded-md border text-xs font-semibold cursor-pointer ${getBookingBadgeClass(b.status)}`}
                                >
                                  {BOOKING_STATUS_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openJobCardEditor(b)}
                                    className="h-8 px-2.5 rounded-lg border border-[#d6e6f5] hover:border-[#005baf] text-[#0a2540] text-[11px] font-semibold cursor-pointer"
                                  >
                                    TDS/Parts
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPrintDoc({ type: 'jobcard', booking: b })}
                                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#0a2540] hover:bg-[#16385d] text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    <ClipboardList className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>Print</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TAB 4: AMC & FILTER ALERTS ==================== */}
              {activeTab === 'amc' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      {(
                        [
                          { id: 'all', label: `All Contracts (${data.amcContracts.length})` },
                          { id: 'filter-due', label: `Filter Due ≤ 14d (${data.metrics.filterDueCount})` },
                          { id: 'renewal-due', label: `Renewal Due / Expired (${data.metrics.amcDueCount})` },
                          { id: 'healthy', label: 'Healthy' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setAmcFilter(tab.id)}
                          className={`h-9 px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap border cursor-pointer ${
                            amcFilter === tab.id
                              ? 'bg-[#eaf4fc] border-[#005baf] text-[#005baf]'
                              : 'bg-white border-[#d6e6f5] text-[#404754]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowCreateAmc(true)}
                      className="h-10 px-4 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Add AMC Contract</span>
                    </button>
                  </div>

                  <div className="bg-white border border-[#d6e6f5] rounded-xl overflow-x-auto">
                    {filteredAmc.length === 0 ? (
                      <div className="p-10 text-center text-xs text-[#404754]">
                        No AMC contracts match the selected filter.
                      </div>
                    ) : (
                      <table className="w-full min-w-[980px] text-left border-collapse">
                        <thead>
                          <tr className="bg-[#f9fcff] border-b border-[#d6e6f5] text-[11px] font-bold text-[#404754] uppercase">
                            <th className="py-3 px-4">Contract &amp; Tier</th>
                            <th className="py-3 px-4">Customer &amp; Locality</th>
                            <th className="py-3 px-4">Appliance</th>
                            <th className="py-3 px-4">Filter Due</th>
                            <th className="py-3 px-4">Plan Expiry</th>
                            <th className="py-3 px-4 text-right">Fee</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#eaf4fc] text-xs">
                          {filteredAmc.map((c) => {
                            const fDays = daysUntil(c.nextFilterDueDate);
                            const eDays = daysUntil(c.expiryDate);
                            const waUrl = buildWhatsAppUrl(
                              buildAmcReminderMessage({
                                customerName: c.customerName,
                                contractCode: c.contractCode,
                                productName: c.productName,
                                expiryDate: c.expiryDate,
                                nextFilterDueDate: c.nextFilterDueDate,
                                annualFeeInr: c.annualFeeInr,
                              }),
                              c.customerPhone
                            );
                            return (
                              <tr key={c.id} className="hover:bg-[#f9fcff]">
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <div className="font-tech font-bold text-[#005baf]">{c.contractCode}</div>
                                  <div className="text-[11px] text-[#404754]">{c.planTier}</div>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="font-semibold text-[#0a2540]">{c.customerName}</div>
                                  <div className="font-tech text-[11px] text-[#717785]">
                                    {c.customerPhone} · {c.locality}
                                  </div>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="font-semibold text-[#0a2540]">{c.productName}</div>
                                  <div className="font-tech text-[10px] text-[#717785]">{c.productSku}</div>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <div className="font-tech font-semibold text-[#0a2540]">{c.nextFilterDueDate}</div>
                                  <div
                                    className={`text-[10px] font-bold ${
                                      fDays <= 0
                                        ? 'text-[#dc2626]'
                                        : fDays <= 14
                                          ? 'text-[#d97706]'
                                          : 'text-[#00a86b]'
                                    }`}
                                  >
                                    {fDays <= 0 ? `Overdue ${Math.abs(fDays)}d` : `In ${fDays} days`}
                                  </div>
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  <div className="font-tech font-semibold text-[#0a2540]">{c.expiryDate}</div>
                                  <div
                                    className={`text-[10px] font-bold ${
                                      eDays <= 0
                                        ? 'text-[#dc2626]'
                                        : eDays <= 30
                                          ? 'text-[#d97706]'
                                          : 'text-[#00a86b]'
                                    }`}
                                  >
                                    {eDays <= 0 ? 'Expired' : `${c.status} (${eDays}d)`}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-right font-tech font-bold text-[#0a2540] tabular-nums">
                                  {formatINR(c.annualFeeInr)}
                                </td>
                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleAmcLogFilter(c)}
                                      className="h-8 px-2.5 rounded-lg border border-[#d6e6f5] hover:border-[#005baf] text-[#0a2540] text-[11px] font-semibold cursor-pointer"
                                    >
                                      Log Filter
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAmcRenewYear(c)}
                                      className="h-8 px-2.5 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-[11px] font-semibold cursor-pointer"
                                    >
                                      Renew +1Yr
                                    </button>
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title="Send WhatsApp Renewal Reminder"
                                      className="h-8 w-8 rounded-lg bg-[#ecfdf5] hover:bg-[#d1fae5] border border-[#00a86b]/30 text-[#007a4d] inline-flex items-center justify-center"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5 text-[#00a86b]" aria-hidden="true" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteAmc(c.id)}
                                      aria-label={`Delete contract ${c.contractCode}`}
                                      className="h-8 w-8 rounded-lg hover:bg-[#fef2f2] text-[#717785] hover:text-[#dc2626] inline-flex items-center justify-center cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TAB 5: CATALOG & PRODUCTS (CRUD) ==================== */}
              {activeTab === 'inventory' && (
                <div className="space-y-4">
                  <div className="flex flex-col lg:flex-row gap-3 justify-between">
                    <div className="flex flex-col sm:flex-row gap-3 flex-1">
                      <div className="relative flex-1 max-w-sm">
                        <Search className="w-4 h-4 text-[#717785] absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                        <input
                          type="search"
                          value={invSearch}
                          onChange={(e) => setInvSearch(e.target.value)}
                          placeholder="Search SKU or product name..."
                          className="w-full h-10 pl-9 pr-3 rounded-lg bg-white border border-[#d6e6f5] text-xs text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                        />
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto">
                        {['All', 'RO Purifier', 'Gas Geyser', 'Dispenser', 'Filter Kits'].map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setInvCategoryFilter(cat)}
                            className={`h-10 px-3 rounded-lg text-xs font-semibold whitespace-nowrap border cursor-pointer ${
                              invCategoryFilter === cat
                                ? 'bg-[#eaf4fc] border-[#005baf] text-[#005baf]'
                                : 'bg-white border-[#d6e6f5] text-[#404754]'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowCreateProduct(true)}
                      className="h-10 px-4 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Add New Product</span>
                    </button>
                  </div>

                  <div className="bg-white border border-[#d6e6f5] rounded-xl overflow-x-auto">
                    <table className="w-full min-w-[920px] text-left border-collapse">
                      <thead>
                        <tr className="bg-[#f9fcff] border-b border-[#d6e6f5] text-[11px] font-bold text-[#404754] uppercase">
                          <th className="py-3 px-4">SKU &amp; Product</th>
                          <th className="py-3 px-4">Category / HSN</th>
                          <th className="py-3 px-4">Price (₹)</th>
                          <th className="py-3 px-4">MRP (₹)</th>
                          <th className="py-3 px-4">Stock Qty</th>
                          <th className="py-3 px-4">Availability</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#eaf4fc] text-xs">
                        {filteredInventory.map((item) => {
                          const draft = invDrafts[item.productId] ?? {
                            price: item.price,
                            mrp: item.mrp,
                            stockCount: item.stockCount,
                            inStock: item.inStock,
                          };
                          const isLow = draft.stockCount <= 5;
                          const isConfirmingDel = confirmDeleteProductId === item.productId;
                          return (
                            <tr key={item.productId} className="hover:bg-[#f9fcff]">
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={() => openManagePhotosModal(item)}
                                    title="Click to upload or edit original product photos"
                                    className="w-11 h-11 rounded-lg border border-[#d6e6f5] bg-[#f4f9fd] overflow-hidden shrink-0 hover:border-[#005baf] transition-colors cursor-pointer relative group"
                                  >
                                    {item.imageUrl ? (
                                      <img
                                        src={item.imageUrl}
                                        alt={item.name}
                                        referrerPolicy="no-referrer"
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <Camera className="w-4 h-4 text-[#717785] mx-auto" />
                                    )}
                                  </button>
                                  <div className="min-w-0">
                                    <div className="font-tech text-[11px] font-bold text-[#005baf]">{item.sku}</div>
                                    <div className="font-semibold text-[#0a2540]">{item.name}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <div className="text-[#0a2540] font-medium">{item.category}</div>
                                <div className="font-tech text-[10px] text-[#717785]">
                                  HSN {item.hsnCode || '8421'}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <input
                                  type="number"
                                  min={1}
                                  value={draft.price}
                                  onChange={(e) =>
                                    setInvDrafts((prev) => ({
                                      ...prev,
                                      [item.productId]: { ...draft, price: Number(e.target.value) },
                                    }))
                                  }
                                  aria-label={`Price in INR for ${item.name}`}
                                  className="w-24 h-8 px-2 rounded-md bg-white border border-[#d6e6f5] font-tech text-xs text-[#0a2540] tabular-nums"
                                />
                              </td>
                              <td className="py-3 px-4">
                                <input
                                  type="number"
                                  min={1}
                                  value={draft.mrp}
                                  onChange={(e) =>
                                    setInvDrafts((prev) => ({
                                      ...prev,
                                      [item.productId]: { ...draft, mrp: Number(e.target.value) },
                                    }))
                                  }
                                  aria-label={`MRP in INR for ${item.name}`}
                                  className="w-24 h-8 px-2 rounded-md bg-white border border-[#d6e6f5] font-tech text-xs text-[#0a2540] tabular-nums"
                                />
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={0}
                                    value={draft.stockCount}
                                    onChange={(e) =>
                                      setInvDrafts((prev) => ({
                                        ...prev,
                                        [item.productId]: { ...draft, stockCount: Number(e.target.value) },
                                      }))
                                    }
                                    aria-label={`Stock quantity for ${item.name}`}
                                    className="w-16 h-8 px-2 rounded-md bg-white border border-[#d6e6f5] font-tech text-xs text-[#0a2540] tabular-nums"
                                  />
                                  {isLow && (
                                    <AlertTriangle className="w-3.5 h-3.5 text-[#d97706]" aria-hidden="true" />
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <label className="inline-flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={draft.inStock}
                                    onChange={(e) =>
                                      setInvDrafts((prev) => ({
                                        ...prev,
                                        [item.productId]: { ...draft, inStock: e.target.checked },
                                      }))
                                    }
                                    className="accent-[#005baf]"
                                  />
                                  <span className={draft.inStock ? 'text-[#16a34a] font-semibold' : 'text-[#dc2626] font-semibold'}>
                                    {draft.inStock ? 'In Stock' : 'Out'}
                                  </span>
                                </label>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openManagePhotosModal(item)}
                                    title="Upload or manage original product photos"
                                    className="h-8 px-2.5 rounded-md border border-[#d6e6f5] bg-white hover:border-[#005baf] hover:text-[#005baf] text-[#0a2540] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Camera className="w-3.5 h-3.5 text-[#005baf]" aria-hidden="true" />
                                    <span>
                                      Photos
                                      {item.galleryUrls && item.galleryUrls.length > 0
                                        ? ` (${item.galleryUrls.length})`
                                        : ''}
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={savingProductId === item.productId}
                                    onClick={() => handleSaveInventory(item)}
                                    className="h-8 px-3 rounded-md bg-[#005baf] hover:bg-[#004d94] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                                  >
                                    {savingProductId === item.productId ? 'Saving...' : 'Save'}
                                  </button>

                                  {isConfirmingDel ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteProduct(item)}
                                        className="h-8 px-2.5 rounded-md bg-[#dc2626] text-white text-[11px] font-semibold cursor-pointer"
                                      >
                                        Confirm
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteProductId(null)}
                                        className="h-8 px-2 rounded-md border border-[#d6e6f5] text-[#404754] text-[11px] font-semibold cursor-pointer"
                                      >
                                        No
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteProductId(item.productId)}
                                      aria-label={`Delete ${item.name}`}
                                      className="h-8 w-8 rounded-md border border-[#d6e6f5] hover:border-[#dc2626] hover:text-[#dc2626] text-[#717785] inline-flex items-center justify-center cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* ==================== TAB 6: TECHNICIANS ==================== */}
              {activeTab === 'technicians' && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                  <div className="xl:col-span-8 bg-white border border-[#d6e6f5] rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#d6e6f5]">
                      <h2 className="text-sm font-bold text-[#0a2540]">Maninagar Field Technicians</h2>
                      <p className="text-xs text-[#404754]">
                        Active technicians appear in the Service Visits dispatch dropdown.
                      </p>
                    </div>
                    <div className="divide-y divide-[#eaf4fc]">
                      {data.technicians.map((tech) => (
                        <div key={tech.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="text-sm font-bold text-[#0a2540]">{tech.name}</div>
                            <div className="text-xs text-[#404754]">
                              {tech.specialty} · <span className="text-[#005baf]">{tech.zone}</span>
                            </div>
                            <div className="font-tech text-[11px] text-[#717785] mt-0.5">{tech.phone}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleToggleTechnician(tech.id, !tech.active)}
                            className={`h-8 px-3 rounded-md border text-xs font-semibold cursor-pointer ${
                              tech.active
                                ? 'bg-[#f0fdf4] border-[#bbf7d0] text-[#16a34a]'
                                : 'bg-[#f8fafc] border-[#cbd5e1] text-[#64748b]'
                            }`}
                          >
                            {tech.active ? 'Active On-Duty' : 'Off-Duty'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <form
                    onSubmit={handleAddTechnician}
                    className="xl:col-span-4 bg-white border border-[#d6e6f5] rounded-xl p-5 space-y-4 self-start"
                  >
                    <h2 className="text-sm font-bold text-[#0a2540]">Add Field Technician</h2>
                    <div>
                      <label htmlFor="tech-name" className="block text-xs font-semibold text-[#404754] mb-1">
                        Full Name
                      </label>
                      <input
                        id="tech-name"
                        type="text"
                        required
                        value={techName}
                        onChange={(e) => setTechName(e.target.value)}
                        placeholder="e.g., Ketan Desai"
                        className="w-full h-10 px-3 rounded-lg bg-white border border-[#d6e6f5] text-xs text-[#0a2540]"
                      />
                    </div>
                    <div>
                      <label htmlFor="tech-phone" className="block text-xs font-semibold text-[#404754] mb-1">
                        Mobile Number
                      </label>
                      <input
                        id="tech-phone"
                        type="tel"
                        required
                        value={techPhone}
                        onChange={(e) => setTechPhone(e.target.value)}
                        placeholder="+91 98250 11223"
                        className="w-full h-10 px-3 rounded-lg bg-white border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                      />
                    </div>
                    <div>
                      <label htmlFor="tech-spec" className="block text-xs font-semibold text-[#404754] mb-1">
                        Specialty
                      </label>
                      <select
                        id="tech-spec"
                        value={techSpecialty}
                        onChange={(e) => setTechSpecialty(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-white border border-[#d6e6f5] text-xs text-[#0a2540]"
                      >
                        <option value="RO Purifier & Membrane">RO Purifier &amp; Membrane</option>
                        <option value="LPG / PNG Gas Geyser">LPG / PNG Gas Geyser</option>
                        <option value="Water Dispenser & Commercial RO">Water Dispenser &amp; Commercial RO</option>
                        <option value="All Appliances (Multi-Brand)">All Appliances (Multi-Brand)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="tech-zone" className="block text-xs font-semibold text-[#404754] mb-1">
                        Ahmedabad Service Zone
                      </label>
                      <input
                        id="tech-zone"
                        type="text"
                        value={techZone}
                        onChange={(e) => setTechZone(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-white border border-[#d6e6f5] text-xs text-[#0a2540]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={addingTech}
                      className="w-full h-10 rounded-lg bg-[#005baf] hover:bg-[#004d94] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>{addingTech ? 'Adding...' : 'Add Technician'}</span>
                    </button>
                  </form>
                </div>
              )}

              {/* ==================== TAB 7: CUSTOMERS, ALERTS & REVIEWS ==================== */}
              {activeTab === 'customers' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    {/* Registered Customer Accounts */}
                    <div className="xl:col-span-7 bg-white border border-[#d6e6f5] rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-[#d6e6f5]">
                        <h2 className="text-sm font-bold text-[#0a2540]">Registered Accounts &amp; Roles</h2>
                        <p className="text-xs text-[#404754]">
                          Manage admin access for Janki Marketing showroom staff.
                        </p>
                      </div>
                      <div className="divide-y divide-[#eaf4fc]">
                        {data.customers.map((c) => {
                          const isAdmin = c.role === 'admin';
                          return (
                            <div key={c.uid} className="px-5 py-3.5 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-[#0a2540] truncate">
                                  {c.displayName || c.email}
                                </div>
                                <div className="text-[11px] text-[#717785] truncate">{c.email}</div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span
                                  className={`font-tech text-[11px] font-bold px-2 py-0.5 rounded border ${
                                    isAdmin
                                      ? 'bg-[#eaf4fc] border-[#bfdbfe] text-[#005baf]'
                                      : 'bg-[#f8fafc] border-[#e2e8f0] text-[#404754]'
                                  }`}
                                >
                                  {c.role}
                                </span>
                                {c.uid !== user.uid && (
                                  <button
                                    type="button"
                                    onClick={() => handleRoleToggle(c.uid, isAdmin ? 'customer' : 'admin')}
                                    className="text-[11px] font-semibold text-[#005baf] hover:underline cursor-pointer"
                                  >
                                    {isAdmin ? 'Revoke Admin' : 'Make Admin'}
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Water Care & Geyser Reminder Subscribers */}
                    <div className="xl:col-span-5 bg-white border border-[#d6e6f5] rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-[#d6e6f5]">
                        <h2 className="text-sm font-bold text-[#0a2540]">Filter &amp; Care Reminder Leads</h2>
                        <p className="text-xs text-[#404754]">
                          Customers subscribed for filter swaps &amp; seasonal geyser checks.
                        </p>
                      </div>
                      {data.alerts.length === 0 ? (
                        <div className="p-8 text-center text-xs text-[#404754]">
                          No reminder subscribers yet.
                        </div>
                      ) : (
                        <div className="divide-y divide-[#eaf4fc]">
                          {data.alerts.map((a) => (
                            <div key={a.id} className="px-5 py-3 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="font-tech text-xs font-bold text-[#0a2540] truncate">
                                  {a.contact}
                                </div>
                                <div className="text-[11px] text-[#717785]">
                                  PIN {a.pinCode} · {a.createdAt.slice(0, 10)}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteAlert(a.id)}
                                aria-label={`Remove alert for ${a.contact}`}
                                className="p-1.5 rounded hover:bg-[#fef2f2] text-[#717785] hover:text-[#dc2626] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Verified Local Reviews Moderation */}
                  <div className="bg-white border border-[#d6e6f5] rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-[#d6e6f5] flex items-center justify-between">
                      <div>
                        <h2 className="text-sm font-bold text-[#0a2540]">
                          Verified Local Customer Reviews ({data.reviews.length})
                        </h2>
                        <p className="text-xs text-[#404754]">
                          Published reviews displayed on product pages across Maninagar &amp; Ahmedabad.
                        </p>
                      </div>
                    </div>
                    <div className="divide-y divide-[#eaf4fc]">
                      {data.reviews.map((r) => (
                        <div key={r.id} className="px-5 py-3.5 flex items-start justify-between gap-4">
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-tech text-xs font-bold text-[#005baf]">{r.productSku}</span>
                              <span className="text-xs font-bold text-[#0a2540]">{r.authorName}</span>
                              <span className="text-[11px] text-[#717785]">· {r.locality}</span>
                              <span className="font-tech text-xs font-bold text-[#f59e0b]">
                                {'★'.repeat(r.rating)}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-[#0a2540]">{r.title}</div>
                            <p className="text-xs text-[#404754]">{r.comment}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(r.id)}
                            aria-label={`Delete review by ${r.authorName}`}
                            className="p-1.5 rounded hover:bg-[#fef2f2] text-[#717785] hover:text-[#dc2626] shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ==================== LEADS, WARRANTIES, BRANDS & COUPONS TAB ==================== */}
              {activeTab === 'leads' && (
                <div className="space-y-6">
                  {/* Showroom Quote & Callback Inquiries CRM */}
                  <div className="bg-white border border-[#d6e6f5] rounded-2xl overflow-hidden shadow-xs">
                    <div className="px-5 py-4 border-b border-[#d6e6f5] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-extrabold text-[#0a2540]">
                          Showroom Quote &amp; Callback Leads ({data.inquiries?.length ?? 0})
                        </h2>
                        <p className="text-xs text-[#404754]">
                          Captured directly from product pages, WhatsApp requests, and Maninagar showroom walk-ins.
                        </p>
                      </div>
                      <span className="font-tech text-xs font-bold text-[#005baf] bg-[#eaf4fc] border border-[#d6e6f5] rounded-md px-3 py-1">
                        {data.metrics.openInquiries} Open Leads
                      </span>
                    </div>

                    <div className="divide-y divide-[#eaf4fc]">
                      {(data.inquiries ?? []).length === 0 ? (
                        <div className="p-8 text-center text-xs text-[#717785]">
                          No showroom inquiries logged yet. Quote requests submitted on product pages appear here automatically.
                        </div>
                      ) : (
                        (data.inquiries ?? []).map((inq) => (
                          <div
                            key={inq.id}
                            className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#f9fcff]"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-tech text-[11px] font-bold text-[#005baf] bg-[#eaf4fc] border border-[#d6e6f5] rounded px-2 py-0.5">
                                  {inq.inquiryCode}
                                </span>
                                <span className="text-sm font-bold text-[#0a2540]">
                                  {inq.customerName}
                                </span>
                                <span className="font-tech text-xs text-[#404754]">{inq.phone}</span>
                                <span className="text-[11px] text-[#717785]">
                                  · {inq.locality} ({inq.pinCode})
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-[#0a2540]">
                                {inq.productName}{' '}
                                {inq.quotedPriceInr ? (
                                  <span className="font-tech text-[#00a86b]">
                                    · Quoted {formatINR(inq.quotedPriceInr)}
                                  </span>
                                ) : null}
                                <span className="text-[#717785] font-normal">
                                  {' '}
                                  · via {inq.sourceChannel}
                                </span>
                              </div>
                              {inq.message && (
                                <p className="text-xs text-[#404754]">{inq.message}</p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <select
                                value={inq.status}
                                onChange={(e) =>
                                  handleInquiryStatusChange(inq.id, e.target.value as InquiryStatus)
                                }
                                className="h-9 px-2.5 rounded-lg border border-[#d6e6f5] bg-white text-xs font-semibold text-[#0a2540] cursor-pointer"
                              >
                                {INQUIRY_STATUS_OPTIONS.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>

                              <a
                                href={buildWhatsAppUrl(
                                  `Namaste ${inq.customerName} ji, this is Janki Marketing (Maninagar, Ahmedabad) regarding your inquiry ${inq.inquiryCode} for ${inq.productName}.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-9 px-3 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                              >
                                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>WhatsApp</span>
                              </a>

                              <button
                                type="button"
                                onClick={() => handleDeleteInquiry(inq.id)}
                                title="Delete inquiry"
                                className="p-2 rounded-lg hover:bg-[#fef2f2] text-[#717785] hover:text-[#dc2626] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Appliance Serial & Warranty Registry */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    <div className="xl:col-span-7 bg-white border border-[#d6e6f5] rounded-2xl overflow-hidden shadow-xs">
                      <div className="px-5 py-4 border-b border-[#d6e6f5] flex items-center justify-between">
                        <div>
                          <h2 className="text-base font-extrabold text-[#0a2540]">
                            Appliance Serial &amp; Warranty Registry ({data.warranties?.length ?? 0})
                          </h2>
                          <p className="text-xs text-[#404754]">
                            Track OEM serial numbers, GST invoice numbers, and warranty expiry dates.
                          </p>
                        </div>
                        <span className="font-tech text-xs font-bold text-[#16a34a] bg-[#f0fdf4] border border-[#bbf7d0] rounded-md px-2.5 py-1">
                          {data.metrics.activeWarranties} Active
                        </span>
                      </div>

                      <div className="divide-y divide-[#eaf4fc]">
                        {(data.warranties ?? []).map((w) => (
                          <div
                            key={w.id}
                            className="p-4 sm:px-5 flex items-start justify-between gap-3 hover:bg-[#f9fcff]"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-tech text-[11px] font-bold text-[#005baf] bg-[#eaf4fc] border border-[#d6e6f5] rounded px-2 py-0.5">
                                  {w.registrationCode}
                                </span>
                                <span className="text-sm font-bold text-[#0a2540]">
                                  {w.customerName}
                                </span>
                                <span className="font-tech text-xs text-[#404754]">{w.phone}</span>
                              </div>
                              <div className="text-xs font-semibold text-[#0a2540]">
                                {w.brand} · {w.productName}
                              </div>
                              <div className="font-tech text-[11px] text-[#404754] flex flex-wrap gap-x-3 gap-y-0.5">
                                <span>S/N: {w.serialNumber}</span>
                                {w.invoiceNumber && <span>Inv: {w.invoiceNumber}</span>}
                                <span>Bought: {w.purchaseDate}</span>
                                <span className="text-[#16a34a] font-semibold">
                                  Valid till: {w.warrantyExpiryDate}
                                </span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteWarranty(w.id)}
                              title="Remove warranty record"
                              className="p-1.5 rounded hover:bg-[#fef2f2] text-[#717785] hover:text-[#dc2626] shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Quick Register Warranty Form */}
                    <form
                      onSubmit={handleCreateWarranty}
                      className="xl:col-span-5 bg-white border border-[#d6e6f5] rounded-2xl p-5 space-y-3.5 shadow-xs self-start"
                    >
                      <div>
                        <h3 className="text-sm font-extrabold text-[#0a2540]">
                          Register Appliance Serial Warranty
                        </h3>
                        <p className="text-xs text-[#404754]">
                          Log customer machine serial after Maninagar showroom sale or installation.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          value={warCustomerName}
                          onChange={(e) => setWarCustomerName(e.target.value)}
                          placeholder="Customer Name *"
                          className="h-9 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                        />
                        <input
                          type="tel"
                          required
                          value={warPhone}
                          onChange={(e) => setWarPhone(e.target.value)}
                          placeholder="Mobile Number *"
                          className="h-9 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <select
                          value={warBrand}
                          onChange={(e) => setWarBrand(e.target.value)}
                          className="h-9 px-2.5 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                        >
                          {(data.brands ?? []).map((b) => (
                            <option key={b.id} value={b.name}>
                              {b.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          required
                          value={warProductName}
                          onChange={(e) => setWarProductName(e.target.value)}
                          placeholder="Model / Appliance Name *"
                          className="h-9 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <input
                          type="text"
                          required
                          value={warSerial}
                          onChange={(e) => setWarSerial(e.target.value)}
                          placeholder="Machine Serial No. *"
                          className="h-9 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs uppercase text-[#0a2540]"
                        />
                        <input
                          type="text"
                          value={warInvoice}
                          onChange={(e) => setWarInvoice(e.target.value)}
                          placeholder="GST Invoice No. (Optional)"
                          className="h-9 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-[#404754] mb-1">
                            Purchase Date
                          </label>
                          <input
                            type="date"
                            value={warPurchaseDate}
                            onChange={(e) => setWarPurchaseDate(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#404754] mb-1">
                            Warranty (Months)
                          </label>
                          <input
                            type="number"
                            min={6}
                            max={120}
                            value={warMonths}
                            onChange={(e) => setWarMonths(e.target.value)}
                            className="w-full h-9 px-2.5 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={creatingWarranty}
                        className="w-full h-9 rounded-lg bg-[#005baf] hover:bg-[#004d94] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                      >
                        {creatingWarranty ? 'Registering...' : 'Register Warranty Serial'}
                      </button>
                    </form>
                  </div>

                  {/* Authorized Brands & Checkout-Ready Promo Coupons */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 bg-white border border-[#d6e6f5] rounded-2xl p-5 space-y-3 shadow-xs">
                      <h3 className="text-sm font-extrabold text-[#0a2540]">
                        Authorized Dealer Brands ({data.brands?.length ?? 0})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {(data.brands ?? []).map((b) => (
                          <div
                            key={b.id}
                            className="rounded-xl border border-[#e2effa] bg-[#f9fcff] p-3 space-y-1"
                          >
                            <div className="text-xs font-bold text-[#0a2540]">{b.name}</div>
                            <div className="text-[11px] text-[#404754]">
                              {b.categories.join(', ')}
                            </div>
                            {b.serviceHelpline && (
                              <div className="font-tech text-[10px] text-[#005baf]">
                                Support: {b.serviceHelpline}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-5 bg-white border border-[#d6e6f5] rounded-2xl p-5 space-y-3 shadow-xs">
                      <h3 className="text-sm font-extrabold text-[#0a2540]">
                        Showroom Offers &amp; Checkout Coupons ({data.coupons?.length ?? 0})
                      </h3>
                      <div className="space-y-2.5">
                        {(data.coupons ?? []).map((cp) => (
                          <div
                            key={cp.id}
                            className="rounded-xl border border-[#d6e6f5] bg-[#f9fcff] p-3 flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="font-tech text-xs font-extrabold text-[#005baf]">
                                {cp.code}
                              </div>
                              <div className="text-xs font-semibold text-[#0a2540]">{cp.title}</div>
                              <div className="text-[11px] text-[#404754]">
                                Min order {formatINR(cp.minOrderInr)} · Valid till {cp.validUntil}
                              </div>
                            </div>
                            <span className="font-tech text-xs font-bold text-[#16a34a] bg-[#f0fdf4] border border-[#bbf7d0] rounded px-2 py-1 shrink-0">
                              {cp.discountType === 'flat'
                                ? `₹${cp.discountValue} OFF`
                                : `${cp.discountValue}% OFF`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ==================== CREATE PRODUCT MODAL ==================== */}
      {showCreateProduct && (
        <div
          className="no-print fixed inset-0 z-50 bg-[#0a2540]/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Add New Product"
        >
          <form
            onSubmit={handleCreateProduct}
            className="w-full max-w-xl bg-white border border-[#d6e6f5] rounded-2xl shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 bg-[#f9fcff] border-b border-[#d6e6f5] flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0a2540]">Add New Appliance to Live Catalog</h2>
              <button
                type="button"
                onClick={() => setShowCreateProduct(false)}
                className="p-1.5 rounded-lg hover:bg-[#eaf4fc] text-[#404754] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Brand *</label>
                  <input
                    type="text"
                    list="janki-brand-list"
                    required
                    value={prodBrand}
                    onChange={(e) => setProdBrand(e.target.value)}
                    placeholder="e.g., Kent, Aquaguard, Racold"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  />
                  <datalist id="janki-brand-list">
                    {(data?.brands ?? []).map((b) => (
                      <option key={b.id} value={b.name} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g., Kent Grand Star RO + Copper"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">SKU / Model *</label>
                  <input
                    type="text"
                    required
                    value={prodSku}
                    onChange={(e) => setProdSku(e.target.value)}
                    placeholder="e.g., JM-RO-880"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs uppercase text-[#0a2540]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Category</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => {
                      const cat = e.target.value as typeof prodCategory;
                      setProdCategory(cat);
                      setProdHsn(cat === 'Gas Geyser' ? '8419' : cat === 'Dispenser' ? '8418' : '8421');
                      setProdMountingType(
                        cat === 'Gas Geyser'
                          ? 'Vertical Wall-Mount'
                          : cat === 'Dispenser'
                            ? 'Floor Standing'
                            : 'Wall-Mount / Countertop'
                      );
                      const preset = PRESET_PRODUCT_IMAGES.find((p) => p.category === cat);
                      if (preset) {
                        setProdImageUrl(preset.url);
                        setProdArtwork(preset.artwork);
                      }
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  >
                    <option value="RO Purifier">RO Purifier</option>
                    <option value="Gas Geyser">Gas Geyser</option>
                    <option value="Dispenser">Dispenser</option>
                    <option value="Filter Kits">Filter Kits</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">HSN Code</label>
                  <input
                    type="text"
                    value={prodHsn}
                    onChange={(e) => setProdHsn(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Stock Qty</label>
                  <input
                    type="number"
                    min={0}
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Showroom Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">MRP (₹) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={prodMrp}
                    onChange={(e) => setProdMrp(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Dealer Cost (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={prodDealerCost}
                    onChange={(e) => setProdDealerCost(e.target.value)}
                    placeholder="Private margin"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Flow / Output</label>
                  <input
                    type="text"
                    value={prodFlowLabel}
                    onChange={(e) => setProdFlowLabel(e.target.value)}
                    placeholder="15 L/hr or 6 L/min"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Mounting Type</label>
                  <input
                    type="text"
                    value={prodMountingType}
                    onChange={(e) => setProdMountingType(e.target.value)}
                    placeholder="Wall-Mount / Under-Sink"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Warranty Label</label>
                  <input
                    type="text"
                    value={prodWarranty}
                    onChange={(e) => setProdWarranty(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Warranty (Months)</label>
                  <input
                    type="number"
                    min={3}
                    max={120}
                    value={prodWarrantyMonths}
                    onChange={(e) => setProdWarrantyMonths(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Key Spec / Stat</label>
                  <input
                    type="text"
                    value={prodPurityStat}
                    onChange={(e) => setProdPurityStat(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  />
                </div>
                {prodCategory === 'RO Purifier' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#404754] mb-1">Max Input TDS (ppm)</label>
                    <input
                      type="number"
                      value={prodMaxTds}
                      onChange={(e) => setProdMaxTds(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                    />
                  </div>
                )}
                {prodCategory === 'Gas Geyser' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#404754] mb-1">Gas Compatibility</label>
                    <input
                      type="text"
                      value={prodGasType}
                      onChange={(e) => setProdGasType(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                    />
                  </div>
                )}
                {prodCategory === 'Dispenser' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#404754] mb-1">Dispensing Taps</label>
                    <input
                      type="text"
                      value={prodDispensingTaps}
                      onChange={(e) => setProdDispensingTaps(e.target.value)}
                      className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                    />
                  </div>
                )}
              </div>

              {/* Original Product Photos Uploader (Device Upload + URL + Fallback Studio Preset) */}
              <div className="rounded-xl border border-[#d6e6f5] bg-[#f9fcff] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#0a2540]">
                      Original Product Photos (Up to 8 photos)
                    </label>
                    <p className="text-[11px] text-[#404754]">
                      Upload real showroom/mobile photos (JPG, PNG, WebP) or paste a direct image URL. First photo is used as the main cover.
                    </p>
                  </div>
                  <label className="h-9 px-3 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{prodPhotoUploading ? 'Processing...' : 'Upload Photos'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      multiple
                      disabled={prodPhotoUploading}
                      onChange={(e) => {
                        void handleUploadNewProductPhotos(e.target.files);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Paste direct photo URL */}
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={prodPhotoUrlInput}
                    onChange={(e) => setProdPhotoUrlInput(e.target.value)}
                    placeholder="Or paste direct photo URL (https://...)"
                    className="flex-1 h-9 px-3 rounded-lg border border-[#d6e6f5] bg-white text-xs text-[#0a2540]"
                  />
                  <button
                    type="button"
                    onClick={handleAddNewProductPhotoUrl}
                    className="h-9 px-3 rounded-lg border border-[#d6e6f5] bg-white hover:border-[#005baf] text-xs font-semibold text-[#0a2540] cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>

                {/* Uploaded Original Photos Preview Strip */}
                {prodGalleryUrls.length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                    {prodGalleryUrls.map((url, idx) => (
                      <div
                        key={`${url.slice(0, 32)}-${idx}`}
                        className={`relative rounded-lg overflow-hidden border bg-white aspect-[4/3] group ${
                          idx === 0 ? 'border-[#005baf] ring-2 ring-[#005baf]/20' : 'border-[#d6e6f5]'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`Original upload ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        {idx === 0 ? (
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-[#005baf] text-white text-[9px] font-bold">
                            COVER
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setProdGalleryUrls((prev) => {
                                const reordered = [url, ...prev.filter((_, i) => i !== idx)];
                                setProdImageUrl(reordered[0]);
                                return reordered;
                              });
                            }}
                            className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#0a2540]/80 text-white text-[9px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            Set Cover
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setProdGalleryUrls((prev) => {
                              const next = prev.filter((_, i) => i !== idx);
                              if (next.length > 0) setProdImageUrl(next[0]);
                              return next;
                            });
                          }}
                          aria-label="Remove photo"
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#dc2626] text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="pt-1">
                    <label className="block text-[11px] font-semibold text-[#404754] mb-1">
                      Fallback Studio Preset (used if no original photo is uploaded above)
                    </label>
                    <select
                      value={prodImageUrl}
                      onChange={(e) => {
                        const selected = PRESET_PRODUCT_IMAGES.find((p) => p.url === e.target.value);
                        setProdImageUrl(e.target.value);
                        if (selected) setProdArtwork(selected.artwork);
                      }}
                      className="w-full h-9 px-3 rounded-lg border border-[#d6e6f5] bg-white text-xs text-[#0a2540]"
                    >
                      {PRESET_PRODUCT_IMAGES.map((p) => (
                        <option key={p.url} value={p.url}>
                          [{p.category}] {p.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#404754] mb-1">Short Description</label>
                <textarea
                  rows={2}
                  value={prodShortDesc}
                  onChange={(e) => setProdShortDesc(e.target.value)}
                  placeholder="Highlights for Ahmedabad homeowners..."
                  className="w-full p-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-[#f9fcff] border-t border-[#d6e6f5] flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowCreateProduct(false)}
                className="h-10 px-4 rounded-lg border border-[#d6e6f5] text-xs font-semibold text-[#0a2540] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingProduct}
                className="h-10 px-5 rounded-lg bg-[#005baf] hover:bg-[#004d94] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                {creatingProduct ? 'Publishing...' : 'Publish to Storefront'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== JOB CARD TDS & PARTS MODAL ==================== */}
      {editingJobCard && (
        <div
          className="no-print fixed inset-0 z-50 bg-[#0a2540]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Technician Job Card Readings"
        >
          <form
            onSubmit={handleSaveJobCardDetails}
            className="w-full max-w-md bg-white border border-[#d6e6f5] rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#f9fcff] border-b border-[#d6e6f5] flex items-center justify-between">
              <div>
                <p className="font-tech text-[11px] font-bold text-[#005baf]">{editingJobCard.id}</p>
                <h2 className="text-sm font-extrabold text-[#0a2540]">Update Field Job Card</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingJobCard(null)}
                className="p-1.5 rounded-lg hover:bg-[#eaf4fc] text-[#404754] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Pre-Service TDS (ppm)</label>
                  <input
                    type="number"
                    min={0}
                    value={jcPreTds}
                    onChange={(e) => setJcPreTds(e.target.value)}
                    placeholder="e.g., 640"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Post-Service TDS (ppm)</label>
                  <input
                    type="number"
                    min={0}
                    value={jcPostTds}
                    onChange={(e) => setJcPostTds(e.target.value)}
                    placeholder="e.g., 32"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#404754] mb-1">Spare Parts Replaced</label>
                <input
                  type="text"
                  value={jcParts}
                  onChange={(e) => setJcParts(e.target.value)}
                  placeholder="e.g., PP Spun + Carbon Block + Membrane"
                  className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#404754] mb-1">Service Charge Collected (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={jcCharge}
                  onChange={(e) => setJcCharge(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#404754] mb-1">Technician Notes</label>
                <textarea
                  rows={2}
                  value={jcNotes}
                  onChange={(e) => setJcNotes(e.target.value)}
                  className="w-full p-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-[#f9fcff] border-t border-[#d6e6f5] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingJobCard(null)}
                className="h-9 px-4 rounded-lg border border-[#d6e6f5] text-xs font-semibold text-[#0a2540] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingJobCard}
                className="h-9 px-5 rounded-lg bg-[#005baf] text-white text-xs font-semibold cursor-pointer"
              >
                {savingJobCard ? 'Saving...' : 'Save Job Card'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== CREATE AMC CONTRACT MODAL ==================== */}
      {showCreateAmc && (
        <div
          className="no-print fixed inset-0 z-50 bg-[#0a2540]/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Register AMC Contract"
        >
          <form
            onSubmit={handleCreateAmc}
            className="w-full max-w-lg bg-white border border-[#d6e6f5] rounded-2xl shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 bg-[#f9fcff] border-b border-[#d6e6f5] flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#0a2540]">Register Annual Maintenance Contract (AMC)</h2>
              <button
                type="button"
                onClick={() => setShowCreateAmc(false)}
                className="p-1.5 rounded-lg hover:bg-[#eaf4fc] text-[#404754] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={amcCustomerName}
                    onChange={(e) => setAmcCustomerName(e.target.value)}
                    placeholder="e.g., Hemant Shah"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={amcCustomerPhone}
                    onChange={(e) => setAmcCustomerPhone(e.target.value)}
                    placeholder="+91 98250 11223"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Customer Email (for Portal sync)</label>
                  <input
                    type="email"
                    value={amcCustomerEmail}
                    onChange={(e) => setAmcCustomerEmail(e.target.value)}
                    placeholder="customer@gmail.com"
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Locality *</label>
                  <input
                    type="text"
                    required
                    value={amcLocality}
                    onChange={(e) => setAmcLocality(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Appliance Model</label>
                  <select
                    value={amcProductName}
                    onChange={(e) => {
                      const inv = data?.inventory.find((i) => i.name === e.target.value);
                      setAmcProductName(e.target.value);
                      if (inv) setAmcProductSku(inv.sku);
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                  >
                    {(data?.inventory ?? []).map((inv) => (
                      <option key={inv.productId} value={inv.name}>
                        {inv.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Plan Tier &amp; Annual Fee (₹)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={amcTier}
                      onChange={(e) => setAmcTier(e.target.value as AmcContractRecord['planTier'])}
                      className="h-10 px-2 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                    >
                      <option value="Silver Care">Silver Care</option>
                      <option value="Gold Comprehensive">Gold</option>
                      <option value="Platinum Zero-Cost">Platinum</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={amcFee}
                      onChange={(e) => setAmcFee(e.target.value)}
                      className="h-10 px-2 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Start Date</label>
                  <input
                    type="date"
                    value={amcStartDate}
                    onChange={(e) => setAmcStartDate(e.target.value)}
                    className="w-full h-10 px-2 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Next Filter Due</label>
                  <input
                    type="date"
                    value={amcNextFilterDate}
                    onChange={(e) => setAmcNextFilterDate(e.target.value)}
                    className="w-full h-10 px-2 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#404754] mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={amcExpiryDate}
                    onChange={(e) => setAmcExpiryDate(e.target.value)}
                    className="w-full h-10 px-2 rounded-lg border border-[#d6e6f5] font-tech text-xs text-[#0a2540]"
                  />
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-[#f9fcff] border-t border-[#d6e6f5] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateAmc(false)}
                className="h-9 px-4 rounded-lg border border-[#d6e6f5] text-xs font-semibold text-[#0a2540] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingAmc}
                className="h-9 px-5 rounded-lg bg-[#005baf] text-white text-xs font-semibold cursor-pointer"
              >
                {creatingAmc ? 'Saving...' : 'Create AMC Contract'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MANAGE ORIGINAL PRODUCT PHOTOS MODAL ==================== */}
      {editingPhotosProduct && (
        <div
          className="no-print fixed inset-0 z-50 bg-[#0a2540]/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Manage Original Product Photos"
        >
          <div className="w-full max-w-2xl bg-white border border-[#d6e6f5] rounded-2xl shadow-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 bg-[#f9fcff] border-b border-[#d6e6f5] flex items-center justify-between gap-3">
              <div>
                <p className="font-tech text-[11px] font-bold text-[#005baf]">
                  {editingPhotosProduct.sku} · ORIGINAL PHOTOS
                </p>
                <h2 className="text-base font-extrabold text-[#0a2540]">
                  {editingPhotosProduct.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingPhotosProduct(null)}
                className="p-1.5 rounded-lg hover:bg-[#eaf4fc] text-[#404754] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Upload from phone/computer */}
              <div className="rounded-xl border-2 border-dashed border-[#b0c8eb] bg-[#f4f9fd] p-5 text-center space-y-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#d6e6f5] flex items-center justify-center mx-auto">
                  <ImagePlus className="w-5 h-5 text-[#005baf]" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#0a2540]">
                    Upload Original Product Photos from Phone or Computer
                  </p>
                  <p className="text-[11px] text-[#404754] mt-0.5">
                    Select front view, side view, installed view, or showroom photos (JPG, PNG, WebP — up to 8 photos). Automatically optimized for fast loading.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 h-10 px-5 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold cursor-pointer">
                  <Upload className="w-4 h-4" aria-hidden="true" />
                  <span>{editPhotoUploading ? 'Optimizing Photos...' : 'Choose Original Photos'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    disabled={editPhotoUploading}
                    onChange={(e) => {
                      void handleUploadExistingProductPhotos(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Or paste direct URL */}
              <div className="flex gap-2">
                <input
                  type="url"
                  value={editPhotoUrlInput}
                  onChange={(e) => setEditPhotoUrlInput(e.target.value)}
                  placeholder="Or paste an external image link (https://...)"
                  className="flex-1 h-10 px-3 rounded-lg border border-[#d6e6f5] text-xs text-[#0a2540]"
                />
                <button
                  type="button"
                  onClick={handleAddExistingPhotoUrl}
                  className="h-10 px-4 rounded-lg border border-[#d6e6f5] bg-white hover:border-[#005baf] text-xs font-semibold text-[#0a2540] cursor-pointer"
                >
                  Add Link
                </button>
              </div>

              {/* Photo Gallery Grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#0a2540]">
                    Active Product Gallery ({editPhotoList.length} / 8)
                  </h3>
                  <span className="text-[11px] text-[#404754]">
                    Photo #1 is shown as the main cover photo on the storefront.
                  </span>
                </div>

                {editPhotoList.length === 0 ? (
                  <div className="rounded-xl border border-[#d6e6f5] p-6 text-center text-xs text-[#717785]">
                    No photos selected yet. Upload at least one original photo above.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {editPhotoList.map((url, idx) => (
                      <div
                        key={`${url.slice(0, 36)}-${idx}`}
                        className={`rounded-xl overflow-hidden border bg-[#f9fcff] flex flex-col ${
                          idx === 0
                            ? 'border-[#005baf] ring-2 ring-[#005baf]/20'
                            : 'border-[#d6e6f5]'
                        }`}
                      >
                        <div className="aspect-[4/3] bg-white overflow-hidden relative">
                          <img
                            src={url}
                            alt={`${editingPhotosProduct.name} photo ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#005baf] text-white text-[10px] font-bold">
                              MAIN COVER
                            </span>
                          )}
                        </div>
                        <div className="p-2 flex items-center justify-between gap-1.5 border-t border-[#eaf4fc]">
                          {idx === 0 ? (
                            <span className="text-[11px] font-semibold text-[#005baf]">
                              Cover Photo
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setEditPhotoList((prev) => [
                                  url,
                                  ...prev.filter((_, i) => i !== idx),
                                ])
                              }
                              className="text-[11px] font-semibold text-[#0a2540] hover:text-[#005baf] cursor-pointer"
                            >
                              Set as Cover
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setEditPhotoList((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label="Remove photo"
                            className="p-1 rounded hover:bg-[#fef2f2] text-[#717785] hover:text-[#dc2626] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 bg-[#f9fcff] border-t border-[#d6e6f5] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#404754]">
                Saved directly to Cloud SQL and synced live to the storefront.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPhotosProduct(null)}
                  className="h-9 px-4 rounded-lg border border-[#d6e6f5] text-xs font-semibold text-[#0a2540] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={savingPhotos || editPhotoList.length === 0}
                  onClick={handleSaveProductPhotos}
                  className="h-9 px-5 rounded-lg bg-[#005baf] hover:bg-[#004d94] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                >
                  {savingPhotos ? 'Saving Photos...' : 'Save Photos'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== PRINTABLE GST INVOICE / JOB CARD MODAL ==================== */}
      <PrintableDocumentModal doc={printDoc} onClose={() => setPrintDoc(null)} />
    </>
  );
};
