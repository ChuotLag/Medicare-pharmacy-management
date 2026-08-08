export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  barcode: string | null;
  categoryId: string;
  categoryName: string;
  isActive: boolean;
  isPrescriptionRequired: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductCreateRequest {
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  barcode: string | null;
  categoryId: string;
  isActive: boolean;
  isPrescriptionRequired: boolean;
}

export interface ProductUpdateRequest {
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  barcode: string | null;
  categoryId: string;
  isActive: boolean;
  isPrescriptionRequired: boolean;
}

export interface ProductQueryRequest {
  keyword?: string;
  categoryId?: string;
  isActive?: boolean;
  isPrescriptionRequired?: boolean;
  page?: number;
  pageSize?: number;
}
