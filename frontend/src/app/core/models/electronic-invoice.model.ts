export type ElectronicInvoiceStatus = 'Draft' | 'Issued' | 'Cancelled';

export interface ElectronicInvoice {
  id: string;
  orderId: string;
  orderCode: string;
  customerName: string | null;
  customerPhone: string | null;
  totalAmount: number;
  invoiceNumber: string;
  invoiceCode: string | null;
  providerName: string | null;
  invoiceUrl: string | null;
  issuedAt: string | null;
  status: ElectronicInvoiceStatus;
  createdAt: string;
  updatedAt: string | null;
}

export interface ElectronicInvoiceOrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  isPrescriptionRequired: boolean;
}

export interface ElectronicInvoiceDetail extends ElectronicInvoice {
  orderStatus: string;
  prescriptionReviewStatus: string;
  customerAddress: string | null;
  paidAmount: number;
  note: string | null;
  rawResponseJson: string | null;
  items: ElectronicInvoiceOrderItem[];
}

export interface ElectronicInvoiceCreateRequest {
  orderId: string;
  invoiceNumber: string;
  invoiceCode: string | null;
  providerName: string;
  invoiceUrl: string | null;
  issuedAt: string | null;
  status: ElectronicInvoiceStatus | null;
  rawResponseJson: string | null;
}

export interface ElectronicInvoiceUpdateRequest {
  invoiceNumber: string;
  invoiceCode: string | null;
  providerName: string;
  invoiceUrl: string | null;
  issuedAt: string | null;
  status: ElectronicInvoiceStatus;
  rawResponseJson: string | null;
}

export interface ElectronicInvoiceQueryRequest {
  keyword?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface ElectronicInvoiceCancelRequest {
  reason: string | null;
}
