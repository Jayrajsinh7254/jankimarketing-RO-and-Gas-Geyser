import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Droplets,
  FileText,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { ONLINE_CHECKOUT_ENABLED } from '../config/storeMode';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AmcContractRecord, CustomerPortalPayload, OrderRecord, ServiceBooking } from '../types/commerce';
import {
  buildAmcReminderMessage,
  buildServiceDispatchMessage,
  buildWhatsAppUrl,
} from '../utils/whatsapp';
import { PrintableDocPayload, PrintableDocumentModal } from './PrintableDocumentModal';

interface CustomerPortalViewProps {
  onBookService: (serviceType: ServiceBooking['serviceType'], productName?: string) => void;
  onExploreCatalog: () => void;
  onOpenAdmin?: () => void;
}

type PortalTab = 'orders' | 'services' | 'amc';

function computeFilterHealthPct(lastDate: string, nextDue: string): { pct: number; daysRemaining: number } {
  const start = Date.parse(lastDate);
  const end = Date.parse(nextDue);
  const now = Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return { pct: 50, daysRemaining: 30 };
  }
  const total = end - start;
  const remaining = end - now;
  const pct = Math.max(0, Math.min(100, Math.round((remaining / total) * 100)));
  const daysRemaining = Math.ceil(remaining / (24 * 60 * 60 * 1000));
  return { pct, daysRemaining };
}

function getOrderStepIndex(status?: string): number {
  if (status === 'Installed') return 3;
  if (status === 'Out for Delivery') return 2;
  if (status === 'Cancelled') return 0;
  return 1;
}

export const CustomerPortalView: React.FC<CustomerPortalViewProps> = ({
  onBookService,
  onExploreCatalog,
  onOpenAdmin,
}) => {
  const { user, isAdmin, signInWithGoogle, logout, getIdToken, authError } = useAuth();
  const { t, formatPrice } = useLanguage();

  const [activeTab, setActiveTab] = useState<PortalTab>(
    ONLINE_CHECKOUT_ENABLED ? 'orders' : 'services'
  );
  const [data, setData] = useState<CustomerPortalPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [printDoc, setPrintDoc] = useState<PrintableDocPayload | null>(null);

  const loadPortal = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const fetchPortal = async (forceRefresh = false) => {
        const token = forceRefresh ? await user.getIdToken(true) : await getIdToken();
        if (!token) return null;
        return fetch('/api/portal/me', {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
          credentials: 'same-origin',
        });
      };

      let res = await fetchPortal(false);
      if (!res) return;

      if (res.status === 401) {
        const retried = await fetchPortal(true);
        if (retried) res = retried;
      }

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          'Unable to reach the Janki Marketing account service right now. Please refresh the page or try again in a moment.'
        );
      }

      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to load customer portal.');
      setData(payload as CustomerPortalPayload);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load your portal right now.');
    } finally {
      setLoading(false);
    }
  }, [user, getIdToken]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="card-aquatic rounded-2xl p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#eaf4fc] border border-[#d6e6f5] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-[#005baf]" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <p className="font-tech text-xs font-semibold text-[#005baf] uppercase tracking-wider">
              {t('portal.kicker')}
            </p>
            <h1 className="text-2xl font-extrabold text-[#0a2540]">
              {ONLINE_CHECKOUT_ENABLED ? t('portal.title') : t('portal.titleShowcase')}
            </h1>
            <p className="text-sm text-[#404754] leading-relaxed">
              {ONLINE_CHECKOUT_ENABLED
                ? 'Sign in with your Google account to track Maninagar deliveries, download GST tax invoices, check technician visits, and monitor your RO filter & AMC renewal dates.'
                : 'Sign in with your Google account to track Maninagar technician visits, monitor RO filter & AMC renewal dates, and download showroom GST bills.'}
            </p>
          </div>
          {authError && (
            <p className="text-xs font-semibold text-[#e11d48] bg-[#fff1f2] border border-[#fecdd3] rounded-lg px-4 py-2.5">
              {authError}
            </p>
          )}
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="h-11 px-6 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold cursor-pointer"
            >
              Sign in with Google
            </button>
            <button
              type="button"
              onClick={onExploreCatalog}
              className="h-11 px-5 rounded-lg border border-[#d6e6f5] text-[#0a2540] hover:bg-[#f4f9fd] text-sm font-semibold cursor-pointer"
            >
              Browse Appliances
            </button>
          </div>
        </div>
      </div>
    );
  }

  const orders: OrderRecord[] = data?.orders ?? [];
  const bookings: ServiceBooking[] = data?.bookings ?? [];
  const amcs: AmcContractRecord[] = data?.amcContracts ?? [];

  return (
    <div className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#d6e6f5] pb-5">
        <div>
          <p className="font-tech text-xs font-semibold text-[#005baf] uppercase tracking-wider">
            {t('portal.kicker')}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a2540] tracking-tight mt-1">
            {ONLINE_CHECKOUT_ENABLED ? t('portal.title') : t('portal.titleShowcase')}
          </h1>
          <p className="text-sm text-[#404754] mt-1">
            Signed in as <strong className="text-[#0a2540]">{user.email}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="h-10 px-4 rounded-lg bg-[#0a2540] hover:bg-[#005baf] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#00c2ff]" />
              <span>Admin Console</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadPortal}
            disabled={loading}
            className="h-10 px-4 rounded-lg bg-white border border-[#d6e6f5] hover:border-[#005baf] text-xs font-semibold text-[#0a2540] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="h-10 px-4 rounded-lg bg-white border border-[#d6e6f5] hover:border-[#e11d48] text-xs font-semibold text-[#404754] hover:text-[#e11d48] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div
        className={`grid grid-cols-1 ${
          ONLINE_CHECKOUT_ENABLED || orders.length > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
        } gap-4`}
      >
        {(ONLINE_CHECKOUT_ENABLED || orders.length > 0) && (
          <div className="card-aquatic rounded-xl p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-[#404754]">
                {ONLINE_CHECKOUT_ENABLED ? t('portal.orders') : t('portal.bills')}
              </div>
              <div className="font-tech text-2xl font-bold text-[#0a2540] tabular-nums mt-0.5">
                {orders.length}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#eaf4fc] flex items-center justify-center">
              <Package className="w-5 h-5 text-[#005baf]" />
            </div>
          </div>
        )}
        <div className="card-aquatic rounded-xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#404754]">{t('portal.services')}</div>
            <div className="font-tech text-2xl font-bold text-[#005baf] tabular-nums mt-0.5">
              {bookings.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#eaf4fc] flex items-center justify-center">
            <Wrench className="w-5 h-5 text-[#005baf]" />
          </div>
        </div>
        <div className="card-aquatic rounded-xl p-5 flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-[#404754]">{t('portal.amc')}</div>
            <div className="font-tech text-2xl font-bold text-[#00a86b] tabular-nums mt-0.5">
              {amcs.length}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#eaf4fc] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-[#00a86b]" />
          </div>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-[#d6e6f5] pb-3 overflow-x-auto">
        {(
          [
            ...(ONLINE_CHECKOUT_ENABLED || orders.length > 0
              ? [
                  {
                    id: 'orders' as PortalTab,
                    label: `${ONLINE_CHECKOUT_ENABLED ? t('portal.orders') : t('portal.bills')} (${orders.length})`,
                  },
                ]
              : []),
            { id: 'services' as PortalTab, label: `${t('portal.services')} (${bookings.length})` },
            { id: 'amc' as PortalTab, label: `${t('portal.amc')} (${amcs.length})` },
          ] as { id: PortalTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`h-10 px-4 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#005baf] text-white'
                : 'bg-white border border-[#d6e6f5] text-[#404754] hover:border-[#0088ff]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-[#fff1f2] border border-[#fecdd3] px-4 py-3 text-xs font-semibold text-[#e11d48]">
          {errorMsg}
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-white border border-[#d6e6f5] animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* TAB 1: ORDERS */}
          {activeTab === 'orders' && (
            <div className="space-y-4">
              {orders.length === 0 ? (
                <div className="card-aquatic rounded-2xl p-10 text-center space-y-3">
                  <p className="text-base font-bold text-[#0a2540]">No appliance orders yet.</p>
                  <p className="text-xs text-[#404754]">
                    Orders placed from Janki Marketing appear here with live installation tracking and GST invoices.
                  </p>
                  <button
                    type="button"
                    onClick={onExploreCatalog}
                    className="h-10 px-5 rounded-lg bg-[#005baf] text-white text-xs font-semibold cursor-pointer"
                  >
                    Explore Products
                  </button>
                </div>
              ) : (
                orders.map((order) => {
                  const stepIdx = getOrderStepIndex(order.orderStatus);
                  return (
                    <div key={order.orderId} className="card-aquatic rounded-2xl p-6 space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eaf4fc] pb-4">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="font-tech text-sm font-bold text-[#005baf]">
                              #{order.orderId}
                            </span>
                            <span className="text-xs text-[#717785]">{order.createdAt.slice(0, 10)}</span>
                          </div>
                          <div className="text-xs text-[#404754] mt-1">
                            {order.address}, Ahmedabad · PIN {order.pinCode}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="font-tech text-lg font-bold text-[#0a2540] tabular-nums">
                              {formatPrice(order.totalAmount)}
                            </div>
                            <div className="text-[11px] text-[#717785]">{order.paymentMethod}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPrintDoc({ type: 'invoice', order })}
                            className="h-9 px-3.5 rounded-lg border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{t('btn.printInvoice')}</span>
                          </button>
                        </div>
                      </div>

                      {/* Visual Order Fulfillment Timeline */}
                      {order.orderStatus === 'Cancelled' ? (
                        <div className="text-xs font-semibold text-[#e11d48]">Order Cancelled</div>
                      ) : (
                        <div className="grid grid-cols-3 gap-2">
                          {['Pending Dispatch', 'Out for Delivery', 'Installed'].map((label, idx) => {
                            const done = stepIdx >= idx + 1;
                            return (
                              <div key={label} className="space-y-1.5">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    done ? 'bg-[#00a86b]' : 'bg-[#e2effa]'
                                  }`}
                                />
                                <div
                                  className={`text-[11px] font-semibold flex items-center gap-1 ${
                                    done ? 'text-[#0a2540]' : 'text-[#94a3b8]'
                                  }`}
                                >
                                  {done && <CheckCircle2 className="w-3 h-3 text-[#00a86b] shrink-0" />}
                                  <span className="truncate">{label}</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="text-xs text-[#404754] space-y-1">
                        {order.itemsSummary.map((line) => (
                          <div key={line}>· {line}</div>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 2: SERVICE VISITS */}
          {activeTab === 'services' && (
            <div className="space-y-4">
              {bookings.length === 0 ? (
                <div className="card-aquatic rounded-2xl p-10 text-center space-y-3">
                  <p className="text-base font-bold text-[#0a2540]">No service visits booked yet.</p>
                  <button
                    type="button"
                    onClick={() => onBookService('Free Home Water Test')}
                    className="h-10 px-5 rounded-lg bg-[#005baf] text-white text-xs font-semibold cursor-pointer"
                  >
                    Book a Technician Visit
                  </button>
                </div>
              ) : (
                bookings.map((b) => {
                  const waHref = buildWhatsAppUrl(
                    buildServiceDispatchMessage({
                      serviceType: `${b.serviceType} (Ticket ${b.id})`,
                      productName: b.productName,
                      pinCode: b.pinCode,
                      customerName: b.fullName,
                    })
                  );
                  return (
                    <div
                      key={b.id}
                      className="card-aquatic rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5">
                          <span className="font-tech text-xs font-bold text-[#005baf]">{b.id}</span>
                          <span className="text-xs font-semibold text-[#00a86b]">{b.status}</span>
                        </div>
                        <div className="text-base font-bold text-[#0a2540]">{b.serviceType}</div>
                        <div className="text-xs text-[#404754] flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#717785]" />
                            <span>{b.preferredDate} · {b.timeSlot}</span>
                          </span>
                          {b.technicianName && (
                            <span className="font-semibold text-[#0a2540]">
                              Engineer: {b.technicianName}
                            </span>
                          )}
                        </div>
                        {(b.preTdsPpm || b.postTdsPpm) && (
                          <div className="font-tech text-xs text-[#005baf] pt-0.5">
                            TDS Log: {b.preTdsPpm ?? '—'} ppm → {b.postTdsPpm ?? '—'} ppm
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 px-3.5 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp Update</span>
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* TAB 3: AMC & FILTER HEALTH */}
          {activeTab === 'amc' && (
            <div className="space-y-4">
              {amcs.length === 0 ? (
                <div className="card-aquatic rounded-2xl p-10 text-center space-y-3">
                  <p className="text-base font-bold text-[#0a2540]">No active AMC contracts linked to {user.email}.</p>
                  <p className="text-xs text-[#404754] max-w-md mx-auto">
                    Enroll in Janki Marketing’s Annual Care Plan ({formatPrice(1999)}/yr) for scheduled 6-month filter changes, membrane checks, and priority 4-hour Maninagar technician dispatch.
                  </p>
                  <button
                    type="button"
                    onClick={() => onBookService('AMC Care Plan')}
                    className="h-10 px-5 rounded-lg bg-[#005baf] text-white text-xs font-semibold cursor-pointer"
                  >
                    Request AMC Enrollment
                  </button>
                </div>
              ) : (
                amcs.map((amc) => {
                  const { pct, daysRemaining } = computeFilterHealthPct(
                    amc.lastFilterChangeDate,
                    amc.nextFilterDueDate
                  );
                  const waRenew = buildWhatsAppUrl(
                    buildAmcReminderMessage({
                      customerName: amc.customerName,
                      contractCode: amc.contractCode,
                      productName: amc.productName,
                      expiryDate: amc.expiryDate,
                      nextFilterDueDate: amc.nextFilterDueDate,
                      annualFeeInr: amc.annualFeeInr,
                    })
                  );
                  return (
                    <div key={amc.id} className="card-aquatic rounded-2xl p-6 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="font-tech text-xs font-bold text-[#005baf]">
                            {amc.contractCode} · {amc.planTier}
                          </div>
                          <h3 className="text-lg font-extrabold text-[#0a2540] mt-0.5">
                            {amc.productName}
                          </h3>
                          <p className="text-xs text-[#404754] mt-0.5">
                            Valid: {amc.startDate} to <strong>{amc.expiryDate}</strong> · Annual Rate{' '}
                            <span className="font-tech font-bold text-[#0a2540]">
                              {formatPrice(amc.annualFeeInr)}
                            </span>
                          </p>
                        </div>
                        <span
                          className={`text-xs font-bold px-3 py-1 rounded-lg border ${
                            amc.status === 'Active'
                              ? 'bg-[#f0fdf4] border-[#bbf7d0] text-[#16a34a]'
                              : amc.status === 'Expired'
                                ? 'bg-[#fef2f2] border-[#fecaca] text-[#dc2626]'
                                : 'bg-[#fffbeb] border-[#fde68a] text-[#d97706]'
                          }`}
                        >
                          {amc.status}
                        </span>
                      </div>

                      {/* Filter Life Progress Bar */}
                      <div className="p-4 rounded-xl bg-[#f9fcff] border border-[#d6e6f5] space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#0a2540] inline-flex items-center gap-1.5">
                            <Droplets className="w-3.5 h-3.5 text-[#005baf]" />
                            <span>Sediment &amp; Membrane Cycle Life</span>
                          </span>
                          <span className="font-tech font-bold text-[#005baf] tabular-nums">
                            {daysRemaining > 0
                              ? `${daysRemaining} days until next swap (${amc.nextFilterDueDate})`
                              : `Filter swap due (${amc.nextFilterDueDate})`}
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#e2effa] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              pct <= 20 ? 'bg-[#e11d48]' : pct <= 45 ? 'bg-[#f59e0b]' : 'bg-[#00a86b]'
                            }`}
                            style={{ width: `${Math.max(6, pct)}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => onBookService('Filter Replacement', amc.productName)}
                          className="h-9 px-4 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold cursor-pointer"
                        >
                          Schedule Filter Swap
                        </button>
                        <a
                          href={waRenew}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 px-4 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>Renew via WhatsApp</span>
                        </a>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      <PrintableDocumentModal doc={printDoc} onClose={() => setPrintDoc(null)} />
    </div>
  );
};
