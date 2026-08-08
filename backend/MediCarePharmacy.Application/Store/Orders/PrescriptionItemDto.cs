namespace MediCarePharmacy.Application.Store.Orders;

public sealed record PrescriptionItemDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    int Quantity,
    string? Note);
