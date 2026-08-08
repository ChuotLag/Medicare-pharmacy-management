namespace MediCarePharmacy.Application.Store.ElectronicInvoices;

public sealed record ElectronicInvoiceDetailDto(
    Guid Id,
    Guid OrderId,
    string OrderCode,
    string OrderStatus,
    string PrescriptionReviewStatus,
    string? CustomerName,
    string? CustomerPhone,
    string? CustomerAddress,
    decimal TotalAmount,
    decimal PaidAmount,
    string InvoiceNumber,
    string? InvoiceCode,
    string? ProviderName,
    string? InvoiceUrl,
    DateTime? IssuedAt,
    string Status,
    string? Note,
    string? RawResponseJson,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    IReadOnlyCollection<ElectronicInvoiceOrderItemDto> Items);
