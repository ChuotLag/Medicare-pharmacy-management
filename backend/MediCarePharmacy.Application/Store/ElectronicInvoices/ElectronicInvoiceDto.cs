namespace MediCarePharmacy.Application.Store.ElectronicInvoices;

public sealed record ElectronicInvoiceDto(
    Guid Id,
    Guid OrderId,
    string OrderCode,
    string? CustomerName,
    string? CustomerPhone,
    decimal TotalAmount,
    string InvoiceNumber,
    string? InvoiceCode,
    string? ProviderName,
    string? InvoiceUrl,
    DateTime? IssuedAt,
    string Status,
    DateTime CreatedAt,
    DateTime? UpdatedAt);
