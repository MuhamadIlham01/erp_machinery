// ============================================================
// ENUMS / UNION TYPES
// ============================================================

export type ProjectStatus =
  | "LEAD"
  | "QUOTATION"
  | "NEGOTIATION"
  | "WON"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "LOST";

export type TransactionType = "MACHINE" | "SPARE_PART" | "SERVICE";

export type SupplierCategory =
  | "CNC_MACHINES"
  | "MANUFACTURING_EQUIPMENT"
  | "SPARE_PARTS"
  | "MAINTENANCE_SERVICES"
  | "OTHER";

export type QuotationStatus =
  | "DRAFT"
  | "SENT"
  | "ACCEPTED"
  | "REJECTED"
  | "EXPIRED";

export type MouStatus = "DRAFT" | "REVIEW" | "SIGNED" | "CANCELLED";

export type PriceSource = "MOU" | "QUOTATION" | "PROJECT";

export type PaymentStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID";

export type InvoiceStatus = "ISSUED" | "VOID";

// ============================================================
// SHARED / HELPERS
// ============================================================

export type Option = {
  id: string;
  companyName: string;
};

// ============================================================
// CUSTOMER
// ============================================================

export type Customer = {
  id: string;
  companyName: string;
  industry: string | null;
  contactPerson: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxId: string | null;
  notes: string | null;
  createdAt: string;
  _count?: { projects: number };
};

// ============================================================
// SUPPLIER
// ============================================================

export type Supplier = {
  id: string;
  companyName: string;
  category: SupplierCategory;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  location: string | null;
  website: string | null;
  notes: string | null;
  createdAt: string;
  _count?: { projects: number };
};

// ============================================================
// PROJECT
// ============================================================

export type Project = {
  id: string;
  code: string;
  name: string;
  customerId: string;
  supplierId: string | null;
  transactionType: TransactionType;
  description: string | null;
  sellingPrice: string;
  status: ProjectStatus;
  expectedDeliveryDate: string | null;
  notes: string | null;
  createdAt: string;

  customer: {
    id: string;
    companyName: string;
    contactPerson: string;
    phone: string | null;
    email: string | null;
  };

  supplier: {
    id: string;
    companyName: string;
    category: SupplierCategory;
    contactPerson: string | null;
    phone: string | null;
    email: string | null;
  } | null;

  // Info harga efektif (dari MOU / Quotation / Project)
  priceSource: PriceSource;
  effectivePrice: string;
  mou: { number: string; status: MouStatus } | null;

  // Info finansial aktual (dari invoice & pembayaran)
  invoicedTotal: string;
  cashReceived: string;
  outstanding: string;
  paymentStatus: PaymentStatus;
  allSettled: boolean;

  // Field finansial estimasi — hanya ada untuk ADMIN
  // (dihapus server untuk role USER)
  estimatedPurchaseCost?: string;
  estimatedAdditionalCosts?: string;
  estimatedProfit?: string;
  estimatedMarginPercent?: string | null;

  actualRevenue?: string;
  actualCosts?: string;
  costsPaid?: string;
  actualProfit?: string;
  actualMarginPercent?: string | null;
};

// ============================================================
// PROJECT HISTORY
// ============================================================

export type HistoryItem = {
  id: string;
  field: string;
  oldValue: string | null;
  newValue: string | null;
  note: string | null;
  userName: string | null;
  createdAt: string;
};

// ============================================================
// QUOTATION
// ============================================================

export type Quotation = {
  id: string;
  number: string;
  projectId: string;
  version: number;
  quotationDate: string;
  validUntil: string | null;
  amount: string;
  status: QuotationStatus;
  notes: string | null;
  mou: { id: string; number: string } | null;
};

// ============================================================
// MOU + PAYMENT TERMS
// ============================================================

export type MouAttachment = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedBy: string | null;
  createdAt: string;
};

export type PaymentTerm = {
  id: string;
  sequence: number;
  name: string;
  percentage: string | null;
  amount: string;
  plannedDueDate: string | null;
  timing: string | null;
  invoice: {
    id: string;
    invoiceNumber: string;
    status: InvoiceStatus;
  } | null;
};

export type Mou = {
  // --- Identitas ---
  id: string;
  number: string;
  projectId: string;
  quotationId: string | null;
  status: MouStatus;
  signedDate: string | null;
  notes: string | null;

  // --- Nilai & Termin ---
  totalValue: string;
  terms: PaymentTerm[];
  termsTotal: string;
  termsBalanced: boolean;

  // --- Referensi dokumen ---
  quotation: {
    id: string;
    number: string;
    version: number;
    amount: string;
  } | null;

  // --- Detail dokumen (untuk PDF) ---
  subject: string;
  signingPlace: string | null;
  clientSignerName: string | null;
  clientSignerTitle: string | null;
  itemType: string | null;
  itemQty: string | null;
  deliveryEstimate: string | null;
  installationAddress: string | null;
  warrantyPeriod: string | null;
  disputeForum: string | null;
  validityDays: number | null;
  specs: { item: string; value: string | null }[];

  // --- Metadata dokumen & lampiran ---
  docNumber: string | null;
  driveUrl: string | null;
  attachments: MouAttachment[];
};

export type MouListItem = {
  id: string;
  number: string;
  docNumber: string | null;
  status: MouStatus;
  signedDate: string | null;
  createdAt: string;
  driveUrl: string | null;
  totalValue: string;
  project: {
    id: string;
    code: string;
    name: string;
    customer: { id: string; companyName: string };
  };
  _count: { attachments: number };
};

// ============================================================
// INVOICE / PAYMENT / FAKTUR
// ============================================================

export type Payment = {
  id: string;
  invoiceId: string;
  amount: string;
  paidAt: string;
  method: string | null;
  reference: string | null;
  notes: string | null;
};

export type Faktur = {
  id: string;
  fakturNumber: string;
  invoiceId: string;
  fakturDate: string;
  dpp: string;
  ppnAmount: string;
  notes: string | null;
};

export type Invoice = {
  id: string;
  invoiceNumber: string;
  paymentTermId: string;
  projectId: string;
  invoiceDate: string;
  dueDate: string;
  subtotal: string;
  ppnRate: string;
  ppnAmount: string;
  total: string;
  status: InvoiceStatus;
  notes: string | null;
  paymentTerm: {
    id: string;
    sequence: number;
    name: string;
  };
  faktur: Faktur | null;
  payments: Payment[];
  amountPaid: string;
  outstanding: string;
  paymentStatus: PaymentStatus | null;
  overdue: boolean;
};

export type ExpenseCategory =
  | "MACHINE_PURCHASE"
  | "SPARE_PARTS"
  | "SHIPPING_LOGISTICS"
  | "INSTALLATION"
  | "TECHNICIAN_SERVICE"
  | "TRANSPORTATION"
  | "OPERATIONAL"
  | "OTHER";

export type ExpensePayment = Omit<Payment, "invoiceId"> & { expenseId: string };

export type Expense = {
  id: string;
  name: string;
  category: ExpenseCategory;
  projectId: string | null;
  supplierId: string | null;
  amount: string;
  transactionDate: string;
  notes: string | null;
  project: { id: string; code: string; name: string } | null;
  supplier: { id: string; companyName: string } | null;
  payments: ExpensePayment[];
  amountPaid: string;
  outstanding: string;
  paymentStatus: PaymentStatus;
};

export type FinanceInvoice = Invoice & {
  customer: { id: string; companyName: string };
  project: { id: string; code: string; name: string };
};

export type FinanceSummary = {
  invoiced: string;
  received: string;
  outstanding: string;
  overdueCount: number;
  overdueAmount: string;
  // hanya ADMIN
  projectCosts?: string;
  operatingExpenses?: string;
  totalExpenses?: string;
  costsPaid?: string;
  payables?: string;
  grossProfit?: string;
  grossMarginPercent?: string | null;
  netProfit?: string;
};

export type ProjectOption = { id: string; code: string; name: string };

export type DateFormat = "DD/MM/YYYY" | "DD MMM YYYY" | "YYYY-MM-DD";

export type PublicSettings = {
  companyName: string;
  currency: string;
  dateFormat: DateFormat;
  defaultPpnRate: string;
  defaultDueDays: number;
  hasLogo: boolean;
  updatedAt: string;
};

export type FullSettings = {
  companyName: string;
  address: string | null;
  legalAddress: string | null;
  phone: string | null;
  email: string | null;
  signerName: string | null;
  signerTitle: string | null;
  dateFormat: DateFormat;
  defaultPpnRate: string;
  defaultDueDays: number;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;

};

export type DashboardProject = {
  id: string;
  code: string;
  name: string;
  status: ProjectStatus;
  customerName: string;
  effectivePrice: string;
  paymentStatus: PaymentStatus;
};

export type DashboardInvoice = {
  id: string;
  invoiceNumber: string;
  customerName: string;
  projectId: string;
  projectCode: string;
  dueDate: string;
  total: string;
  outstanding: string;
  overdue: boolean;
};

export type DashboardData = {
  kpis: FinanceSummary & {
    totalProjects: number;
    activeProjects: number;
    pipelineProjects: number;
    pipelineValue: string;
    ppnOutput?: string;
  };
  series: { month: string; label: string; revenue: number; cash: number; expenses?: number }[];
  recentProjects: DashboardProject[];
  activeDeals: DashboardProject[];
  outstandingInvoices: DashboardInvoice[];
  outstandingCount: number;
};

export type AppUser = { id: string; name: string; email: string; role: "ADMIN" | "USER"; isActive: boolean; createdAt: string };
