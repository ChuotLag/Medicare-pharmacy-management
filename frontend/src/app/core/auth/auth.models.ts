export type UserRole = 'SystemAdmin' | 'StoreOwner' | 'StoreStaff' | 'Doctor';

export interface UserStore {
  storeId: string;
  storeName: string;
  storeCode: string;
  isDefault: boolean;
}

export interface CurrentUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  stores: UserStore[];
}

export interface AuthResponse {
  accessToken: string;
  expiresAt: string;
  user: CurrentUser;
}

export interface LoginRequest {
  email: string;
  password: string;
}
