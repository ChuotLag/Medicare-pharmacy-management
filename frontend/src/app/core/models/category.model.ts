export interface Category {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryCreateRequest {
  name: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
}

export interface CategoryUpdateRequest {
  name: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
}

export interface CategoryQueryRequest {
  keyword?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}
