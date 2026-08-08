namespace MediCarePharmacy.Application.Admin.Stores;

public sealed record CreateAdminStoreResponse(
    Guid StoreId,
    string StoreName,
    string StoreCode,
    Guid OwnerUserId,
    string OwnerEmail,
    string DatabaseName);
