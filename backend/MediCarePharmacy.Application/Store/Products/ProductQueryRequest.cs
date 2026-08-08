namespace MediCarePharmacy.Application.Store.Products;

public sealed class ProductQueryRequest
{
    public string? Keyword { get; set; }
    public Guid? CategoryId { get; set; }
    public bool? IsActive { get; set; }
    public bool? IsPrescriptionRequired { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
