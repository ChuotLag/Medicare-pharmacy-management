export interface InventoryBatch {
  id: string;
  productId: string;
  productName: string;
  batchNumber: string;
  quantity: number;
  importPrice: number;
  sellingPrice: number;
  manufactureDate: string;
  expiryDate: string;
  lowStockThreshold: number;
  isLowStock: boolean;
  isNearExpiry: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryBatchCreateRequest {
  productId: string;
  batchNumber: string;
  quantity: number;
  importPrice: number;
  sellingPrice: number;
  manufactureDate: string;
  expiryDate: string;
  lowStockThreshold: number;
}

export interface InventoryBatchUpdateRequest {
  batchNumber: string;
  quantity: number;
  importPrice: number;
  sellingPrice: number;
  manufactureDate: string;
  expiryDate: string;
  lowStockThreshold: number;
  isActive: boolean;
}

export interface InventoryBatchQueryRequest {
  keyword?: string;
  productId?: string;
  isActive?: boolean;
  stockStatus?: 'all' | 'available' | 'inStock' | 'lowStock' | 'outOfStock';
  page?: number;
  pageSize?: number;
}

export interface InventoryAlert {
  id: string;
  productId: string;
  productName: string;
  batchNumber: string;
  quantity: number;
  sellingPrice: number;
  expiryDate: string;
  lowStockThreshold: number;
  isLowStock: boolean;
  isNearExpiry: boolean;
}
