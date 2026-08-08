export interface Customer {
  id: string;
  fullName: string;
  phoneNumber: string;
  address: string | null;
  note: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerDetail extends Customer {
  totalOrders: number;
  totalSpent: number;
  lastOrderAt: string | null;
  recentOrders: CustomerOrderHistory[];
}

export interface CustomerCreateRequest {
  fullName: string;
  phoneNumber: string;
  address: string | null;
  note: string | null;
}

export interface CustomerUpdateRequest {
  fullName: string;
  phoneNumber: string;
  address: string | null;
  note: string | null;
  isActive: boolean;
}

export interface CustomerQueryRequest {
  keyword?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CustomerOrderHistory {
  orderId: string;
  orderCode: string;
  status: string;
  prescriptionReviewStatus: string;
  totalAmount: number;
  paidAmount: number;
  createdAt: string;
  completedAt: string | null;
}
