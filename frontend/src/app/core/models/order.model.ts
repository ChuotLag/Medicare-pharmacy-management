export type OrderStatus = 'Draft' | 'Pending' | 'Completed' | 'Cancelled';
export type PrescriptionReviewStatus = 'NotRequired' | 'PendingDoctorApproval' | 'Approved' | 'Rejected';

export interface OrderLineRequest {
  productId: string;
  quantity: number;
}

export interface OrderCreateRequest {
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  customerAddress: string | null;
  customerNote: string | null;
  note: string | null;
  patientClinicalNote: string | null;
  items: OrderLineRequest[];
}

export interface OrderUpdateRequest extends OrderCreateRequest {}

export interface Order {
  id: string;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  customerAddress: string | null;
  orderCode: string;
  status: OrderStatus;
  prescriptionReviewStatus: PrescriptionReviewStatus;
  totalAmount: number;
  paidAmount: number;
  note: string | null;
  patientClinicalNote: string | null;
  createdByUserId: string;
  createdAt: string;
  completedAt: string | null;
  cancelledAt: string | null;
}

export interface OrderCustomer {
  id: string;
  fullName: string;
  phoneNumber: string | null;
  address: string | null;
}

export interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  isPrescriptionRequired: boolean;
}

export interface Prescription {
  id: string;
  orderId: string;
  customerId: string | null;
  doctorId: string | null;
  prescriptionImageUrl: string | null;
  reviewStatus: PrescriptionReviewStatus;
  doctorNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  items: { id: string; productId: string; productName: string; quantity: number; note: string | null }[];
}

export interface OrderDetail extends Order {
  customer: OrderCustomer | null;
  items: OrderItem[];
  prescription: Prescription | null;
}

export interface OrderQueryRequest {
  keyword?: string;
  status?: string;
  prescriptionReviewStatus?: string;
  page?: number;
  pageSize?: number;
}

export interface OrderSubmitResponse {
  orderId: string;
  status: OrderStatus;
  prescriptionReviewStatus: PrescriptionReviewStatus;
  prescriptionId: string | null;
  requiresDoctorApproval: boolean;
}
