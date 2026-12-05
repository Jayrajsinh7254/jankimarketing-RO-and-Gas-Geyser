import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, FileDown, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { ONLINE_CHECKOUT_ENABLED } from '../config/storeMode';
import { useLanguage } from '../context/LanguageContext';
import { LAB_CONTAMINANTS, PURIFIER_PRODUCTS } from '../data/products';
import { PurifierProduct, WaterSourceType } from '../types/commerce';
import { buildProductInquiryMessage, buildWhatsAppUrl } from '../utils/whatsapp';

interface LabReportViewProps {
  products?: PurifierProduct[];
  onSelectProduct: (product: PurifierProduct) => void;
  onAddToCart: (product: PurifierProduct) => void;
}

export const LabReportView: React.FC<LabReportViewProps> = ({
  products = PURIFIER_PRODUCTS,
  onSelectProduct,
  onAddToCart,
}) => {
  const { formatPrice } = useLanguage();
  const [rawTds, setRawTds] = useState(640);
  const [source, setSource] = useState<WaterSourceType>('Mixed Supply');
  const [showCertModal, setShowCertModal] = useState(false);

  const safeProducts = products.length > 0 ? products : PURIFIER_PRODUCTS;

  const recommended = useMemo(() => {
    if (rawTds <= 280 && source === 'Municipal') {
      return safeProducts.find((p) => p.id === 'pf-clarity-uv') ?? safeProducts[0];
    }
    if (rawTds > 1800) {
      return safeProducts.find((p) => p.id === 'pf-titan-50') ?? safeProducts[0];
    }
    if (source === 'Borewell' && rawTds >= 700) {
      return safeProducts.find((p) => p.id === 'pf-apex-7') ?? safeProducts[0];
    }
    return safeProducts.find((p) => p.id === 'pf-hydro-undersink') ?? safeProducts[0];
  }, [rawTds, source, safeProducts]);

  const predictedOutputTds = useMemo(() => {
    const out = Math.round(rawTds * (1 - recommended.tdsReductionPct / 100));
    return Math.max(18, out);
  }, [rawTds, recommended]);

  return (
    <div className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#d6e6f5] pb-5">
        <div>
          <p className="text-xs font-tech font-semibold text-[#005baf]">
            INDEPENDENT NABL &amp; NSF/ANSI 58 LAB VERIFICATION
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a2540] tracking-tight mt-1">
            Water Purity Lab &amp; TDS Simulator
          </h1>
          <p className="text-sm text-[#404754] mt-1">
            Simulate your local Ahmedabad input water chemistry and inspect certified reduction assays across heavy metals, PFAS, and pathogens.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCertModal(true)}
          className="inline-flex items-center gap-2 h-11 px-5 rounded-lg border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileDown className="w-4 h-4" aria-hidden="true" />
          <span>View Certified Lab Sheet</span>
        </button>
      </div>

      {/* Interactive TDS & System Sizing Simulator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 card-aquatic rounded-2xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-[#0a2540]">Input Water Chemistry Simulator</h2>
            <p className="text-xs text-[#404754] mt-1">
              Adjust your measured tap TDS and supply source to compute post-filtration mineral balance.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="tds-slider" className="text-sm font-semibold text-[#0a2540]">
                Raw Input Water TDS
              </label>
              <span className="font-tech text-xl font-bold text-[#005baf] tabular-nums">
                {rawTds} ppm
              </span>
            </div>
            <input
              id="tds-slider"
              type="range"
              min={120}
              max={2200}
              step={20}
              value={rawTds}
              onChange={(e) => setRawTds(Number(e.target.value))}
              className="w-full accent-[#005baf] cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-tech text-[#717785]">
              <span>120 ppm (Narmada Municipal)</span>
              <span>650 ppm (Maninagar Mixed)</span>
              <span>2,200 ppm (High-Salinity Borewell)</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="block text-sm font-semibold text-[#0a2540]">Primary Water Source</span>
            <div className="grid grid-cols-3 gap-3">
              {(['Municipal', 'Borewell', 'Mixed Supply'] as WaterSourceType[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSource(s)}
                  className={`h-11 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    source === s
                      ? 'bg-[#eaf4fc] border-[#005baf] text-[#005baf]'
                      : 'bg-white border-[#d6e6f5] text-[#404754] hover:border-[#0088ff]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#d6e6f5]">
            <div>
              <div className="text-xs text-[#404754]">Projected Output TDS</div>
              <div className="font-tech text-2xl font-bold text-[#00a86b] tabular-nums mt-0.5">
                {predictedOutputTds} ppm
              </div>
            </div>
            <div>
              <div className="text-xs text-[#404754]">Target pH Window</div>
              <div className="font-tech text-2xl font-bold text-[#0a2540] tabular-nums mt-0.5">
                {recommended.phRange.replace(' pH', '')}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#404754]">Water Recovery</div>
              <div className="font-tech text-2xl font-bold text-[#005baf] tabular-nums mt-0.5">
                {recommended.recoveryRatePct}%
              </div>
            </div>
          </div>
        </div>

        {/* Matched System Card */}
        <div className="lg:col-span-5 card-aquatic rounded-2xl p-6 sm:p-8 flex flex-col justify-between bg-[#f9fcff]">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-tech font-semibold text-[#00a86b]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>OPTIMAL MATCH FOR {rawTds} PPM {source.toUpperCase()}</span>
            </div>
            <h2 className="text-xl font-extrabold text-[#0a2540]">{recommended.name}</h2>
            <p className="text-sm text-[#404754] leading-relaxed">{recommended.shortDesc}</p>
            <div className="font-tech text-sm font-bold text-[#005baf] pt-1">
              {recommended.technologies.join(' · ')} · {recommended.flowRateLph} L/hr
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-[#d6e6f5] space-y-4">
            <div className="flex items-baseline gap-2.5">
              <span className="font-tech text-2xl font-bold text-[#0a2540] tabular-nums">
                {formatPrice(recommended.price)}
              </span>
              {recommended.mrp > recommended.price && (
                <span className="font-tech text-sm text-[#717785] line-through tabular-nums">
                  {formatPrice(recommended.mrp)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              {ONLINE_CHECKOUT_ENABLED ? (
                <button
                  type="button"
                  onClick={() => onAddToCart(recommended)}
                  className="h-11 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold cursor-pointer"
                >
                  Add to Cart
                </button>
              ) : (
                <a
                  href={buildWhatsAppUrl(
                    buildProductInquiryMessage({
                      productName: recommended.name,
                      sku: recommended.sku,
                      priceInr: recommended.price,
                      variantLabel: `${source} (${rawTds} PPM)`,
                    })
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-11 rounded-lg bg-[#00a86b] hover:bg-[#008f5a] text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Ask on WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => onSelectProduct(recommended)}
                className="h-11 rounded-lg border border-[#005baf] text-[#005baf] hover:bg-[#eaf4fc] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>View Specs</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Lab Test Matrix Table */}
      <section className="card-aquatic rounded-2xl overflow-hidden">
        <div className="p-6 sm:px-8 border-b border-[#d6e6f5] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#0a2540]">
              Batch Assay: PureFlow Apex 7-Stage RO + Copper
            </h2>
            <p className="text-xs text-[#404754] mt-0.5">
              Tested per EPA &amp; NSF/ANSI 58 challenge protocols at 640 ppm spike influent.
            </p>
          </div>
          <span className="font-tech text-xs font-semibold text-[#00a86b]">
            REPORT #PF-LAB-2026-091
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f9fd] border-b border-[#d6e6f5] text-xs font-bold text-[#404754]">
                <th className="py-3.5 px-6">Contaminant / Parameter</th>
                <th className="py-3.5 px-6">Test Method</th>
                <th className="py-3.5 px-6">Raw Spike</th>
                <th className="py-3.5 px-6">Post PureFlow</th>
                <th className="py-3.5 px-6">Reduction</th>
                <th className="py-3.5 px-6">EPA / WHO Limit</th>
                <th className="py-3.5 px-6">Result</th>
              </tr>
            </thead>
            <tbody>
              {LAB_CONTAMINANTS.map((row, idx) => (
                <tr key={row.analyte} className={idx % 2 === 0 ? 'bg-white' : 'bg-[#f9fcff]'}>
                  <td className="py-3.5 px-6 text-sm font-semibold text-[#0a2540] border-b border-[#eaf4fc]">
                    {row.analyte}
                  </td>
                  <td className="py-3.5 px-6 text-xs text-[#404754] border-b border-[#eaf4fc]">
                    {row.method}
                  </td>
                  <td className="py-3.5 px-6 font-tech text-xs text-[#404754] border-b border-[#eaf4fc] tabular-nums">
                    {row.rawInput}
                  </td>
                  <td className="py-3.5 px-6 font-tech text-sm font-bold text-[#005baf] border-b border-[#eaf4fc] tabular-nums">
                    {row.postPureFlow}
                  </td>
                  <td className="py-3.5 px-6 font-tech text-sm font-bold text-[#00a86b] border-b border-[#eaf4fc] tabular-nums">
                    {row.reduction}
                  </td>
                  <td className="py-3.5 px-6 font-tech text-xs text-[#404754] border-b border-[#eaf4fc] tabular-nums">
                    {row.epaLimit}
                  </td>
                  <td className="py-3.5 px-6 border-b border-[#eaf4fc]">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#00a86b]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{row.status}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Lab Certificate Modal */}
      {showCertModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0a2540]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lab-cert-title"
        >
          <div className="bg-white border border-[#d6e6f5] rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#d6e6f5] pb-4">
              <div>
                <p className="font-tech text-xs font-semibold text-[#005baf]">
                  CERTIFICATE OF CONFORMANCE
                </p>
                <h3 id="lab-cert-title" className="text-lg font-bold text-[#0a2540] mt-0.5">
                  NSF/ANSI 58 &amp; ISO 10500 Assay Summary
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCertModal(false)}
                aria-label="Close certificate preview"
                className="p-1.5 rounded-lg hover:bg-[#f4f9fd] text-[#404754] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-[#404754]">
              <div className="flex justify-between py-1.5 border-b border-[#eaf4fc]">
                <span>Certificate ID</span>
                <span className="font-tech font-bold text-[#0a2540]">PF-LAB-2026-091</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#eaf4fc]">
                <span>Accreditation Standard</span>
                <span className="font-tech font-semibold text-[#0a2540]">ISO/IEC 17025 · NSF 58</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[#eaf4fc]">
                <span>Pathogen Log Reduction</span>
                <span className="font-tech font-bold text-[#00a86b]">6-Log (99.9999%)</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span>Materials Safety</span>
                <span className="font-tech font-semibold text-[#0a2540]">BPA-Free · 304/316L SS</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 px-4 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold cursor-pointer"
              >
                Print Certificate
              </button>
              <button
                type="button"
                onClick={() => setShowCertModal(false)}
                className="h-10 px-4 rounded-lg border border-[#d6e6f5] text-[#0a2540] text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
