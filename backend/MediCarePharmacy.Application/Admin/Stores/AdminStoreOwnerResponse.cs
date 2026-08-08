namespace MediCarePharmacy.Application.Admin.Stores;

public sealed record AdminStoreOwnerResponse(
    Guid UserId,
    string FullName,
    string Email);
