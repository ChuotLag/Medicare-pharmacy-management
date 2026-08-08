namespace MediCarePharmacy.Application.Store.Customers;

public sealed record CustomerUpdateRequest(
    string FullName,
    string PhoneNumber,
    string? Address,
    string? Note,
    bool IsActive);
