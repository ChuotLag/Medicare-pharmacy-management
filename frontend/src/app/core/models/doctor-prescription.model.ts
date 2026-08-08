export type DoctorPrescriptionReviewStatus = 'NotRequired' | 'PendingDoctorApproval' | 'Approved' | 'Rejected';

export interface DoctorPrescriptionItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  note: string | null;
}

export interface DoctorPrescriptionListItem {
  prescriptionId: string;
  orderId: string;
  storeId: string;
  storeName: string | null;
  customerName: string | null;
  customerPhone: string | null;
  prescriptionImageUrl: string | null;
  reviewStatus: DoctorPrescriptionReviewStatus;
  createdAt: string;
}

export interface DoctorPrescriptionDetail extends DoctorPrescriptionListItem {
  orderCode: string;
  orderStatus: string;
  prescriptionReviewStatus: DoctorPrescriptionReviewStatus;
  customerId: string | null;
  customerAddress: string | null;
  patientClinicalNote: string | null;
  totalAmount: number;
  doctorNote: string | null;
  reviewedAt: string | null;
  items: DoctorPrescriptionItem[];
}

export interface DoctorPrescriptionQueryRequest {
  keyword?: string;
  page?: number;
  pageSize?: number;
}

export interface DoctorPrescriptionReviewRequest {
  doctorNote: string | null;
}
