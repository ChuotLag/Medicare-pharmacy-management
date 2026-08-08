export interface StoreSetting {
  id: string;
  storeDisplayName: string;
  storeAddress: string | null;
  storePhoneNumber: string | null;
  storeEmail: string | null;
  taxCode: string | null;
  licenseNumber: string | null;
  logoUrl: string | null;
  receiptFooter: string | null;
  receiptNote: string | null;
  lowStockDefaultThreshold: number | null;
  nearExpiryWarningDays: number;
  createdAt: string;
  updatedAt: string;
}

export type StoreSettingUpdateRequest = Omit<StoreSetting, 'id' | 'createdAt' | 'updatedAt'>;
