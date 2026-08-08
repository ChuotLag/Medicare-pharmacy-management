namespace MediCarePharmacy.Domain.StoreEntities;

public class ElectronicInvoice
{
    public Guid Id { get; set; }
    public Guid OrderId { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public string? InvoiceCode { get; set; }
    public string? ProviderName { get; set; }
    public string? InvoiceUrl { get; set; }
    public DateTime? IssuedAt { get; set; }
    public string Status { get; set; } = string.Empty;
    public string? Note { get; set; }
    public string? RawResponseJson { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public Order? Order { get; set; }
}
