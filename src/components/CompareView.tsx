import React, { useMemo, useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { ONLINE_CHECKOUT_ENABLED } from '../config/storeMode';
import { useLanguage } from '../context/LanguageContext';
import { PURIFIER_PRODUCTS } from '../data/products';
import { PurifierProduct } from '../types/commerce';
import { PurifierArtwork } from './PurifierArtwork';

interface CompareViewProps {
  products?: PurifierProduct[];
  selectedIds: string[];
  onChangeSelectedIds: (ids: string[]) => void;
  onSelectProduct: (product: PurifierProduct) => void;
  onAddToCart: (product: PurifierProduct) => void;
}

export const CompareView: React.FC<CompareViewProps> = ({
  products = PURIFIER_PRODUCTS,
  selectedIds,
  onChangeSelectedIds,
  onSelectProduct,
  onAddToCart,
}) => {
  const { formatPrice } = useLanguage();
  const [differencesOnly, setDifferencesOnly] = useState(false);

  const safeProducts = products.length > 0 ? products : PURIFIER_PRODUCTS;

  const defaultSlots = useMemo(() => {
    const fallback = safeProducts.slice(0, 3).map((p) => p.id);
    const merged = selectedIds.filter((id) => safeProducts.some((p) => p.id === id));
    for (const id of fallback) {
      if (merged.length < 3 && !merged.includes(id)) {
        merged.push(id);
      }
    }
    return merged.slice(0, 3);
  }, [selectedIds, safeProducts]);

  const columns = defaultSlots.map(
    (id) => safeProducts.find((p) => p.id === id) ?? safeProducts[0]
  );

  const handleSlotChange = (slotIdx: number, newId: string) => {
    const next = [...defaultSlots];
    next[slotIdx] = newId;
    onChangeSelectedIds(next);
  };

  const rows: {
    label: string;
    getValue: (p: PurifierProduct) => React.ReactNode;
    rawValue: (p: PurifierProduct) => string;
  }[] = [
    {
      label: 'Filtration / Heating Stages',
      getValue: (p) => <span className="font-tech font-bold">{p.stagesCount}-Stage</span>,
      rawValue: (p) => String(p.stagesCount),
    },
    {
      label: 'Technology Stack',
      getValue: (p) => <span className="text-xs font-medium">{p.technologies.join(' + ')}</span>,
      rawValue: (p) => p.technologies.join(','),
    },
    {
      label: 'TDS / Thermal Rating',
      getValue: (p) =>
        p.tdsReductionPct > 0 ? (
          <span className="font-tech font-bold text-[#005baf]">Up to {p.tdsReductionPct}%</span>
        ) : (
          <span className="font-tech font-bold text-[#005baf]">{p.purityStat}</span>
        ),
      rawValue: (p) => (p.tdsReductionPct > 0 ? String(p.tdsReductionPct) : p.purityStat),
    },
    {
      label: 'Max Input TDS',
      getValue: (p) => <span className="font-tech">{p.maxInputTds} ppm</span>,
      rawValue: (p) => String(p.maxInputTds),
    },
    {
      label: 'Output pH / Temp',
      getValue: (p) => <span className="font-tech">{p.phRange}</span>,
      rawValue: (p) => p.phRange,
    },
    {
      label: 'Flow Capacity',
      getValue: (p) => <span className="font-tech">{p.flowLabel ?? `${p.flowRateLph} L/hr`}</span>,
      rawValue: (p) => p.flowLabel ?? String(p.flowRateLph),
    },
    {
      label: 'Water Recovery',
      getValue: (p) => <span className="font-tech text-[#00a86b] font-semibold">{p.recoveryRatePct}%</span>,
      rawValue: (p) => String(p.recoveryRatePct),
    },
    {
      label: 'Tank Capacity & Material',
      getValue: (p) => (
        <span className="text-xs">
          {p.tankCapacityL > 0 ? `${p.tankCapacityL}L · ` : ''}
          {p.tankMaterial}
        </span>
      ),
      rawValue: (p) => `${p.tankCapacityL}-${p.tankMaterial}`,
    },
    {
      label: 'Annual Maintenance Cost',
      getValue: (p) => <span className="font-tech">{formatPrice(p.annualFilterCost)}/yr</span>,
      rawValue: (p) => String(p.annualFilterCost),
    },
    {
      label: 'Pure Copper Infusion',
      getValue: (p) =>
        p.features.copperInfusion ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005baf]">
            <Check className="w-4 h-4" aria-hidden="true" /> Included
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#717785]">
            <Minus className="w-4 h-4 text-[#94a3b8]" aria-hidden="true" /> Not included
          </span>
        ),
      rawValue: (p) => String(p.features.copperInfusion),
    },
    {
      label: 'Zero Water Wastage Valve',
      getValue: (p) =>
        p.features.zeroWaterWastage ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005baf]">
            <Check className="w-4 h-4" aria-hidden="true" /> Included
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#717785]">
            <Minus className="w-4 h-4 text-[#94a3b8]" aria-hidden="true" /> Not included
          </span>
        ),
      rawValue: (p) => String(p.features.zeroWaterWastage),
    },
    {
      label: 'Alkaline ORP Boost',
      getValue: (p) =>
        p.features.alkalineBoost ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005baf]">
            <Check className="w-4 h-4" aria-hidden="true" /> Included
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#717785]">
            <Minus className="w-4 h-4 text-[#94a3b8]" aria-hidden="true" /> Standard pH
          </span>
        ),
      rawValue: (p) => String(p.features.alkalineBoost),
    },
    {
      label: 'UV-C Pathogen Shield',
      getValue: (p) =>
        p.features.uvcSterilization ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005baf]">
            <Check className="w-4 h-4" aria-hidden="true" /> Included
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-[#717785]">
            <Minus className="w-4 h-4 text-[#94a3b8]" aria-hidden="true" /> Not included
          </span>
        ),
      rawValue: (p) => String(p.features.uvcSterilization),
    },
  ];

  const visibleRows = differencesOnly
    ? rows.filter((row) => new Set(columns.map((c) => row.rawValue(c))).size > 1)
    : rows;

  return (
    <div className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#d6e6f5] pb-5">
        <div>
          <p className="text-xs font-tech font-semibold text-[#005baf]">
            SIDE-BY-SIDE ENGINEERING MATRIX
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0a2540] tracking-tight mt-1">
            Compare Purifiers, Gas Geysers &amp; Dispensers
          </h1>
          <p className="text-sm text-[#404754] mt-1">
            Evaluate TDS rejection, thermal flow speed, tank build, and annual maintenance cost across any three models.
          </p>
        </div>

        <label className="inline-flex items-center gap-2.5 h-10 px-4 rounded-lg bg-white border border-[#d6e6f5] text-xs font-semibold text-[#0a2540] cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={differencesOnly}
            onChange={(e) => setDifferencesOnly(e.target.checked)}
            className="w-4 h-4 accent-[#005baf]"
          />
          <span>Highlight differences only</span>
        </label>
      </div>

      {/* Responsive 12-col Comparison Matrix */}
      <div className="card-aquatic rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead>
            <tr className="border-b border-[#d6e6f5] bg-[#f9fcff]">
              <th className="p-6 w-56 align-bottom text-xs font-bold text-[#404754] uppercase tracking-wider">
                Specification
              </th>
              {columns.map((product, idx) => (
                <th key={`${product.id}-${idx}`} className="p-6 align-top border-l border-[#eaf4fc]">
                  <div className="space-y-3">
                    <select
                      value={product.id}
                      onChange={(e) => handleSlotChange(idx, e.target.value)}
                      aria-label={`Select appliance model for column ${idx + 1}`}
                      className="w-full h-10 px-3 rounded-lg bg-white border border-[#d6e6f5] text-xs font-semibold text-[#0a2540] focus:outline-none focus:ring-2 focus:ring-[#005baf] cursor-pointer"
                    >
                      {safeProducts.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="w-full h-36 rounded-xl border border-[#d6e6f5] overflow-hidden block cursor-pointer"
                    >
                      <PurifierArtwork kind={product.artwork} product={product} />
                    </button>

                    <div>
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="text-sm font-bold text-[#0a2540] hover:text-[#005baf] text-left cursor-pointer"
                      >
                        {product.name}
                      </button>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="font-tech text-xl font-bold text-[#005baf] tabular-nums">
                          {formatPrice(product.price)}
                        </span>
                        {product.mrp > product.price && (
                          <span className="font-tech text-xs text-[#717785] line-through tabular-nums">
                            {formatPrice(product.mrp)}
                          </span>
                        )}
                      </div>
                    </div>

                    {ONLINE_CHECKOUT_ENABLED ? (
                      <button
                        type="button"
                        disabled={product.inStock === false}
                        onClick={() => onAddToCart(product)}
                        className="w-full h-10 rounded-lg bg-[#005baf] hover:bg-[#004d94] disabled:bg-[#cbd5e1] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {product.inStock === false ? 'Out of Stock' : 'Add to Cart'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="w-full h-10 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {product.inStock === false ? 'Out of Stock · View Details' : 'View Details'}
                      </button>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {visibleRows.map((row, rIdx) => (
              <tr key={row.label} className={rIdx % 2 === 0 ? 'bg-white' : 'bg-[#f9fcff]'}>
                <td className="py-3.5 px-6 text-xs font-semibold text-[#404754] border-b border-[#eaf4fc]">
                  {row.label}
                </td>
                {columns.map((product, cIdx) => (
                  <td
                    key={`${row.label}-${cIdx}`}
                    className="py-3.5 px-6 text-sm text-[#0a2540] border-b border-l border-[#eaf4fc] tabular-nums"
                  >
                    {row.getValue(product)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
