import { JANKI_BUSINESS_INFO } from '../data/products';
import { formatINR } from '../context/LanguageContext';

function cleanPhoneToWaDigits(phone?: string): string {
  if (!phone) return JANKI_BUSINESS_INFO.whatsappDigits;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length >= 11) return digits;
  return JANKI_BUSINESS_INFO.whatsappDigits;
}

export function buildWhatsAppUrl(message: string, targetPhone?: string): string {
  const digits = cleanPhoneToWaDigits(targetPhone);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildProductInquiryMessage(input: {
  productName: string;
  sku: string;
  priceInr: number;
  pinCode?: string;
  variantLabel?: string;
}): string {
  const lines = [
    'Hello Janki Marketing (Maninagar),',
    `I am interested in: ${input.productName} (SKU: ${input.sku})`,
    input.variantLabel ? `Configuration: ${input.variantLabel}` : null,
    `Listed Showroom Price: ${formatINR(input.priceInr)}`,
    `My Area PIN: ${input.pinCode || JANKI_BUSINESS_INFO.defaultPin}`,
    'Please share availability & same-day installation details.',
  ].filter(Boolean);
  return lines.join('\n');
}

export function buildServiceDispatchMessage(input: {
  serviceType: string;
  productName?: string;
  pinCode?: string;
  customerName?: string;
  address?: string;
}): string {
  const lines = [
    'Hello Janki Marketing Service Desk,',
    `Service Needed: ${input.serviceType}`,
    input.productName ? `Appliance: ${input.productName}` : null,
    input.customerName ? `Name: ${input.customerName}` : null,
    input.address ? `Address: ${input.address}` : null,
    `PIN Code: ${input.pinCode || JANKI_BUSINESS_INFO.defaultPin}`,
    'Please assign a technician slot.',
  ].filter(Boolean);
  return lines.join('\n');
}

export function buildCartQuoteMessage(input: {
  itemsSummary: string[];
  totalInr: number;
  pinCode?: string;
}): string {
  return [
    'Hello Janki Marketing (Maninagar),',
    'I would like to confirm showroom delivery & installation for my cart:',
    ...input.itemsSummary.map((line) => `• ${line}`),
    `Estimated Total: ${formatINR(input.totalInr)} (Incl. GST)`,
    `Delivery PIN: ${input.pinCode || JANKI_BUSINESS_INFO.defaultPin}`,
  ].join('\n');
}

export function buildAmcReminderMessage(input: {
  customerName: string;
  contractCode: string;
  productName: string;
  expiryDate: string;
  nextFilterDueDate: string;
  annualFeeInr: number;
}): string {
  return [
    `Namaste ${input.customerName}ji,`,
    `Greetings from Janki Marketing (Maninagar, Ahmedabad).`,
    `Your AMC Plan (${input.contractCode}) for ${input.productName} has an upcoming service/renewal:`,
    `• Next Filter Change Due: ${input.nextFilterDueDate}`,
    `• Plan Expiry Date: ${input.expiryDate}`,
    `• Annual Renewal Rate: ${formatINR(input.annualFeeInr)}`,
    `Reply YES to schedule your complimentary TDS check & technician visit.`,
  ].join('\n');
}
