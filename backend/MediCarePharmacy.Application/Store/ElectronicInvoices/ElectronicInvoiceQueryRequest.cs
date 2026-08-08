namespace MediCarePharmacy.Application.Store.ElectronicInvoices;

public sealed class ElectronicInvoiceQueryRequest
{
    public string? Keyword { get; set; }
    public string? Status { get; set; }
    public DateTime? DateFrom { get; set; }
    public DateTime? DateTo { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
