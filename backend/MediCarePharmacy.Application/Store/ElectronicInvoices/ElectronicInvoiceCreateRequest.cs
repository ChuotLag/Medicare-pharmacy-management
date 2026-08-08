namespace MediCarePharmacy.Application.Store.ElectronicInvoices;

public sealed record ElectronicInvoiceCreateRequest(
    Guid OrderId,
    string InvoiceNumber,
    string? InvoiceCode,
    string ProviderName,
    string? InvoiceUrl,
    DateTime? IssuedAt,
    string? Status,
    string? RawResponseJson);
