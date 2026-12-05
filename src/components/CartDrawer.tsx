import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  MessageCircle,
  Minus,
  PackageCheck,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AMC_PLAN_PRICE_INR, JANKI_BUSINESS_INFO, lookupPinProfile, PURIFIER_PRODUCTS } from '../data/products';
import { CartItem, OrderRecord, PurifierProduct } from '../types/commerce';
import { buildCartQuoteMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { PrintableDocPayload, PrintableDocumentModal } from './PrintableDocumentModal';
import { PurifierArtwork } from './PurifierArtwork';

interface CartDrawerProps {
  products?: PurifierProduct[];
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  orders: OrderRecord[];
  onUpdateQty: (key: string, delta: number) => void;
  onToggleAmc: (key: string) => void;
  onRemoveItem: (key: string) => void;
  onPlaceOrder: (order: Omit<OrderRecord, 'orderId' | 'createdAt'>) => Promise<OrderRecord>;
  pinCode: string;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  products = PURIFIER_PRODUCTS,
  isOpen,
  onClose,
  items,
  orders,
  onUpdateQty,
  onToggleAmc,
  onRemoveItem,
  onPlaceOrder,
  pinCode,
}) => {
  const { user, signInWithGoogle, authError } = useAuth();
  const { formatPrice, t } = useLanguage();

  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed' | 'history'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [checkoutPin, setCheckoutPin] = useState(pinCode || JANKI_BUSINESS_INFO.defaultPin);
  const [paymentMethod, setPaymentMethod] = useState<OrderRecord['paymentMethod']>('UPI / Card / Digital Pay');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);
  const [printDoc, setPrintDoc] = useState<PrintableDocPayload | null>(null);

  const pinProfile = useMemo(
    () => lookupPinProfile(checkoutPin || JANKI_BUSINESS_INFO.defaultPin),
    [checkoutPin]
  );

  const enriched = useMemo(() => {
    return items
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        const safeVariants =
          product.variants && product.variants.length > 0
            ? product.variants
            : [{ id: 'std', label: 'Standard', capacity: 'Standard', finish: 'Showroom', priceDelta: 0 }];
        const variant = safeVariants.find((v) => v.id === item.variantId) ?? safeVariants[0];
        const amcCost = item.includeAmc ? AMC_PLAN_PRICE_INR : 0;
        const unitPrice = product.price + variant.priceDelta + amcCost;
        const unitMrp = Math.max(product.mrp, product.price) + variant.priceDelta + amcCost;
        return { item, product, variant, unitPrice, unitMrp };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [items, products]);

  const subtotal = enriched.reduce((sum, x) => sum + x.unitPrice * x.item.quantity, 0);
  const mrpTotal = enriched.reduce((sum, x) => sum + x.unitMrp * x.item.quantity, 0);
  const totalSavings = Math.max(0, mrpTotal - subtotal);
  const totalItems = enriched.reduce((sum, x) => sum + x.item.quantity, 0);

  const cartItemsSummary = useMemo(
    () =>
      enriched.map(
        (x) =>
          `${x.item.quantity}× ${x.product.name} (${x.variant.label}${x.item.includeAmc ? ' + 1-Yr AMC' : ''})`
      ),
    [enriched]
  );

  const waQuoteUrl = useMemo(
    () =>
      buildWhatsAppUrl(
        buildCartQuoteMessage({
          itemsSummary: cartItemsSummary,
          totalInr: subtotal,
          pinCode: checkoutPin,
        })
      ),
    [cartItemsSummary, subtotal, checkoutPin]
  );

  if (!isOpen) return null;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || !address.trim() || checkoutPin.trim().length < 4) {
      setFormError('Please enter recipient name, mobile number, street address, and valid PIN code.');
      return;
    }

    if (!user) {
      const signedIn = await signInWithGoogle();
      if (!signedIn) {
        setFormError('Sign in with Google to complete and track your order.');
        return;
      }
    }

    setFormError('');
    setSubmitting(true);
    try {
      const created = await onPlaceOrder({
        customerName: customerName.trim(),
        customerGstin: customerGstin.trim() ? customerGstin.trim().toUpperCase() : null,
        phone: phone.trim(),
        address: address.trim(),
        pinCode: checkoutPin.trim(),
        paymentMethod,
        totalAmount: subtotal,
        itemCount: totalItems,
        itemsSummary: cartItemsSummary,
        installationWindow: pinProfile.technicianWindow,
      });
      setLastOrder(created);
      setStep('confirmed');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to place your order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (step === 'confirmed') {
      setStep('cart');
      setLastOrder(null);
    }
    onClose();
  };

  return (
    <>
      <div
        className="no-print fixed inset-0 z-50 flex justify-end bg-[#0a2540]/35 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label="Shopping Cart and Checkout"
      >
        <div className="w-full max-w-lg h-full glass-panel border-l border-[#d6e6f5] shadow-[0_20px_32px_-8px_rgba(10,37,64,0.18)] flex flex-col">
          {/* Drawer Header */}
          <div className="px-6 py-5 border-b border-[#d6e6f5] bg-white/95 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#0a2540]">
                {step === 'cart'
                  ? `Your Cart (${totalItems})`
                  : step === 'checkout'
                    ? 'Delivery & GST Billing Details'
                    : step === 'history'
                      ? `Order History (${orders.length})`
                      : 'Order Confirmed'}
              </h2>
              <p className="text-xs text-[#404754] mt-0.5">
                Complimentary installation, GST invoice &amp; digital TDS calibration included
              </p>
            </div>
            <div className="flex items-center gap-2">
              {orders.length > 0 && step !== 'history' && (
                <button
                  type="button"
                  onClick={() => setStep('history')}
                  className="h-8 px-3 rounded-lg border border-[#d6e6f5] text-xs font-semibold text-[#005baf] hover:bg-[#eaf4fc] cursor-pointer"
                >
                  Orders ({orders.length})
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close cart drawer"
                className="p-2 rounded-lg hover:bg-[#eaf4fc] text-[#0a2540] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#f4f9fd]/80">
            {step === 'history' ? (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="text-xs font-semibold text-[#005baf] hover:underline cursor-pointer"
                >
                  ← Back to Cart
                </button>
                {orders.map((o) => (
                  <div key={o.orderId} className="card-aquatic rounded-2xl p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-tech text-xs font-bold text-[#005baf] inline-flex items-center gap-1.5">
                        <PackageCheck className="w-4 h-4" aria-hidden="true" />
                        <span>#{o.orderId}</span>
                      </span>
                      <span className="font-tech text-sm font-bold text-[#0a2540] tabular-nums">
                        {formatPrice(o.totalAmount)}
                      </span>
                    </div>
                    <div className="text-xs text-[#404754] space-y-0.5">
                      {o.itemsSummary.map((line) => (
                        <div key={line}>· {line}</div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#eaf4fc]">
                      <span className="text-[11px] text-[#717785] truncate">
                        {o.address} ({o.pinCode})
                      </span>
                      <button
                        type="button"
                        onClick={() => setPrintDoc({ type: 'invoice', order: o })}
                        className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        <FileText className="w-3 h-3" aria-hidden="true" />
                        <span>{t('btn.printInvoice')}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : step === 'confirmed' && lastOrder ? (
              <div className="card-aquatic rounded-2xl p-6 space-y-5">
                <div className="flex items-start gap-3.5">
                  <CheckCircle2 className="w-7 h-7 text-[#00a86b] shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <span className="font-tech text-xs font-bold text-[#00a86b]">
                      ORDER #{lastOrder.orderId} CONFIRMED
                    </span>
                    <h3 className="text-xl font-extrabold text-[#0a2540] mt-0.5">
                      Preparing Dispatch &amp; Engineer Installation
                    </h3>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-[#404754] bg-[#f9fcff] border border-[#d6e6f5] rounded-xl p-4">
                  <div className="flex justify-between">
                    <span>GST Invoice No.</span>
                    <span className="font-tech font-semibold text-[#0a2540]">
                      {lastOrder.invoiceNumber || lastOrder.orderId}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Recipient</span>
                    <span className="font-semibold text-[#0a2540]">{lastOrder.customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Installation Window</span>
                    <span className="font-semibold text-[#005baf]">{lastOrder.installationWindow}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Payment Method</span>
                    <span className="font-semibold text-[#0a2540]">{lastOrder.paymentMethod}</span>
                  </div>
                  <div className="flex justify-between border-t border-[#d6e6f5] pt-2">
                    <span>Total Paid / Due (Incl. 18% GST)</span>
                    <span className="font-tech text-sm font-bold text-[#0a2540] tabular-nums">
                      {formatPrice(lastOrder.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[#0a2540]">Items</p>
                  {lastOrder.itemsSummary.map((line) => (
                    <p key={line} className="text-xs text-[#404754]">
                      · {line}
                    </p>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPrintDoc({ type: 'invoice', order: lastOrder })}
                    className="h-11 rounded-lg border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-4 h-4" aria-hidden="true" />
                    <span>Print GST Invoice</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="h-11 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold cursor-pointer"
                  >
                    Continue Browsing
                  </button>
                </div>
              </div>
            ) : enriched.length === 0 ? (
              <div className="card-aquatic rounded-2xl p-10 text-center space-y-3">
                <p className="text-base font-bold text-[#0a2540]">Your cart is currently empty.</p>
                <p className="text-xs text-[#404754]">
                  Add an RO purifier, gas geyser, dispenser, or OEM filter kit to schedule free Ahmedabad delivery &amp; installation.
                </p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="h-10 px-5 rounded-lg bg-[#005baf] text-white text-xs font-semibold cursor-pointer"
                >
                  Explore Appliances
                </button>
              </div>
            ) : step === 'cart' ? (
              <>
                {enriched.map(({ item, product, variant, unitPrice }) => (
                  <div key={item.key} className="card-aquatic rounded-2xl p-4 space-y-3">
                    <div className="flex gap-4">
                      <div className="w-20 h-20 rounded-xl border border-[#d6e6f5] overflow-hidden shrink-0">
                        <PurifierArtwork kind={product.artwork} product={product} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#0a2540] leading-snug">
                            {product.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            aria-label={`Remove ${product.name}`}
                            className="text-[#717785] hover:text-[#e11d48] p-1 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-[#404754] mt-0.5">
                          {variant.label} · {item.waterSource}
                        </p>

                        <div className="flex items-center justify-between mt-3">
                          <div className="inline-flex items-center border border-[#d6e6f5] rounded-lg bg-[#f9fcff]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, -1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 flex items-center justify-center text-[#0a2540] hover:bg-[#eaf4fc] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center font-tech text-xs font-bold text-[#0a2540] tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, 1)}
                              aria-label="Increase quantity"
                              className="w-8 h-8 flex items-center justify-center text-[#0a2540] hover:bg-[#eaf4fc] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="font-tech text-base font-bold text-[#0a2540] tabular-nums">
                            {formatPrice(unitPrice * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {product.category !== 'Filter Kits' && (
                      <label className="flex items-center justify-between pt-2.5 border-t border-[#eaf4fc] text-xs cursor-pointer">
                        <span className="flex items-center gap-2 text-[#404754]">
                          <input
                            type="checkbox"
                            checked={item.includeAmc}
                            onChange={() => onToggleAmc(item.key)}
                            className="accent-[#005baf]"
                          />
                          <span>Include 1-Yr Care &amp; Filter Swap Plan (AMC)</span>
                        </span>
                        <span className="font-tech font-semibold text-[#005baf] tabular-nums">
                          +{formatPrice(AMC_PLAN_PRICE_INR)}/ea
                        </span>
                      </label>
                    )}
                  </div>
                ))}
              </>
            ) : (
              <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
                {user && (
                  <div className="rounded-xl bg-[#eaf4fc] border border-[#d6e6f5] px-4 py-2.5 text-xs text-[#0a2540] flex items-center justify-between">
                    <span>
                      Signed in as <strong>{user.email}</strong>
                    </span>
                  </div>
                )}

                <div className="card-aquatic rounded-2xl p-5 space-y-4">
                  <div>
                    <label htmlFor="chk-name" className="block text-xs font-semibold text-[#404754] mb-1">
                      Full Name / Business Name
                    </label>
                    <input
                      id="chk-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g., Nirav Shah"
                      className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#d6e6f5] text-sm text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#404754] mb-1">
                        Mobile Number
                      </label>
                      <input
                        id="chk-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98250 12345"
                        className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#d6e6f5] font-tech text-sm text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                      />
                    </div>
                    <div>
                      <label htmlFor="chk-gstin" className="block text-xs font-semibold text-[#404754] mb-1">
                        Buyer GSTIN (Optional)
                      </label>
                      <input
                        id="chk-gstin"
                        type="text"
                        value={customerGstin}
                        onChange={(e) => setCustomerGstin(e.target.value)}
                        placeholder="24AABCU9603R1ZM"
                        maxLength={15}
                        className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#d6e6f5] font-tech text-xs uppercase text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label htmlFor="chk-addr" className="block text-xs font-semibold text-[#404754] mb-1">
                        Installation Address
                      </label>
                      <input
                        id="chk-addr"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Daxini Society, Maninagar"
                        className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#d6e6f5] text-sm text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                      />
                    </div>
                    <div>
                      <label htmlFor="chk-pin" className="block text-xs font-semibold text-[#404754] mb-1">
                        PIN Code
                      </label>
                      <input
                        id="chk-pin"
                        type="text"
                        value={checkoutPin}
                        onChange={(e) => setCheckoutPin(e.target.value)}
                        className="w-full h-11 px-3.5 rounded-lg bg-white border border-[#d6e6f5] font-tech text-sm text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <span className="block text-xs font-semibold text-[#404754]">Payment Method</span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['UPI / Card / Digital Pay', 'Cash on Installation'] as const).map((pm) => (
                        <button
                          key={pm}
                          type="button"
                          onClick={() => setPaymentMethod(pm)}
                          className={`h-10 px-3 rounded-lg border text-xs font-semibold cursor-pointer ${
                            paymentMethod === pm
                              ? 'bg-[#eaf4fc] border-[#005baf] text-[#005baf]'
                              : 'bg-white border-[#d6e6f5] text-[#404754]'
                          }`}
                        >
                          {pm}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {(formError || authError) && (
                  <p
                    role="alert"
                    className="text-xs font-semibold text-[#e11d48] bg-[#fff1f2] border border-[#fecdd3] rounded-lg px-4 py-3"
                  >
                    {formError || authError}
                  </p>
                )}
              </form>
            )}
          </div>

          {/* Drawer Footer */}
          {enriched.length > 0 && step !== 'confirmed' && step !== 'history' && (
            <div className="p-6 bg-white border-t border-[#d6e6f5] space-y-3.5">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-[#404754]">
                  <span>Installation &amp; TDS Check</span>
                  <span className="font-tech font-bold text-[#00a86b]">FREE</span>
                </div>
                {totalSavings > 0 && (
                  <div className="flex justify-between text-[#404754]">
                    <span>Total MRP Savings</span>
                    <span className="font-tech font-semibold text-[#00a86b] tabular-nums">
                      -{formatPrice(totalSavings)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-[#0a2540] pt-2 border-t border-[#eaf4fc]">
                  <span>Total Payable (Incl. GST)</span>
                  <span className="font-tech text-xl text-[#005baf] tabular-nums">
                    {formatPrice(subtotal)}
                  </span>
                </div>
              </div>

              {step === 'cart' ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full h-12 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>
                  <a
                    href={waQuoteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-10 rounded-lg border border-[#00a86b] text-[#007a4d] hover:bg-[#ecfdf5] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#00a86b]" aria-hidden="true" />
                    <span>Order / Request Showroom Quote on WhatsApp</span>
                  </a>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    className="h-12 rounded-lg border border-[#d6e6f5] text-[#0a2540] text-xs font-semibold cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    form="checkout-form"
                    disabled={submitting}
                    className="col-span-2 h-12 rounded-lg bg-[#005baf] hover:bg-[#004d94] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer"
                  >
                    {submitting
                      ? 'Confirming...'
                      : user
                        ? `Place Order · ${formatPrice(subtotal)}`
                        : `Sign in & Place Order · ${formatPrice(subtotal)}`}
                  </button>
                </div>
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#717785]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#005baf]" aria-hidden="true" />
                <span>GST Tax Invoice Included · Cash on Installation Supported</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <PrintableDocumentModal doc={printDoc} onClose={() => setPrintDoc(null)} />
    </>
  );
};
