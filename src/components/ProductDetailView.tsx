import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Droplets,
  FileText,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { ONLINE_CHECKOUT_ENABLED } from '../config/storeMode';
import { useLanguage } from '../context/LanguageContext';
import { AMC_PLAN_PRICE_INR, JANKI_BUSINESS_INFO, lookupPinProfile } from '../data/products';
import { PurifierProduct, WaterSourceType } from '../types/commerce';
import { buildProductInquiryMessage, buildWhatsAppUrl } from '../utils/whatsapp';
import { ProductReviewsSection } from './ProductReviewsSection';
import { PurifierArtwork } from './PurifierArtwork';

interface ProductDetailViewProps {
  product: PurifierProduct;
  onBack: () => void;
  onAddToCart: (
    product: PurifierProduct,
    variantId: string,
    waterSource: WaterSourceType,
    includeAmc: boolean
  ) => void;
  onBookDemo: (productName: string) => void;
  onOpenLabReport: () => void;
  onOpen3D: (productId: string) => void;
  pinCode: string;
  onPinChange: (pin: string) => void;
}

export const ProductDetailView: React.FC<ProductDetailViewProps> = ({
  product,
  onBack,
  onAddToCart,
  onBookDemo,
  onOpenLabReport,
  onOpen3D,
  pinCode,
  onPinChange,
}) => {
  const { t, formatPrice } = useLanguage();
  const [galleryMode, setGalleryMode] = useState<'exterior' | 'cutaway' | 'dimensions'>('exterior');
  const safeVariants =
    product.variants && product.variants.length > 0
      ? product.variants
      : [{ id: 'std', label: 'Standard Configuration', capacity: 'Standard', finish: 'Showroom Finish', priceDelta: 0 }];
  const [selectedVariantId, setSelectedVariantId] = useState(safeVariants[0].id);
  const [waterSource, setWaterSource] = useState<WaterSourceType>('Mixed Supply');
  const [includeAmc, setIncludeAmc] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);

  const selectedVariant =
    safeVariants.find((v) => v.id === selectedVariantId) ?? safeVariants[0];
  const unitPrice = product.price + selectedVariant.priceDelta;
  const totalWithAmc = unitPrice + (includeAmc ? AMC_PLAN_PRICE_INR : 0);
  const mrpWithVariant = product.mrp + selectedVariant.priceDelta;
  const savings = Math.max(0, mrpWithVariant - unitPrice);

  const pinProfile = useMemo(
    () => lookupPinProfile(pinCode || JANKI_BUSINESS_INFO.defaultPin),
    [pinCode]
  );

  const accentVariant =
    selectedVariant.finish.toLowerCase().includes('slate') ||
    selectedVariant.finish.toLowerCase().includes('obsidian') ||
    selectedVariant.finish.toLowerCase().includes('navy')
      ? 'slate'
      : 'light';

  const waMessage = useMemo(
    () =>
      buildProductInquiryMessage({
        productName: product.name,
        sku: product.sku,
        priceInr: totalWithAmc,
        pinCode,
        variantLabel: `${selectedVariant.label}${includeAmc ? ' + 1-Yr AMC' : ''}`,
      }),
    [product.name, product.sku, totalWithAmc, pinCode, selectedVariant.label, includeAmc]
  );
  const waUrl = buildWhatsAppUrl(waMessage);

  const handleCopyWa = async () => {
    try {
      await navigator.clipboard.writeText(waMessage);
      setCopiedWa(true);
      window.setTimeout(() => setCopiedWa(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleAdd = () => {
    onAddToCart(product, selectedVariant.id, waterSource, includeAmc);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1400);
  };

  const isGeyser = product.category === 'Gas Geyser';
  const isDispenser = product.category === 'Dispenser';

  const specRows: [string, string][] = [
    ['SKU Reference', product.sku],
    ['GST HSN Code', product.hsnCode || (isGeyser ? '8419' : isDispenser ? '8418' : '8421')],
    [
      isGeyser ? 'Thermal Architecture' : isDispenser ? 'Cooling & Heating Core' : 'Filtration Architecture',
      `${product.stagesCount}-Stage (${product.technologies.join(' + ')})`,
    ],
    [
      isGeyser ? 'Gas Compatibility' : isDispenser ? 'Dispense Temperature' : 'TDS Reduction Rating',
      isGeyser
        ? 'LPG Cylinder & Piped Natural Gas (PNG)'
        : isDispenser
          ? product.phRange
          : `Up to ${product.tdsReductionPct}% (Max Input ${product.maxInputTds} ppm)`,
    ],
    [
      isGeyser ? 'Temperature Range' : isDispenser ? 'Reservoir Build' : 'Purified Output pH',
      isDispenser ? product.tankMaterial : product.phRange,
    ],
    ['Rated Flow Capacity', product.flowLabel ?? `${product.flowRateLph} Liters / Hour`],
    [isGeyser ? 'Thermal Efficiency' : 'Water Recovery Efficiency', `${product.recoveryRatePct}%`],
    [
      isGeyser ? 'Heat Exchanger' : 'Storage Reservoir',
      product.tankCapacityL > 0 ? `${product.tankCapacityL}L · ${product.tankMaterial}` : product.tankMaterial,
    ],
    ['Dimensions (W × D × H)', product.dimensionsMm],
    [
      'Power Consumption',
      product.powerWatts > 0
        ? `${product.powerWatts}W`
        : isGeyser
          ? 'Battery Auto-Ignition (0W AC)'
          : 'Passive Inline (0W)',
    ],
    ['Annual Maintenance Estimate', `${formatPrice(product.annualFilterCost)} / year`],
  ];

  return (
    <div className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 py-8 space-y-12">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#005baf] hover:text-[#004d94] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Catalog</span>
        </button>

        <span className="font-tech text-xs text-[#404754]">
          {product.category} · {product.sku}
        </span>
      </div>

      {/* Main Sticky 2-Column Purchase Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sticky Studio Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="card-aquatic rounded-2xl overflow-hidden aspect-[4/3]">
            <PurifierArtwork
              kind={product.artwork}
              mode={galleryMode}
              accentVariant={accentVariant}
              product={product}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { id: 'exterior', label: 'Unit Exterior' },
                { id: 'cutaway', label: `${product.stagesCount}-Stage Cutaway` },
                { id: 'dimensions', label: 'Plumbing Fit' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGalleryMode(tab.id)}
                className={`h-11 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  galleryMode === tab.id
                    ? 'bg-[#eaf4fc] border-[#005baf] text-[#005baf]'
                    : 'bg-white border-[#d6e6f5] text-[#404754] hover:border-[#0088ff]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpen3D(product.id)}
            className="w-full h-11 rounded-xl bg-[#0a2540] hover:bg-[#16385d] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            Inspect Interactive 3D &amp; Exploded View
          </button>
        </div>

        {/* Right Contiguous Purchase Module */}
        <div className="lg:col-span-6 card-aquatic rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-[#d6e6f5] pb-5">
            <div className="flex items-center gap-2 text-xs text-[#404754]">
              <ShieldCheck className="w-4 h-4 text-[#005baf]" aria-hidden="true" />
              <span>{product.certification}</span>
              <span aria-hidden="true">·</span>
              <span>{product.warranty}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a2540] tracking-tight">
              {product.name}
            </h1>

            <p className="text-sm text-[#404754] leading-relaxed">{product.shortDesc}</p>
          </div>

          {/* Pricing Block */}
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="font-tech text-3xl font-bold text-[#0a2540] tabular-nums">
                {formatPrice(totalWithAmc)}
              </span>
              {savings > 0 && (
                <>
                  <span className="font-tech text-base text-[#717785] line-through tabular-nums">
                    {formatPrice(mrpWithVariant)}
                  </span>
                  <span className="font-tech text-sm font-semibold text-[#00a86b] tabular-nums">
                    Save {formatPrice(savings)}
                  </span>
                </>
              )}
            </div>
            <span className="text-xs text-[#404754] font-tech tabular-nums">
              or {formatPrice(Math.round(totalWithAmc / 6))}/mo × 6 · Incl. 18% GST
            </span>
          </div>

          {/* Variant Selector */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-[#0a2540] uppercase tracking-wider">
              Configuration &amp; Finish
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {safeVariants.map((variant) => {
                const active = variant.id === selectedVariant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#eaf4fc] border-[1.5px] border-[#005baf] text-[#0a2540]'
                        : 'bg-white border-[#d6e6f5] text-[#404754] hover:border-[#0088ff]'
                    }`}
                  >
                    <div className="text-sm font-semibold text-[#0a2540]">{variant.label}</div>
                    <div className="font-tech text-xs text-[#005baf] mt-0.5 tabular-nums">
                      {variant.priceDelta === 0 ? 'Base Model' : `+${formatPrice(variant.priceDelta)}`}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Water Source Selector */}
          <div className="space-y-2.5">
            <label className="block text-xs font-bold text-[#0a2540] uppercase tracking-wider">
              Home Water Source (For Pre-Calibration)
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Municipal', 'Borewell', 'Mixed Supply'] as WaterSourceType[]).map((src) => {
                const active = waterSource === src;
                return (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setWaterSource(src)}
                    className={`h-10 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#eaf4fc] border-[#005baf] text-[#005baf]'
                        : 'bg-white border-[#d6e6f5] text-[#404754] hover:border-[#0088ff]'
                    }`}
                  >
                    {src}
                  </button>
                );
              })}
            </div>
            {waterSource === 'Borewell' && product.maxInputTds < 500 && product.category === 'RO Purifier' && (
              <p className="text-xs font-medium text-[#b45309] bg-[#fffbeb] border border-[#fde68a] rounded-lg px-3 py-2">
                Advisory: Borewell TDS in East Ahmedabad often exceeds 500 ppm. Consider an RO model for optimal salt rejection.
              </p>
            )}
          </div>

          {/* Optional AMC Care Add-on */}
          <label className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#f9fcff] border border-[#d6e6f5] cursor-pointer">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={includeAmc}
                onChange={(e) => setIncludeAmc(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#005baf]"
              />
              <div>
                <span className="text-sm font-bold text-[#0a2540]">
                  Add 1-Year Annual Care &amp; Filter Replacement Plan (AMC)
                </span>
                <p className="text-xs text-[#404754] mt-0.5">
                  Includes 2 scheduled TDS audits, membrane flush, and 1 full sediment + carbon swap.
                </p>
              </div>
            </div>
            <span className="font-tech text-sm font-bold text-[#005baf] shrink-0 tabular-nums">
              +{formatPrice(AMC_PLAN_PRICE_INR)}
            </span>
          </label>

          {/* PIN Delivery & Installation Check */}
          <div className="p-4 rounded-xl bg-[#f4f9fd] border border-[#d6e6f5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-[#404754]">
              <MapPin className="w-4 h-4 text-[#005baf] shrink-0" aria-hidden="true" />
              <div>
                <div className="font-semibold text-[#0a2540]">
                  Free Installation · {pinProfile.technicianWindow}
                </div>
                <div>{pinProfile.zone}</div>
              </div>
            </div>
            <input
              type="text"
              value={pinCode}
              onChange={(e) => onPinChange(e.target.value)}
              aria-label="PIN code"
              className="w-28 h-9 px-3 rounded-lg bg-white border border-[#d6e6f5] font-tech text-xs text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf]"
            />
          </div>

          {/* Primary & Secondary CTAs */}
          {ONLINE_CHECKOUT_ENABLED ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  disabled={product.inStock === false}
                  onClick={handleAdd}
                  className={`h-12 px-5 rounded-lg text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                    product.inStock === false
                      ? 'bg-[#e2e8f0] text-[#64748b] cursor-not-allowed'
                      : addedFeedback
                        ? 'bg-[#00a86b] text-white cursor-pointer'
                        : 'bg-[#005baf] hover:bg-[#004d94] text-white cursor-pointer'
                  }`}
                >
                  {product.inStock === false ? (
                    <span>{t('btn.outOfStock')}</span>
                  ) : addedFeedback ? (
                    <>
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>{t('btn.added')}</span>
                    </>
                  ) : (
                    <span>
                      {t('btn.addToCart')} · {formatPrice(totalWithAmc)}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onBookDemo(product.name)}
                  className="h-12 px-5 rounded-lg bg-[#0a2540] hover:bg-[#16385d] text-white text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <Wrench className="w-4 h-4 text-[#75d1ff]" aria-hidden="true" />
                  <span>Book Free Home Demo</span>
                </button>
              </div>

              {/* One-Tap WhatsApp + Copy Inquiry + Lab Report */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sm:col-span-5 h-10 px-4 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>{t('btn.whatsappAsk')}</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyWa}
                  className="sm:col-span-3 h-10 px-3 rounded-lg border border-[#d6e6f5] bg-white hover:bg-[#f4f9fd] text-[#0a2540] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedWa ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#00a86b]" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#404754]" aria-hidden="true" />
                      <span>Copy Note</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onOpenLabReport}
                  className="sm:col-span-4 h-10 px-3 rounded-lg border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lab Assay</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-12 px-5 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {t('btn.whatsappAsk')} · {formatPrice(totalWithAmc)}
                  </span>
                </a>

                <button
                  type="button"
                  onClick={() => onBookDemo(product.name)}
                  className="h-12 px-5 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
                >
                  <Wrench className="w-4 h-4 text-[#c2e8ff]" aria-hidden="true" />
                  <span>Book Free Home Demo</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyWa}
                  className="h-10 px-4 rounded-lg border border-[#d6e6f5] bg-white hover:bg-[#f4f9fd] text-[#0a2540] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedWa ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#00a86b]" aria-hidden="true" />
                      <span>Inquiry Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#404754]" aria-hidden="true" />
                      <span>Copy Inquiry Note</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onOpenLabReport}
                  className="h-10 px-4 rounded-lg border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Lab Assay &amp; TDS Match</span>
                </button>
              </div>
            </>
          )}

          {/* Engineering Highlights */}
          <ul className="space-y-2 pt-2 border-t border-[#d6e6f5]">
            {product.highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-[#404754]">
                <Droplets className="w-4 h-4 text-[#005baf] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Stage-by-Stage Filtration Architecture + Spec Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Filtration Stages */}
        <div className="lg:col-span-6 card-aquatic rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-[#0a2540]">
              {product.stagesCount}-Stage Engineering Sequence
            </h2>
            <p className="text-sm text-[#404754] mt-1">
              Every unit is bench-tested at our Maninagar showroom before home commissioning.
            </p>
          </div>

          <div className="divide-y divide-[#d6e6f5]">
            {product.stages.map((stage) => (
              <div key={stage.step} className="py-3.5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="font-tech text-xs font-bold text-[#005baf] bg-[#eaf4fc] border border-[#d6e6f5] rounded-md w-7 h-7 flex items-center justify-center shrink-0">
                    0{stage.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[#0a2540]">{stage.name}</h3>
                    <p className="text-xs text-[#404754] mt-0.5">{stage.purpose}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-tech text-xs font-semibold text-[#0a2540]">
                    {stage.micronRating}
                  </div>
                  <div className="text-[11px] text-[#717785]">{stage.media}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Alternating-Row Technical Spec Matrix */}
        <div className="lg:col-span-6 card-aquatic rounded-2xl overflow-hidden">
          <div className="p-6 sm:px-8 border-b border-[#d6e6f5]">
            <h2 className="text-xl font-bold text-[#0a2540]">Technical Specifications</h2>
            <p className="text-sm text-[#404754] mt-1">
              Verified laboratory operating parameters under standard Ahmedabad municipal &amp; borewell conditions.
            </p>
          </div>

          <table className="w-full text-left border-collapse">
            <tbody>
              {specRows.map(([label, value], idx) => (
                <tr key={label} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#f9fcff]'}>
                  <th className="py-3.5 px-6 sm:px-8 text-xs font-semibold text-[#404754] border-b border-[#eaf4fc] w-2/5">
                    {label}
                  </th>
                  <td className="py-3.5 px-6 sm:px-8 text-sm font-tech font-medium text-[#0a2540] border-b border-[#eaf4fc] tabular-nums">
                    {value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Verified Local Customer Reviews */}
      <ProductReviewsSection
        productId={product.id}
        productSku={product.sku}
        productName={product.name}
      />
    </div>
  );
};
