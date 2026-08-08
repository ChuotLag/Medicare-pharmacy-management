namespace MediCarePharmacy.Application.Store.Customers;

public sealed record CustomerDto(
    Guid Id,
    string FullName,
    string PhoneNumber,
    string? Address,
    string? Note,
    bool IsActive,
    DateTime CreatedAt,
    DateTime UpdatedAt);
