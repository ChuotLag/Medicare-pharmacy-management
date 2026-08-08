export interface ReportQueryRequest {
  fromDate?: string;
  toDate?: string;
}

export interface RevenueSummary {
  fromDate: string;
  toDate: string;
  totalRevenue: number;
  completedOrderCount: number;
  cancelledOrderCount: number;
  customerWithOrderCount: number;
  totalProductsSold: number;
  averageOrderValue: number;
}

export interface RevenueByDay {
  date: string;
  totalRevenue: number;
  completedOrderCount: number;
}

export interface TopProduct {
  productId: string;
  productName: string;
  totalQuantitySold: number;
  totalRevenue: number;
}

export interface OrdersSummary {
  fromDate: string;
  toDate: string;
  ordersByStatus: Record<string, number>;
  ordersByPrescriptionReviewStatus: Record<string, number>;
}
