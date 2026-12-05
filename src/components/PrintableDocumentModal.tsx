import React, { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { formatINR } from '../context/LanguageContext';
import { JANKI_BUSINESS_INFO } from '../data/products';
import { OrderRecord, ServiceBooking } from '../types/commerce';

export type PrintableDocPayload =
  | { type: 'invoice'; order: OrderRecord }
  | { type: 'jobcard'; booking: ServiceBooking };

interface PrintableDocumentModalProps {
  doc: PrintableDocPayload | null;
  onClose: () => void;
}

function inferHsnCode(summary: string): string {
  const lower = summary.toLowerCase();
  if (lower.includes('geyser') || lower.includes('flame') || lower.includes('geutherm')) return '8419';
  if (lower.includes('dispenser') || lower.includes('aquaflow') || lower.includes('aquaelite')) return '8418';
  return '8421';
}

export const PrintableDocumentModal: React.FC<PrintableDocumentModalProps> = ({ doc, onClose }) => {
  useEffect(() => {
    if (!doc) return;
    document.body.classList.add('printing-sheet');
    return () => {
      document.body.classList.remove('printing-sheet');
    };
  }, [doc]);

  if (!doc) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="print-sheet-portal fixed inset-0 z-50 bg-[#0a2540]/50 backdrop-blur-xs flex items-start justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={doc.type === 'invoice' ? 'GST Tax Invoice Preview' : 'Technician Job Card Preview'}
    >
      <div className="print-sheet-content w-full max-w-3xl bg-white border border-[#d6e6f5] rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Non-Print Action Toolbar */}
        <div className="no-print px-6 py-4 bg-[#f9fcff] border-b border-[#d6e6f5] flex items-center justify-between gap-4">
          <div>
            <p className="font-tech text-[11px] font-bold text-[#005baf] uppercase tracking-wider">
              A4 PRINT-READY DOCUMENT
            </p>
            <h2 className="text-base font-extrabold text-[#0a2540]">
              {doc.type === 'invoice'
                ? `GST Tax Invoice · ${doc.order.invoiceNumber || doc.order.orderId}`
                : `Field Technician Job Card · ${doc.booking.id}`}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="h-9 px-4 rounded-lg bg-[#005baf] hover:bg-[#004d94] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close print preview"
              className="p-2 rounded-lg hover:bg-[#eaf4fc] text-[#404754] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div className="p-6 sm:p-10 space-y-6 text-[#0a2540]">
          {/* Showroom Letterhead */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b-2 border-[#0a2540]">
            <div className="space-y-1.5">
              <img
                src="/assets/aistudio/Janki_Marketing_Branding_Showcase_f8ea5b52.png"
                alt="Janki Marketing"
                className="h-10 w-auto object-contain"
              />
              <div className="text-xs text-[#404754] max-w-sm leading-relaxed">
                {JANKI_BUSINESS_INFO.addressLine1}, {JANKI_BUSINESS_INFO.addressLine2}
              </div>
              <div className="font-tech text-xs text-[#0a2540]">
                Tel: {JANKI_BUSINESS_INFO.landline} · Mob: {JANKI_BUSINESS_INFO.phones[0]}
              </div>
            </div>

            <div className="sm:text-right space-y-1">
              <div className="font-tech text-sm font-extrabold text-[#005baf] uppercase tracking-wider">
                {doc.type === 'invoice' ? 'TAX INVOICE (GST)' : 'TECHNICIAN JOB CARD'}
              </div>
              <div className="font-tech text-xs font-semibold text-[#0a2540]">
                GSTIN: {JANKI_BUSINESS_INFO.gstin}
              </div>
              <div className="font-tech text-xs text-[#404754]">
                State: {JANKI_BUSINESS_INFO.stateCode}
              </div>
            </div>
          </div>

          {doc.type === 'invoice' ? (
            (() => {
              const o = doc.order;
              const grandTotal = o.totalAmount;
              const taxableValue = o.subtotalInr ?? Math.round(grandTotal / 1.18);
              const totalGst = o.gstAmountInr ?? grandTotal - taxableValue;
              const cgst = Math.round(totalGst / 2);
              const sgst = totalGst - cgst;

              return (
                <>
                  {/* Invoice Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs">
                    <div className="p-4 rounded-xl bg-[#f9fcff] border border-[#d6e6f5] space-y-1">
                      <div className="font-tech text-[10px] font-bold text-[#005baf] uppercase">Billed To</div>
                      <div className="text-sm font-bold text-[#0a2540]">{o.customerName}</div>
                      <div className="text-[#404754]">{o.address}, Ahmedabad - {o.pinCode}</div>
                      <div className="font-tech text-[#0a2540]">Phone: {o.phone}</div>
                      {o.customerGstin && (
                        <div className="font-tech font-semibold text-[#005baf]">
                          Buyer GSTIN: {o.customerGstin}
                        </div>
                      )}
                    </div>

                    <div className="p-4 rounded-xl bg-[#f9fcff] border border-[#d6e6f5] space-y-1.5 font-tech">
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Invoice No:</span>
                        <span className="font-bold">{o.invoiceNumber || `JM/2026-27/${o.orderId}`}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Order Ref:</span>
                        <span className="font-bold">{o.orderId}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Invoice Date:</span>
                        <span className="font-semibold">{o.createdAt.slice(0, 10)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Payment Mode:</span>
                        <span className="font-semibold">{o.paymentMethod}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Install Slot:</span>
                        <span className="font-semibold">{o.installationWindow}</span>
                      </div>
                    </div>
                  </div>

                  {/* Line Items Table */}
                  <table className="w-full text-left border-collapse border border-[#d6e6f5] text-xs">
                    <thead>
                      <tr className="bg-[#f4f9fd] border-b border-[#d6e6f5] font-bold text-[#404754]">
                        <th className="py-2.5 px-3 border-r border-[#d6e6f5] w-10">#</th>
                        <th className="py-2.5 px-3 border-r border-[#d6e6f5]">Description of Goods</th>
                        <th className="py-2.5 px-3 border-r border-[#d6e6f5] w-20">HSN</th>
                        <th className="py-2.5 px-3 border-r border-[#d6e6f5] w-16 text-center">GST</th>
                        <th className="py-2.5 px-3 text-right w-28">Amount (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {o.itemsSummary.map((line, idx) => (
                        <tr key={line} className="border-b border-[#eaf4fc]">
                          <td className="py-3 px-3 border-r border-[#d6e6f5] font-tech">{idx + 1}</td>
                          <td className="py-3 px-3 border-r border-[#d6e6f5] font-semibold text-[#0a2540]">
                            {line}
                          </td>
                          <td className="py-3 px-3 border-r border-[#d6e6f5] font-tech">
                            {inferHsnCode(line)}
                          </td>
                          <td className="py-3 px-3 border-r border-[#d6e6f5] font-tech text-center">
                            18%
                          </td>
                          <td className="py-3 px-3 text-right font-tech tabular-nums">
                            {idx === 0 && o.itemsSummary.length === 1
                              ? formatINR(taxableValue)
                              : 'Included'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Tax Summary */}
                  <div className="flex justify-end">
                    <div className="w-full sm:w-80 space-y-2 text-xs bg-[#f9fcff] border border-[#d6e6f5] rounded-xl p-4 font-tech">
                      <div className="flex justify-between text-[#404754]">
                        <span>Taxable Value</span>
                        <span className="tabular-nums font-semibold text-[#0a2540]">{formatINR(taxableValue)}</span>
                      </div>
                      <div className="flex justify-between text-[#404754]">
                        <span>CGST @ 9%</span>
                        <span className="tabular-nums">{formatINR(cgst)}</span>
                      </div>
                      <div className="flex justify-between text-[#404754]">
                        <span>SGST @ 9%</span>
                        <span className="tabular-nums">{formatINR(sgst)}</span>
                      </div>
                      <div className="flex justify-between text-[#404754]">
                        <span>Maninagar Installation</span>
                        <span className="text-[#00a86b] font-bold">FREE</span>
                      </div>
                      <div className="flex justify-between pt-2.5 border-t border-[#d6e6f5] text-base font-extrabold text-[#0a2540]">
                        <span>Grand Total</span>
                        <span className="text-[#005baf] tabular-nums">{formatINR(grandTotal)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Declaration & Signatory */}
                  <div className="grid grid-cols-2 gap-6 pt-6 border-t border-[#d6e6f5] text-[11px] text-[#404754]">
                    <div>
                      <div className="font-bold text-[#0a2540] mb-1">Terms &amp; Warranty</div>
                      <p>
                        1. On-site warranty valid per manufacturer &amp; Janki Marketing Maninagar service norms.
                        <br />
                        2. Goods once installed carry complimentary initial digital TDS &amp; safety calibration.
                        <br />
                        3. Subject to Ahmedabad Jurisdiction.
                      </p>
                    </div>
                    <div className="text-right flex flex-col justify-between">
                      <div className="font-bold text-[#0a2540]">For, JANKI MARKETING</div>
                      <div className="pt-8 border-b border-dashed border-[#94a3b8] w-44 ml-auto" />
                      <div className="mt-1">Authorized Signatory · Maninagar</div>
                    </div>
                  </div>
                </>
              );
            })()
          ) : (
            (() => {
              const b = doc.booking;
              return (
                <>
                  {/* Job Card Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                    <div className="p-4 rounded-xl bg-[#f9fcff] border border-[#d6e6f5] space-y-1.5">
                      <div className="font-tech text-[10px] font-bold text-[#005baf] uppercase">Customer &amp; Site</div>
                      <div className="text-sm font-bold text-[#0a2540]">{b.fullName}</div>
                      <div className="font-tech font-semibold text-[#005baf]">{b.phone}</div>
                      <div className="text-[#404754]">{b.address}</div>
                      <div className="font-tech text-[#0a2540]">Ahmedabad PIN: {b.pinCode}</div>
                    </div>

                    <div className="p-4 rounded-xl bg-[#f9fcff] border border-[#d6e6f5] space-y-1.5 font-tech">
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Job Ticket:</span>
                        <span className="font-bold text-[#005baf]">{b.id}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Service Type:</span>
                        <span className="font-bold">{b.serviceType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Appliance:</span>
                        <span className="font-semibold">{b.productName || 'General Domestic Unit'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Visit Slot:</span>
                        <span className="font-semibold">{b.preferredDate} · {b.timeSlot}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#404754]">Assigned Engineer:</span>
                        <span className="font-bold text-[#0a2540]">{b.technicianName || 'Pending Assignment'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Field Water & Safety Inspection Grid */}
                  <div className="grid grid-cols-3 gap-4 text-xs">
                    <div className="p-4 rounded-xl border border-[#d6e6f5]">
                      <div className="text-[11px] text-[#404754]">Water Supply Source</div>
                      <div className="font-tech text-base font-bold text-[#0a2540] mt-1">{b.waterSource}</div>
                    </div>
                    <div className="p-4 rounded-xl border border-[#d6e6f5]">
                      <div className="text-[11px] text-[#404754]">Pre-Service Raw TDS</div>
                      <div className="font-tech text-base font-bold text-[#0a2540] mt-1">
                        {b.preTdsPpm ? `${b.preTdsPpm} ppm` : '________ ppm'}
                      </div>
                    </div>
                    <div className="p-4 rounded-xl border border-[#d6e6f5]">
                      <div className="text-[11px] text-[#404754]">Post-Service Pure TDS</div>
                      <div className="font-tech text-base font-bold text-[#00a86b] mt-1">
                        {b.postTdsPpm ? `${b.postTdsPpm} ppm` : '________ ppm'}
                      </div>
                    </div>
                  </div>

                  {/* Checklist & Parts Used */}
                  <div className="border border-[#d6e6f5] rounded-xl p-4 space-y-3 text-xs">
                    <div className="font-bold text-[#0a2540] uppercase font-tech text-[11px]">
                      Spare Parts Replaced &amp; Engineer Inspection Checklist
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[#404754]">
                      <span>[ ] Sediment Spun Filter</span>
                      <span>[ ] Pre / Post Carbon Block</span>
                      <span>[ ] TFC RO Membrane</span>
                      <span>[ ] Copper / Alkaline Cartridge</span>
                      <span>[ ] LPG/PNG Gas Valve &amp; Coil Check</span>
                      <span>[ ] Dispenser SS304 Tank Sanitization</span>
                    </div>
                    <div className="pt-2 border-t border-[#eaf4fc] grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-2">
                        <span className="font-semibold text-[#0a2540]">Parts / Technician Notes: </span>
                        <span className="text-[#404754]">
                          {b.partsUsed || b.notes || '________________________________________________'}
                        </span>
                      </div>
                      <div className="sm:text-right font-tech">
                        <span className="text-[#404754]">Service / Parts Fee: </span>
                        <strong className="text-sm text-[#005baf]">
                          {b.serviceChargeInr ? formatINR(b.serviceChargeInr) : '₹ ________'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Dual Signatures */}
                  <div className="grid grid-cols-2 gap-8 pt-8 text-xs text-[#404754]">
                    <div>
                      <div className="border-b border-dashed border-[#94a3b8] h-8" />
                      <div className="mt-1.5 font-semibold text-[#0a2540]">Customer Satisfaction Signature</div>
                      <div className="text-[11px]">Verified working condition &amp; leak-free check</div>
                    </div>
                    <div className="text-right">
                      <div className="border-b border-dashed border-[#94a3b8] h-8" />
                      <div className="mt-1.5 font-semibold text-[#0a2540]">
                        Technician Signature ({b.technicianName || 'Janki Field Team'})
                      </div>
                      <div className="text-[11px]">Janki Marketing · Maninagar Dispatch</div>
                    </div>
                  </div>
                </>
              );
            })()
          )}
        </div>
      </div>
    </div>
  );
};
