export interface AdminStoreOwner {
  userId: string;
  fullName: string;
  email: string;
}

export interface AdminStore {
  storeId: string;
  storeName: string;
  storeCode: string;
  address: string | null;
  phoneNumber: string | null;
  isActive: boolean;
  databaseName: string | null;
  owner: AdminStoreOwner | null;
}

export interface AdminStoreCreateRequest {
  storeName: string;
  storeCode: string;
  address: string | null;
  phoneNumber: string | null;
  ownerFullName: string;
  ownerEmail: string;
  ownerPassword: string;
}

export interface AdminStoreCreateResponse {
  storeId: string;
  storeName: string;
  storeCode: string;
  ownerUserId: string;
  ownerEmail: string;
  databaseName: string;
}
