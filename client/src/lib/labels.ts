import type { Tone } from "../components/ui/Badge";
import type {
  MouStatus,
  ProjectStatus,
  QuotationStatus,
  SupplierCategory,
  TransactionType,
} from "../types/models";
import type { PaymentStatus } from "../types/models";
import type { ExpenseCategory } from "../types/models";


export const supplierCategoryLabels: Record<SupplierCategory, string> = {
  CNC_MACHINES: "CNC Machines",
  MANUFACTURING_EQUIPMENT: "Manufacturing Equipment",
  SPARE_PARTS: "Spare Parts",
  MAINTENANCE_SERVICES: "Maintenance Services",
  OTHER: "Other",
};

export const transactionTypeLabels: Record<TransactionType, string> = {
  MACHINE: "Machine",
  SPARE_PART: "Spare Part",
  SERVICE: "Service",
};

export const projectStatusMeta: Record<
  ProjectStatus,
  { label: string; tone: Tone }
> = {
  LEAD: { label: "Lead", tone: "gray" },
  QUOTATION: { label: "Quotation", tone: "blue" },
  NEGOTIATION: { label: "Negotiation", tone: "amber" },
  WON: { label: "Won", tone: "green" },
  IN_PROGRESS: { label: "In Progress", tone: "indigo" },
  COMPLETED: { label: "Completed", tone: "green" },
  LOST: { label: "Lost", tone: "red" },
};

export const historyFieldLabels: Record<string, string> = {
  created: "Dibuat",
  name: "Nama proyek",
  customer: "Customer",
  supplier: "Supplier",
  transactionType: "Tipe transaksi",
  status: "Status",
  sellingPrice: "Harga penawaran",
  estimatedPurchaseCost: "Biaya pembelian",
  estimatedAdditionalCosts: "Biaya tambahan",
  expectedDeliveryDate: "Estimasi pengiriman",
  description: "Deskripsi",
  notes: "Catatan",
  quotation: "Penawaran",
  quotationStatus: "Status penawaran",
  quotationAmount: "Nilai penawaran",
  mou: "MOU",
  mouStatus: "Status MOU",
  mouFile: "Lampiran MOU",
  invoice: "Invoice",
  invoiceStatus: "Status invoice",
  payment: "Pembayaran",
  faktur: "Faktur pajak",
};

export const entries = <K extends string>(obj: Record<K, string>) =>
  Object.entries(obj) as [K, string][];

export const quotationStatusMeta: Record<
  QuotationStatus,
  { label: string; tone: Tone }
> = {
  DRAFT: { label: "Draft", tone: "gray" },
  SENT: { label: "Terkirim", tone: "blue" },
  ACCEPTED: { label: "Diterima", tone: "green" },
  REJECTED: { label: "Ditolak", tone: "red" },
  EXPIRED: { label: "Kedaluwarsa", tone: "amber" },
};

export const mouStatusMeta: Record<MouStatus, { label: string; tone: Tone }> = {
  REVIEW: { label: "Review", tone: "amber" },
  DRAFT: { label: "Draft", tone: "gray" },
  SIGNED: { label: "Ditandatangani", tone: "green" },
  CANCELLED: { label: "Dibatalkan", tone: "red" },
};

export const paymentStatusMeta: Record<
  PaymentStatus,
  { label: string; tone: Tone }
> = {
  UNPAID: { label: "Belum Dibayar", tone: "gray" },
  PARTIALLY_PAID: { label: "Dibayar Sebagian", tone: "amber" },
  PAID: { label: "Lunas", tone: "green" },
};

export const expenseCategoryLabels: Record<ExpenseCategory, string> = {
  MACHINE_PURCHASE: "Pembelian Mesin",
  SPARE_PARTS: "Suku Cadang",
  SHIPPING_LOGISTICS: "Pengiriman & Logistik",
  INSTALLATION: "Instalasi",
  TECHNICIAN_SERVICE: "Teknisi / Servis",
  TRANSPORTATION: "Transportasi",
  OPERATIONAL: "Operasional",
  OTHER: "Lainnya",
};