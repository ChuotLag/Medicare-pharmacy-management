namespace MediCarePharmacy.Application.Store.Customers;

public sealed class CustomerQueryRequest
{
    public string? Keyword { get; set; }
    public bool? IsActive { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
