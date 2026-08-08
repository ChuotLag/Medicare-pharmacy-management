namespace MediCarePharmacy.Application.Store.Orders;

public sealed record OrderItemDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    int Quantity,
    decimal UnitPrice,
    decimal TotalPrice,
    bool IsPrescriptionRequired);
