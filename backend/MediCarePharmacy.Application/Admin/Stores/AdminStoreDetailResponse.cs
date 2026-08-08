namespace MediCarePharmacy.Application.Admin.Stores;

public sealed record AdminStoreDetailResponse(
    Guid StoreId,
    string StoreName,
    string StoreCode,
    string? Address,
    string? PhoneNumber,
    bool IsActive,
    string? DatabaseName,
    AdminStoreOwnerResponse? Owner);
