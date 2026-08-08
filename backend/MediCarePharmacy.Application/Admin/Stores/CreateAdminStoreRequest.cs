namespace MediCarePharmacy.Application.Admin.Stores;

public sealed record CreateAdminStoreRequest(
    string StoreName,
    string StoreCode,
    string? Address,
    string? PhoneNumber,
    string OwnerFullName,
    string OwnerEmail,
    string OwnerPassword);
