namespace MediCarePharmacy.Application.Store.Categories;

public sealed class CategoryQueryRequest
{
    public string? Keyword { get; set; }
    public bool? IsActive { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
