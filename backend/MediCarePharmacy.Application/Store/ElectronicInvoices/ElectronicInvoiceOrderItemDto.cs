namespace MediCarePharmacy.Application.Store.ElectronicInvoices;

public sealed record ElectronicInvoiceOrderItemDto(
    Guid Id,
    Guid ProductId,
    string ProductName,
    int Quantity,
    decimal UnitPrice,
    decimal TotalPrice,
    bool IsPrescriptionRequired);
