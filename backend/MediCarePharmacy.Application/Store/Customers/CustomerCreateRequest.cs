namespace MediCarePharmacy.Application.Store.Customers;

public sealed record CustomerCreateRequest(
    string FullName,
    string PhoneNumber,
    string? Address,
    string? Note);
