namespace MediCarePharmacy.Application.Store.Orders;

public sealed record OrderCustomerDto(
    Guid Id,
    string FullName,
    string? PhoneNumber,
    string? Address);
