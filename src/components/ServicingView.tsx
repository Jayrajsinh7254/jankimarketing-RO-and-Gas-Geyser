import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Droplets,
  Flame,
  GlassWater,
  LogOut,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { JANKI_BUSINESS_INFO, lookupPinProfile, PURIFIER_PRODUCTS } from '../data/products';
import { PurifierProduct, ServiceBooking, WaterSourceType } from '../types/commerce';
import { buildServiceDispatchMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { ShowroomMapPanel } from './ShowroomMapPanel';

interface ServicingViewProps {
  products?: PurifierProduct[];
  initialServiceType?: ServiceBooking['serviceType'];
  initialProductName?: string;
  bookings: ServiceBooking[];
  bookingsLoading: boolean;
  onCreateBooking: (booking: Omit<ServiceBooking, 'id' | 'status' | 'createdAt'>) => Promise<ServiceBooking>;
  pinCode: string;
  onPinChange: (pin: string) => void;
}

const SERVICE_TYPES: {
  id: ServiceBooking['serviceType'];
  categoryTag: string;
  title: string;
  fee: string;
  desc: string;
}[] = [
  {
    id: 'Free Home Water Test',
    categoryTag: 'RO PURIFIER',
    title: 'Free Home Water TDS Test',
    fee: '₹0 · Free Visit',
    desc: 'Technician tests tap TDS, hardness, and pH with calibrated meters and demos a purifier.',
  },
  {
    id: 'Filter Replacement',
    categoryTag: 'RO PURIFIER',
    title: 'RO Filter & Membrane Swap',
    fee: '₹399 Visit + OEM Parts',
    desc: 'Sediment, carbon, TFC RO membrane, and copper cartridge swap with tank sanitization.',
  },
  {
    id: 'Gas Geyser Servicing',
    categoryTag: 'GAS GEYSER',
    title: 'Gas Geyser Repair & Calibration',
    fee: '₹349 Visit',
    desc: 'LPG/PNG burner descaling, copper coil flush, auto-ignition battery & solenoid check.',
  },
  {
    id: 'Dispenser Sanitization',
    categoryTag: 'DISPENSER',
    title: 'Water Dispenser Descaling',
    fee: '₹399 Visit',
    desc: 'SS304 hot/cold tank sterilization, tap replacement, and thermostat/compressor check.',
  },
  {
    id: 'New System Installation',
    categoryTag: 'ALL APPLIANCES',
    title: 'New Appliance Installation',
    fee: 'Complimentary',
    desc: 'Wall-mount RO, instant gas geyser, or water dispenser plumbing & safety pressure test.',
  },
  {
    id: 'AMC Care Plan',
    categoryTag: 'ANNUAL CARE',
    title: 'Annual Care Plan (AMC)',
    fee: '₹1,999 / Year',
    desc: 'Two scheduled preventive visits, membrane/burner checks, and priority 24-hour dispatch.',
  },
];

export const ServicingView: React.FC<ServicingViewProps> = ({
  products = PURIFIER_PRODUCTS,
  initialServiceType = 'Free Home Water Test',
  initialProductName,
  bookings,
  bookingsLoading,
  onCreateBooking,
  pinCode,
  onPinChange,
}) => {
  const { user, signInWithGoogle, logout, authError } = useAuth();
  const { t } = useLanguage();

  const defaultModelName = initialProductName || products[0]?.name || PURIFIER_PRODUCTS[0].name;

  const [serviceType, setServiceType] = useState<ServiceBooking['serviceType']>(initialServiceType);
  const [fullName, setFullName] = useState(user?.displayName ?? '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [waterSource, setWaterSource] = useState<WaterSourceType>('Mixed Supply');
  const [productName, setProductName] = useState(defaultModelName);
  const [preferredDate, setPreferredDate] = useState('2026-11-24');
  const [timeSlot, setTimeSlot] = useState('10:00 AM – 1:00 PM');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<ServiceBooking | null>(null);

  const pinProfile = useMemo(
    () => lookupPinProfile(pinCode || JANKI_BUSINESS_INFO.defaultPin),
    [pinCode]
  );

  const whatsappDispatchUrl = useMemo(
    () =>
      buildWhatsAppUrl(
        buildServiceDispatchMessage({
          serviceType,
          productName,
          pinCode,
          customerName: fullName.trim() || undefined,
          address: address.trim() || undefined,
        })
      ),
    [serviceType, productName, pinCode, fullName, address]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !address.trim() || pinCode.trim().length < 4) {
      setErrorMsg('Please complete your name, phone number, street address, and valid PIN code.');
      return;
    }

    if (!user) {
      const signedIn = await signInWithGoogle();
      if (!signedIn) {
        setErrorMsg('Sign in with Google to schedule and manage your technician appointment.');
        return;
      }
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      const created = await onCreateBooking({
        serviceType,
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        pinCode: pinCode.trim(),
        waterSource,
        preferredDate,
        timeSlot,
        productName,
      });
      setConfirmedBooking(created);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not schedule your appointment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#d6e6f5] pb-5">
        <div>
          <p className="text-xs font-tech font-semibold text-[#005baf]">
            {t('services.kicker')}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a2540] tracking-tight mt-1">
            {t('services.title')}
          </h1>
          <p className="text-sm text-[#404754] mt-1">
            Dispatch a certified Janki Marketing technician for water TDS diagnostics, LPG/PNG gas geyser repair, or dispenser sanitization.
          </p>
        </div>

        {/* Account Sign-In Status */}
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href={whatsappDispatchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold transition-colors"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>WhatsApp Dispatch</span>
          </a>

          {user ? (
            <div className="inline-flex items-center gap-3 h-11 px-4 rounded-xl bg-white border border-[#d6e6f5] text-xs">
              <UserCheck className="w-4 h-4 text-[#00a86b]" aria-hidden="true" />
              <span className="font-semibold text-[#0a2540] truncate max-w-[160px]">
                {user.email ?? user.displayName}
              </span>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 text-[#404754] hover:text-[#e11d48] font-semibold cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="h-11 px-5 rounded-xl bg-white border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-xs font-semibold cursor-pointer"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </div>

      {/* Three Service Category Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="card-aquatic rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#eaf4fc] flex items-center justify-center">
              <Droplets className="w-4.5 h-4.5 text-[#005baf]" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-bold text-[#0a2540]">1. RO Purifier Service</h2>
          </div>
          <p className="text-xs text-[#404754] leading-relaxed">
            Sediment/carbon kit swap, RO membrane replacement, booster pump repair, UV lamp check, and digital TDS tuning.
          </p>
        </div>

        <div className="card-aquatic rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#eaf4fc] flex items-center justify-center">
              <Flame className="w-4.5 h-4.5 text-[#005baf]" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-bold text-[#0a2540]">2. Gas Geyser Service</h2>
          </div>
          <p className="text-xs text-[#404754] leading-relaxed">
            LPG &amp; PNG jet conversion, copper coil descaling, spark igniter &amp; relay box replacement, and flame-sensor testing.
          </p>
        </div>

        <div className="card-aquatic rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#eaf4fc] flex items-center justify-center">
              <GlassWater className="w-4.5 h-4.5 text-[#005baf]" aria-hidden="true" />
            </div>
            <h2 className="text-sm font-bold text-[#0a2540]">3. Water Dispenser Service</h2>
          </div>
          <p className="text-xs text-[#404754] leading-relaxed">
            Food-grade tank sanitization, push-tap replacement, thermostat calibration, and cooling compressor diagnostics.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Service Booking Form */}
        <div className="lg:col-span-7 card-aquatic rounded-2xl p-6 sm:p-8 space-y-6">
          {confirmedBooking ? (
            <div className="space-y-6 py-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-[#eaf4fc] border border-[#d6e6f5] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-6 h-6 text-[#00a86b]" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-tech text-xs font-bold text-[#00a86b]">
                    {confirmedBooking.status.toUpperCase()} · {confirmedBooking.id}
                  </p>
                  <h2 className="text-2xl font-extrabold text-[#0a2540] mt-1">
                    {confirmedBooking.serviceType} Scheduled
                  </h2>
                  <p className="text-sm text-[#404754] mt-1">
                    A Janki Marketing technician in {pinProfile.zone} will arrive on{' '}
                    <span className="font-semibold text-[#0a2540]">{confirmedBooking.preferredDate}</span>{' '}
                    ({confirmedBooking.timeSlot}).
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#f9fcff] border border-[#d6e6f5] p-5 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#404754]">Customer</span>
                  <span className="font-semibold text-[#0a2540]">{confirmedBooking.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#404754]">Address &amp; PIN</span>
                  <span className="font-semibold text-[#0a2540]">
                    {confirmedBooking.address}, {confirmedBooking.pinCode}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#404754]">Water Source</span>
                  <span className="font-tech font-semibold text-[#005baf]">
                    {confirmedBooking.waterSource}
                  </span>
                </div>
                {confirmedBooking.productName && (
                  <div className="flex justify-between">
                    <span className="text-[#404754]">Appliance Reference</span>
                    <span className="font-semibold text-[#0a2540]">{confirmedBooking.productName}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedBooking(null);
                    setPhone('');
                    setAddress('');
                  }}
                  className="h-11 px-6 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold cursor-pointer"
                >
                  Book Another Visit
                </button>
                <a
                  href={buildWhatsAppUrl(
                    buildServiceDispatchMessage({
                      serviceType: `${confirmedBooking.serviceType} (Ticket #${confirmedBooking.id})`,
                      productName: confirmedBooking.productName,
                      pinCode: confirmedBooking.pinCode,
                      customerName: confirmedBooking.fullName,
                      address: confirmedBooking.address,
                    })
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 px-5 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Send Ticket on WhatsApp</span>
                </a>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Step 1: Service Type */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-[#0a2540] uppercase tracking-wider">
                  1. Select Service Type
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SERVICE_TYPES.map((s) => {
                    const active = serviceType === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setServiceType(s.id)}
                        className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#eaf4fc] border-[1.5px] border-[#005baf]'
                            : 'bg-white border-[#d6e6f5] hover:border-[#0088ff]'
                        }`}
                      >
                        <div className="font-tech text-[10px] font-bold text-[#005baf] tracking-wider">
                          {s.categoryTag}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-sm font-bold text-[#0a2540]">{s.title}</span>
                          <span className="font-tech text-xs font-semibold text-[#005baf] shrink-0 tabular-nums">
                            {s.fee}
                          </span>
                        </div>
                        <p className="text-xs text-[#404754] mt-1.5 leading-relaxed">{s.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Contact & Location */}
              <div className="space-y-4">
                <span className="block text-xs font-bold text-[#0a2540] uppercase tracking-wider">
                  2. Customer &amp; Appliance Details
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="srv-name" className="block text-xs font-semibold text-[#404754] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="srv-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g., Rajesh Patel"
                      className="w-full h-12 px-4 rounded-lg bg-white border border-[#d6e6f5] text-[15px] text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                    />
                  </div>
                  <div>
                    <label htmlFor="srv-phone" className="block text-xs font-semibold text-[#404754] mb-1.5">
                      Mobile Number
                    </label>
                    <input
                      id="srv-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98250 12345"
                      className="w-full h-12 px-4 rounded-lg bg-white border border-[#d6e6f5] font-tech text-[15px] text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="srv-addr" className="block text-xs font-semibold text-[#404754] mb-1.5">
                      Street Address / Society
                    </label>
                    <input
                      id="srv-addr"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Daxini Society, Maninagar"
                      className="w-full h-12 px-4 rounded-lg bg-white border border-[#d6e6f5] text-[15px] text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                    />
                  </div>
                  <div>
                    <label htmlFor="srv-pin" className="block text-xs font-semibold text-[#404754] mb-1.5">
                      PIN Code
                    </label>
                    <input
                      id="srv-pin"
                      type="text"
                      value={pinCode}
                      onChange={(e) => onPinChange(e.target.value)}
                      placeholder="380008"
                      className="w-full h-12 px-4 rounded-lg bg-white border border-[#d6e6f5] font-tech text-[15px] text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="srv-source" className="block text-xs font-semibold text-[#404754] mb-1.5">
                      Water Supply Source
                    </label>
                    <select
                      id="srv-source"
                      value={waterSource}
                      onChange={(e) => setWaterSource(e.target.value as WaterSourceType)}
                      className="w-full h-12 px-4 rounded-lg bg-white border border-[#d6e6f5] text-[15px] text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                    >
                      <option value="Municipal">AMC Municipal Supply</option>
                      <option value="Borewell">Borewell / Society Tank</option>
                      <option value="Mixed Supply">Mixed Supply</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="srv-model" className="block text-xs font-semibold text-[#404754] mb-1.5">
                      Appliance Model / Type
                    </label>
                    <select
                      id="srv-model"
                      value={productName}
                      onChange={(e) => setProductName(e.target.value)}
                      className="w-full h-12 px-4 rounded-lg bg-white border border-[#d6e6f5] text-[15px] text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.name}>
                          [{p.category}] {p.name}
                        </option>
                      ))}
                      <option value="Other Brand RO Purifier">Other Brand RO Purifier</option>
                      <option value="Other Brand Gas Geyser">Other Brand Gas Geyser</option>
                      <option value="Other Brand Water Dispenser">Other Brand Water Dispenser</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="srv-date" className="block text-xs font-semibold text-[#404754] mb-1.5">
                      Preferred Date
                    </label>
                    <input
                      id="srv-date"
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full h-12 px-4 rounded-lg bg-white border border-[#d6e6f5] font-tech text-[15px] text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                    />
                  </div>
                  <div>
                    <label htmlFor="srv-slot" className="block text-xs font-semibold text-[#404754] mb-1.5">
                      Time Window
                    </label>
                    <select
                      id="srv-slot"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="w-full h-12 px-4 rounded-lg bg-white border border-[#d6e6f5] text-[15px] text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
                    >
                      <option value="9:30 AM – 12:30 PM">9:30 AM – 12:30 PM</option>
                      <option value="10:00 AM – 1:00 PM">10:00 AM – 1:00 PM</option>
                      <option value="2:00 PM – 5:00 PM">2:00 PM – 5:00 PM</option>
                      <option value="5:00 PM – 8:00 PM">5:00 PM – 8:00 PM</option>
                    </select>
                  </div>
                </div>
              </div>

              {(errorMsg || authError) && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-[#e11d48] bg-[#fff1f2] border border-[#fecdd3] rounded-lg px-4 py-3"
                >
                  {errorMsg || authError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="sm:col-span-8 h-12 rounded-lg bg-[#0a2540] hover:bg-[#16385d] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Scheduling Appointment...'
                    : user
                      ? `Confirm ${serviceType} Visit`
                      : 'Sign in with Google & Confirm Visit'}
                </button>

                <a
                  href={whatsappDispatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm:col-span-4 h-12 px-4 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Book on WhatsApp</span>
                </a>
              </div>
            </form>
          )}
        </div>

        {/* Right: Maninagar Dispatch Center & Scheduled Appointments */}
        <div className="lg:col-span-5 space-y-6">
          <div className="card-aquatic rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#eaf4fc] border border-[#d6e6f5] flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-[#005baf]" aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0a2540]">
                  Service Zone · {pinCode || JANKI_BUSINESS_INFO.defaultPin}
                </h2>
                <p className="text-xs text-[#404754]">{pinProfile.zone}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#eaf4fc]">
              <div className="p-3 rounded-xl bg-[#f9fcff] border border-[#d6e6f5]">
                <div className="text-[11px] text-[#404754]">Regional Avg TDS</div>
                <div className="font-tech text-lg font-bold text-[#005baf] tabular-nums">
                  {pinProfile.avgTds} ppm
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#f9fcff] border border-[#d6e6f5]">
                <div className="text-[11px] text-[#404754]">Earliest Dispatch</div>
                <div className="text-xs font-bold text-[#0a2540] mt-1">{pinProfile.technicianWindow}</div>
              </div>
            </div>

            <div className="rounded-xl bg-[#f4f9fd] border border-[#d6e6f5] p-4 space-y-2 text-xs text-[#404754]">
              <div className="font-bold text-[#0a2540]">Janki Marketing Service Desk</div>
              <div>{JANKI_BUSINESS_INFO.shortAddress}</div>
              <div className="flex items-center gap-2 font-tech text-[#005baf] font-semibold">
                <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {JANKI_BUSINESS_INFO.landline} · {JANKI_BUSINESS_INFO.phones[0]}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#404754]">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#005baf] shrink-0" aria-hidden="true" />
                <span>Includes complimentary digital TDS &amp; hardness check on RO visits</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#00a86b] shrink-0" aria-hidden="true" />
                <span>Genuine sealed cartridges, copper coils &amp; SS304 dispenser valves</span>
              </div>
            </div>
          </div>

          {/* Active Scheduled Bookings */}
          <div className="card-aquatic rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#0a2540] flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#005baf]" aria-hidden="true" />
                <span>Your Scheduled Visits</span>
              </h2>
              <span className="font-tech text-xs font-semibold text-[#005baf]">
                {bookings.length} Active
              </span>
            </div>

            {!user ? (
              <div className="text-center py-5 border border-dashed border-[#d6e6f5] rounded-xl space-y-3">
                <p className="text-xs text-[#404754] px-4">
                  Sign in with Google to view and manage your scheduled home visits.
                </p>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="h-9 px-4 rounded-lg bg-[#005baf] text-white text-xs font-semibold cursor-pointer"
                >
                  Sign in with Google
                </button>
              </div>
            ) : bookingsLoading ? (
              <p className="text-xs text-[#404754] py-4 text-center">Loading appointments...</p>
            ) : bookings.length === 0 ? (
              <p className="text-xs text-[#404754] py-4 text-center border border-dashed border-[#d6e6f5] rounded-xl">
                No appointments scheduled yet. Fill out the form to dispatch a technician.
              </p>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-xl bg-[#f9fcff] border border-[#d6e6f5] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-tech text-xs font-bold text-[#005baf]">{b.id}</span>
                      <span className="text-xs font-semibold text-[#00a86b]">{b.status}</span>
                    </div>
                    <div className="text-sm font-bold text-[#0a2540]">{b.serviceType}</div>
                    <div className="text-xs text-[#404754] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#717785]" aria-hidden="true" />
                      <span>
                        {b.preferredDate} · {b.timeSlot}
                      </span>
                    </div>
                    <div className="text-xs text-[#717785] truncate">
                      {b.address} ({b.pinCode})
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live Interactive Maninagar Showroom & Service Coverage Map */}
      <ShowroomMapPanel pinCode={pinCode} onPinChange={onPinChange} compact />
    </div>
  );
};
