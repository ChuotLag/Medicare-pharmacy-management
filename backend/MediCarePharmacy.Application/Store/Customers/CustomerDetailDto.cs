namespace MediCarePharmacy.Application.Store.Customers;

public sealed record CustomerDetailDto(
    Guid Id,
    string FullName,
    string PhoneNumber,
    string? Address,
    string? Note,
    bool IsActive,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    int TotalOrders,
    decimal TotalSpent,
    DateTime? LastOrderAt,
    IReadOnlyCollection<CustomerOrderHistoryDto> RecentOrders);
