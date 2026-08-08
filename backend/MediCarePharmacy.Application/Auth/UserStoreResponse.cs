namespace MediCarePharmacy.Application.Auth;

public sealed record UserStoreResponse(Guid StoreId, string StoreName, string StoreCode, bool IsDefault);
